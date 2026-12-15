import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, test } from '@playwright/test'
import { publicFailureEvidence, stubDashboard } from './client-support'

test.use(publicFailureEvidence)

test('opens check activity and source details on a pipeline panel', ({ page }) =>
  mint({
    setup: async () => {
      const check = {
        id: '1',
        name: 'Analysis',
        commit: 'a'.repeat(40),
        status: 'in_progress',
        conclusion: null,
        provider: { id: '2', slug: 'example', name: 'Example' },
        title: 'Scanning files',
        summary: 'Examining the project',
        startedAt: '2026-12-11T12:00:00.000Z',
        completedAt: null,
        detailsLink: 'https://example.com/check/1',
      }
      await stubDashboard(page, {
        panels: [
          {
            id: 'build',
            type: 'pipeline-status',
            running_animation: 'off',
            position: { x: 0, y: 0, w: 12, h: 8 },
          },
        ],
      })
      await page.route('**/api/panel/ze-great-team/build', (route) =>
        route.fulfill({
          json: {
            panelId: 'build',
            state: 'ok',
            observedAt: '2026-12-11T12:00:00.000Z',
            link: null,
            signal: {
              type: 'pipeline-status',
              status: 'running',
              rawStatus: 'in_progress',
              name: 'Build',
              githubChecks: {
                state: 'ok',
                observedAt: '2026-12-11T12:00:00.000Z',
                commit: check.commit,
                checks: [check],
                missingNames: [],
                moreRunsReported: false,
                ambiguousWorkflowRuns: false,
              },
            },
          },
        }),
      )
      await page.goto('/')
      return { check }
    },
    exercise: async () => page.getByText('Check summary').click(),
    verify: async (_, { check }) => {
      await expect(page.getByText(check.title)).toBeVisible()
      await expect(page.getByText(check.summary)).toBeVisible()
      await expect(page.getByRole('link', { name: `View ${check.name} details` })).toHaveAttribute(
        'href',
        check.detailsLink,
      )
    },
  }))
