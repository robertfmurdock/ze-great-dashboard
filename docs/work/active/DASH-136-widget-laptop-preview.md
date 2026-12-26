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

Follow the [tools guide](../../../packages/tools/README.md) from a clean
install. Use the existing module fixture, Playwright viewport and grid size
to add a 1366 × 768 laptop case alongside compact, wide and unavailable.
Show authors where to substitute their build, response and visible reading.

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

## Plan

1. Try the two-row case with the current fixture. If it cannot represent a
   short panel, bring RoB the measured bounds and the smallest alternatives
   before extending the harness API or adding publisher page support.
2. Ship the verified example and instructions together. Keep the guide
   usable before [DASH-31](DASH-31-vite-widget-plugin.md) ships.
