---

area: client
review: design
---

# DASH-149 — Enable React Compiler while keeping existing panel memoization

## Outcome

Let the compiler reuse work in new dashboard components and hooks.
Keep the existing optimizations whose removal would increase poll cost.
[The retest](DASH-148-compiler-retest.md) found comparable
runtime behavior with a larger download and longer client build.

## Trust boundary

A stable reference can hide a changed reading. Preserve the clock and
diagnostic snapshots, permission withdrawal and motion controls. Keep
the compiler enabled for the affected components without opt-outs.

## Feature flow

The [client build](../../../packages/client/vite.config.ts) follows
[React's Vite guidance](https://react.dev/learn/react-compiler/installation#vite).
The [tested tools](../../logs/browser-test-audit.md#which-code-compiled)
run in development and production builds. Opening a packaged board loads
the generated entry, whose compiler runtime import resolves through the
existing [React prefix](../../../packages/client/vite-cdn.ts). Vite serves
the runtime locally during development.

## Evidence

- Verify the generated output uses the compiler and the cold browser
  loads the runtime. Remove the transform temporarily to prove the
  compiler check distinguishes a successful uncompiled build.
- Run the [clock and diagnostic scenarios](DASH-147-react-inputs.md)
  and the full gate. Check packaged Pause, grant withdrawal and stale
  response behavior. Source-only tests cannot establish compilation.
- Compare the client build and transfer costs against the
  [retest](../../logs/browser-test-audit.md#what-would-change-for-a-board-using-memo-today).
  Investigate material differences before shipping.

## Delivery

`[patch]` changes shipped client assets. The [contributor guide](../../contributing.md#react-compiler)
covers the three development dependencies, automatic memoization and
rollback by reverting the integration. No operator configuration.

## Plan

Complete. Adopted the default preset without opt-outs.

## Execution log

Opened from the [recommendation](../../logs/browser-test-audit.md#recommendation-after-the-retest).
Extended the existing cold navigation before changing Vite. Compared
the generated code and [served builds](../../logs/browser-test-audit.md#enabling-react-compiler).

## Closeout review

### Test walkthrough

- [The production client loads and renders with CDN modules](../../../e2e/client-startup.spec.ts#L7)
  records successful script responses before navigating once. The
  uncompiled build rendered the public board and footer without errors
  but lacked the mapped compiler runtime. The compiled build loaded it.
  Inspecting the emitted cache calls separately established where the
  compiler applied.
- [Bloom](../../../e2e/running-animations.spec.ts#L425) catches up between
  polls and [markers](../../../e2e/running-animations.spec.ts#L473) advance.
  The [stalled mount](../../../e2e/remote-panel.spec.ts#L429) updates the
  open Diagnostics count and summary to match the export after timeout.
  These caught the [earlier compiled regressions](DASH-147-react-inputs.md#test-walkthrough).
- [Pause](../../../e2e/running-animations.spec.ts#L117) stops a running
  animation while keeping status readable. [Grant withdrawal](../../../e2e/widget-upgrades-deployments.spec.ts#L12)
  removes the private frame on the next poll. A [two-minute-old reply](../../../e2e/widget-upgrades-pages.spec.ts#L477)
  stays visible with matching age and stale warning.

### Whole-change review

The existing React pin supplies the runtime. No new CDN rules or
application exceptions were needed. Kept [PanelRenderer](../../../packages/client/src/panel-registry.tsx#L95)
and other manual memoization because the trial showed a cost to removing
the wrapper. One extra assertion uses the existing release navigation.

## Result

The full gate passed with live Auth0 token acceptance skipped for
unavailable credentials. Build and download costs matched the retest.
No claim of a visible speedup or live deployment.
