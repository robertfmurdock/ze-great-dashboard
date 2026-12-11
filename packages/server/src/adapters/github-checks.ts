import { z } from 'zod'

const checkRunSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  head_sha: z.string().min(1),
  status: z.string().min(1),
  conclusion: z.string().nullable(),
  started_at: z.string().nullable().optional(),
  completed_at: z.string().nullable().optional(),
  details_url: z.string().nullable().optional(),
  html_url: z.string().nullable().optional(),
  app: z
    .object({
      id: z.number().int().positive(),
      slug: z.string().nullable().optional(),
      name: z.string(),
    })
    .nullable(),
  output: z.object({ title: z.string().nullable(), summary: z.string().nullable() }),
})

const checkRunsSchema = z.object({
  total_count: z.number().int().nonnegative(),
  check_runs: z.array(checkRunSchema),
})

/** Normalize a single GitHub list response without merging runs that happen to share a name. */
export function normalizeGithubChecks(input: unknown) {
  const response = checkRunsSchema.parse(input)
  return {
    moreRunsReported: response.total_count > response.check_runs.length,
    checks: response.check_runs.map((check) => ({
      id: String(check.id),
      name: check.name,
      commit: check.head_sha,
      status: check.status,
      conclusion: check.conclusion,
      provider: check.app && {
        id: String(check.app.id),
        slug: check.app.slug ?? null,
        name: check.app.name,
      },
      title: check.output.title,
      summary: check.output.summary,
      startedAt: validTimestamp(check.started_at),
      completedAt: validTimestamp(check.completed_at),
      detailsLink: safeLink(check.details_url) ?? safeLink(check.html_url),
    })),
  }
}

function validTimestamp(value: string | null | undefined): string | null {
  if (!value || !Number.isFinite(Date.parse(value))) return null
  return new Date(value).toISOString()
}

function safeLink(value: string | null | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    if (
      (url.protocol !== 'https:' && url.protocol !== 'http:') ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      return null
    return url.toString()
  } catch {
    return null
  }
}
