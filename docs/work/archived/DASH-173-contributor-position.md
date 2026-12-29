---

area: remote-panels
review: design
---

# DASH-173 — Let build detail blocks share a row with status when they fit

## Outcome

A viewer can read a build and its related detail side by side, then
still reach the evidence as the panel narrows. In
[#136](https://github.com/robertfmurdock/ze-great-dashboard/issues/136),
one compact block can show credits alongside status. The viewer can open
the reported names from status without a separate contributor icon.

## Trust boundary

Legibility over decoration. Dashboard owns build evidence, contributor
disclosure and exchange failures. The module owns its lookup and artwork.
The administrator's grant stays separate from the board author's layout.
An unavailable lookup can leave reported names visible without implying
a successful exchange.

## Feature flow

The [board author](../../board-configuration.md#place-a-build-detail-beside-status)
chooses either or both preview options. The [schema](../../../packages/shared/src/board-config.ts#L260)
requires contributors for `contributor_display: status` and a build block
for `detail_placement: beside-status`. Both belong outside `detail_widget`
so the approved reading stays identical.

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx#L217)
can turn the status into the [Head commit action](../../../packages/client/src/PipelinePanel.tsx#L346).
It flags incomplete or unavailable credits before opening. The same host
disclosure supplies the self-reported origin even after publisher failure.

The [layout](../../../packages/client/src/build-detail.ts#L22) tries a
second column and then a full row. In both it checks native bounds,
including the first [scrollable report](../../../packages/client/src/GithubChecks.tsx#L24).
[ReadingSlot](../../../packages/client/src/ReadingSlot.tsx) tests the compact
row and can yield to plain evidence. [BuildRequest](../../../packages/client/src/BuildRequest.tsx)
reserves [space for wrapped failures and Details](../../../packages/client/src/RemotePanel.module.css)
before starting a request. When neither full layout fits, an approved
transfer with both options and no scrolling report can share just the
status row. [RequestSession](../../../packages/client/src/WidgetRequestPanel.tsx#L216)
summarizes the exchanges and moves their individual states into Details.
Loss of fit returns focus to the host, closes
the session and reports insufficient space. Reflow alone keeps the same
frame, focus and subscriptions.

## Delivery

`[minor]` behind `ENABLE_PRERELEASE_FEATURES=true`. Existing boards keep
their permissions and controls. The compact fix is a `[patch]`. An opted-in
transfer that previously showed a space warning may now make approved
requests. No allowlist change.

## Plan

Delivered in preview, including the compact follow-up. Support requires
separate owner review.

## Execution log

RoB approved the [two independent preview options](../../logs/shape-adaptive-panels-log.md#2026-12-29--sharing-space-with-build-status)
on 2026-12-29. The comparison follows [DASH-160](DASH-160-build-panel-blocks.md#result).
No layout language or new publisher protocol was needed.

Reopened after the [compact panel report](https://github.com/robertfmurdock/ze-great-dashboard/issues/136#issuecomment-8202997867).
The [2×4 reproduction](../../logs/shape-adaptive-panels-log.md#2026-12-29--compact-build-transfers)
showed that testing different viewports with the same wide cell missed the request.

## Closeout review

### Test walkthrough

- The [configuration refusals](../../../packages/shared/test/config/widget.test.ts#L389)
  were all accepted as loose fields before validation. The
  [packaged startup example](../../../scripts/test-packaged-configuration.mjs#L202)
  checks a corrective flag message. Removing the runtime guard changed the
  [ordinary button's accessible name](../../../packages/client/test/PipelinePanel.test.tsx#L744)
  even with preview off.
- [The credit block](../../../e2e/crew-art.spec.ts#L191) started at x27,
  below the status ending at x571. It now shares the row. Relayout during
  observer delivery crashed the widget on resize. The check follows the
  original element, live credits, focused Details and one lookup across
  the transition. [Removing the grant](../../../e2e/crew-art.spec.ts#L279)
  leaves keyboard access to plain credits with zero publisher or API calls.
- [The approved reading](../../../e2e/build-readings.spec.ts#L178) shares
  space with a running build without changing the reading grant. At
  [555 px height](../../../e2e/build-readings.spec.ts#L199), checking only
  the outer panel hid the entire failed check. The test requires full
  visibility while allowing future layouts to retain the widget too.
- [Installed Tools](../../../scripts/widget-install/contracts.spec.mjs#L395)
  exercises two builds and three calls. The shared roster survives a
  failed lookup. One frame shows reported Alex and Sam with the host
  warning. The other receives the successful reply for its own SHA.

- The [installed 2×4 build](../../../scripts/widget-install/contracts.spec.mjs#L336)
  showed a space warning on 0.53.0. Two decoded 30 px portraits now share
  the status row. Shifting them down 18 px placed their centers below the
  action and failed the geometry check. Reporting a failed lookup as waiting
  broke the [visible failure check](../../../scripts/widget-install/contracts.spec.mjs#L369).
  Enter on Details reveals the failed request and the current shared read.
- [Advancing the clock](../../../e2e/crew-art.spec.ts#L226) showed just
  “2m” when stale detection was removed. Ignoring compact bounds kept the
  [frame mounted after shrink](../../../e2e/crew-art.spec.ts#L249).
  With the guard restored, focus returns to the source and the status
  opens reported credits even when only the board warning fits.

- The [enlarged text check](../../../e2e/crew-art.spec.ts#L640) measured
  204 px of clipped warning text in the 2×4 panel. The short warning
  fits without starting a lookup. The [CSS sizing review](../../logs/shape-adaptive-panels-log.md#2026-12-29--css-sizing-for-build-details)
  records the compact to stacked round trip with a failed exchange.

### Whole-change review

The compact path reuses the frame, grant and exchange state. Rendering
another copy of the badges in a hidden disclosure broke existing failure
queries. Only one copy now exists, in the footer or the disclosure.
Publisher code still controls whether its own content fits.

The native and external blocks retain different minimums and one placement
decision. The [rendered comparison](../../logs/shape-adaptive-panels-log.md#2026-12-29--sharing-space-with-build-status)
covers laptop, wall, narrow layout and enlarged text. It also records
the fractional edge of one publisher control. Chromium keyboard and
accessibility tree checks do not establish speech output in a screen reader.

## Result

The opt-in layout and status disclosure work independently on controlled
origins. The widget can move without remounting. A frame withdrawn for
insufficient space must start a new session when room returns. No consumer
deployment or live publisher was exercised.
