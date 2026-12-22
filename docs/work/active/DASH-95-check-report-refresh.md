---

area: test-architecture
review: standard
---

# DASH-95 — Follow one focused check through refresh and completion

## Outcome

A viewer can follow one focused disclosure as its report grows and then
completes. Make the two transitions explicit without repeating the first poll.

## Trust boundary

A new element can show the right text while losing keyboard focus. Final focus
alone misses an intermediate loss. A passing text comparison can hide overflow.

## Feature flow

[The failed workflow cases](../../../e2e/github-checks.spec.ts#L665) start from
the same focused disclosure. The second replays a long task update in setup
before testing completion. [The compact layout](../../../e2e/github-checks.spec.ts#L141)
also reloads a board to change a task suffix.

## Evidence

Exercise both polls on one board. Capture live focus, width, sibling, retained
warnings and task text after the first update, then focus and the remaining
preview after completion. Prove intermediate focus loss and stale completion
each fail even if the other state looks correct. Retain the distinct keyboard
open and touch geometry checks.

## Delivery

`[none]` Existing main Playwright and client cases only.

## Plan

Compare a single journey with two short isolated examples. Keep the journey
if both failures remain easy to diagnose. For the suffix pair, trace formatting
and measure the rendered widths. Keep both only if they expose different
failures. Preserve any distinct formatting rule at its actual owner.

## Execution log

The [review](../../logs/browser-test-audit.md#which-behavior-needs-which-environment)
found about 1s summed for the two refresh cases on CI. A shared journey saves
one setup only. Clarity and intermediate evidence decide whether it earns its keep.
