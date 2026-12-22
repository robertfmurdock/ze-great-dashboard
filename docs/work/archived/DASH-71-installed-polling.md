---

area: test-architecture
review: standard
---

# DASH-71 — Drive installed widget updates without waiting for real polling intervals

## Outcome

Keep real installed delivery while reducing serial waits for a second reading.

## Trust boundary

An advanced clock cannot establish a completed upstream call. Preserve credential isolation and a fresh mutable host per case.

## Feature flow

The [installed contract](../../../scripts/widget-install/contracts.spec.mjs) loads a queue. Its timer polls the proxy and the next result changes the frame.

## Evidence

With an observed initial reading, change the reply or revoke the credential and trigger the poll. Verify the replacement and the anonymous request headers. A missing poll must fail.

## Delivery

`[none]` Test and contributor evidence only. Keep the existing runners.

## Plan

Complete. Keep the existing installed runner with controlled polling in three cases.

## Execution log

Opened from the [Playwright review](../../logs/browser-test-audit.md).

Pausing time before navigation prevented the initial visible reading in all three
cases. Discarded that run. Installing a running clock lets startup complete before
advancing the [one-second interval](../../../examples/widget-test/widget.mjs#L33).

## Result

One-worker standalone Playwright through `node scripts/test-widget-install.mjs`
ran the same 24 cases. The three updates together took about 6.7s before and
2.7s and 3.6s after restoration. The suite took 20.2s before and 16.8s and
20.2s after. The prior full-gate installed stage varied from 24.5s to 38.9s.
These local measurements support shorter update cases. They cannot establish
a repeatable gate improvement or attribute a gain to Testmints phase timings.

## Closeout review

### Test walkthrough

The 24 installed cases at `c2b1ee9` break down as follows. Line numbers refer to the
baseline [contracts](../../../scripts/widget-install/contracts.spec.mjs) unless noted.

- Keep the three [starter cases](../../../examples/widget-test/queue.spec.mjs#L12)
  for compact, wide and unavailable rendering from an installed package.
- Keep five preview cases (20, 30, 52 and two at 78). The real fixture hands off
  resource, thrown error and original request text. Two widths prove column sizing.
- Keep eight delivery cases (324, 370, 384, 395, three at 447 and 457). Browser
  traffic and frame evidence cover bearer isolation, redirects, page approval and
  image policy. The installed host exercises missing credentials and untrusted TLS
  alongside rejection of a substituted dependency before delivery.
- Shorten three browser cases (343, 405, 415). After the first reading, arrange
  [anonymous replacement](../../../scripts/widget-install/contracts.spec.mjs#L342),
  [private replacement or revocation](../../../scripts/widget-install/contracts.spec.mjs#L402).
  Advance time once. Await the changed output and verify repeat upstream contact.
  Anonymous calls must omit viewer credentials. Revocation must still send the
  configured bearer. Temporarily disabling interval registration in the frame
  left all three outputs at `3 open` and failed each replacement assertion.
- Keep five without Chromium (two at 474, 490 and two at 516). Signed viewer
  admission uses HTTP. Disposal and preview-off startup require the real process.

### Whole-change review

Clock advancement triggers scheduled work without asserting exact cadence. Live
status and API calls still establish completion. Keep fresh keys because each
local issuer uses its own TLS and signing material. No package or runner change.
