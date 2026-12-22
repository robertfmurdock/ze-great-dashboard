---

area: test-architecture
review: design
---

# DASH-121 — Screen browser scenarios for sensitivity to load

## Outcome

Identify browser cases worth probing while the machine is busy.

## Trust boundary

Apply [evidence over assertion](../../implementation-status.md#product-principles).
An expensive case is a lead. Attribute work only after controlling for the observer and workload.

## Feature flow

The four [archive trials](../../logs/browser-test-audit.md#when-sharing-added-a-wait) supply JUnit times for the [inventory](../evidence/DASH-121-browser-load.csv).

## Evidence

Use within-suite medians and compare like archive designs. Preserve raw times and explain how scheduling can distort rankings.

## Delivery

`[none]` Investigation only. Leave quiet-machine timing on [DASH-120](../active/DASH-120-quiet-machine.md).

## Plan

Investigate the animation board with a same-board control and two single-panel demos.

## Execution log

Opened from [the loaded-run investigation](../../logs/browser-test-audit.md#what-kept-rendering-after-a-build-finished).

## Closeout review

### Evidence walkthrough

Matched 220 main cases and 22 installed cases without failures or skips. Four of seven leads were animation cases. Panel-scale geometry ranked first when scored by the smaller of its two relative increases.

### Whole-change review

The [screen](../../logs/browser-test-audit.md#screening-the-four-loaded-runs) controls for archive strategy and suite slowdown. It cannot recover worker placement or prove why a case slowed down.

## Result

See the [browser work audit](../../logs/browser-test-audit.md#what-kept-rendering-after-a-build-finished) for measurements and limits.
