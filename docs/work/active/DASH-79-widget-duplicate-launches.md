---

area: test-architecture
review: standard
---

# DASH-79 — Remove duplicate launches for mounts, imports, warnings and connections

## Outcome

Preserve working controls and their paired failures with fewer independent board starts.

## Trust boundary

An unlisted target must be reachable with permission. Keep
browser checks for default, added and denied connections. Keep the authorized board visibly
usable before checking the absence of warnings.

## Feature flow

[Request selection](../../../e2e/widget-requests.spec.ts#L102) requires the same initial
incidents as the mount case. [Names](../../../e2e/widget-upgrades-pages.spec.ts#L20) renders the
same successful import as the sibling case and the module beside page history. [Approved
v1](../../../e2e/widget-upgrades-pages.spec.ts#L197) also opens before withdrawal.
[Connection origins](../../../packages/client/src/widget-session.ts#L36) already own
deduplication.

## Evidence

Record the initial count and first call in the selection case. Verify both alongside the
changed selection. Retain an explicit successful alias assertion on the mixed board and the sibling's
zero-contact check. Capture prior approval after Show history appears in [the withdrawal
case](../../../e2e/widget-upgrades-pages.spec.ts#L187), verify it alongside later denial.
Prove listing the module's own origin still allows exactly that origin through the real
origin calculation and its caller. Keep actual allowed and blocked fetches in Chromium.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Address IDs 37, 77, 87 and 26 independently. Suppress the initial call,
break a mapped alias, introduce a spurious warning
and mishandle an explicitly listed self origin in turn. Require assertion failures before
removing each duplicate. If the direct origin test misses a distinct browser failure, retain
that case. For 90 fetch the starting binding through the API instead of booting
a board only to read it. Keep the denied load and restored reload. Withdraw
approval on the last load as a control. Compare starts and helper complexity.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
