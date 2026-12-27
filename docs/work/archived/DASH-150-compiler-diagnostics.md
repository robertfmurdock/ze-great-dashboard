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

The [adopted Vite preset](../../../packages/client/vite.config.ts)
reported production transforms through React's temporary
[logger](https://react.dev/reference/react-compiler/logger).
Separately we compared [Biome](../../../biome.json) with
[React's recommended lint rules](https://react.dev/reference/eslint-plugin-react-hooks)
on the same client sources.

## Evidence

- Recheck Dashboard, PipelinePanel and ContributorSlot after
  [the reactive input fixes](DASH-147-react-inputs.md).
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

Keep Biome and the existing packaged checks. Use the
[targeted audit](../../logs/browser-test-audit.md#when-react-diagnostics-help)
when reviewing clock, ref or compiler changes.

## Execution log

Opened after [compiler adoption](DASH-149-react-compiler.md).
The packaged startup check proves the runtime loads on a cold navigation,
but cannot tell which individual components compiled.

Compared the adopted build and both linters in an isolated copy. Replayed
the old clock and Diagnostics sources to see which previously demonstrated
failures a contributor could have spotted.

## Closeout review

### Evidence walkthrough

- The logger distinguished the compiled PipelinePanel from its skipped
  child. Grouping by function separated 16 skips from 70 error events.
- Rendering a ref instead of the current prop added one precise location
  to React lint and one compiler failure. Biome accepted both versions.
- Only React lint identified the earlier render-time clock read. None of
  the tools flagged stale Diagnostics. The [packaged comparisons](DASH-147-react-inputs.md#test-walkthrough)
  remain essential. This audit made no new runtime regression claim.

### Whole-change review

React's rules add useful feedback. Repeated findings, a separate TypeScript
version and limited coverage of proven failures weigh against requiring
a second linter in editors or CI. Revisit if parser compatibility improves
and a focused rule repeatedly predicts failures missed by existing checks.

## Result

Findings only. No build, editor, dependency or gate changes. Investigate
the [snowman clock](../archived/DASH-154-snowman-clock.md) independently.
