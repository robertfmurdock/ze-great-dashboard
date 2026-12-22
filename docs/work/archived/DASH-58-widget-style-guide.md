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

Complete. Publishers can adopt or remove the recipe independently.

## Execution log

Opened as an opt-in authoring improvement. Automatic theme synchronization
has no demonstrated requirement.

## Closeout review

### Evidence walkthrough

Temporary Chromium fixtures on the packaged names and lobby boards used
the [recipe](../../widget-author.md#match-the-dashboard-palette) in a
pinned request module and a standalone display. Both added a button and
a 45-character word. In 796 × 194 and 360 × 194 slots the 794px and 358px
frames used 16.73px and 16px type. The word wrapped without horizontal
overflow. Tab showed a white 2px outline and the entire control remained
visible. Computed white on the raised surface gave 17.4:1 contrast, the
page warning 10.1:1 and white on the publisher override 18.5:1.

Using only the host’s `--surface-raised` failed the module surface assertion
at 360px with transparent instead of #1a1a19. Restoring the local fallback
passed all four comparisons. Removing the stylesheet restored the original
colors, font size and bounds in each frame.

### Whole-change review

Short readings initially left a strip of white below the dark surface.
A viewport minimum height with padding inside it and zero page margin
filled the frame in all four views. Host disclosures remained separate.

## Result

Publishers can copy the dark palette without a dependency or new grant.
They control updates and remain responsible for contrast after edits.
