---

area: remote-panels
review: allowlist
---

# DASH-158 — Show selected build evidence in a custom detail area

## Outcome

A board author can put a decorated crew or selected check completion
inside a build without replacing its native evidence. Review
[DASH-157](DASH-157-build-panel-widgets.md) with RoB first.
Settle the [reading shapes](../../build-panel-widgets.md#a-presentation-of-build-evidence),
area sizing and spelling before publishing a contract.

## Trust boundary

**Evidence over assertion.** No broad envelope, summary text or request
capability. Keep the exact legacy names grant and plain fallback. A check
grant must identify the projection, package, policy, source and selection.
A board edit cannot transfer it. Human review required for allowlist changes.

## Feature flow

The [example board](../../../boards/check-progress.yaml) asks for counts.
[Shared configuration](../../../packages/shared/src/board-config.ts) limits it
to a pipeline with checks already selected. The
[allowlist](../../../packages/server/src/allowlist.ts) matches an independent
[grant](../../../examples/widgets/check-progress-grants.json), even on public sources.
[Board and poll routes](../../../packages/server/src/app.ts) expose a binding.
[Version negotiation](../../../packages/client/src/useBoardConfig.ts) prevents
older servers from authorizing passthrough input. The
[client](../../../packages/client/src/useWidgetReadings.ts) verifies each poll
against the open panel and removes permission on mismatch.

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx) selects
[complete ordered names](../../../packages/client/src/ContributorSlot.tsx) or
[current check counts](../../../packages/client/src/CheckProgressSlot.tsx).
The [shared row](../../../packages/client/src/ReadingSlot.tsx) measures space below
native evidence before starting a [session](../../../packages/client/src/widget-session.ts).
The [bootstrap](../../../packages/server/src/widget-bootstrap.ts) confirms the
detail protocol and acknowledges updates. The publisher gets no request function.
[Security details](../../../packages/client/src/widget-presentation.tsx) reports
the approved projection or denial. Independent requests belong to
[DASH-159](DASH-159-build-widget-requests.md).

## Evidence

- Pair the existing names grant with a separate request approval.
  Verify the reading module still lacks the request capability.
  See [combined access](DASH-163-combined-widget-access.md).
- Start from [the crew](../../../e2e/contributors.spec.ts#L161) and an
  independently built checks module. Compare initial and updated frame
  values exactly. Two completed checks including a failure and one running
  check mean two finished out of three. Keep the failure visible.
  Duplicate, missing, ambiguous, truncated and unavailable evidence must
  each withdraw the count. Check before deferred warnings become visible.
- Reproduce [the missing subscriber](../../logs/remote-panels.md#what-a-ready-frame-proved).
  Switch actual runs while a callback waits. Confirm no obsolete paint
  through the latest acknowledgment. Withdraw permission before the old
  callback settles. Keep ordinary push widgets and legacy boards working.
- Change just the selector, projection or pin. Verify no unauthorized
  frame delivery, normal build requests only and no widget API access.
  Exercise an older client and both directions of client/server mismatch.
- Compare 4×4 laptop and wall baselines with richer artwork, long names,
  narrow resize, motion reduced, a throwing module and keyboard detail.
  Check bounded diagnostics and the exact disclosure.

## Delivery

Preview feature `[minor]`. Off rejects new input and prevents
execution. On proves both examples through packaged frames. Require RoB’s
grant, layout, API and compatibility review before promotion.

## Closeout review

### Test walkthrough

- [Pipeline detail widgets](../../../packages/shared/test/config/widget.test.ts#L360)
  caught the old loose schema accepting disabled input and malformed choices.
  The [built validator](../../../scripts/test-packaged-configuration.mjs#L47)
  exercises the published board in both modes.
- [Selected build readings](../../../packages/server/test/widget-reading.test.ts#L336)
  compares exact approvals with edits to the projection, selector or pin.
  Removing just the public grant withholds the binding. The same two native
  GitHub paths still run. A direct widget POST returns 403 with zero fetches.
- [A failed check counts as finished](../../../e2e/build-readings.spec.ts#L135)
  uses the board, grant and published bytes through real routes with controlled
  GitHub replies and publisher assets. The failed check opens from the keyboard.
  Both inspection modules compare mount and update values and deny a request
  function despite an independent grant. [Disclosure](../../../packages/client/test/SecurityDetails.test.tsx#L521)
  identifies the exact data and recipient. [Projection cases](../../../packages/client/test/CheckProgressSlot.test.ts)
  leaked 1 of 2 for ambiguous, truncated and missing observations when those
  guards were removed. A separate running build with a deferred warning
  lost its count before the warning appeared.
- Reversible faults let [an older server](../../../e2e/build-readings.spec.ts#L149)
  launch a frame, let an unsubscribed widget silently keep the old reading
  and exposed pending artwork [before acknowledgment](../../../e2e/build-readings.spec.ts#L256).
  After restoration the latest run alone became visible. Revocation during
  that callback removed the frame. A legacy bootstrap failed before delivery.

### Whole-change review

Kept the established row and grant bytes for existing boards. The two projections
share fit, frame and failure handling. Review removed a default to names for unknown
choices and isolated every new grant from the public-source exemption. Reused
[crew tests](../../../e2e/contributors.spec.ts#L354) for bounded diagnostics,
long names, keyboard controls and motion. The new crew fit on both 4×4 displays.
[Resizing](../../../e2e/build-readings.spec.ts#L322) from 3840×2160 to 1280×720
with three checks withdrew the count and kept the failure readable. This supports
one last optional row. Side-by-side artwork remains unproven.

## Result

[Selected build readings](../../board-configuration.md#show-a-selected-build-reading)
are preview only. The [author example](../../widget-author.md#display-selected-checks)
uses counts with no publisher API. Existing boards need no migration.
Evidence is local. Public hosting and deployment were not exercised.
RoB [approved the preview allowlist](../../logs/agent-guidance-principles.md#widget-placement--december-28-2026).
RoB’s compatibility, grant, layout and API
review remains necessary before promotion. [DASH-144](../active/DASH-144-credit-refresh.md)
still owns suppression of unchanged updates.
