---

area: remote-panels
review: design
---

# DASH-26 — Let authors split a widget across more than 15 dependencies

## Outcome

Authors can update a small entry without combining unrelated, cacheable
files just to fit the current [15-file cap](../../../packages/shared/src/widget-manifest.ts).
Operators still review one package.

## Trust boundary

Ownership stays with the publisher for caching and the operator for download
budgets. The 64 KiB manifest limit bounds metadata. It says nothing about
decoded code size or startup time. File count and publisher count protect
different resources.

## Feature flow

The build pins the final graph. Manifest validation admits it before the
[session](../../../packages/client/src/widget-session.ts) deduplicates script
origins for the [frame](../../../packages/server/src/widget-frame.ts).
The browser imports the summary immediately and the detail on demand.

## Evidence

- Show the current refusal at 16 dependencies on one controlled HTTPS origin.
  Compare a small baseline, 25 and 45 dependencies and a graph near the
  metadata bound. Record manifest and policy sizes, time to usable summary,
  requests and bytes under stated browser and cache conditions.
- Observe no chart transfer before expansion. Change only the entry and
  compare unchanged URLs, pins and warm transfer against the cold load.
- Independently exercise the 64 KiB boundary and 17 distinct script origins
  including the entry. Reject an eighteenth before mounting. Keep the frame
  refusal independently. Refuse duplicate mappings and expose altered lazy
  bytes as unavailable detail, preserving the summary.

## Plan

1. Measure with a dashboard-owned build. Record any reproducible browser or
   policy limit. The motivating application counts alone cannot set a budget.
2. Remove the separate cap unless measurements justify a higher fixed ceiling.
   Enforce the distinct-origin limit during validation, retain frame enforcement
   and update author guidance and release evidence together. No operator knob.

## Delivery

[Issue #111](https://github.com/robertfmurdock/ze-great-dashboard/issues/111).
`[minor]` in incubation. Apply the [shared grant and release checks](../../remote-panels-initiative.md#shared-grant-and-release-checks)
for both switch settings and owner review before graduation.
