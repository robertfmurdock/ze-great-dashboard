import { mint } from '@continuous-excellence/testmints-js/vitest'
import { durationSchema } from '@ze-great-dashboard/shared/browser'
import { afterEach, expect, test, vi } from 'vitest'
import { widgetReads } from '../src/widget-reads.ts'
import { env } from './client-test-fixture.tsx'

const marker = `sha256-${'A'.repeat(43)}=`
const binding = {
  endpoint: 'https://api.example.org/feed',
  integrity: marker,
  resource: 'checkout',
  manifest: '',
}
const panel = { id: 'feed', type: 'widget-request' }
const board = { panels: [], watchGroups: { feed: marker, build: marker } }
const reading = (result: string, watch = marker) =>
  Response.json({ state: 'received', result, watch })
function pendingResponse() {
  let resolve: (value: Response) => void = () => {}
  const promise = new Promise<Response>((done) => {
    resolve = done
  })
  return { resolve, promise }
}
function fixture(refresh = '1m', viewer = 'first') {
  vi.useFakeTimers()
  const fetcher = vi.fn<typeof fetch>(async () => reading('current'))
  vi.stubGlobal('fetch', fetcher)
  const reads = widgetReads({ ...board, refresh: durationSchema.parse(refresh) }, env, {
    accessToken: viewer,
  })
  const watch = reads(panel, binding)
  if (!watch) throw Error('Missing approved watch')
  return { fetcher, watch, reads }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

for (const [duration, delay] of [
  ['1ms', 3000],
  ['900000h', 2147483647],
] as const)
  test(
    `bounds a ${duration} refresh without spinning or overflowing`,
    mint({
      setup: async () => {
        const { watch, fetcher } = fixture(duration)
        const stop = watch('{}', vi.fn())
        await vi.advanceTimersByTimeAsync(delay - 1)
        return { fetcher, stop, before: fetcher.mock.calls.length }
      },
      exercise: async ({ stop }) => {
        await vi.advanceTimersByTimeAsync(1)
        stop()
        await vi.advanceTimersByTimeAsync(delay)
      },
      verify: (_, { fetcher, before }) => {
        expect(before).toBe(1)
        expect(fetcher).toHaveBeenCalledTimes(2)
      },
    }),
  )

test(
  'a replacement viewer and a reopened board start separate exchanges even while the old one is pending',
  mint({
    setup: () => {
      const { watch, fetcher } = fixture()
      const pending = pendingResponse()
      const former = vi.fn()
      fetcher.mockReturnValueOnce(pending.promise)
      const stop = watch('{}', former)
      return { pending, former, fetcher, stop }
    },
    exercise: async ({ pending, stop }) => {
      const received = vi.fn()
      for (const accessToken of ['second', 'first']) {
        const watch = widgetReads(board, env, { accessToken })(panel, binding)
        watch?.('{}', received)
      }
      stop()
      pending.resolve(reading('former'))
      await vi.advanceTimersByTimeAsync(0)
      return received
    },
    verify: (received, { fetcher, former }) => {
      expect(
        fetcher.mock.calls.map(([, init]) => new Headers(init?.headers).get('authorization')),
      ).toEqual(['Bearer first', 'Bearer second', 'Bearer first'])
      expect(fetcher.mock.calls[0]?.[1]?.signal?.aborted).toBe(true)
      expect(former).not.toHaveBeenCalled()
      expect(received.mock.calls).toEqual([
        [{ state: 'received', result: 'current' }],
        [{ state: 'received', result: 'current' }],
      ])
    },
  }),
)

test(
  'changing one byte while pending starts a second exchange and removal of the first leader preserves its follower',
  mint({
    setup: () => {
      const { watch, fetcher, reads } = fixture()
      const transfer = `sha256-${'B'.repeat(43)}=`
      const other = reads({ id: 'build', type: 'pipeline-status' }, binding, transfer)
      if (!other) throw Error('Missing approved build')
      const pending = pendingResponse()
      fetcher.mockReturnValueOnce(pending.promise)
      const leader = vi.fn(),
        follower = vi.fn()
      const stop = watch('{}', leader)
      other('{}', follower)
      return { stop, leader, follower, fetcher, pending, watch, transfer }
    },
    exercise: async ({ stop, watch, pending }) => {
      stop()
      const changed = vi.fn()
      watch('{ }', changed)
      await vi.advanceTimersByTimeAsync(0)
      const first = changed.mock.calls.slice()
      pending.resolve(reading('original'))
      await vi.advanceTimersByTimeAsync(60000)
      return first
    },
    verify: (first, { fetcher, leader, follower, transfer }) => {
      expect(first).toEqual([[{ state: 'received', result: 'current' }]])
      expect(leader).not.toHaveBeenCalled()
      expect(follower.mock.calls).toEqual([
        [{ state: 'received', result: 'original' }],
        [{ state: 'received', result: 'current' }],
      ])
      expect(JSON.parse(String(fetcher.mock.calls.at(-1)?.[1]?.body))).toMatchObject({
        transfer,
        watch: marker,
      })
      expect(
        fetcher.mock.calls.map(([path, init]) => [path, JSON.parse(String(init?.body)).body]),
      ).toEqual([
        ['/api/widget/ze-great-team/feed', '{}'],
        ['/api/widget/ze-great-team/feed', '{ }'],
        ['/api/widget/ze-great-team/feed', '{ }'],
        ['/api/widget/ze-great-team/build', '{}'],
      ])
    },
  }),
)

test(
  'a stale marker cannot deliver a successful reply or trigger a one-off fallback',
  mint({
    setup: () => {
      const { fetcher, watch } = fixture()
      fetcher.mockResolvedValueOnce(reading('private', 'old'))
      return { fetcher, watch }
    },
    exercise: async ({ watch }) => {
      const receive = vi.fn()
      watch('{}', receive)
      await vi.advanceTimersByTimeAsync(0)
      return receive
    },
    verify: (receive, { fetcher }) => {
      expect(receive.mock.calls).toEqual([[{ state: 'error' }]])
      expect(fetcher).toHaveBeenCalledTimes(1)
    },
  }),
)
