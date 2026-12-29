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

// Only edit the protected snapshot. The release supplies bytes, never access scope.
function embeddedTarget(policy) {
  // Expand YAML aliases before editing one host, just as in the saved JSON record.
  const { board, panel, configuration, grants, readings } = JSON.parse(
    JSON.stringify(policy.embedded),
  )
  if (!Array.isArray(grants) || !Array.isArray(readings) || typeof board !== 'string')
    throw Error('Expected an approved board and both grant lists')
  prereleaseBoards.boardConfigSchema.parse(configuration)
  if (!Object.hasOwn(configuration.boards, board)) throw Error('Missing embedded board')
  const host = configuration.boards[board].panels.find((item) => item.id === panel)
  const detail = host?.detail_widget
  const request = detail?.request
  if (!detail && !host?.contributors_widget) throw Error('Missing embedded widget')
  const matches = (request ? grants : readings).filter(
    (grant) => grant.board === board && grant.panel === panel,
  )
  if (matches.length !== 1) throw Error('Require one approved embedded grant')
  const [grant] = matches
  const reading = request ? undefined : (detail?.reading ?? 'contributors')
  const baseline = request && readWidgetManifest(request.manifest)
  const current = baseline?.widget ?? detail?.module ?? host.contributors_widget
  if (!current || current.security_policy.integrity !== policy.policyPin)
    throw Error('Reviewed statement mismatch')
  if (request) {
    const { integrity, endpoint, resource } = request
    const access =
      typeof grant.credential === 'string' && grant.credential
        ? { credential: grant.credential }
        : { anonymous: true }
    if (
      integrity !== pin(request.manifest) ||
      !isDeepStrictEqual(grant, {
        board,
        panel,
        integrity,
        endpoint,
        resource,
        ...access,
        ...(grant.share_reads === true ? { share_reads: true } : {}),
      }) ||
      baseline.images
    )
      throw Error('Expected an approved module request without images')
  } else {
    const expected = { board, panel, source: configuration.sources[host.source] }
    for (const key of [
      'type',
      'pipeline',
      'build_events',
      'test_results',
      'github_checks',
      'contributors_widget',
      'detail_widget',
      'link',
      'url',
      'json_path',
    ]) {
      if (Object.hasOwn(host, key)) expected[key] = host[key]
    }
    if (host.contributors) expected.contributors = true
    if (!isDeepStrictEqual(grant, expected)) throw Error('Embedded reading mismatch')
  }
  return {
    reading,
    advance(entry, manifest, integrity) {
      if (request) {
        Object.assign(request, { manifest, integrity })
        grant.integrity = integrity
      } else if (detail) {
        detail.module = grant.detail_widget.module = entry
      } else {
        host.contributors_widget = grant.contributors_widget = entry
      }
      return {
        board: configuration,
        WIDGET_GRANTS: JSON.stringify(grants),
        WIDGET_READING_GRANTS: JSON.stringify(readings),
      }
    },
  }
}

function readingPackage(manifest, reading) {
  const pkg = JSON.parse(manifest)
  if (pkg?.disclosure !== reading || Object.keys(pkg).length !== 2)
    throw Error('Unexpected reading disclosure')
  return pkg
}

export function productionJob({ directory, administrator, production, artifact }) {
  async function deploy(previous) {
    const policy = await administrator()
    if (policy?.ENABLE_PRERELEASE_FEATURES !== 'true' || policy.trustFutureReleases !== true)
      throw Error('Production widget releases disabled')
    const { origin, widget, endpoint, resource, credential, auth, approval, policyPin } = policy
    widgetOriginSchema.parse(origin)
    const page = Object.hasOwn(policy, 'trustedPageOrigin')
    const target = Object.hasOwn(policy, 'embedded') ? embeddedTarget(policy) : undefined
    if (target && page) throw Error('Embedded widgets require a module')
    if (page && (policy.trustedPageOrigin !== origin || new URL(endpoint).origin === origin))
      throw Error('Require the approved page origin separate from the API')
    if (
      typeof widget !== 'string' ||
      !/^[a-z][a-z0-9-]*$/.test(widget) ||
      (!target && (typeof credential !== 'string' || !credential))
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
    const pkg = target?.reading
      ? readingPackage(manifest, target.reading)
      : readWidgetManifest(manifest)
    if (!pkg || pkg.images || pkg.widget?.security_policy?.integrity !== policyPin)
      throw Error('Unapproved disclosure or package')
    const entry = pkg.widget
    if (entry.mode !== approvedMode) throw Error('Unapproved widget mode')
    const candidate =
      target?.advance(entry, manifest, integrity) ??
      standalone({ auth, endpoint, resource, credential, page, origin, manifest, integrity })
    const parsed = prereleaseBoards.boardConfigSchema.parse(candidate.board)
    if (viewerApproval(parsed.auth).approval !== approval) throw Error('Viewer policy mismatch')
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
    const record = {
      source,
      version,
      integrity,
      ...candidate,
      APPROVED_VIEWER_POLICY: approval,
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

function standalone({ auth, endpoint, resource, credential, page, origin, manifest, integrity }) {
  const binding = { integrity, endpoint, resource }
  return {
    board: {
      ...(auth === undefined ? { security: 'unsecured' } : { auth }),
      boards: {
        requests: {
          panels: [
            { id: 'checkout', type: 'widget-request', request_widget: { ...binding, manifest } },
          ],
        },
      },
    },
    WIDGET_GRANTS: JSON.stringify([
      { ...binding, credential, ...(page ? { page_origin: origin } : {}) },
    ]),
  }
}
