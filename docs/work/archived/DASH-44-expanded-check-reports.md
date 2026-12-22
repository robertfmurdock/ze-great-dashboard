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
for the bounded preview. Check summary and the open progress row both pass
the complete publisher string to CheckReport. Both presentations share
checkLine for simple leading markers and one unambiguous backtick pair.
React renders text and emphasis only. When formatting changes a report,
Original text opens the untouched string below it.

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

## Result

Both views retain blank lines and show the final cache result beyond the
preview. GitHub requests, selection, status and source links are unchanged.

## Closeout review

Compared packaged Chromium before and after at 405 × 407 and 620 × 405.
The open heading now matches the preview wording. The first task stays on
one line beside its duration, even under the missing check warning. Scrolling
reveals the finished count followed by the cache result and Original text.
Putting that disclosure last preserves space for the current task. No image
requests to the fixture's leak URL occurred.

[Component scenarios](../../../packages/client/test/GithubChecks.test.tsx#L127)
failed on the literal baseline. They check both reading orders, inert markup,
ambiguous punctuation and exact original text including CRLF and trailing
whitespace. Clipboard normalization by the OS is outside that evidence.
[Browser scenarios](../../../e2e/github-checks.spec.ts#L346) now measure text
inside emphasis too. They cover wrapping, End and focus on collapse.
