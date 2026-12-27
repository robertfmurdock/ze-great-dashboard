---

area: test-architecture
review: design
---

# DASH-148 — Recheck React Compiler with reactive clocks and diagnostics

## Outcome

Decide whether the recommended React Compiler integration now earns its
cost. Give React's direction the benefit of a close result. Evaluate
retiring the panel wrapper independently.

## Trust boundary

A cheaper poll still needs to display the new reading and current
diagnostics. [DASH-147](DASH-147-react-inputs.md) removed
the two known obstacles. Check the transformed browser without exclusions.

## Feature flow

Use the same [Babel integration](../../logs/browser-test-audit.md#which-code-compiled)
in the [Vite build](../../../packages/client/vite.config.ts). Toggle only
compilation and the [grid's explicit memo](../../../packages/client/src/panel-registry.tsx).
Keep the clocks, diagnostic snapshots and polling policy fixed.

## Evidence

Repeat the [four configurations](../../logs/browser-test-audit.md#does-automatic-memoization-replace-panelrenderers-wrapper)
in both orders. Verify runtime requests, observations, failure and
recovery, diagnostics and idle windows. Compare browser work, time to DOM
change, transfer size, build and gate costs. Check the no-optimization
control still exposes the work. Match compiled and normal test identities.

## Delivery

`[none]` for findings. Remove the trial and record the adoption decision
separately from any change to the shipped build.

## Plan

Closed with a recommendation to adopt on [DASH-149](../active/DASH-149-react-compiler.md).

## Execution log

Started from e400240 using the same toolchain and workload as DASH-146.
Repeated the four builds in reverse order and added two more pairs
against the current wrapper because the first two differences disagreed.

## Closeout review

### Evidence walkthrough

The [control](../../logs/browser-test-audit.md#react-compiler-after-the-clock-and-snapshot-fixes)
exposed extra work when both optimizations were off. The [production
comparison](../../logs/browser-test-audit.md#what-would-change-for-a-board-using-memo-today)
matched readings, diagnostics and gate identities. The compiled client
passed the previous clock and evidence regressions without opt-outs.

### Whole-change review

The results support automatic memoization for new code. Removing the
existing wrapper still costs browser work. The sample does not establish
a speedup for viewers or a predictable change in total gate duration.

## Result

[Recommend adoption with the wrapper](../../logs/browser-test-audit.md#recommendation-after-the-retest).
Removed the probe and compiler dependencies and verified the restored build.
