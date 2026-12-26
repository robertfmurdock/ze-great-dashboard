---

area: remote-panels
review: standard
---

# DASH-136 — Show authors how to check a two-row widget on a laptop

## Outcome

An author running the [installed example](../../../examples/widget-test/queue.spec.mjs)
can tell whether a reading is visible before scrolling. The compact example
uses four rows. [#127](https://github.com/robertfmurdock/ze-great-dashboard/issues/127)
exposed clipping on a five-column, two-row panel.

## Trust boundary

Dashboard allocates the frame and shows request status. The author checks
their content. A successful reply and text in the DOM cannot establish
legibility. Keep the [packaged board regression](../../../e2e/widget-upgrades-pages.spec.ts#L521)
for the original six-name case and session continuity.

## Feature flow

The [tools guide](../../../packages/tools/README.md#test-a-request-module-in-chromium)
takes an author from the installed files to a laptop preview.
[showWidget](../../../examples/widget-test/dashboard.mjs) loads the
[queue module](../../../examples/widget-test/queue.mjs) on a local board.
The module renders the supplied count or its unavailable message.
The spec checks the output inside the frame before any interaction.

## Evidence

- Measure the actual panel and frame before editing the example. Compare
  with [DASH-131](../archived/DASH-131-shallow-request-widgets.md#result).
  Report any allocation difference. A matching grid size alone proves little.
- Run the packed example. Check the entire reading is visible through the
  frame and outer panel on initial load. Temporarily push it below the
  visible area and confirm the visibility assertion fails while text matches.
  Restore and review the laptop, wide and failure views in Chromium.

## Delivery

`[none]` for an example and guide using existing options. Keep it runnable
without Vite. No host sizing protocol or new public preset.

## Closeout review

### Test walkthrough

[Two rows on a laptop without scrolling](../../../examples/widget-test/queue.spec.mjs#L27)
sets the viewport before loading the module with a five-column, two-row slot.
Temporarily translating the output down by 100vh left “42 open” intact.
The [shared assertion](../../../examples/widget-test/queue.spec.mjs#L7)
passed the text check and failed with intersection ratio zero. Restoring
the module passed all four cases in the [offline install](../../../scripts/test-widget-install.mjs).

### Whole-change review

Before editing the example, Chromium measured a 546.5 × 85.7px panel,
matching the [packaged board](../../logs/remote-panels.md#2026-12-22--clipped-names-on-a-two-row-board).
The module frame measured 256.3 × 83.7px, about 14px narrower than
[DASH-131’s 270 × 84px page](DASH-131-shallow-request-widgets.md#whole-change-review).
The installed fixture exercises a similarly short frame. The packaged
roster still owns the six names and pending refresh across resize.

Chromium showed the laptop count between the request status and Details.
Compact and wide kept the zero and five-digit counts below the header.
The outage showed both Request failed and the module’s Unavailable message.

## Result

The installed example and guide now cover the laptop case independently of
[DASH-31](../active/DASH-31-vite-widget-plugin.md). No fixture API or
runtime changes. Authors still need to inspect their own content for overlap
and readability.
