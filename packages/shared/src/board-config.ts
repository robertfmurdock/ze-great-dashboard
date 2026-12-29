import { z } from 'zod'
import {
  type DashboardMode,
  dashboardMode,
  prereleaseMode,
  supportedMode,
} from './dashboard-mode.ts'
import { durationSchema } from './duration.ts'
import { type RunningAnimation, visibleRunningAnimations } from './running-animations.ts'
import { widgetIntegritySchema } from './widget-integrity.ts'
import {
  displaySchema,
  readWidgetManifest,
  widgetBindingSchema,
  widgetSchema,
} from './widget-manifest.ts'
import {
  buildReadingSchema,
  buildTransferSchema,
  includesContributorNames,
} from './widget-reading.ts'

/**
 * The board config schema.
 *
 * This is deliberately the *only* definition of this shape in the project. The proxy derives
 * its permitted-call allowlist from this config and the client renders from it, so the two
 * agreeing is security-relevant rather than merely convenient — see "The proxy exposes named
 * operations, not arbitrary URLs" in the design doc.
 *
 * Signal-specific panel fields are intentionally loose at this stage. `id` and `type` are the
 * only universally required fields; Stage 2 tightens each signal type into its own variant as
 * the adapters that consume those fields arrive. Tightening later is safe; guessing the shape
 * now and building the allowlist on the guess is not.
 */

export const positionSchema = z.union([
  z.object({
    x: z.number().int().min(0),
    y: z.number().int().min(0),
    w: z.number().int().min(1).max(12),
    h: z.number().int().min(1),
  }),
  z.object({ x: z.literal(0), y: z.literal(0), w: z.literal(0), h: z.literal(0) }),
])

export type Position = z.infer<typeof positionSchema>

export const panelDensities = ['auto', 'comfortable', 'compact'] as const
export const panelDensitySchema = z.enum(panelDensities)
export type PanelDensity = z.infer<typeof panelDensitySchema>

/** GitHub Actions triggers that can be explicitly accepted as pull-request build evidence. */
export const githubActionsBuildEvents = [
  'push',
  'pull_request',
  'pull_request_target',
  'pull_request_review',
  'pull_request_review_comment',
  'workflow_dispatch',
  'workflow_run',
  'merge_group',
] as const
export const githubActionsBuildEventSchema = z.enum(githubActionsBuildEvents)
export const githubActionsBuildEventsSchema = z
  .array(githubActionsBuildEventSchema)
  .min(1)
  .superRefine((events, ctx) => {
    events.forEach((event, index) => {
      if (events.indexOf(event) !== index)
        ctx.addIssue({
          code: 'custom',
          path: [index],
          message: `duplicate build event "${event}"`,
          params: { constraint: 'Use each build event at most once.' },
        })
    })
  })
export type GithubActionsBuildEvent = z.infer<typeof githubActionsBuildEventSchema>

const branchPrefixesSchema = z.array(z.string().min(1)).min(1)

/** A job that produces automated changes; its prefixes select only that job's own runs. */
export const updateWorkflowSchema = z.object({
  workflow: z.string().min(1),
  branch_prefixes: branchPrefixesSchema,
})

/**
 * Candidate discovery for changes. Security-relevant: these prefixes are also the only branches
 * the proxy will read builds for on the browser's behalf (see `permitsPullRequestBuildBranch`).
 */
export const pullRequestCandidatesSchema = z.object({ branch_prefixes: branchPrefixesSchema })

/** The complete configuration contract consumed by the GitHub Actions pull-request-health adapter. */
export const pullRequestHealthPanelSchema = z
  .object({
    id: z.string().min(1),
    type: z.literal('pull-request-health'),
    source: z.string().min(1),
    base_branch: z.string().min(1),
    update_workflows: z.array(updateWorkflowSchema).min(1),
    pull_requests: pullRequestCandidatesSchema,
    build_workflow: z.string().min(1),
    build_events: githubActionsBuildEventsSchema.optional(),
  })
  .superRefine((panel, ctx) => {
    const pullRequestPrefixes = panel.pull_requests.branch_prefixes
    panel.update_workflows.forEach(({ branch_prefixes }, workflowIndex) => {
      branch_prefixes.forEach((prefix, prefixIndex) => {
        // A pull request's build is evidence only while it is open. An update-workflow observation
        // of the same branches would keep reporting builds of merged or closed pull requests.
        if (pullRequestPrefixes.some((pr) => prefix.startsWith(pr) || pr.startsWith(prefix)))
          ctx.addIssue({
            code: 'custom',
            path: ['update_workflows', workflowIndex, 'branch_prefixes', prefixIndex],
            message:
              'update workflow branch prefix overlaps pull_requests.branch_prefixes; remove it, since open pull-request builds are already observed',
            params: {
              constraint:
                'Remove this prefix: builds on pull-request branches are observed only while the pull request is open.',
            },
          })
      })
    })
  })
export type PullRequestHealthPanel = z.infer<typeof pullRequestHealthPanelSchema>

/** Board-wide presentation selected when an important panel needs attention. */
export const attentionTreatments = ['beacon', 'alarm', 'steady'] as const
export const attentionTreatmentSchema = z.enum(attentionTreatments)
export type AttentionTreatment = z.infer<typeof attentionTreatmentSchema>

const httpValueJsonPathSchema = z
  .string()
  .regex(/^\$(?:\.[A-Za-z_][A-Za-z0-9_]*|\[\d+\])*$/, 'must be a simple JSON path')

/** A bounded GitHub Actions workflow-artifact contract for test-count panels. */
export const testResultsArtifactSchema = z.object({
  artifact: z.string().min(1).max(128),
  entry: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]*\.json$/, 'must be a root-level JSON file'),
})
export type TestResultsArtifact = z.infer<typeof testResultsArtifactSchema>

/** The complete configuration contract consumed by the GitHub Actions test-count adapter. */
export const testCountPanelSchema = z.object({
  id: z.string().min(1),
  type: z.literal('test-count'),
  source: z.string().min(1),
  pipeline: z.string().min(1),
  test_results: testResultsArtifactSchema,
})
export type TestCountPanel = z.infer<typeof testCountPanelSchema>

/** One independently observed reading in a compact HTTP value panel. */
export const httpValueFactSchema = z.object({
  /** Stable address below the panel; labels and ordering may change without repointing it. */
  id: z.string().min(1),
  label: z.string().min(1),
  /** Public destination; the proxy continues to read only `url`. */
  link: z.url().optional(),
  url: z.url(),
  json_path: httpValueJsonPathSchema.optional(),
})
export type HttpValueFact = z.infer<typeof httpValueFactSchema>

const httpValuePanelIdentitySchema = z.object({
  id: z.string().min(1),
  type: z.literal('http-value'),
})

/** The original one-endpoint HTTP value contract. */
export const httpValueScalarPanelSchema = httpValuePanelIdentitySchema.extend({
  url: z.url(),
  json_path: httpValueJsonPathSchema.optional(),
  link: z.url().optional(),
})
export type HttpValueScalarPanel = z.infer<typeof httpValueScalarPanelSchema>

/** A visual group whose facts remain independently fetched observations. */
export const httpValueGroupedPanelSchema = httpValuePanelIdentitySchema.extend({
  facts: z.array(httpValueFactSchema).min(1).max(4),
})
export type HttpValueGroupedPanel = z.infer<typeof httpValueGroupedPanelSchema>

export const runningAnimationSchema = z.enum([...visibleRunningAnimations, 'off'])
export { readWidgetManifest, widgetOriginSchema } from './widget-manifest.ts'
export type { RunningAnimation }
export { widgetIntegritySchema }

const displayDisabled = 'Remove the publisher-page panel or set ENABLE_PRERELEASE_FEATURES=true'

export const requestWidgetSchema = widgetBindingSchema.extend({
  manifest: z
    .string()
    .refine(
      (text) => Boolean(readWidgetManifest(text)),
      'Supply a valid JSON widget manifest of at most 64 KiB with at most 17 distinct script origins including the entry. For older packages, replace importModule with native import(), remove lazy and regenerate the manifest and grant.',
    ),
})

export const prereleaseFlag = z
  .enum(['true', 'false'], { error: 'Set ENABLE_PRERELEASE_FEATURES to true or false' })
  .optional()
  .transform((value) => value === 'true')
export const widgetDisabled =
  'Remove widget or set ENABLE_PRERELEASE_FEATURES=true to enable all prerelease features'
export const slotDisabled =
  'Remove contributors_widget or set ENABLE_PRERELEASE_FEATURES=true to enable all prerelease features'
// Loose panels would otherwise accept an unrecognized widget as an extra field.
export const requestDisabled =
  'Remove the widget-request panel or set ENABLE_PRERELEASE_FEATURES=true to enable all prerelease features'
const detailDisabled =
  'Remove detail_widget or set ENABLE_PRERELEASE_FEATURES=true to enable all prerelease features'
const detailModule = widgetSchema.omit({ config: true, connect: true })
const readingDetailSchema = z.strictObject({
  reading: buildReadingSchema,
  module: detailModule,
})
const detailWidgetSchema = z.union([
  readingDetailSchema,
  z.strictObject({
    label: z.string().trim().min(1),
    transfer: buildTransferSchema.optional(),
    request: requestWidgetSchema.refine(
      (binding) => readWidgetManifest(binding.manifest)?.widget.mode !== 'page',
      'Use a request module inside a build. Publisher pages need a separate panel.',
    ),
  }),
])
const widgetFields = {
  disabled: z.never({ error: widgetDisabled }),
  enabled: widgetSchema,
}
const checkNames = z.array(z.string().min(1)).min(1)

const githubChecksSchema = z
  .strictObject({
    names: checkNames,
    progress: checkNames.optional(),
    defer_missing: z
      .boolean()
      .optional()
      .describe('Wait until the workflow finishes to flag missing checks. Defaults to true.'),
  })
  .superRefine(({ names, progress }, ctx) => {
    progress?.forEach((name, index) => {
      if (!names.includes(name))
        ctx.addIssue({
          code: 'custom',
          path: ['progress', index],
          message: 'Choose an exact name from github_checks.names',
        })
    })
  })

const createPanelSchema = (mode: DashboardMode) =>
  z
    .looseObject({
      contributors: z.boolean().optional(),
      contributor_display: (mode.widgets === 'enabled'
        ? z.literal('status')
        : z.never({ error: 'Remove contributor_display or set ENABLE_PRERELEASE_FEATURES=true' })
      ).optional(),
      detail_placement: (mode.widgets === 'enabled'
        ? z.literal('beside-status')
        : z.never({ error: 'Remove detail_placement or set ENABLE_PRERELEASE_FEATURES=true' })
      ).optional(),
      page: (mode.widgets === 'enabled'
        ? displaySchema
        : z.never({ error: displayDisabled })
      ).optional(),
      request_widget: (mode.widgets === 'enabled'
        ? requestWidgetSchema
        : z.never({ error: requestDisabled })
      ).optional(),
      widget: widgetFields[mode.widgets].optional(),
      detail_widget: (mode.widgets === 'enabled'
        ? detailWidgetSchema
        : z.never({ error: detailDisabled })
      ).optional(),
      contributors_widget: (mode.widgets === 'enabled'
        ? detailModule
        : z.never({ error: slotDisabled })
      ).optional(),
      /** Presentation-only wall label. `id` remains the stable proxy and allowlist address. */
      label: z.string().min(1).optional(),
      id: z.string().min(1),
      type: z.string().min(1),
      source: z.string().min(1).optional(),
      pipeline: z.union([z.string(), z.number()]).optional(),
      /** Resolved public source branch, supplied by the board endpoint for client memory scoping. */
      branch: z.string().min(1).optional(),
      /** Content-density bias; position still controls the panel's explicit grid placement. */
      density: panelDensitySchema.optional(),
      /** Opt in to the board's presentation-only attention cue when this reading is unhealthy. */
      attention: z.literal(true).optional(),
      /** Advisory in v1 — a panel without a position renders in config order rather than not at all. */
      position: positionSchema.optional(),
      refresh: durationSchema.optional(),
      /** Active pipeline runs are checked more often than normal panels. */
      running_refresh: durationSchema.optional(),
      /** Polling cadence around the estimated completion boundary. */
      running_completion_refresh: durationSchema.optional(),
      /** Maximum length of the tighter completion polling burst. */
      running_completion_window: durationSchema.optional(),
      /** Optional active-run treatment. Omitted selects a visible treatment at random. */
      running_animation: runningAnimationSchema.optional(),
      /** Local animation-demo cycle duration; ignored by other panel types. */
      demo_run_duration: durationSchema.optional(),
      /** Local animation-demo focused-review duration; ignored by other panel types. */
      demo_review_duration: durationSchema.optional(),
      /** A deliberate override only. Adapters derive links; hand-written ones drift. */
      link: z.url().optional(),
      /** Source-agnostic endpoint used by the http-value signal. */
      url: z.url().optional(),
      /** Small, deliberate JSON path subset: $.version, $.deployment.version, or $.response.docs[0].latestVersion. */
      json_path: httpValueJsonPathSchema.optional(),
      /** Up to four independently fetched source-agnostic readings in one visual panel. */
      facts: httpValueGroupedPanelSchema.shape.facts.optional(),
      /** Optional GitHub Actions-only restriction on which workflow triggers count as build evidence. */
      build_events: githubActionsBuildEventsSchema.optional(),
      /** Pull-request-health: the branch the update pull requests target. */
      base_branch: z.string().min(1).optional(),
      /** Pull-request-health: the workflow whose runs are an open pull request's build evidence. */
      build_workflow: z.string().min(1).optional(),
      /** Pull-request-health: the jobs that produce automated changes. */
      update_workflows: z.array(updateWorkflowSchema).min(1).optional(),
      /** Pull-request-health: which open pull requests are changes, by head-branch prefix. */
      pull_requests: pullRequestCandidatesSchema.optional(),
      /** Workflow-run artifact carrying a test-count panel's summary. */
      test_results: testResultsArtifactSchema.optional(),
      /** Observe selected check names on the selected GitHub workflow commit. */
      github_checks: githubChecksSchema.optional(),
    })
    .superRefine((panel, ctx) => {
      const detail = panel.detail_widget
      if (panel.contributor_display && !panel.contributors) {
        const constraint = 'Remove contributor_display or enable contributors for board viewers.'
        ctx.addIssue({
          code: 'custom',
          path: ['contributor_display'],
          message: constraint,
          params: { constraint },
        })
      }
      if (panel.detail_placement && !detail && !panel.contributors_widget) {
        const constraint = 'Remove detail_placement or configure a build detail widget.'
        ctx.addIssue({
          code: 'custom',
          path: ['detail_placement'],
          message: constraint,
          params: { constraint },
        })
      }
      const selection = detail && ('reading' in detail ? detail.reading : detail.transfer)
      if (
        (Array.isArray(selection) || selection === 'contributors-v1') &&
        (typeof panel.pipeline !== 'string' || !panel.pipeline)
      ) {
        const constraint =
          'For a build transfer or selected fields set pipeline to the workflow filename or quoted workflow ID.'
        ctx.addIssue({
          code: 'custom',
          path: ['pipeline'],
          message: constraint,
          params: { constraint },
        })
      }
      if (
        detail &&
        (panel.type !== 'pipeline-status' ||
          panel.widget ||
          panel.contributors_widget ||
          (selection && includesContributorNames(selection) && !panel.contributors) ||
          (selection === 'check-progress' && !panel.github_checks))
      ) {
        const constraint =
          'Use one detail_widget on a built-in pipeline. Choose a labeled request module, enable contributors for names or select github_checks for check-progress.'
        ctx.addIssue({
          code: 'custom',
          path: ['detail_widget'],
          message: constraint,
          params: { constraint },
        })
      }
      if (
        (panel.type === 'publisher-page') !== Boolean(panel.page) ||
        (panel.page &&
          (panel.source !== undefined ||
            panel.widget ||
            panel.request_widget ||
            panel.contributors_widget))
      )
        ctx.addIssue({
          code: 'custom',
          path: ['page'],
          message:
            mode.widgets === 'enabled'
              ? 'Use page only with type publisher-page and without a source or other widget'
              : displayDisabled,
        })
      if (
        (panel.type === 'widget-request') !== Boolean(panel.request_widget) ||
        (panel.request_widget && (panel.source || panel.widget || panel.contributors_widget))
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['request_widget'],
          message:
            mode.widgets === 'enabled'
              ? 'Use request_widget only with type widget-request and without a source or other widget'
              : requestDisabled,
        })
      }
      if (
        panel.widget &&
        !(
          panel.type === 'pipeline-status' ||
          (panel.type === 'http-value' && panel.url && !panel.facts)
        )
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['widget'],
          message: 'Use a widget on pipeline-status or a scalar http-value with a URL',
        })
      }
      if ('display' in panel) {
        ctx.addIssue({
          code: 'custom',
          path: ['display'],
          message: 'display was removed; use density',
          params: { constraint: 'display was removed; use density' },
        })
      }
      if (panel.type === 'test-count') {
        if (!panel.source)
          ctx.addIssue({
            code: 'custom',
            path: ['source'],
            message: 'test-count requires a source',
          })
        if (typeof panel.pipeline !== 'string' || !panel.pipeline)
          ctx.addIssue({
            code: 'custom',
            path: ['pipeline'],
            message: 'test-count requires a workflow filename',
          })
        if (!panel.test_results)
          ctx.addIssue({
            code: 'custom',
            path: ['test_results'],
            message: 'test-count requires test_results artifact configuration',
          })
      } else if (panel.test_results && panel.type !== 'pipeline-status') {
        ctx.addIssue({
          code: 'custom',
          path: ['test_results'],
          message: 'test_results is only supported by test-count and pipeline-status panels',
        })
      }
      if (panel.type === 'pull-request-health') {
        if (!panel.pull_requests)
          // Boards written before candidate discovery was separated need a migration, not a type hint.
          ctx.addIssue({
            code: 'custom',
            path: ['pull_requests'],
            message:
              'pull-request-health requires pull_requests.branch_prefixes; move pull-request head-branch prefixes there from update_workflows',
            params: {
              constraint:
                'Name the update pull-request head branches in pull_requests.branch_prefixes; update_workflows prefixes select only update-job runs.',
            },
          })
        else
          for (const issue of pullRequestHealthPanelSchema.safeParse(panel).error?.issues ?? [])
            ctx.addIssue({ ...issue })
      }
      if (panel.type !== 'http-value') return
      if (panel.facts) {
        if (panel.url !== undefined)
          ctx.addIssue({
            code: 'custom',
            path: ['url'],
            message: 'use facts URLs for grouped panels',
            params: { constraint: 'use facts URLs for grouped panels' },
          })
        if (panel.json_path !== undefined)
          ctx.addIssue({
            code: 'custom',
            path: ['json_path'],
            message: 'use facts json_path values for grouped panels',
            params: { constraint: 'use facts json_path values for grouped panels' },
          })
        const seen = new Map<string, number>()
        panel.facts.forEach((fact, index) => {
          const first = seen.get(fact.id)
          if (first === undefined) seen.set(fact.id, index)
          else
            ctx.addIssue({
              code: 'custom',
              path: ['facts', index, 'id'],
              message: `duplicate fact id "${fact.id}" (already used by fact at index ${first})`,
              params: { constraint: 'Use a unique fact id within this panel.' },
            })
        })
      }
    })

export type Panel = z.infer<ReturnType<typeof createPanelSchema>>

// JSON Schema patterns have no case-insensitive flag.
const reservedNames = ['WIDGET_BEARERS', 'WIDGET_GRANTS', 'WIDGET_READING_GRANTS']
  .join('|')
  .replace(/[A-Z]/g, (letter) => `[${letter}${letter.toLowerCase()}]`)
export const sourceCredentialNameSchema = z
  .string()
  .min(1)
  .regex(
    new RegExp(`^(?!(?:${reservedNames})$)`),
    'WIDGET_BEARERS and WIDGET_GRANTS are reserved. WIDGET_READING_GRANTS is also reserved. Rename the source credential and update this reference.',
  )

export const githubAppSchema = z.object({
  app_id_env: sourceCredentialNameSchema,
  private_key_env: sourceCredentialNameSchema,
  installation_id_env: sourceCredentialNameSchema,
})

const sourceAuthenticationSchema = {
  /** Credentials are never in the config — only the name of the env var holding one. */
  token_env: z.string().min(1).optional(),
  github_app: githubAppSchema.optional(),
}

function exactlyOneGithubAuthenticationMode(
  source: { token_env?: string; github_app?: unknown },
  ctx: z.RefinementCtx,
) {
  if (source.token_env && source.github_app)
    ctx.addIssue({
      code: 'custom',
      message: 'configure token_env or github_app, not both',
      params: { constraint: 'configure token_env or github_app, not both' },
    })
}

export const githubActionsSourceSchema = z
  .looseObject({
    type: z.literal('github-actions'),
    repo: z.string().regex(/^[^/\s]+\/[^/\s]+$/, 'must be an owner/repository pair'),
    /** The branch whose workflow health the dashboard represents. */
    branch: z.string().min(1).optional(),
    ...sourceAuthenticationSchema,
  })
  .superRefine(exactlyOneGithubAuthenticationMode)

export type GithubActionsSource = z.infer<typeof githubActionsSourceSchema>

export const azureDevOpsSourceSchema = z
  .looseObject({
    type: z.literal('azure-devops'),
    /** Azure DevOps organization name, used as one URL path segment. */
    organization: z.string().regex(/^[^/\s]+$/, 'must be an organization name'),
    project: z.string().min(1),
    /** The branch whose build health the dashboard represents. */
    branch: z.string().min(1).optional(),
    /** A PAT environment variable. The adapter sends it with Basic authentication. */
    token_env: z.string().min(1).optional(),
    /** An environment variable naming a local, short-lived delegated-token file. */
    entra_token_file_env: z.string().min(1).optional(),
  })
  .superRefine((source, ctx) => {
    if (source.token_env && source.entra_token_file_env) {
      ctx.addIssue({
        code: 'custom',
        message: 'configure token_env or entra_token_file_env, not both',
        params: { constraint: 'configure token_env or entra_token_file_env, not both' },
      })
    }
    if (!source.token_env && !source.entra_token_file_env) {
      ctx.addIssue({
        code: 'custom',
        message: 'configure token_env or entra_token_file_env',
        params: { constraint: 'configure token_env or entra_token_file_env' },
      })
    }
  })

export type AzureDevOpsSource = z.infer<typeof azureDevOpsSourceSchema>

const gitlabInstanceUrlSchema = z.url().superRefine((value, ctx) => {
  const url = new URL(value)
  if (url.protocol !== 'https:')
    ctx.addIssue({
      code: 'custom',
      message: 'must be an HTTPS GitLab instance URL',
      params: { constraint: 'must be an HTTPS GitLab instance URL' },
    })
  if (url.username || url.password)
    ctx.addIssue({
      code: 'custom',
      message: 'must not include credentials',
      params: { constraint: 'must not include credentials' },
    })
  if (url.search)
    ctx.addIssue({
      code: 'custom',
      message: 'must not include a query string',
      params: { constraint: 'must not include a query string' },
    })
  if (url.hash)
    ctx.addIssue({
      code: 'custom',
      message: 'must not include a fragment',
      params: { constraint: 'must not include a fragment' },
    })
})

export const gitlabCiSourceSchema = z.looseObject({
  type: z.literal('gitlab-ci'),
  /** GitLab project path, including any nested groups. */
  project: z.string().regex(/^[^/\s]+(?:\/[^/\s]+)+$/, 'must be a namespace/project path'),
  /** A GitLab personal, project, or group access-token environment variable. */
  token_env: z.string().min(1),
  /** The branch or tag whose newest pipeline the dashboard represents. */
  branch: z.string().min(1).optional(),
  /** HTTPS GitLab instance, optionally below a self-managed path prefix. */
  url: gitlabInstanceUrlSchema.optional().default('https://gitlab.com'),
})

export type GitlabCiSource = z.infer<typeof gitlabCiSourceSchema>

export const sourceSchema = z
  .looseObject({
    type: z.string().min(1),
    token_env: sourceCredentialNameSchema.optional(),
    github_app: githubAppSchema.optional(),
    entra_token_file_env: sourceCredentialNameSchema.optional(),
  })
  .superRefine(exactlyOneGithubAuthenticationMode)

export type Source = z.infer<typeof sourceSchema>

/** Names resolved from the credential map. Local Entra file paths stay outside this map. */
export function credentialEnvironmentNames(source: Source): string[] {
  const githubApp = githubAppSchema.safeParse(source.github_app)
  return [
    ...(source.token_env ? [source.token_env] : []),
    ...(githubApp.success
      ? [
          githubApp.data.app_id_env,
          githubApp.data.private_key_env,
          githubApp.data.installation_id_env,
        ]
      : []),
  ]
}

const createBoardSchema = (panels: ReturnType<typeof createPanelSchema>) =>
  z
    .object({
      refresh: durationSchema.optional(),
      running_refresh: durationSchema.optional(),
      running_completion_refresh: durationSchema.optional(),
      running_completion_window: durationSchema.optional(),
      /** One board-wide treatment keeps simultaneous important failures unambiguous. */
      attention: z.object({ treatment: attentionTreatmentSchema }).optional(),
      panels: z
        .array(panels)
        .min(1)
        .superRefine((panels, ctx) => {
          // Panel ids address a panel in the proxy URL and key the allowlist. Duplicates resolving
          // to "whichever came first" would silently repoint a URL, so they fail loudly instead.
          const seen = new Map<string, number>()
          panels.forEach((panel, index) => {
            const firstIndex = seen.get(panel.id)
            if (firstIndex === undefined) {
              seen.set(panel.id, index)
              return
            }
            ctx.addIssue({
              code: 'custom',
              path: [index, 'id'],
              message: `duplicate panel id "${panel.id}" (already used by panel at index ${firstIndex})`,
              params: { constraint: 'Use a unique panel id within this board.' },
            })
          })
        }),
    })
    .superRefine((board, ctx) => {
      if (board.panels.some((panel) => panel.attention) && !board.attention)
        ctx.addIssue({
          code: 'custom',
          path: ['attention'],
          message: 'configure attention.treatment when one or more panels opt into attention',
          params: { constraint: 'Important panels require one board attention treatment.' },
        })
    })

export type Board = z.infer<ReturnType<typeof createBoardSchema>>

export const authorizationSchema = z.discriminatedUnion('mode', [
  z.strictObject({ mode: z.literal('authenticated') }),
  z.strictObject({ mode: z.literal('subjects'), subjects: z.array(z.string().min(1)).min(1) }),
  z.strictObject({
    mode: z.literal('claim'),
    /** Exact JWT payload key; namespaced provider claims are keys, never path expressions. */
    claim: z.string().min(1),
    values: z.array(z.string().min(1)).min(1),
    match: z.enum(['any', 'all']),
  }),
])

export type Authorization = z.infer<typeof authorizationSchema>

const legacySubjectAllowSchema = z.strictObject({ subjects: z.array(z.string().min(1)).min(1) })

export const authSchema = z
  .strictObject({
    issuer: z.url(),
    /** Browser SPA client id. It is public, unlike every source credential. */
    client_id: z.string().min(1),
    /** The separately registered API resource accepted by the dashboard proxy. */
    audience: z.string().min(1),
    /** Canonical authorization policy. */
    authorization: authorizationSchema.optional(),
    /** Legacy subject policy retained only for a configuration migration. */
    allow: legacySubjectAllowSchema.optional(),
  })
  .superRefine((auth, ctx) => {
    if (!auth.authorization && !auth.allow)
      ctx.addIssue({
        code: 'custom',
        path: ['authorization'],
        message: 'configure authorization, or the legacy allow.subjects migration policy',
      })
    if (auth.authorization && auth.allow)
      ctx.addIssue({
        code: 'custom',
        path: ['authorization'],
        message: 'configure authorization or legacy allow.subjects, not both',
      })
  })

export type Auth = z.infer<typeof authSchema>

/** Converts the transitional subject allowlist into the one policy shape used at runtime. */
export function authorizationForAuth(auth: Auth): Authorization {
  if (auth.authorization) return auth.authorization
  if (auth.allow) return { mode: 'subjects', subjects: auth.allow.subjects }
  // Schema validation makes this unreachable; retain a fail-closed guard for direct callers.
  throw new Error('OIDC authorization policy is missing.')
}

/** Deployment-wide authentication posture. `warn` preserves the historic default. */
export const securityPolicies = ['warn', 'required', 'unsecured'] as const
export const securityPolicySchema = z.enum(securityPolicies)
export type SecurityPolicy = z.infer<typeof securityPolicySchema>

const createBoardConfigSchema = (boards: ReturnType<typeof createBoardSchema>) =>
  z
    .object({
      sources: z.record(z.string().min(1), sourceSchema).default({}),
      boards: z.record(z.string().min(1), boards),
      auth: authSchema.optional(),
      security: securityPolicySchema.optional(),
    })
    .superRefine((config, ctx) => {
      if (config.security === 'unsecured' && config.auth) {
        ctx.addIssue({
          code: 'custom',
          path: ['security'],
          message: 'security: unsecured cannot be combined with auth',
          params: { constraint: 'Remove auth or select warn or required.' },
        })
      }
      for (const [sourceName, source] of Object.entries(config.sources)) {
        const sourceSchema =
          source.type === 'azure-devops'
            ? azureDevOpsSourceSchema
            : source.type === 'gitlab-ci'
              ? gitlabCiSourceSchema
              : undefined
        if (!sourceSchema) continue
        const parsedSource = sourceSchema.safeParse(source)
        if (!parsedSource.success) {
          for (const issue of parsedSource.error.issues) {
            ctx.addIssue({
              ...issue,
              path: ['sources', sourceName, ...issue.path],
            })
          }
        }
      }
      for (const [boardName, board] of Object.entries(config.boards)) {
        board.panels.forEach((panel, panelIndex) => {
          const source = panel.source ? config.sources[panel.source] : undefined
          const detail = panel.detail_widget
          if (
            detail &&
            ('reading' in detail || detail.transfer) &&
            source?.type !== 'github-actions'
          ) {
            ctx.addIssue({
              code: 'custom',
              path: ['boards', boardName, 'panels', panelIndex, 'detail_widget'],
              message: 'Select a github-actions source for a build reading or transfer.',
            })
          }
          if (panel.contributors_widget && !panel.contributors) {
            ctx.addIssue({
              code: 'custom',
              path: ['boards', boardName, 'panels', panelIndex, 'contributors_widget'],
              message: 'Remove contributors_widget or enable contributors for board viewers',
            })
          }
          if (
            panel.contributors &&
            (panel.widget || panel.type !== 'pipeline-status' || source?.type !== 'github-actions')
          )
            ctx.addIssue({
              code: 'custom',
              path: ['boards', boardName, 'panels', panelIndex, 'contributors'],
              message:
                'Enable contributors only on a github-actions pipeline-status panel without a widget',
            })
          if (
            panel.github_checks &&
            (panel.type !== 'pipeline-status' || source?.type !== 'github-actions')
          )
            ctx.addIssue({
              code: 'custom',
              path: ['boards', boardName, 'panels', panelIndex, 'github_checks'],
              message:
                'github_checks requires a pipeline-status panel with a github-actions source',
            })
          if (
            panel.build_events !== undefined &&
            (panel.type !== 'pull-request-health' || source?.type !== 'github-actions')
          ) {
            ctx.addIssue({
              code: 'custom',
              path: ['boards', boardName, 'panels', panelIndex, 'build_events'],
              message:
                'build_events is available only on pull-request-health panels using a github-actions source',
              params: {
                constraint:
                  'Configure build_events only for GitHub Actions pull-request health panels.',
              },
            })
          }
          if (
            panel.type === 'pipeline-status' &&
            panel.test_results &&
            source?.type !== 'github-actions'
          )
            ctx.addIssue({
              code: 'custom',
              path: ['boards', boardName, 'panels', panelIndex, 'test_results'],
              message: 'test_results requires a github-actions source',
            })
          if (panel.type !== 'pipeline-status' || source?.type !== 'azure-devops') return
          if (
            typeof panel.pipeline !== 'number' ||
            !Number.isInteger(panel.pipeline) ||
            panel.pipeline <= 0
          ) {
            ctx.addIssue({
              code: 'custom',
              path: ['boards', boardName, 'panels', panelIndex, 'pipeline'],
              message:
                'Azure DevOps pipeline-status panels require a positive numeric pipeline definition id',
              params: {
                constraint: 'Provide a positive numeric Azure DevOps pipeline definition id.',
              },
            })
          }
        })
      }
    })

function createBoardContract(mode: DashboardMode) {
  const panelSchema = createPanelSchema(mode)
  const boardSchema = createBoardSchema(panelSchema)
  const boardConfigSchema = createBoardConfigSchema(boardSchema)
  const schemaUrl = (assetPath: string) => `${assetPath.replace(/\/+$/, '')}/${mode.schemaFile}`
  return {
    mode,
    schemaUrl,
    panelSchema,
    boardSchema,
    boardConfigSchema,
    at: (assetPath: string) => ({ boardConfigSchema, expectedSchemaUrl: schemaUrl(assetPath) }),
    serialize: () => serializeBoardConfigJsonSchema(boardConfigSchema, mode),
  }
}

export const supportedBoards = createBoardContract(supportedMode)
export const prereleaseBoards = createBoardContract(prereleaseMode)
export const { panelSchema, boardSchema, boardConfigSchema } = supportedBoards
export const boardContracts = { supported: supportedBoards, prerelease: prereleaseBoards }
export function boardContractFor(prerelease?: boolean) {
  return boardContracts[dashboardMode(prerelease).name]
}
export type ReleaseBoardValidation = ReturnType<typeof supportedBoards.at>
export type BoardValidation = {
  boardConfigSchema: typeof boardConfigSchema
  expectedSchemaUrl?: string
}
export type BoardConfig = z.infer<typeof boardConfigSchema>

/**
 * Rules the editor cannot express in JSON Schema. Runtime validation remains authoritative for
 * these relationships and operational policies; this extension makes that boundary visible to
 * tools consuming the published schema.
 */
export const boardConfigRuntimeRules = [
  {
    category: 'yaml-modeline-and-schema-version',
    description: 'YAML parsing and a first-line modeline that names the selected release schema.',
  },
  {
    category: 'unique-panel-and-fact-ids',
    description: 'Panel IDs are unique within a board and fact IDs are unique within a panel.',
  },
  {
    category: 'cross-field-configuration',
    description:
      'Mutually exclusive and paired fields, including grouped HTTP value fields and credential modes.',
  },
  {
    category: 'panel-source-relationships',
    description: 'Panel/source compatibility and source-specific requirements.',
  },
  {
    category: 'panel-admission-and-bounded-adapter-operations',
    description:
      'Supported panel admission and the proxy operations each adapter is permitted to perform.',
  },
  {
    category: 'environment-and-external-availability',
    description:
      'Environment-selected boards, credential resolution, and availability of external services.',
  },
] as const

/** The immutable release schema consumed by YAML-aware editors. */
function boardConfigJsonSchema(schema: typeof boardConfigSchema, mode: DashboardMode) {
  return withoutDefaults({
    ...z.toJSONSchema(schema, { target: 'draft-2020-12' }),
    $id: mode.schemaFile,
    title: mode.schemaTitle,
    'x-dashboard-runtime-rules': boardConfigRuntimeRules.map((rule) => ({ ...rule })),
  })
}

/** Server parsing may apply defaults; the browser-published editor schema must not advertise them. */
function withoutDefaults(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutDefaults)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== 'default')
      .map(([key, nested]) => [key, withoutDefaults(nested)]),
  )
}

/** Keep the generated release artifact stable and readable across builds. */
function serializeBoardConfigJsonSchema(
  schema: typeof boardConfigSchema,
  mode: DashboardMode,
): string {
  return `${JSON.stringify(boardConfigJsonSchema(schema, mode), null, 2)}\n`
}

/**
 * Resolves a panel's refresh interval across the three parties who have a say: the board
 * author's default, their per-panel override, and the adapter's floor which clamps both.
 * The floor exists so knowing each upstream's rate limit isn't the board author's problem.
 */
export function resolveRefreshMillis(args: {
  boardDefaultMillis: number
  panelOverrideMillis?: number | undefined
  adapterFloorMillis: number
}): number {
  const requested = args.panelOverrideMillis ?? args.boardDefaultMillis
  return Math.max(requested, args.adapterFloorMillis)
}
