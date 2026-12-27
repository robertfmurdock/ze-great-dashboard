---

area: test-architecture
review: design
---

# DASH-150 — Decide how to surface React Compiler diagnostics

## Outcome

Decide which warnings would help contributors catch unsafe React patterns
early and whether that benefit justifies another lint tool alongside Biome.

## Trust boundary

A successful build can skip individual functions. A skipped function
alone proves neither a stale reading nor a worthwhile optimization.
Prioritize risks to visible readings over a compilation percentage.

## Feature flow

Repeat the [compiler investigation](../archived/DASH-146-react-compiler.md)
on the [adopted Vite preset](../../../packages/client/vite.config.ts).
Use React's [logger](https://react.dev/reference/react-compiler/logger)
to locate skips. Compare [Biome](../../../biome.json) with
[React's recommended lint rules](https://react.dev/reference/eslint-plugin-react-hooks)
on the same client sources.

## Evidence

- Recheck Dashboard, PipelinePanel and ContributorSlot after
  [the reactive input fixes](../archived/DASH-147-react-inputs.md).
  Separate unsupported syntax, lost optimizations and possible correctness faults.
- Try a reversible render-time ref read and a safe counterpart. Record which
  tools distinguish them, where feedback appears and what a contributor can fix.
  For any claimed user regression, demonstrate it in the compiled client.
- Compare actionable findings, duplicate noise, dependencies and check time.
  Explain whether occasional audits, editor feedback or a gate earn their cost.

## Delivery

`[none]` for a recommendation. Remove trial wiring. Apply the
[React tooling preference](../../agents/delivery.md#dependencies) and link
any proposed integration or specific repair from the findings.

## Plan

Capture current diagnostics first, then run the comparison and record
the smallest useful workflow, including keeping the existing checks if sufficient.

## Execution log

Opened after [compiler adoption](../archived/DASH-149-react-compiler.md).
The packaged startup check proves the runtime loads on a cold navigation,
but cannot tell which individual components compiled.
