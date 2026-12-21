---

area: remote-panels
review: allowlist
---

# DASH-38 — Approve a publisher page without sharing board data

## Outcome

A team can put a weather display or a decorative application on its board.
The publisher can also show setup instructions before an account is connected
([#120](https://github.com/robertfmurdock/ze-great-dashboard/issues/120)).
No invented engineering signal, dummy endpoint or secret is needed.

## Trust boundary

The administrator approves the exact release and dedicated HTTPS origin.
The board author selects it. The publisher runs its own application and can
contact its own services. It can observe a browser visit and use its own
storage. Approval alone gives it no Dashboard readings, board configuration,
viewer identity or proxy access. Publicly reachable information remains public.

A future opt-in for selected board data needs a concrete use case and separate
owner review of recipient, fields, disclosure and withdrawal. Revisit
[reading grants](../archived/DASH-19-widget-reading-grants.md) then.
Do not add a general board export or infer data consent from page approval.

## Feature flow

The [board schema](../../../packages/shared/src/board-config.ts) admits
`publisher-page` only in preview. Its strict `page` contains a manifest and
pin. The [manifest](../../../packages/shared/src/widget-manifest.ts) requires
`mode: page` and `disclosure: none`. The [allowlist](../../../packages/server/src/allowlist.ts)
checks the pin and exactly one matching display grant. The
[board route](../../../packages/server/src/app.ts) marks approved bindings.
The [renderer](../../../packages/client/src/WidgetRequestPanel.tsx) refuses
unconfirmed approvals and Dashboard's own origin before publisher contact.
The [session](../../../packages/client/src/widget-session.ts) verifies the
policy and HTML, then navigates without listening for a channel.

```mermaid
flowchart LR
  Admin[Administrator approval] --> Match{Exact page and pin?}
  Board[Selected page] --> Match
  Match -->|No| Block[Explain refusal]
  Match -->|Yes| Verify[Browser checks policy, HTML and origin]
  Verify -->|Pass| Page[Publisher display]
  Page --> Weather[Publisher's weather service]
```

The publisher controls navigation bytes. The host shows download failures
and labels content unverified. It makes no readiness, health or age claim.

## Plan

Complete for incubation. Review any graduation separately.

## Execution log

RoB approved the explicit declaration and strict `display_only: true`,
`page_origin`, `integrity` entry in `WIDGET_GRANTS`, then reviewed and
approved the allowlist for incubation. See [decision](../../logs/remote-panels.md#2026-12-21--display-only-publisher-approval).

## Closeout review

### Test walkthrough

- [Display-only pages](../../../packages/shared/test/config/widget.test.ts#L95)
  initially caught loose panels accepting disabled input and forged approval.
  Changed disclosure and mode are refused independently. [Packaged validation](../../../scripts/test-packaged-configuration.mjs#L71)
  checks validation and packaging in both modes. [Weather grant pins the packaged page and policy](../../../scripts/published/client.test.mjs#L52)
  checks extracted bytes against the example.
- [Display-only authority](../../../packages/server/test/widget-request.test.ts#L697)
  pairs a working request with a display on the same origin. Changed bytes,
  pin, origin, duplicate grants, withdrawal and missing bearer isolate the
  decisions. The same JSON body succeeds on the request route and gets 403
  with zero upstream calls on the display route.
- [Board warnings](../../../packages/client/test/BoardWarnings.test.tsx#L25)
  isolate preview off and shared origin. [Security details](../../../packages/client/test/SecurityDetails.test.tsx#L19)
  checks publisher control and data exclusions.
- [Display-only publisher](../../../e2e/widget-upgrades.spec.ts#L832)
  exercises packaged Chromium at 1280×720 and 3840×2160. A sample forecast
  fits beside a failing GitLab pipeline. Checks cover publisher paths,
  private headers, referrer, messages, changed policy and HTML, HTTP failure
  and withdrawal on reload. Mixed content blocked an initial direct attempt.
  Routing HTTPS to the packaged HTTP fixture exposed rejection of the frame's
  simple POST (415) with no GraphQL calls.

### Whole-change review

A dedicated renderer reuses verification and sandboxing. Separate grants
keep request, reading and display authority independent. The example is
static. Browser evidence uses controlled origins and a viewer cookie. Live identity providers were outside this check. A blocked navigation may still leave an empty frame.

## Result

Delivered the [operator guide](../../board-configuration.md#approve-a-display-only-page)
and packaged example for preview. No public release, deployment, anonymous
proxy or optional board export was part of this work.
