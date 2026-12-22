// Operator-owned preview example. Only the returned trigger goes to the deployer.
import { createHash, randomUUID } from 'node:crypto'
import { link, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import {
  prereleaseBoards,
  readWidgetManifest,
  viewerApproval,
  widgetOriginSchema,
} from '@ze-great-dashboard/shared'

const pin = (bytes) => `sha256-${createHash('sha256').update(bytes).digest('base64')}`

export function productionJob({ directory, administrator, production, artifact }) {
  async function deploy(previous) {
    const policy = await administrator()
    if (policy?.ENABLE_PRERELEASE_FEATURES !== 'true' || policy.trustFutureReleases !== true)
      throw Error('Production widget releases disabled')
    const { origin, widget, endpoint, resource, credential, auth, approval, policyPin } = policy
    widgetOriginSchema.parse(origin)
    const page = Object.hasOwn(policy, 'trustedPageOrigin')
    if (page && (policy.trustedPageOrigin !== origin || new URL(endpoint).origin === origin))
      throw Error('Require the approved page origin separate from the API')
    if (
      typeof widget !== 'string' ||
      !/^[a-z][a-z0-9-]*$/.test(widget) ||
      typeof credential !== 'string' ||
      !credential
    )
      throw Error('Invalid widget approval')
    if (!Array.isArray(policy.revoked) || !policy.revoked.every(Number.isSafeInteger))
      throw Error('Invalid revocation list')
    const source = `${origin}/${widget}/`
    const { version, integrity } = previous ?? (await production(source))
    if (!Number.isSafeInteger(version) || version < 1 || policy.revoked.includes(version))
      throw Error('Ineligible production version')
    const base = `${source}${version}/`
    const manifest = await artifact(`${base}manifest.json`)
    if (typeof manifest !== 'string' || pin(manifest) !== integrity)
      throw Error('Manifest mismatch')
    const approvedMode = page ? 'page' : undefined
    const pkg = readWidgetManifest(manifest)
    if (!pkg || pkg.images || pkg.widget.security_policy.integrity !== policyPin)
      throw Error('Unapproved disclosure or package')
    const entry = pkg.widget
    if (entry.mode !== approvedMode) throw Error('Unapproved widget mode')
    async function verify({ url, integrity }, filename) {
      if (!url.startsWith(base) || !filename.test(url.slice(base.length)))
        throw Error('Outside approved release')
      if (pin(await artifact(url)) !== integrity) throw Error('Artifact mismatch')
    }
    if (page) {
      await verify(entry, /^[a-zA-Z0-9_-]+\.html$/)
      await verify(entry.security_policy, /^[a-zA-Z0-9_-]+\.txt$/)
    } else {
      for (const file of [entry, entry.security_policy, ...(entry.imports ?? [])])
        await verify(file, /^[a-zA-Z0-9_-]+\.(mjs|js|txt)$/)
    }
    const binding = { integrity, endpoint, resource }
    const board = {
      ...(auth === undefined ? { security: 'unsecured' } : { auth }),
      boards: {
        requests: {
          panels: [
            { id: 'checkout', type: 'widget-request', request_widget: { ...binding, manifest } },
          ],
        },
      },
    }
    const parsed = prereleaseBoards.boardConfigSchema.parse(board)
    if (viewerApproval(parsed.auth).approval !== approval) throw Error('Viewer policy mismatch')
    const record = {
      source,
      version,
      integrity,
      board,
      APPROVED_VIEWER_POLICY: approval,
      WIDGET_GRANTS: JSON.stringify([
        { ...binding, credential, ...(page ? { page_origin: origin } : {}) },
      ]),
    }
    if (previous && !isDeepStrictEqual(record, previous)) throw Error('Rollback approval changed')
    // One serialized job per destination. Readers open active.json once per launch.
    const pending = join(directory, `${randomUUID()}.pending`)
    try {
      await writeFile(pending, JSON.stringify(record), { mode: 0o400, flag: 'wx' })
      const archive = join(directory, `release-${version}.json`)
      try {
        await link(pending, archive)
      } catch (error) {
        if (error.code !== 'EEXIST') throw error
        if (!isDeepStrictEqual(JSON.parse(await readFile(archive, 'utf8')), record))
          throw Error('Immutable release changed')
      }
      await rename(pending, join(directory, 'active.json'))
    } finally {
      await rm(pending, { force: true })
    }
    return record
  }
  return {
    trigger: () => deploy(),
    rollback: async (version) => {
      if (!Number.isSafeInteger(version) || version < 1) throw Error('Invalid rollback version')
      const previous = JSON.parse(
        await readFile(join(directory, `release-${version}.json`), 'utf8'),
      )
      if (previous?.version !== version) throw Error('Invalid release record')
      return deploy(previous)
    },
  }
}
