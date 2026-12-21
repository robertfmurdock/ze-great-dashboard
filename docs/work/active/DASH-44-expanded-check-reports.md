---

area: github-checks
review: design
---

# DASH-44 — Make expanded GitHub check reports as readable as their previews

## Outcome

Someone who opens Gradle can follow the current task into the finished tasks
and find the last line without mentally stripping heading marks and backticks.
The [DASH-43 comparison](../archived/DASH-43-check-typography.md#result)
showed a cleaner preview than the full report.

## Trust boundary

**Evidence over assertion.** Publishers supply untrusted text. Preserve the
[full literal report](../archived/DASH-36-check-details-overflow.md#result)
for inspection and copying. Keep ambiguous punctuation intact. Formatting must
never create links, load images, execute markup or imply a check result.

## Feature flow

[GithubChecks](../../../packages/client/src/GithubChecks.tsx) uses CheckProgress
to present a few lines in a closed row. Both the plain Check summary and open
progress row show the original string. Explore the same restrained emphasis
for clear headings, list items and code in both open views. Keep preview limits
out of the full report. Decide how to retain literal access before removing
any visible characters.

## Evidence

- Open a report containing `### Running now`, a quoted task path, a blank
  line and a final cache result beyond the preview. Compare the reading order
  and recover the complete original including whitespace and delimiters.
- In [component tests](../../../packages/client/test/GithubChecks.test.tsx),
  exercise unmatched backticks, `--scan`, HTML and Markdown images. Verify
  literal fallback and no active elements. Check for zero image requests in
  the browser if introducing a renderer.
- Reuse [keyboard and wrapping cases](../../../e2e/github-checks.spec.ts).
  Keep the first task visible, reach the last line with End and restore focus
  on collapse. Geometry alone cannot judge the reading order.

## Delivery

Expect one `[patch]` for presentation. Keep GitHub requests, report selection
and the existing source link unchanged. No publisher format requirement.

## Plan

Capture both disclosures at 405 × 407 and wall size. Compare the literal
baseline with a restrained treatment, test lossless access and review both
sizes beside the collapsed preview before shipping.
