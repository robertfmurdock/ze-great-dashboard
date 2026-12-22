---

area: test-architecture
review: design
---

# DASH-97 — Does a phone layout check need a polling board?

## Outcome

Decide whether a production panel with supplied readings is a simpler
Chromium fixture for layout tests. Use one timed pilot before changing a family.

## Trust boundary

A component can receive ideal inputs even if the board never supplies them.
A recreated sizing box could pass while the actual grid clips content. A
special bundle may cost more to build and maintain than isolated board starts.

## Feature flow

[Polling and rendering](../../../packages/client/test/test-direction-polling.test.tsx)
have separate examples. [App](../../../packages/client/src/App.tsx#L148) passes
direction per panel. [The touch case](../../../e2e/board-interactions.spec.ts#L174)
gets there by controlling two readings before it resizes and taps.

## Evidence

Compare identical production styles, panel container, viewport sizes, font
geometry, chart visibility and tooltip bounds. Break the App prop handoff,
then break phone fit independently. Both must fail in the proposed set.
Measure cold preparation and repeated phase costs in the existing worker
against the clock-controlled baseline. Count extra fixtures as costs.

## Delivery

`[none]` Reversible experiment inside existing Playwright discovery. No
production test seam, new browser runner or parallel verification path.

## Plan

First check whether an existing App example detects a missing direction.
Close that gap at composition if feasible. Try the real renderer with a
supplied direction and envelope only if production sizing can be reused.
Retain the board if the pilot hides wiring, duplicates CSS, adds net
complexity or cannot recover its preparation cost across actual candidates.

## Execution log

The [independent review](../../logs/browser-test-audit.md#which-behavior-needs-which-environment)
challenged the assumption that even a controlled poll belongs in layout setup.
