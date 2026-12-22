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
receives evidence for the same panel as its state changes. The
[component cases](../../../packages/client/test/SecurityDetails.test.tsx#L73)
start with a matched display and a verified statement respectively.
The existing pageCheck case still covers a failed download.

## Evidence

Use the same panel with a verified statement and a failed verification on separate
mount attempts. Check both the text and presence or absence of the live link.
For a pinned display transition from ready to navigation failure. Assert the
match becomes unconfirmed, the navigation warning appears and the unverified
display link survives. Keep the distinct pageCheck example.

## Delivery

`[none]` Extend existing client cases. No product, policy or browser changes.

## Plan

Complete. Keep both transitions in the client project.

## Execution log

[The review](../../logs/widget-test-review.md#what-security-can-say) found
existing evidence for adjacent states without both precise assertions.

Used the existing display board and module grant. Each example changes
only the session evidence passed to the component.

## Result

Two client cases protect the [owner decisions](../../logs/widget-test-review.md#what-security-can-say).
No additional sign-in, network exchange or dashboard start.

## Closeout review

### Test walkthrough

For the display, navigation leaves a warning and unconfirmed HTML but
retains the explicitly unverified policy link. Retaining the match failed
the label assertion. For the module, failed integrity removes the earlier
statement and its URL. Exposing the original URL failed verification
even if the label changed.

### Whole-change review

These examples start with evidence the client can actually receive.
They check how the component presents it. Existing browser and session
coverage still owns delivery, verification and navigation.
