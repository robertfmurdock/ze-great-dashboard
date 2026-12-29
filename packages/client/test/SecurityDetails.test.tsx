import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Panel } from '@ze-great-dashboard/shared/browser'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { parse } from 'yaml'
import { SecurityDetails } from '../src/SecurityDetails.tsx'
import { WidgetPermissions } from '../src/widget-presentation.tsx'
import type { WidgetEvidence } from '../src/widget-session.ts'
import { clientTestFixture, env } from './client-test-fixture.tsx'
import { approval, crewArtwork } from './crew-artwork.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function requestGrant() {
  const example = JSON.parse(
    readFileSync(resolve(import.meta.dirname, '../../../examples/widgets/incidents.json'), 'utf8'),
  )
  const dependency = {
    url: 'https://cdn.example.org/runtime.mjs',
    integrity: example.widget.integrity,
  }
  example.widget.imports = [dependency]
  const manifest = JSON.stringify(example)
  const request_widget = {
    endpoint: 'https://api.example.org/graphql',
    resource: 'checkout',
    manifest,
    integrity: `sha256-${'A'.repeat(43)}=`,
  }
  const panel = { id: 'Feed', type: 'widget-request', request_widget }
  const grant = {
    panel: panel.id,
    integrity: request_widget.integrity,
    resource: request_widget.resource,
    endpoint: request_widget.endpoint,
  }
  return { panel, grant, dependency }
}

function permissions(panel: Panel, evidence: WidgetEvidence) {
  return (
    <WidgetPermissions
      prerelease
      board={{ panels: [panel] }}
      widgetEvidence={new Map([[panel, evidence]])}
    />
  )
}

function displayBoard(pinned: boolean) {
  const board = parse(
    readFileSync(resolve(import.meta.dirname, '../../../boards/weather.yaml'), 'utf8'),
  ).boards.lobby
  const [approval] = JSON.parse(
    readFileSync(
      resolve(import.meta.dirname, '../../../examples/widgets/pages/weather-grants.json'),
      'utf8',
    ),
  )
  const panel = board.panels[0]
  panel.page.approval = {
    ...approval,
    integrity: pinned ? 'sha256-5JH+w46aFJ2yAT3NmYfLleDTpXdcq/4j0BZsd5TZF0Q=' : undefined,
  }
  return { board, panel, approval }
}

describe('Widget permissions', () => {
  test(
    'navigation failure invalidates the display match but retains its unverified policy link',
    mint({
      setup: () => {
        const { panel, approval } = displayBoard(true)
        const { rerender } = render(permissions(panel, { state: 'ready', policy: undefined }))
        const initial = screen.getByRole('region').textContent
        return { rerender, panel, initial, approval }
      },
      exercise: ({ rerender, panel }) =>
        rerender(permissions(panel, { state: 'failed', failure: 'navigation', policy: undefined })),
      verify: (_, { initial, approval }) => {
        expect(initial).toContain('HTML download matched')
        const entry = screen.getByRole('region').textContent
        expect(entry).toContain('Widget navigated away')
        expect(entry).toContain('HTML match unconfirmed')
        expect(entry).not.toContain('HTML download matched')
        expect(
          screen.getByRole('link', { name: /Publisher policy .*unverified/ }).getAttribute('href'),
        ).toBe(approval.policy_url)
      },
    }),
  )
  test(
    'failed verification on remount removes the previous statement and live link',
    mint({
      setup: () => {
        const { panel } = requestGrant()
        const policy = 'Previously verified statement'
        const { rerender } = render(permissions(panel, { state: 'ready', policy }))
        const initial = screen.getByRole('region').textContent
        const link = screen.getByRole('link', { name: /Live author policy/ }).getAttribute('href')
        return { rerender, panel, initial, link, policy }
      },
      exercise: ({ rerender, panel }) =>
        rerender(
          permissions(panel, { state: 'failed', failure: 'policyIntegrity', policy: undefined }),
        ),
      verify: (_, { initial, link, panel, policy }) => {
        expect(initial).toContain(policy)
        expect(link).toBe(JSON.parse(panel.request_widget.manifest).widget.security_policy.url)
        const entry = screen.getByRole('region').textContent
        expect(entry).toContain('No author policy has been verified')
        expect(entry).not.toContain(policy)
        expect(
          screen.queryAllByRole('link').map((item) => item.getAttribute('href')),
        ).not.toContain(link)
      },
    }),
  )
  for (const [pinned, state, detail] of [
    [false, 'ready', 'HTML check off'],
    [true, 'ready', 'HTML download matched'],
    [true, 'failed', 'HTML check failed'],
    [true, 'loading', 'HTML match unconfirmed'],
  ] as const)
    test(
      `display explains publisher control and shows ${detail}`,
      mint({
        setup: () => {
          const { board, panel, approval } = displayBoard(pinned)
          const evidence =
            state === 'failed'
              ? { state, failure: 'pageCheck' as const, policy: undefined }
              : { state, policy: undefined }
          return { board, approval, evidence: new Map([[panel, evidence]]) }
        },
        exercise: ({ board, evidence }) =>
          render(<WidgetPermissions prerelease board={board} widgetEvidence={evidence} />),
        verify: (_, { approval }) => {
          const entry = screen.getByRole('region', { name: 'weather · Whole panel' })
          expect(entry.textContent).toContain(
            'No Dashboard readings, board configuration, viewer identity or proxy access',
          )
          expect(entry.textContent).toContain(
            'controls dependencies, storage, sessions and network',
          )
          expect(entry.textContent).toContain(approval.url)
          expect(entry.textContent).toContain(detail)
          const link = screen.getByRole('link', { name: /Publisher policy/ })
          expect(link.getAttribute('href')).toBe(approval.policy_url)
          expect(link.getAttribute('rel')).toBe('noreferrer')
        },
      }),
    )
  test(
    'explains the limits of page verification alongside the verified statement',
    mint({
      setup: () => {
        const panel = parse(
          readFileSync(resolve(import.meta.dirname, '../../../boards/publisher-page.yaml'), 'utf8'),
        ).boards.requests.panels[0]
        return { panel, policy: 'Our history policy' }
      },
      exercise: ({ panel, policy }) =>
        render(
          <WidgetPermissions
            prerelease
            board={{ panels: [panel] }}
            widgetEvidence={new Map([[panel, { state: 'ready', policy }]])}
          />,
        ),
      verify: (_, { policy }) => {
        const entry = screen.getByRole('region', { name: 'history · Whole panel' })
        expect(entry.textContent).toContain(policy)
        expect(entry.textContent).toContain('cannot verify the navigation or dependencies')
        expect(entry.textContent).toContain('publisher sessions')
        expect(entry.textContent).toContain('forward the full reply anywhere')
      },
    }),
  )
  test(
    'withdrawal distinguishes the running frame from a fresh load',
    mint({
      setup: () => {
        const example = JSON.parse(
          readFileSync(
            resolve(import.meta.dirname, '../../../examples/widgets/incidents.json'),
            'utf8',
          ),
        )
        const images = { origins: ['https://avatars.example.org'], reason: 'Send member IDs' }
        const binding = {
          endpoint: 'https://api.example.org/graphql',
          resource: 'team',
          integrity: example.widget.integrity,
        }
        const panel = {
          id: 'Team',
          type: 'widget-request',
          request_widget: { ...binding, manifest: JSON.stringify({ ...example, images }) },
        }
        return { images, panel, grant: { panel: panel.id, ...binding, imageOrigins: [] } }
      },
      exercise: ({ panel, grant, images }) =>
        render(
          <WidgetPermissions
            prerelease
            board={{ panels: [panel] }}
            widgetEvidence={
              new Map([
                [panel, { state: 'ready', policy: 'Directory', imageOrigins: images.origins }],
              ])
            }
            widgetRequests={[grant]}
          />,
        ),
      verify: (_, { images }) => {
        const entry = screen.getByRole('region', { name: 'Team · Whole panel' })
        expect(entry.textContent).toContain(`Running frame images: ${images.origins[0]}`)
        expect(entry.textContent).toContain('New frame images: blocked')
        expect(entry.textContent).toContain(images.reason)
        expect(entry.textContent).toContain('private response')
      },
    }),
  )
  test(
    'a build request identifies its own area and the independent approval',
    mint({
      setup: () => {
        const { panel, grant } = requestGrant()
        const build = {
          id: panel.id,
          type: 'pipeline-status',
          detail_widget: { label: 'Incidents', request: panel.request_widget },
        }
        return { build, grant }
      },
      exercise: ({ build, grant }) =>
        render(
          <WidgetPermissions
            prerelease
            board={{ panels: [build], watchGroups: { [build.id]: 'group' } }}
            widgetEvidence={undefined}
            readingAllowed={() => true}
            widgetRequests={[grant]}
          />,
        ),
      verify: (_, { grant }) => {
        const entry = screen.getByRole('region', { name: 'Feed · Incidents · Independent request' })
        expect(entry.textContent).toContain('No build reading')
        expect(entry.textContent).toContain('Shared polling approved when this board loaded')
        expect(entry.textContent).toContain('Server bearer attached')
        expect(entry.textContent).toContain(grant.endpoint)
        expect(entry.textContent).toContain('complete JSON response')
      },
    }),
  )
  for (const [scenario, change, decision] of [
    ['matching request binding', {}, 'Access approved. Server bearer attached.'],
    ['anonymous binding', { anonymous: true }, 'Access approved. No server bearer attached.'],
    ['another panel', { panel: 'Other' }, 'Access denied.'],
    ['another package', { integrity: `sha256-${'B'.repeat(42)}A=` }, 'Access denied.'],
    ['another endpoint', { endpoint: 'https://api.example.org/other' }, 'Access denied.'],
    ['another resource', { resource: 'orders' }, 'Access denied.'],
  ] as const)
    test(
      `request disclosure for ${scenario} shows ${decision}`,
      mint({
        setup: () => {
          const { panel, grant, dependency } = requestGrant()
          return { panel, grant: { ...grant, ...change }, dependency }
        },
        exercise: ({ panel, grant }) =>
          render(
            <WidgetPermissions
              prerelease
              board={{ panels: [panel] }}
              widgetEvidence={undefined}
              widgetRequests={[grant]}
            />,
          ),
        verify: (_, { panel, dependency }) => {
          const entry = screen.getByRole('region', { name: 'Feed · Whole panel' })
          expect(entry.textContent).toContain(dependency.url)
          expect(entry.textContent).toContain('Trust every listed code publisher')
          expect(entry.textContent).toContain(panel.request_widget.endpoint)
          expect(entry.textContent).toContain(panel.request_widget.resource)
          expect(entry.textContent).toContain('complete JSON response')
          expect(entry.textContent).toContain(decision)
          expect(entry.textContent).toContain('every board viewer can send any POST body')
          expect(entry.textContent).toContain('including private readings')
        },
      }),
    )
  test(
    'a replacement board reusing a panel ID cannot inherit the prior statement',
    mint({
      setup: () => {
        const integrity = `sha256-${'A'.repeat(43)}=`
        const original = {
          id: 'release',
          type: 'http-value',
          widget: {
            url: 'https://example.org/release.mjs',
            integrity,
            security_policy: { url: 'https://example.org/policy.txt', integrity },
          },
        }
        const policy = 'Previous board statement'
        const evidence = new Map([[original, { state: 'ready' as const, policy }]])
        const { rerender } = render(
          <WidgetPermissions prerelease board={{ panels: [original] }} widgetEvidence={evidence} />,
        )
        const replacement = { panels: [{ ...original, label: 'Replacement' }] }
        return { rerender, replacement, evidence, policy }
      },
      exercise: ({ rerender, replacement, evidence }) =>
        rerender(<WidgetPermissions prerelease board={replacement} widgetEvidence={evidence} />),
      verify: (_, { policy }) => {
        const entry = screen.getByRole('region', { name: 'Replacement · Whole panel' })
        expect(entry.textContent).not.toContain(policy)
        expect(entry.textContent).toContain('No author policy has been verified')
      },
    }),
  )
})

async function reopenSecurity(panel: ReturnType<typeof requestGrant>['panel'], current: Response) {
  clientTestFixture()
  let finishFirst!: (response: Response) => void
  const first = new Promise<Response>((resolve) => {
    finishFirst = resolve
  })
  vi.stubGlobal('fetch', vi.fn().mockReturnValueOnce(first).mockResolvedValueOnce(current))
  render(
    <SecurityDetails env={{ ...env, prerelease: true }} auth={{}} board={{ panels: [panel] }} />,
  )
  const user = userEvent.setup()
  const security = screen.getByRole('button', { name: 'Security' })
  await user.click(security)
  await user.click(screen.getByRole('button', { name: 'Close' }))
  await user.click(security)
  return finishFirst
}

function securityReplies() {
  const { panel, grant } = requestGrant()
  const approved = Response.json({
    oidc: true,
    policy: { mode: 'authenticated' },
    widgetRequests: [grant],
  })
  const unavailable = new Response(null, { status: 500 })
  return { panel, approved, unavailable }
}

describe('SecurityDetails', () => {
  test(
    'a late grant cannot replace the reopened dialog’s unavailable result',
    mint({
      setup: async () => {
        const { panel, approved, unavailable } = securityReplies()
        const finishFirst = await reopenSecurity(panel, unavailable)
        await screen.findByRole('alert')
        return { finishFirst, approved }
      },
      exercise: ({ finishFirst, approved }) => act(async () => finishFirst(approved)),
      verify: () => {
        expect(screen.getByRole('dialog').textContent).not.toContain('Access approved')
        expect(screen.getByRole('alert').textContent).toContain('Security details are unavailable')
      },
    }),
  )
  test(
    'a late failure cannot mark current grants as unavailable',
    mint({
      setup: async () => {
        const { panel, approved, unavailable } = securityReplies()
        const finishFirst = await reopenSecurity(panel, approved)
        await screen.findByText(/Access approved/)
        return { finishFirst, unavailable }
      },
      exercise: ({ finishFirst, unavailable }) => act(async () => finishFirst(unavailable)),
      verify: () => {
        expect(screen.queryByRole('alert')).toBeNull()
        expect(screen.getByRole('dialog').textContent).toContain('Access approved')
      },
    }),
  )

  test(
    'identifies disabled widgets without claiming reading or connection permissions',
    mint({
      setup: () => {
        clientTestFixture()
        const panel = {
          id: 'build',
          label: 'Build',
          type: 'pipeline-status',
          widget: {
            url: 'https://widgets.example.org/module.mjs',
            security_policy: {
              url: 'https://policy.example.org/widget.txt',
              integrity: `sha256-${'A'.repeat(43)}=`,
            },
            integrity: `sha256-${'A'.repeat(43)}=`,
          },
        }
        render(<SecurityDetails env={env} auth={{}} board={{ panels: [panel] }} />)
        return { panel, user: userEvent.setup() }
      },
      exercise: ({ user }) => user.click(screen.getByRole('button', { name: 'Security' })),
      verify: (_, { panel }) => {
        const entry = screen.getByRole('region', { name: `${panel.label} · Whole panel` })
        expect(entry.textContent).not.toContain('can read')
        expect(entry.textContent).toContain('Widget disabled')
        expect(
          screen.queryByRole('list', { name: `Allowed connections for ${panel.label}` }),
        ).toBeNull()
      },
    }),
  )
  test(
    'requests and renders policy metadata only after Security is opened',
    mint({
      setup: () => {
        clientTestFixture()
        const metadata = { oidc: true, policy: { mode: 'claim', claim: 'groups', match: 'any' } }
        const auth = { accessToken: 'access-token', onAuthenticationFailure: vi.fn() }
        const fetcher = vi.fn(async () => Response.json(metadata))
        vi.stubGlobal('fetch', fetcher)
        render(<SecurityDetails env={env} auth={auth} board={{ panels: [] }} />)
        return {
          fetcher,
          auth,
          metadata,
          user: userEvent.setup(),
          callsBeforeClick: fetcher.mock.calls.length,
        }
      },
      exercise: ({ user }) => user.click(screen.getByRole('button', { name: 'Security' })),
      verify: async (_, { callsBeforeClick, fetcher, auth, metadata }) => {
        await screen.findByText(metadata.policy.claim)
        const dialog = screen.getByRole('dialog')
        expect(callsBeforeClick).toBe(0)
        expect(fetcher).toHaveBeenCalledOnce()
        const init = vi.mocked(fetch).mock.calls[0]?.[1]
        expect(new Headers(init?.headers).get('authorization')).toBe(`Bearer ${auth.accessToken}`)
        expect(dialog.textContent).toContain(metadata.policy.claim)
        expect(dialog.textContent).toContain(metadata.policy.match)
        expect(dialog.textContent).not.toContain(auth.accessToken)
        expect(dialog.textContent).not.toContain('External widgets')
      },
    }),
  )

  test(
    'renders an unavailable alert without policy metadata after a failed request',
    mint({
      setup: () => {
        clientTestFixture()
        vi.stubGlobal(
          'fetch',
          vi.fn(() => Promise.resolve(new Response(null, { status: 500 }))),
        )
        render(<SecurityDetails env={env} auth={{ accessToken: 'access-token' }} />)
        return { user: userEvent.setup() }
      },
      exercise: async ({ user }) => user.click(screen.getByRole('button', { name: 'Security' })),
      verify: async () => {
        const alert = await screen.findByRole('alert')
        const dialog = screen.getByRole('dialog')
        expect(alert.textContent).toContain('Security details are unavailable.')
        expect(dialog.textContent).not.toContain('groups')
      },
    }),
  )

  test(
    'lists the module origin even without extra connections when access details fail',
    mint({
      setup: () => {
        clientTestFixture()
        vi.stubGlobal(
          'fetch',
          vi.fn(async () => new Response(null, { status: 500 })),
        )
        const origin = 'https://widgets.example.org'
        const widget = {
          url: `${origin}/module.mjs`,
          security_policy: {
            url: 'https://policy.example.org/widget.txt',
            integrity: `sha256-${'A'.repeat(43)}=`,
          },
          integrity: `sha256-${'A'.repeat(43)}=`,
          config: { secret: 'private-marker' },
        }
        render(
          <SecurityDetails
            env={{ ...env, prerelease: true }}
            auth={{}}
            board={{ panels: [{ id: 'build', label: 'Build', type: 'pipeline-status', widget }] }}
          />,
        )
        return { origin, user: userEvent.setup() }
      },
      exercise: ({ user }) => user.click(screen.getByRole('button', { name: 'Security' })),
      verify: async (_, { origin }) => {
        await screen.findByRole('alert')
        expect(
          screen.getByRole('list', { name: 'Allowed connections for Build' }).textContent,
        ).toBe(origin)
        expect(screen.getByRole('dialog').textContent).toContain(
          'No author policy has been verified',
        )
        expect(screen.getByRole('dialog').textContent).toContain('⚠ Widget access denied')
        expect(screen.getByRole('dialog').textContent).not.toContain('private-marker')
      },
    }),
  )
  test(
    'forwards a denied security response to the authentication handler',
    mint({
      setup: () => {
        clientTestFixture()
        const denied = vi.fn()
        vi.stubGlobal(
          'fetch',
          vi.fn(() => Promise.resolve(new Response(null, { status: 403 }))),
        )
        render(
          <SecurityDetails
            env={env}
            auth={{ accessToken: 'access-token', onAuthenticationFailure: denied }}
          />,
        )
        return { denied, user: userEvent.setup() }
      },
      exercise: async ({ user }) => user.click(screen.getByRole('button', { name: 'Security' })),
      verify: async (_output, { denied }) => {
        await waitFor(() => expect(denied).toHaveBeenCalledWith(403))
        expect(screen.getByRole('dialog').textContent).not.toContain('groups')
      },
    }),
  )
})

test(
  'check progress discloses just the two counts and their publisher',
  mint({
    setup: () => {
      const panel = parse(
        readFileSync(resolve(import.meta.dirname, '../../../boards/check-progress.yaml'), 'utf8'),
      ).boards.builds.panels[0]
      return { ...panel, readingBinding: 'approved' }
    },
    exercise: (panel) =>
      render(
        <WidgetPermissions
          prerelease
          board={{ panels: [panel] }}
          readingAllowed={() => true}
          widgetEvidence={new Map([[panel, { state: 'ready', policy: 'No storage' }]])}
        />,
      ),
    verify: () => {
      const entry = screen.getByRole('region', { name: 'Checkout · Check progress' })
      expect(entry.textContent).toContain(
        'Code from https://widgets.example.org can read only completed and total selected check counts.',
      )
      expect(entry.textContent).toContain(
        'No check names, results, summaries or contributor details are supplied.',
      )
      expect(entry.textContent).toContain('No storage')
    },
  }),
)

test(
  'Security separates the fields shared with a service from those shown to a reading module',
  mint({
    setup: () => {
      const lookup = crewArtwork()
      lookup.detail_widget.transfer = ['headSha', 'author']
      const request = lookup.detail_widget.request
      const { resource, endpoint, manifest } = request
      const images = { origins: ['https://portraits.example.org'], reason: 'Show portraits' }
      request.manifest = JSON.stringify({ ...JSON.parse(manifest), images })
      request.integrity = `sha256-${createHash('sha256').update(request.manifest).digest('base64')}`
      const reading = {
        ...lookup,
        id: 'credits',
        detail_widget: { reading: ['coAuthors'], module: JSON.parse(manifest).widget },
      }
      const grant = {
        panel: lookup.id,
        integrity: request.integrity,
        resource,
        endpoint,
        transfer: approval,
        imageOrigins: images.origins,
      }
      return { board: { panels: [lookup, reading], watchGroups: { [lookup.id]: 'group' } }, grant }
    },
    exercise: ({ board, grant }) =>
      render(
        <WidgetPermissions
          prerelease
          board={board}
          readingAllowed={() => true}
          widgetRequests={[grant]}
          widgetEvidence={undefined}
        />,
      ),
    verify: (_, { grant }) => {
      const lookup = screen.getByRole('region', { name: /Build transfer/ }).textContent
      expect(lookup).toContain('the full head commit SHA and the author name')
      expect(lookup).toContain('Image URLs can send the full head commit SHA and the author name')
      expect(lookup).toContain('New frame images: https://portraits.example.org')
      expect(lookup).toContain('the entire private response')
      expect(lookup).toContain('Shared polling approved when this board loaded')
      expect(lookup).toContain(grant.endpoint)
      expect(lookup).not.toContain('co-author names')
      const reading = screen.getByRole('region', { name: /Head commit fields/ }).textContent
      expect(reading).toContain('only co-author names')
      expect(reading).not.toContain('Shared polling')
      expect(reading).not.toContain('SHA')
      expect(reading).not.toContain(grant.endpoint)
    },
  }),
)

for (const [kind, transfer, verdict] of [
  ['matching transfer', approval, 'Access approved.'],
  ['different transfer', `sha256-${'C'.repeat(43)}=`, 'Access denied.'],
  ['independent request', undefined, 'Access denied.'],
] as const)
  test(
    `contributor artwork permissions with ${kind} approval`,
    mint({
      setup: () => {
        const build = crewArtwork()
        const { integrity, resource, endpoint } = build.detail_widget.request
        const grant = { panel: build.id, integrity, resource, endpoint }
        return { build, grant: { ...grant, ...(transfer && { transfer }) } }
      },
      exercise: ({ build, grant }) =>
        render(
          <WidgetPermissions
            prerelease
            board={{ panels: [build] }}
            widgetRequests={[grant]}
            widgetEvidence={undefined}
          />,
        ),
      verify: (_, { grant }) => {
        const entry = screen.getByRole('region').textContent
        expect(entry).toContain(verdict)
        expect(entry).toContain('head commit author and co-author names')
        expect(entry).toContain(grant.endpoint)
        expect(entry).not.toContain('No build reading')
      },
    }),
  )
