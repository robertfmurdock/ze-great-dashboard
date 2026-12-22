---

area: test-architecture
review: standard
---

# DASH-100 — Check both Security layouts with one authenticated board

## Outcome

Keep a real delivery and crash on a signed-in board. Observe the long
statement and reachable Close control on laptop and wall without repeating
the entire authentication and delivery setup for geometry alone.

## Trust boundary

[The original defect](../archived/DASH-9-widget-policy.md#execution-log) hid Close
on a laptop. Preserve the first opening at 1280 × 720 and actual visibility
at 3840 × 2160. The observed requests must still establish which data reached
each recipient and which credentials the policy host did not get.

## Feature flow

[Two recipients](../../../e2e/oidc-session.spec.ts#L383) send real receipts.
One crashes. Change the live policy, then [open Security](../../../e2e/oidc-session.spec.ts#L614)
on the laptop with the keyboard. Measure the populated dialog there and
resize the same page to check the wall layout.

## Evidence

Compare the two cold examples with one board across the same sizes. Keep
each geometry observation tied to the fully populated dialog. Make a
viewport-specific Close failure and a changed disclosure fail independently.

## Delivery

`[none]` Existing Playwright run only. Do not weaken credential or data checks.

## Plan

Complete. One authenticated board exercises both sizes.

## Execution log

The two setups took 1.36s and 1.20s in the local 223-case main run.
Their exercises each took 30ms.

Kept the first opening at the resolution of the original defect. Wait
for both recipients before changing the live policy. Observe full button
intersection and dialog overflow at each size.

## Result

One sign-in and one board start removed. Over three repetitions on one
worker, six cases in 6.1s became three in 3.6s. Final Testmints setup,
exercise and verification summed to 1.85s, 0.22s and 0.28s.

## Closeout review

### Test walkthrough

Both verified statements must appear before resize. The wall check
matches each to its recipient alongside delivery, crash, permissions and
credential exclusions. Clipping Close at each size independently changed
its visible ratio from one to zero. Changing the crashed statement failed
the recipient check.

### Whole-change review

Viewport size affects CSS here. Reusing the dialog keeps the same
recipients and evidence. The wall layout no longer has an independent
cold start. An opening bug specific to 4K could escape this example.
