---

area: remote-panels
review: standard
---

# DASH-37 — Explain why a publisher page cannot load

## Outcome

A viewer seeing a blocked panel knows who can help. In
[#119](https://github.com/robertfmurdock/ze-great-dashboard/issues/119)
the warning left a signed-in viewer wondering whether the publisher refused them.

## Trust boundary

Dashboard can identify its own origin and whether it received positive approval.
Missing approval alone cannot identify a missing grant, missing bearer or viewer
problem. Keep private policy details out of the warning. Preserve the refusal.

## Feature flow

[WidgetRequestPanel](../../../packages/client/src/WidgetRequestPanel.tsx)
currently combines both cases. Explain a shared origin first, since a grant
cannot fix it. Otherwise say Dashboard couldn't confirm page approval.
Direct viewers to Security → External widgets when available and to the
board administrator otherwise. Keep a short warning with a glyph on the wall
and make longer instructions accessible by keyboard and touch.

## Evidence

The [unapproved page scenario](../../../e2e/widget-upgrades.spec.ts)
checks the ambiguous text and absence of publisher contact. Start with an
approved page, then remove approval. Reproduce the missing guidance before
changing the panel. Keep zero publisher contacts, frames and widget exchanges
for that panel. Exercise a same-origin URL separately and check the remedy
calls for a dedicated publisher origin. Neither case should expose credentials
or claim the publisher refused the viewer.

## Plan

Compare current and proposed warnings in compact and wall layouts.
Ship the panel fix and updated tests together under both preview settings,
retaining rejection of disabled widget input. No permission changes.
