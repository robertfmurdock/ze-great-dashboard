import { prepareModule, prepareRequest } from './fixture.mjs'

const source = { type: 'github-actions', repo: 'example/checkout' }
const repository = `https://api.github.com/repos/${source.repo}`
const pipeline = '42'

export async function prepareBuildWidget(options) {
  const { widget, reading, transfer, build = {}, respond, size = [6, 10] } = options
  if (
    transfer !== undefined &&
    ((!Array.isArray(transfer) && transfer !== 'contributors-v1') ||
      reading !== undefined ||
      options.shareReads !== undefined)
  )
    throw Error(
      'Use a transfer field list or contributors-v1 with respond and omit reading and shareReads',
    )
  if (reading === undefined) {
    if (typeof respond !== 'function') throw Error('Supply a reading or a respond function')
  } else {
    if (!Array.isArray(reading) && !['contributors', 'check-progress'].includes(reading))
      throw Error('Choose a field list, contributors or check-progress')
    if (
      respond !== undefined ||
      options.resource !== undefined ||
      options.imports !== undefined ||
      options.shareReads !== undefined
    )
      throw Error(
        'Choose a build reading or an independent request with respond, resource, imports and shareReads',
      )
  }
  const checks =
    build.checks ??
    (reading === 'check-progress'
      ? { Build: 'failure', Tests: 'success', Analysis: 'running' }
      : {})
  const names = Object.keys(checks)
  if (reading === 'check-progress' && !names.length) throw Error('Select at least one check')
  const [w, h] = size
  const fields = transfer ?? reading
  const needsNames = Array.isArray(fields)
    ? fields.includes('author') || fields.includes('coAuthors')
    : fields === 'contributors' || fields === 'contributors-v1'
  const selection = {
    type: 'pipeline-status',
    pipeline,
    ...(names.length ? { github_checks: { names, defer_missing: false } } : {}),
    ...(needsNames || build.contributors ? { contributors: true } : {}),
  }
  const panel = {
    id: 'build',
    label: 'Checkout',
    source: 'github',
    ...selection,
    position: { x: 0, y: 0, w, h },
    running_animation: 'off',
    running_refresh: '3s',
    refresh: '3s',
  }
  const host = { board: 'team', panel: panel.id }
  const settings = {
    prerelease: true,
    viewerApproval: 'public',
    board: { sources: { github: source }, boards: { team: { panels: [panel] } } },
  }
  const observation = workflow(names, {
    checks,
    contributors: { author: 'Alex', coAuthors: ['Sam'] },
    branch: 'main',
    ...build,
  })
  if (reading) {
    const { files, entry } = await prepareModule(widget, `Local test module receiving ${reading}.`)
    panel.detail_widget = { reading, module: entry }
    settings.readings = [{ ...host, ...selection, source, detail_widget: panel.detail_widget }]
    return { settings, files, observation }
  }
  const { files, request, grant, bearers } = await prepareRequest(options)
  panel.detail_widget = { label: 'Service', request, transfer }
  if (transfer) grant.transfer = { projection: transfer, source, pipeline }
  settings.grants = [{ ...grant, ...host }]
  settings.bearers = bearers
  return { settings, files, observation }
}

// Simulate provider responses at the dashboard's upstream boundary. Never forward unknown URLs.
function workflow(names, build) {
  let id = 0
  let run
  let reports
  function update(change) {
    const { checks, contributors, branch, status = 'running' } = { ...build, ...change }
    if (!['running', 'success', 'failure', 'unavailable'].includes(status))
      throw Error('Choose a build status of running, success, failure or unavailable')
    for (const [name, state] of Object.entries(checks)) {
      if (!names.includes(name)) throw Error(`Check ${name} was not selected in the initial build`)
      if (!['running', 'success', 'failure', 'missing'].includes(state))
        throw Error(`Use running, success, failure or missing for ${name}`)
    }
    build = structuredClone({ ...build, ...change })
    id++
    const sha =
      build.headSha === undefined ? id.toString(16).padStart(7, '0').padEnd(40, '0') : build.headSha
    run =
      status === 'unavailable'
        ? undefined
        : {
            id,
            name: 'Build',
            head_sha: sha,
            head_branch: branch,
            status: status === 'running' ? 'in_progress' : 'completed',
            conclusion: status === 'running' ? null : status,
            html_url: `https://github.com/${source.repo}/actions/runs/${id}`,
            head_commit: contributors && {
              id: sha,
              author: { name: contributors.author },
              message:
                'Build\n\n' +
                (contributors.coAuthors ?? [])
                  .map((name) => `Co-authored-by: ${name} <test@example.org>`)
                  .join('\n'),
            },
          }
    reports = Object.entries(checks)
      .filter(([, state]) => state !== 'missing')
      .map(([name, state], index) => ({
        id: index + 1,
        name,
        head_sha: sha,
        status: state === 'running' ? 'in_progress' : 'completed',
        conclusion: state === 'running' ? null : state,
        app: null,
        output: { title: null, summary: state === 'failure' ? 'Timed out' : null },
      }))
  }
  update({})
  return {
    update,
    async fetch(url) {
      const path = String(url).split('?')[0]
      if (path === `${repository}/actions/workflows/${pipeline}/runs`)
        return run ? Response.json({ workflow_runs: [run] }) : Response.error()
      if (path === `${repository}/actions/runs/${id}/jobs`) return Response.json({ jobs: [] })
      if (path === `${repository}/commits/${run?.head_sha}/check-runs`)
        return Response.json({ total_count: reports.length, check_runs: reports })
      throw Error('Unexpected fixture request')
    },
  }
}
