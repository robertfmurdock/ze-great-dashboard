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
qualify. Chromium measures fit and loads the frame.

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

Trace [the board helper](../../../e2e/contributors.spec.ts#L23) and replacement matrix. Use
the existing hook and server scenarios for variations. Give component eligibility an otherwise
eligible starting state so missing layout cannot explain a pass.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).
