---

area: test-architecture
review: standard
---

# DASH-96 — Pin the two Security failure disclosures at the component

## Outcome

Protect the [DASH-83 decisions](../archived/DASH-83-widget-disclosure-contract.md)
without another sign-in or board start.

## Trust boundary

A module’s unverified statement and a display-only page’s explicitly unverified
policy link have different meanings. A failed HTML check and a later navigation
after a match also require different labels.

## Feature flow

[WidgetPermissions](../../../packages/client/src/widget-presentation.tsx)
receives current session evidence. [SecurityDetails tests](../../../packages/client/test/SecurityDetails.test.tsx)
already render its display states and replacement panel.

## Evidence

Use the same panel with a verified statement and a failed verification on separate
mount attempts. Check both the text and presence or absence of the live link.
For a pinned display transition from ready to navigation failure. Assert the
match becomes unconfirmed, the navigation warning appears and the unverified
display link survives. Keep the distinct pageCheck example.

## Delivery

`[none]` Extend existing client cases. No product, policy or browser changes.

## Plan

Check the fault controls first. Expose a live link without a verified statement,
then retain a stale HTML match on navigation. Each intended assertion must fail
independently. Restore and check the focused client suite.

## Execution log

[The review](../../logs/widget-test-review.md#what-security-can-say) found
existing evidence for adjacent states without both precise assertions.
