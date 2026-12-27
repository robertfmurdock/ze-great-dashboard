---

area: client
review: design
---

# DASH-151 — Keep the board readable when a React view throws

## Outcome

When one panel fails to render, viewers can identify the unavailable
panel and continue following live readings elsewhere on the board.

## Trust boundary

A rendering exception says nothing about upstream health. Never present
a failed view as healthy or expose exception text, stacks or credentials.
Preserve authentication, security notices and permission withdrawal.

## Feature flow

[Startup](../../../packages/client/src/main.tsx) catches synchronous
configuration failures. A descendant can throw later during rendering.
Trace [the board](../../../packages/client/src/App.tsx) through
[PanelRenderer](../../../packages/client/src/panel-registry.tsx).
Use [React error boundaries](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary)
to isolate a failed panel and the Diagnostics view. Give failures above
those views a safe board-level fallback. Keep ordinary polling errors
and widget protocol failures with their current owners.

## Evidence

- Start with two healthy panels. Make one renderer throw on an update.
  Reproduce the loss on current code, then show a named failure in its
  slot while the other panel advances on the next poll.
- Throw from Diagnostics and separately from the board shell. Verify
  the surviving readings or board-level message respectively. Include
  a private sentinel in the thrown error and check the fallback omits it.
- Demonstrate recovery on corrected input or explicit retry. A persistent
  fault must stay visible without a retry loop. Check that switching boards
  clears the old failure and cannot restore withdrawn content.

## Delivery

`[patch]` for visible failure handling. Keep fault injection in tests.
No changes to proxy authority or upstream status semantics.

## Plan

Reproduce a descendant failure first. Choose the smallest boundaries
and a predictable reset policy. Compare healthy and failed layouts at
compact and wall sizes, including accessible labels without color or motion.

## Execution log

Opened during the [React adoption](../archived/DASH-149-react-compiler.md)
review. The failure scope on a running board still needs reproduction.
