---

area: github-checks
review: design
---

# DASH-17 — Make running check reports easy to read across a busy board

## Outcome

At a glance, a teammate can answer three questions with **Check summary** closed.
Which Gradle task was last reported? How many tasks finished? Which browser shard
was running? They can still spot a failed workflow or a missing Security scan.

[DASH-16](DASH-16-github-check-progress.md#result) made the reports visible. In the
full-width example, the check name repeats as the title, Markdown punctuation competes
with the task name, and the disclosure is larger than the report. The next test is
whether the useful words stand out when other panels compete for space.

## Trust boundary

Follow [legibility over decoration](../../implementation-status.md#product-principles).
The workflow owns its result. Each producer owns its words, counts and elapsed times.
Keep **Last reported**, native status, provider when available, commit attribution
and any ambiguity, stale or unavailable warning legible without color or motion.
A fresh poll must never make an abandoned task look live.

Keep output inert. Give simple heading, bullet and inline code delimiters a quieter
visual treatment. Preserve literal punctuation when ambiguous, including task paths,
flags and unmatched backticks. Keep the complete original in details. No HTML,
remote resources, producer-specific parsing, inferred progress or ticking counters.

## Feature flow

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx) supplies the existing
opt-in names and current evidence to [GithubChecks](../../../packages/client/src/GithubChecks.tsx).
Within each featured run, group identity and status together, show a distinct title
once, and give the report stronger type and contrast than timestamps and disclosure
controls. Keep **Check summary** easy to find and operate by keyboard or touch.

Use available width for parallel checks. When columns get too narrow, stack them
before words become hard to follow. Keep omissions obvious. Start with the existing
three nonblank lines of 80 characters and use the comparisons below to decide
whether wrapping or truncation needs to change.

## Evidence

Compare the same populated board before and after at 1366×768 and 2560×1440.
Put the build beside test totals and a failing neighboring panel. Include a half-width
build and retain the [full-width replay](../../../e2e/github-checks.spec.ts) as a control.

- Replay a sanitized Gradle report from the plugin alongside Browser tests and
  Security scan. If no capture is available, label the [representative example](DASH-16-github-check-progress.md#evidence)
  and record the gap. With details closed, ask a reviewer to identify `:app:test`,
  12 finished tasks and Firefox shard 3 of 8 without scrolling the example panel.
  Check that all three native statuses remain visible. A viewport assertion alone
  passed for the old hierarchy and cannot establish reading order or emphasis.
- Try a long task path, a one-line report and a paragraph whose key detail falls
  beyond the cutoff. Verify visible omissions, no horizontal overflow and exact
  recovery in details. Compare literal `--scan`, unmatched delimiters and image
  markup with their inputs. Check that no image request fires.
- Refresh one of two same-name runs, then complete it while its sibling continues.
  Verify the correct report changes, focus survives and the association warning
  stays visible. Repeat with stale evidence and a failed check read. A prominent
  old report must never obscure either warning or the independent workflow result.

Use component tests for text fidelity and browser tests for clipping, focus and
requests. Restore the old styling for a comparison to show which visual improvement
the new evidence distinguishes. Record the reviewer's reading of both captures.

## Delivery

One `[patch]` to the prerelease presentation. Keep supported boards and unfeatured
checks unchanged. No new settings, dependencies, permissions or upstream reads.
Update the board guide if preview limits change. Share the comparisons with RoB
for [DASH-16 owner review](DASH-16-github-check-progress.md#plan). Graduation remains
a separate decision and requires no consumer adoption.

## Plan

1. Capture the baseline and identify which words lose prominence or disappear.
2. Iterate on hierarchy, punctuation and wrapping with the same inputs. Check
   [motion and focus](../../motion-design.md) during refresh.
3. Review the side-by-side evidence with RoB and record the chosen limits and
   remaining compact-layout tradeoffs.
