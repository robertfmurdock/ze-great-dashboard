---

area: test-architecture
review: design
---

# DASH-124 — Stop animation updates on inactive pipeline panels

## Outcome

Keep pipeline ages current without constantly rendering completed builds or runs with animation disabled.

## Trust boundary

Apply [evidence over assertion](../../implementation-status.md#product-principles).
Preserve the source timestamp, visible progress, motion preferences and polling.

## Feature flow

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx) enables the [progress clock](../../../packages/client/src/running-timing.ts) only for a running treatment. [TimeAge](../../../packages/client/src/TimeAge.tsx) and [check events](../../../packages/client/src/GithubChecks.tsx) own their next age change.

## Evidence

Prove idle updates stop after completion and opt-out. Check age rollover, first progress after idle and real animation continuity. Repeat the board measurement on the production build.

## Delivery

`[patch]` Client rendering only. Leave quiet-machine timing on [DASH-120](../active/DASH-120-quiet-machine.md).

## Plan

Keep the idle clock fix. Leave active animation cadence unchanged.

## Execution log

Opened from [the loaded-run investigation](../../logs/browser-test-audit.md#what-kept-rendering-after-a-build-finished).

## Closeout review

### Evidence walkthrough

The [completion and opt-out rows](../../../packages/client/test/PipelinePanel.test.tsx#L301) failed on idle commits before the fix, then on stale labels with only the clock stopped. [First progress after idle](../../../packages/client/test/animation/running-timing.test.ts#L10) caught 0 instead of 0.5. [Check ages between polls](../../../packages/client/test/GithubChecks.test.tsx#L216) caught the missing rollover. The existing browser cases cover [reduced motion](../../../e2e/running-animations.spec.ts#L333) and [continuous progress](../../../e2e/running-animations.spec.ts#L403).

### Whole-change review

The [fixed-window trial](../../logs/browser-test-audit.md#one-second-without-test-actions) confirms the idle reduction on the built client. Shared age labels can now update between polls across panel types. No new browser case, polling change or permanent probe.

## Result

See the [browser work audit](../../logs/browser-test-audit.md#what-kept-rendering-after-a-build-finished) for measurements and limits.
