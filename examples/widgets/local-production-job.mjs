// Administrator-owned inputs. Only delegate trigger, with no arguments.
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { get } from 'node:https'
import { join } from 'node:path'
import { buffer } from 'node:stream/consumers'
import { stringify } from 'yaml'
import { productionJob } from './production-release.mjs'

export function localProductionJob(directory, { origin, ca, endpoint, trustedPageOrigin }) {
  const read = async (name) => JSON.parse(await readFile(join(directory, name), 'utf8'))
  const job = productionJob({
    directory,
    async administrator() {
      const reviewed = await readFile(new URL('./checkout-policy.txt', import.meta.url))
      return {
        ENABLE_PRERELEASE_FEATURES: 'true',
        trustFutureReleases: true,
        origin,
        widget: 'incidents',
        endpoint,
        ...(trustedPageOrigin === undefined ? {} : { trustedPageOrigin }),
        resource: 'checkout',
        credential: 'feed',
        approval: 'public',
        policyPin: `sha256-${createHash('sha256').update(reviewed).digest('base64')}`,
        revoked: [],
      }
    },
    async production(source) {
      const promotion = await read('promotion.json')
      if (promotion.source !== source) throw Error('Wrong promotion source')
      return promotion
    },
    async artifact(url) {
      const target = new URL(url)
      if (
        target.protocol !== 'https:' ||
        target.origin !== origin ||
        target.username ||
        target.password
      )
        throw Error('Unexpected artifact URL')
      // Route the Docker hostname to this machine while verifying its certificate.
      const response = await new Promise((resolve, reject) => {
        get(target, { ca, hostname: '127.0.0.1', servername: target.hostname }, resolve).on(
          'error',
          reject,
        )
      })
      if (response.statusCode !== 200) {
        response.destroy()
        throw Error(`Artifact HTTP ${response.statusCode}`)
      }
      const bytes = await buffer(response)
      return target.pathname.endsWith('/manifest.json')
        ? new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
        : bytes
    },
  })
  return {
    ...job,
    async candidate(boardUrl, assetPath) {
      const { board, WIDGET_GRANTS, APPROVED_VIEWER_POLICY } = await read('active.json')
      return {
        yaml: `# yaml-language-server: $schema=${assetPath}/board-config.prerelease.schema.json\n${stringify(board)}`,
        settings: {
          ASSET_PATH: assetPath,
          BOARD_CONFIG_URL: boardUrl,
          BOARD: 'requests',
          ENABLE_PRERELEASE_FEATURES: 'true',
          APPROVED_VIEWER_POLICY,
          WIDGET_GRANTS,
        },
      }
    },
  }
}
