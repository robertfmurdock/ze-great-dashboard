---

area: remote-panels
review: design
---

# DASH-58 — Offer publishers an optional dashboard style palette

## Outcome

A publisher can match dashboard typography, surfaces, spacing and status
treatments from a small copyable recipe, or keep a completely independent
design. No SDK, build tool or network dependency is required.

## Trust boundary

A matching appearance conveys no approval. Reserve status colors for
meaning paired with text and symbols. Keep Dashboard’s evidence outside
the frame. No viewer information, credentials, new permissions or message
channel are needed to share public design values.

## Feature flow

[Dashboard styles](../../../packages/client/src/styles.css) define a dark
palette and type scale. [Module frames](../../../packages/server/src/widget-frame.ts)
and publisher documents do not inherit the host stylesheet. Give authors a
scoped recipe in the [widget guide](../../widget-author.md) with local
fallbacks and examples for a module and a standalone page. Explain how to
size type against the frame and how to override or remove the recipe.

## Evidence

Apply the published recipe to independent fixture content through the
existing author interfaces. Compare it alongside the board at 796 × 194
and 360 × 194. Check computed foreground and surface contrast, keyboard
focus, long text and a publisher override. Remove the recipe and verify
the original appearance returns. A recipe relying on host-only variables
must fail the isolated-frame comparison. Record what a static snapshot
cannot follow automatically.

## Delivery

`[none]` for author guidance and fixture evidence. Start with the current
dark theme. A live theme API would require a separate owner decision,
preview contract and off/on evidence. No consumer migration or adoption gate.

## Plan

1. Compare unstyled and styled fixtures, verify the snippet under existing
   frame policies and publish the smallest recipe that works in both contexts.

## Execution log

Opened as an opt-in authoring improvement. Automatic theme synchronization
has no demonstrated requirement.
