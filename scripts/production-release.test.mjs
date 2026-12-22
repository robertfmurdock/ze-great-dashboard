import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { viewerApproval } from '@ze-great-dashboard/shared'
import { describe, test } from 'vitest'
import { widgetAuthorizer } from '../packages/server/src/allowlist.ts'
import { productionFixture } from './production-fixture.mjs'

async function deployed({ scope }, { auth, kind } = {}) {
  const directory = await scope.using(
    'deployment',
    () => mkdtemp(join(tmpdir(), 'release-')),
    (path) => rm(path, { recursive: true, force: true }),
  )
  const fixture = productionFixture(directory, kind)
  Object.assign(fixture.policy, { auth, approval: viewerApproval(auth).approval })
  fixture.publish(1)
  const first = await fixture.job.trigger()
  return { ...fixture, first, directory }
}

function authorize(record, integrity) {
  const auth = widgetAuthorizer(record.board, {
    grants: record.WIDGET_GRANTS,
    bearers: '{"feed":"fixture"}',
  })
  return auth.authorize('requests', 'checkout', {
    endpoint: 'https://api.example.org/graphql',
    resource: 'checkout',
    integrity,
    body: '{}',
  })
}

async function rejected(action) {
  try {
    await action()
  } catch (error) {
    return error
  }
  assert.fail('Unexpected deployment')
}

describe('administrator-approved pages', () => {
  async function nextPage(context) {
    const fixture = await deployed(context, { kind: 'page' })
    fixture.publish(2)
    return fixture
  }

  test(
    'the exact page grant authorizes only the promoted release',
    mint({
      setup: nextPage,
      exercise: ({ job }) => job.trigger(),
      verify: async (record, { read, first }) => {
        assert.deepEqual(await read(), record)
        assert.equal(authorize(record, record.integrity).token, 'fixture')
        assert.equal(authorize(record, first.integrity), undefined)
      },
    }),
  )

  for (const [name, change, reason] of [
    [
      'module approval alone',
      ({ policy }) => {
        delete policy.trustedPageOrigin
      },
      /Unapproved widget mode/,
    ],
    ['module under page approval', (f) => f.publishModule(2), /Unapproved widget mode/],
    [
      'missing origin value',
      ({ policy }) => {
        policy.trustedPageOrigin = null
      },
      /approved page origin/,
    ],
    [
      'another approved origin',
      ({ policy }) => {
        policy.trustedPageOrigin = 'https://other.example.org'
      },
      /approved page origin/,
    ],
    [
      'API on the page origin',
      ({ policy }) => {
        policy.endpoint = `${policy.origin}/graphql`
      },
      /separate from the API/,
    ],
    [
      'disabled preview',
      ({ policy }) => {
        policy.ENABLE_PRERELEASE_FEATURES = 'false'
      },
      /disabled/,
    ],
    [
      'another HTML origin',
      (f) =>
        f.publish(2, (p) => {
          const other = 'https://other.example.org/incidents/2/index.html'
          f.files.set(other, f.files.get(p.widget.url))
          p.widget.url = other
        }),
      /Outside/,
    ],
    [
      'non-HTML entry',
      (f) =>
        f.publish(2, (p, put) => {
          Object.assign(p.widget, put('entry.mjs', f.files.get(p.widget.url)))
        }),
      /Outside/,
    ],
    [
      'non-text policy',
      (f) =>
        f.publish(2, (p, put) => {
          p.widget.security_policy = put('policy.js', f.files.get(p.widget.security_policy.url))
        }),
      /Outside/,
    ],
    [
      'changed disclosure',
      (f) =>
        f.publish(2, (p) => {
          p.disclosure = 'summary'
        }),
      /Unapproved/,
    ],
    [
      'unreviewed policy',
      (f) =>
        f.publish(2, (p, put) => {
          p.widget.security_policy = put('policy.txt', 'Changed sharing')
        }),
      /Unapproved/,
    ],
    [
      'modified HTML',
      (f) => f.files.set(`${f.policy.origin}/incidents/2/index.html`, 'changed'),
      /Artifact mismatch/,
    ],
    [
      'modified policy',
      (f) => f.files.set(`${f.policy.origin}/incidents/2/policy.txt`, 'changed'),
      /Artifact mismatch/,
    ],
  ]) {
    test(
      `keeps the active page with ${name}`,
      mint({
        setup: async (context) => {
          const f = await nextPage(context)
          change(f)
          return f
        },
        exercise: ({ job }) => rejected(job.trigger),
        verify: async (error, { read, first }) => {
          assert.match(error.message, reason)
          assert.deepEqual(await read(), first)
        },
      }),
    )
  }
  for (const [name, change, reason] of [
    ['revoked release', (policy) => policy.revoked.push(1), /Ineligible/],
    [
      'different resource',
      (policy) => {
        policy.resource = 'orders'
      },
      /Rollback/,
    ],
    [
      'withdrawn page approval',
      (policy) => {
        delete policy.trustedPageOrigin
      },
      /Unapproved widget mode/,
    ],
  ]) {
    test(
      `refuses page rollback with ${name}`,
      mint({
        setup: async (context) => {
          const f = await nextPage(context)
          const active = await f.job.trigger()
          change(f.policy)
          return { job: f.job, read: f.read, active }
        },
        exercise: ({ job }) => rejected(() => job.rollback(1)),
        verify: async (error, { read, active }) => {
          assert.match(error.message, reason)
          assert.deepEqual(await read(), active)
        },
      }),
    )
  }
})

describe('protected production job', () => {
  test(
    'ignores a trigger-supplied release and retires the old grant',
    mint({
      setup: async (context) => {
        const fixture = await deployed(context)
        fixture.publish(2)
        return fixture
      },
      exercise: ({ job, first }) => job.trigger(first),
      verify: async (record, { first, read, resolutions }) => {
        assert.equal(resolutions(), 2)
        assert.equal(record.version, 2)
        assert.deepEqual(await read(), record)
        assert.equal(authorize(first, record.integrity), undefined)
        assert.equal(authorize(record, first.integrity), undefined)
        assert.equal(authorize(record, record.integrity).token, 'fixture')
      },
    }),
  )
  for (const [name, change, reason] of [
    [
      'preview disabled',
      (f) => {
        f.policy.ENABLE_PRERELEASE_FEATURES = 'false'
      },
      /disabled/,
    ],
    [
      'opt-in withdrawn',
      (f) => {
        delete f.policy.trustFutureReleases
      },
      /disabled/,
    ],
    ['revoked version', (f) => f.policy.revoked.push(2), /Ineligible/],
    [
      'malformed viewer settings with public approval',
      (f) => {
        f.policy.auth = false
      },
      /auth/,
    ],
    [
      'viewer mismatch',
      (f) => {
        f.policy.approval = 'private'
      },
      /Viewer/,
    ],
    [
      'corrupt import',
      (f) => f.files.set(`${f.policy.origin}/incidents/2/error.mjs`, 'changed'),
      /Artifact mismatch/,
    ],
    [
      'corrupt manifest',
      (f) => f.files.set(`${f.policy.origin}/incidents/2/manifest.json`, 'changed'),
      /Manifest mismatch/,
    ],
    ['interrupted write', (f) => mkdir(join(f.directory, 'release-2.json')), /EISDIR/],
    [
      'publisher substitution',
      (f) =>
        f.publish(2, (p) => {
          p.widget.url = 'https://other.example.org/incidents/2/entry.mjs'
        }),
      /Outside/,
    ],
    [
      'other widget',
      (f) =>
        f.publish(2, (p) => {
          p.widget.url = `${f.policy.origin}/other/2/entry.mjs`
        }),
      /Outside/,
    ],
    [
      'old import',
      (f) =>
        f.publish(2, (p) => {
          p.widget.imports[0].url = `${f.policy.origin}/incidents/1/error.mjs`
        }),
      /Outside/,
    ],
    [
      'policy change',
      (f) =>
        f.publish(2, (p) => {
          p.widget.security_policy.integrity = p.widget.integrity
        }),
      /Unapproved/,
    ],
    [
      'image access',
      (f) =>
        f.publish(2, (p) => {
          p.images = { origins: [f.policy.origin], reason: 'avatars' }
        }),
      /Unapproved/,
    ],
    [
      'disclosure change',
      (f) =>
        f.publish(2, (p) => {
          p.disclosure = 'summary'
        }),
      /Unapproved/,
    ],
  ]) {
    test(
      `keeps the working pair on ${name}`,
      mint({
        setup: async (context) => {
          const f = await deployed(context)
          f.publish(2)
          await change(f)
          return f
        },
        exercise: ({ job }) => rejected(job.trigger),
        verify: async (error, { read, first }) => {
          assert.match(error.message, reason)
          const active = await read()
          assert.deepEqual(active, first)
          assert.equal(authorize(active, first.integrity).token, 'fixture')
        },
      }),
    )
  }
  test(
    'refuses to restore an earlier approved viewer list',
    mint({
      setup: async (context) => {
        const auth = {
          issuer: 'https://login.example.org',
          client_id: 'dashboard',
          audience: 'proxy',
          authorization: { mode: 'subjects', subjects: ['operator'] },
        }
        const f = await deployed(context, { auth })
        f.policy.auth = {
          ...auth,
          authorization: { mode: 'subjects', subjects: ['replacement'] },
        }
        f.policy.approval = viewerApproval(f.policy.auth).approval
        f.publish(2)
        const active = await f.job.trigger()
        return { ...f, active }
      },
      exercise: ({ job }) => rejected(() => job.rollback(1)),
      verify: async (error, { read, active, policy }) => {
        assert.match(error.message, /Rollback/)
        const current = await read()
        assert.deepEqual(current, active)
        assert.deepEqual(current.board.auth, policy.auth)
        assert.equal(current.APPROVED_VIEWER_POLICY, policy.approval)
      },
    }),
  )

  for (const [field, value] of Object.entries({
    endpoint: 'https://api.example.org/other',
    resource: 'orders',
    credential: 'alternate',
  })) {
    test(
      `refuses rollback across a change of ${field}`,
      mint({
        setup: async (context) => {
          const f = await deployed(context)
          f.publish(2)
          const active = await f.job.trigger()
          f.policy[field] = value
          return { ...f, active }
        },
        exercise: ({ job }) => rejected(() => job.rollback(1)),
        verify: async (error, { read, active }) => {
          assert.match(error.message, /Rollback/)
          assert.deepEqual(await read(), active)
        },
      }),
    )
  }
})

describe('retained production records', () => {
  test(
    'rolls back from archived pins without resolving production again',
    mint({
      setup: async (context) => {
        const fixture = await deployed(context)
        fixture.publish(2)
        await fixture.job.trigger()
        return fixture
      },
      exercise: ({ job }) => job.rollback(1),
      verify: async (record, { first, read, resolutions }) => {
        assert.deepEqual(record, first)
        assert.deepEqual(await read(), first)
        assert.equal(resolutions(), 2)
      },
    }),
  )

  test(
    'refuses a revoked rollback even when its files are intact',
    mint({
      setup: async (context) => {
        const f = await deployed(context)
        f.publish(2)
        const current = await f.job.trigger()
        f.policy.revoked.push(1)
        return { f, current }
      },
      exercise: ({ f }) => rejected(() => f.job.rollback(1)),
      verify: async (error, { f, current }) => {
        assert.match(error.message, /Ineligible/)
        assert.deepEqual(await f.read(), current)
      },
    }),
  )
  test(
    'rejects reuse of an immutable version',
    mint({
      setup: async (context) => {
        const f = await deployed(context)
        f.publish(1, (p) => {
          p.widget.imports[0].name = 'changed'
        })
        return f
      },
      exercise: ({ job }) => rejected(job.trigger),
      verify: async (error, { read, first }) => {
        assert.match(error.message, /Immutable release/)
        assert.deepEqual(await read(), first)
      },
    }),
  )
})
