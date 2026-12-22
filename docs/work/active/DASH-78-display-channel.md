---

area: test-architecture
review: standard
---

# DASH-78 — Prove a display receives no Dashboard channel

## Outcome

Give maintainers direct evidence that an approved external display cannot receive a request
channel.

## Trust boundary

Opening a page and refusing an unrelated HTTP POST say little about messages sent to that
frame. Keep the real display origin, approval and sandbox.

## Feature flow

[Display startup](../../../packages/client/src/widget-session.ts#L103) bypasses the request
handshake. The [weather test](../../../e2e/widget-upgrades-deployments.spec.ts#L218) sets a
title on incoming messages but checks the child document title. A passive display never asks
for a port.

## Evidence

Reuse a working request page as the positive control for a greeting with a transferred port.
Exercise a controlled publisher display with the same greeting and an observable completion
signal. Observe both direct messages and port replies at the child, plus exchange requests. A
no-op listener or an immediate empty array cannot prove absence. Keep the host's unverified
label and [HTTP refusal](../../../e2e/widget-upgrades-deployments.spec.ts#L280).

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Replace the unused sentinel with one active browser witness in the existing publisher
fixtures. Send a harmless test payload down the forbidden path as a reversible fault and
require the intended assertion to catch it. Restore and check the approved request case and
both weather layouts.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
