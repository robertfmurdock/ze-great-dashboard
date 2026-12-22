---

area: test-architecture
review: standard
---

# DASH-66 — Test contributor eligibility and reading grants at their owners

## Outcome

Contributors can diagnose a slot eligibility failure separately from a revoked reading or a
frame that does not fit.

## Trust boundary

Only approved names may reach the slot. A denied mount must retain host evidence and avoid
publisher contact. A passing hook cannot prove browser isolation.

## Feature flow

The [server](../../../packages/server/test/widget-reading.test.ts) supplies a binding.
[Polling](../../../packages/client/test/usePanelSignals.test.tsx#L625) checks it and
[ContributorSlot](../../../packages/client/src/ContributorSlot.tsx) decides whether names
qualify. [Reading access](../../../packages/client/src/useWidgetReadings.ts) compares
the response header with the panel binding before choosing the displayed envelope.
Chromium measures fit and loads the frame.

## Evidence

Start from complete approved credits. Change consent or completeness alone and verify
suppression at the component. Deliver a mismatched binding on a later poll and verify
withdrawal with host evidence retained. Ignoring the binding must fail. Keep browser witnesses
for approved delivery, no contact on denial, live removal, sandbox and resizing for applicable
paths.

## Delivery

`[none]` Test changes only. Preserve whole-panel and names-only distinctions from
[DASH-19](../archived/DASH-19-widget-reading-grants.md).

## Plan

Complete. Keep browser evidence where mounts, traffic or layout matter.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).

2026-12-22 — Removed the partial and consent switches from the browser board helper.
Accepting partial credits and removing the consent guard made both corresponding
exclusion cases show the slot. Accepting any nonempty binding made the later poll
retain access. All three assertions failed as intended and passed after restoration.

## Result

Contributor browser cases fell from 34 to 31. Three slot cases and one hook case
run in the existing client project. The first mismatched poll retains a browser
witness because access can change between board startup and the first reading.
Case counts alone cannot establish a speedup.

## Closeout review

### Test walkthrough

- [Head commit slot eligibility](../../../packages/client/test/ContributorSlot.test.tsx#L6)
  renders complete credits with consent, then varies completeness and consent
  independently in fresh cases. The External label proves eligibility before fit
  measurement. Frame absence alone would pass for every case without layout.
- [A poll for a different recipient](../../../packages/client/test/usePanelSignals.test.tsx#L722)
  starts with an accepted failed reading. The next poll carries a passing reading
  and a different recipient. The host must advance while access ends. A
  [failed poll without a binding](../../../packages/client/test/usePanelSignals.test.tsx#L743)
  instead leaves the previous host reading in place.
- [A mismatched first poll](../../../e2e/contributors.spec.ts#L512) checks whole-panel
  publisher silence. Both scopes still exercise [live revocation](../../../e2e/contributors.spec.ts#L528),
  [denied startup](../../../e2e/contributors.spec.ts#L548) and
  [approved replacement](../../../e2e/contributors.spec.ts#L559). The
  [sandbox](../../../e2e/contributors.spec.ts#L248) and
  [resize](../../../e2e/contributors.spec.ts#L416) cases retain real browser evidence.

### Whole-change review

The shared binding comparison needs one wrong-recipient variation. The distinct
delivery paths still need real observations of what each frame receives and when
it disappears. Direct slot rendering cannot establish publisher silence. Browser
coverage retains [no requests with default mode or shallow layout](../../../e2e/contributors.spec.ts#L185)
and [names-only delivery](../../../e2e/contributors.spec.ts#L196).
