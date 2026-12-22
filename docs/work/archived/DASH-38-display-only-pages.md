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

The administrator approves the exact HTTPS URL on a dedicated origin.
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
`publisher-page` only in preview. Its strict `page` contains just the URL.
The [grant schema](../../../packages/shared/src/widget-manifest.ts) requires
the same URL, `display_only: true` and a public HTTPS policy link.
The [allowlist](../../../packages/server/src/allowlist.ts) matches exactly one
entry. The [board route](../../../packages/server/src/app.ts) passes that
approval to the browser, including any administrator-supplied HTML pin.
The [renderer](../../../packages/client/src/WidgetRequestPanel.tsx) refuses
unconfirmed approvals and Dashboard's own origin before publisher contact.
The [session](../../../packages/client/src/widget-session.ts) opens no channel.
[Security details](../../../packages/client/src/widget-presentation.tsx)
reports the check and links to the external policy without fetching it.

```mermaid
flowchart LR
  Admin[Display grant] --> Match{One exact URL match?}
  Board[Selected URL] --> Match
  Match -->|No| Block[Explain refusal]
  Match -->|Yes| Pin{Admin supplied HTML pin?}
  Pin -->|No| Page[Publisher display]
  Pin -->|Yes| Verify[Check HTML download]
  Verify -->|Pass| Page
  Verify -->|Fail| Block
```

The publisher controls navigation bytes. The host shows download failures
and labels content unverified. It makes no readiness, health or age claim.

## Plan

Complete for incubation. Review any graduation separately.

## Execution log

RoB approved the explicit declaration and strict `display_only: true`,
`page_origin`, `integrity` entry in `WIDGET_GRANTS`, then reviewed and
approved the allowlist for incubation. See [decision](../../logs/remote-panels.md#2026-12-21--display-only-publisher-approval).

Reopened on 2026-12-21 after RoB questioned the three required hashes.
The [simpler display contract](../../logs/remote-panels.md#2026-12-21--optional-display-check)
supersedes the initial display approval. RoB reviewed and approved the revised
allowlist for incubation. Request pages keep their original rules.

## Closeout review

### Test walkthrough

- [Display-only pages](../../../packages/shared/test/config/widget.test.ts#L95)
  initially caught loose panels accepting disabled input and forged approval.
  Board-supplied approvals, pins and policy URLs are refused independently. [Packaged validation](../../../scripts/test-packaged-configuration.mjs#L71)
  checks validation and packaging in both modes. [Weather display needs only its URL and an administrator policy link](../../../scripts/published/client.test.mjs#L52)
  checks extracted bytes against the example.
- [Display-only authority](../../../packages/server/test/widget-request.test.ts#L697)
  pairs a working request with a display on the same origin. Changed path, query,
  origin, conflicting grants, withdrawal and missing bearer isolate the
  decisions. The same JSON body succeeds on the request route and gets 403
  with zero upstream calls on the display route.
- [Board warnings](../../../packages/client/test/BoardWarnings.test.tsx#L25)
  isolate preview off and shared origin. [Security details](../../../packages/client/test/SecurityDetails.test.tsx#L19)
  checks the policy link and disabled, pending, matched and failed HTML checks.
- [Display-only publisher](../../../e2e/widget-upgrades-deployments.spec.ts#L189)
  exercises packaged Chromium at 1280×720 and 3840×2160. A sample forecast
  fits beside a failing GitLab pipeline. Checks cover publisher paths,
  private headers, referrer, messages, changed HTML, HTTP failure and
  withdrawal on reload. The unpinned case makes one navigation. The pinned
  case adds a check. Neither fetches the policy. Mixed content blocked an initial direct attempt.
  Routing HTTPS to the packaged HTTP fixture exposed rejection of the frame's
  simple POST (415) with no GraphQL calls.

### Whole-change review

A dedicated renderer reuses optional HTML verification and sandboxing. Separate grants
keep request, reading and display authority independent. The example is
static. Browser evidence uses controlled origins and a viewer cookie. Live identity providers were outside this check. A blocked navigation may still leave an empty frame.

## Result

Delivered the [operator guide](../../board-configuration.md#approve-a-display-only-page)
and packaged example for preview. No public release, deployment, anonymous
proxy or optional board export was part of this work.
