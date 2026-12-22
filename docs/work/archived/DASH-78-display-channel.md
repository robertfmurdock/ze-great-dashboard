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

[Display startup](../../../packages/client/src/widget-session.ts#L103) checks
the optional HTML pin and skips the request handshake. The [pinned weather
test](../../../e2e/widget-upgrades-deployments.spec.ts#L306) uses a real
publisher frame that actively greets the host. The [approved history
page](../../../examples/widgets/pages/v1.html#L47) uses the same greeting.

## Evidence

Reuse a working request page as the positive control for a greeting with a transferred port.
Exercise a controlled publisher display with the same greeting and an observable completion
signal. Observe both direct messages and port replies at the child, plus exchange requests. A
no-op listener or an immediate empty array cannot prove absence. Keep the host's unverified
label and [HTTP refusal](../../../e2e/widget-upgrades-deployments.spec.ts#L277).

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Complete. Use the existing pinned weather navigation and the existing
approved history case.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

Reused the checked display so the strongest HTML approval still has to
respect the channel boundary. Removed the indirect title sentinel from
both lobby widths. Ten focused display and v1 checks passed in 4.3 s
with one worker.

## Result

One active greeting replaces the passive check with no extra navigation.
Production behavior is unchanged.

## Closeout review

### Test walkthrough

The display collects window messages from document start. Once the forecast
appears, the child transfers a port. A test listener registered after the host
sends an end marker on each channel. Injecting both a direct message and a
port reply before those markers failed the received-message assertion with
both payloads. The test also observes widget exchanges and both HTML fetches.
The v1 history case needs a resource from its port to request checkout and
display 1 · 3 · 2. The separate publisher POST still checks 415.

### Whole-change review

Kept both weather layouts and host notices. The markers bound synchronous
greeting replies on each channel independently. They make no claim about
arbitrarily delayed messages. Moved navigation and listener installation
into setup so the child greeting is the single exercise.
