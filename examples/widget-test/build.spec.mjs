import { mint } from '@continuous-excellence/testmints-js/playwright'
import { showBuildWidget } from '@continuous-excellence/ze-great-dashboard-tools'
import { test as base, expect } from '@playwright/test'

const test = base.extend({ showBuildWidget })

test('a commit lookup falls back to verified names when the service fails', ({ showBuildWidget }) =>
  mint({
    setup: async () => {
      const first = 'a'.repeat(40)
      const next = 'b'.repeat(40)
      const { frame, panel, update } = await showBuildWidget({
        widget: './commit.mjs',
        transfer: ['author', 'coAuthors', 'headSha'],
        shareReads: true,
        resource: 'night',
        build: { headSha: first, contributors: { author: 'Lee', coAuthors: ['Pat'] } },
        respond: (body) => {
          const { roster, commit } = JSON.parse(body)
          if (roster === 'night') return { members: ['Pat', 'Dana'] }
          return commit === first ? { label: 'Reviewed' } : Response.error()
        },
      })
      const output = frame.getByRole('status')
      await frame.getByText('Reviewed').waitFor()
      return { output, panel, frame, update, next }
    },
    exercise: ({ update, next }) => update({ headSha: next }),
    verify: async (_, { output, panel, frame }) => {
      await expect(frame.getByText('On team · Pat, Dana')).toBeVisible()
      await expect(panel.getByText(/Request failed/)).toBeVisible()
      await expect(output).toHaveText('Lee, Pat')
    },
  }))

test('the artwork service sees names for the new run', ({ showBuildWidget }) =>
  mint({
    setup: async () => {
      const requests = []
      const { frame, update } = await showBuildWidget({
        widget: './crew-art.mjs',
        transfer: 'contributors-v1',
        resource: 'night',
        build: { contributors: { author: 'Alex' } },
        respond: (body) => {
          const artwork = JSON.parse(body)
          requests.push(artwork)
          return { badges: artwork.names.map((name) => (name === 'Pat' ? '🌙' : '⭐')) }
        },
      })
      await expect(frame.getByRole('listitem')).toContainText('⭐')
      return { frame, update, requests }
    },
    exercise: ({ update }) => update({ contributors: { author: 'Pat' } }),
    verify: async (_, { frame, requests }) => {
      await expect(frame.getByRole('listitem').filter({ hasText: 'Pat' })).toContainText('🌙')
      expect(requests).toEqual([
        { theme: 'night', names: ['Alex'] },
        { theme: 'night', names: ['Pat'] },
      ])
    },
  }))

test('the service works even when the build source is down', ({ showBuildWidget }) =>
  mint({
    setup: () => ({
      widget: './queue.mjs',
      build: { status: 'unavailable' },
      respond: () => ({ count: 42 }),
    }),
    exercise: (options) => showBuildWidget(options),
    verify: async ({ frame, panel }) => {
      await expect(panel).toHaveAttribute('data-error', 'true')
      await expect(frame.getByText('42 open')).toBeInViewport({ ratio: 1 })
    },
  }))

test('a failed check counts as finished when the last check completes', ({ showBuildWidget }) =>
  mint({
    setup: async () => {
      const checks = { Build: 'failure', Tests: 'success', Analysis: 'running' }
      const { panel, frame, update } = await showBuildWidget({
        widget: './check-progress.mjs',
        reading: 'check-progress',
        build: { checks },
      })
      await frame.getByText('2 of 3 checks finished').waitFor()
      return { panel, frame, update, checks }
    },
    exercise: ({ update, checks }) => update({ checks: { ...checks, Analysis: 'success' } }),
    verify: async (_, { panel, frame }) => {
      await expect(frame.getByText('3 of 3 checks finished')).toBeInViewport({ ratio: 1 })
      await expect(panel.getByText('Build · failure')).toBeInViewport({ ratio: 1 })
    },
  }))

test('the crew changes with the commit', ({ showBuildWidget }) =>
  mint({
    setup: async () => {
      const { frame, update } = await showBuildWidget({
        widget: './contributors.mjs',
        reading: 'contributors',
        build: { contributors: { author: 'Lee' } },
      })
      await frame.getByRole('img', { name: 'Author Lee' }).waitFor()
      return { frame, update }
    },
    exercise: ({ update }) => update({ contributors: { author: 'Pat', coAuthors: ['Sam'] } }),
    verify: async (_, { frame }) => {
      await expect(frame.getByRole('img', { name: 'Author Pat' })).toBeInViewport({ ratio: 1 })
      await expect(frame.getByRole('img', { name: 'Co-author Sam' })).toBeInViewport({ ratio: 1 })
    },
  }))
