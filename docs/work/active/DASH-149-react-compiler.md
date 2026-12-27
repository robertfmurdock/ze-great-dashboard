---

area: client
review: design
---

# DASH-149 — Enable React Compiler while keeping existing panel memoization

## Outcome

Let the compiler reuse work in new dashboard components and hooks.
Keep the existing optimizations whose removal would increase poll cost.
[The retest](../archived/DASH-148-compiler-retest.md) found comparable
runtime behavior with a larger download and longer client build.

## Trust boundary

A stable reference can hide a changed reading. Preserve the clock and
diagnostic snapshots, permission withdrawal and motion controls. Keep
the compiler enabled for the affected components without opt-outs.

## Feature flow

Use [React's Vite guidance](https://react.dev/learn/react-compiler/installation#vite)
and the [tested versions](../../logs/browser-test-audit.md#which-code-compiled)
in the [client build](../../../packages/client/vite.config.ts). Keep compiler
tools in development dependencies. Verify the pinned React runtime loads
through the [import map](../../../packages/client/vite-cdn.ts) in the
packaged dashboard and check local development startup.

## Evidence

- Verify the generated output uses the compiler and the cold browser
  loads the runtime. Remove the transform temporarily to prove the
  compiler check distinguishes a successful uncompiled build.
- Run the [clock and diagnostic scenarios](../archived/DASH-147-react-inputs.md)
  and the full gate. Check packaged Pause, grant withdrawal and stale
  response behavior. Source-only tests cannot establish compilation.
- Compare the client build and transfer costs against the
  [retest](../../logs/browser-test-audit.md#what-would-change-for-a-board-using-memo-today).
  Investigate material differences before shipping.

## Delivery

Keep the existing PanelRenderer wrapper and other manual memoization.
Explain the three build dependencies, automatic memoization for new code
and rollback by reverting the integration. No operator configuration.

## Plan

Integrate the Vite preset, verify the generated and served client, then
record the development and release checks with the adoption decision.

## Execution log

Opened from the [recommendation](../../logs/browser-test-audit.md#recommendation-after-the-retest).
