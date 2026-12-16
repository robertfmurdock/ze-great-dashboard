import type { PipelineStatus } from '@ze-great-dashboard/shared'
import { z } from 'zod'

const commitSchema = z.object({
  id: z.string(),
  author: z.object({ name: z.string() }).nullish().catch(undefined),
  message: z.string().optional().catch(undefined),
})

function displayName(raw: string | undefined) {
  if (!raw || /[@<>\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(raw)) return
  const name = raw.trim()
  if (name && name.length <= 100) return name
}

export function headContributors(
  sha: string | undefined,
  value: unknown,
): NonNullable<PipelineStatus['contributors']> {
  const commit = commitSchema.safeParse(value).data
  if (!sha || commit?.id !== sha) return { state: 'unavailable' }
  const author = displayName(commit.author?.name)
  const coAuthors: string[] = []
  const message = commit.message?.trimEnd()
  let incomplete = !message
  // A trailer paragraph follows a blank line. A subject or prose paragraph cannot grant credit.
  const trailers = finalTrailers(message)
  for (const [index, line] of trailers.entries()) {
    if (!/^co-authored-by[ \t]*:/i.test(line)) continue
    const match = /^[^:]+:([^<>]+) <[^<>@\s]+@[^<>@\s]+>[ \t]*$/.exec(line)
    const name = displayName(match?.[1])
    const continued = /^[ \t]/.test(trailers[index + 1] ?? '')
    if (name && coAuthors.length < 16 && !continued) coAuthors.push(name)
    else incomplete = true
  }
  if (!author && !coAuthors.length) return { state: 'unavailable' }
  if (!author || incomplete) return { state: 'partial', ...(author ? { author } : {}), coAuthors }
  return { state: 'complete', author, coAuthors }
}

function finalTrailers(message: string | undefined) {
  const lines = message?.split(/\r?\n/) ?? []
  const separator = lines.findLastIndex((line) => !line.trim())
  if (separator <= 0) return []
  const trailers = lines.slice(separator + 1)
  return trailers.every(
    (line, index) => /^[\w-]+[ \t]*:/.test(line) || (index > 0 && /^[ \t]/.test(line)),
  )
    ? trailers
    : []
}
