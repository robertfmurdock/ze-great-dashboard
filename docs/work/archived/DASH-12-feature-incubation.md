---

area: remote-panels
review: design
---

# DASH-12 — Introduce feature incubation by moving remote widgets behind one switch

## Outcome

An operator can try work in progress with `ENABLE_PRERELEASE_FEATURES=true` on
the same release everyone else runs. With it absent or false, the dashboard
offers only supported behavior. Incubating contracts may change or disappear
without compatibility guarantees. Security, evidence quality and release checks
apply in both modes. [Rob's decision](../../logs/agent-guidance-principles.md#feature-incubation--2026-12-16)
applies beyond widgets. Teach agents how to use it as part of this change.

## Trust boundary

Ownership over extraction. Only the operator enables the shared mode. No flag
per feature, environment name, separate build or release channel. Enabling it
makes all incubating features available. Each widget still needs explicit board
configuration, a reviewed pin and the existing isolation and disclosure controls.
A board, modeline, query or browser setting cannot enable the mode. Never
silently ignore a widget or send data to code the operator did not authorize.

Move the whole-panel widget configuration, author API, frame, renderer and
showcase together. Preserve ordinary scalar HTTP and pipeline panels, including
[opt-in built-in contributor names](../../board-configuration.md#head-commit-names-on-github-actions),
in both modes. Leave unrelated adapters and demos alone. No new proxy authority.

## Feature flow

[DASH-6](DASH-6-remote-panel.md#result) originally accepted widgets by
default. The new flow follows Coupling's shared runtime switch and schema extension
pattern. Promotion removes one feature's gate while leaving the switch for others.

```mermaid
flowchart LR
  Operator --> Mode{Prerelease enabled?}
  Mode -->|Off| Standard[Supported schema]
  Mode -->|On| Extended[Supported plus incubating schema]
  Standard -->|Widget configured| Error[Actionable validation failure]
  Standard -->|Ordinary board| Builtin[Built-in panels]
  Extended -->|Ordinary board| Builtin
  Extended -->|Valid widget| Host[Host evidence and Security details where available]
  Host -->|Disabled client| Warning[Source evidence and disabled warning]
  Host -->|Enabled client| Frame[Sandbox checks module pin before execution]
  Frame -->|Failure| Disclosure[Report failure alongside configured permissions]
```

## Delivery

Rob approved a one-time `[minor]` migration for the published 0.35.x contract.
[CI](../../../.github/workflows/main.yml#L99) uses Tagger. Against 0.35.1, local
`calculate-version` matching the planning subject as major or minor calculated
1.0.0 or 0.36.0 respectively, with the ahead-of-remote snapshot suffix.
The [incubation rules](../../contributing.md#feature-incubation) apply prospectively.

## Plan

Reopened after `88569c9` to review repeated decisions, disclosure accuracy,
test ownership and CI terminology. Follow-up complete.
[DASH-9](../archived/DASH-9-widget-policy.md#plan) owns the
policy pin next, then [DASH-7](../archived/DASH-7-pipeline-contributors.md#plan)
owns the separately consented slot and second showcase. Require owner review
after both before promotion. The [1.0 commitment](../../1.0-commitment.md) remains open.

## Result

Operators can [opt in or roll back](../../board-configuration.md#enable-or-roll-back-widgets)
without changing builds. New widget requests fail closed. Already running code
and delivered data cannot be recalled. [Migration evidence](../../logs/remote-panels.md#2026-12-16--widget-incubation)
uses a published fixture because no affected consumer board was available.
[Follow-up review](../../logs/remote-panels.md#2026-12-16--incubation-follow-up)
corrected two misleading disclosures and reserved incubation for gated features.
No deployment or new public readback was performed.

## Closeout review

### Component map

The [core CLI](../../../packages/core/src/cli.ts) and [AWS CLI](../../../packages/aws/src/cli.ts)
read the same strict switch as [startup](../../../packages/server/src/startup.ts).
[Dashboard modes](../../../packages/shared/src/dashboard-mode.ts) pair availability,
public settings and editor identity. [Shared validation](../../../packages/shared/src/board-config.ts#L714)
builds each contract once and explicitly forbids
`widget` on loose panels by default. [Vite](../../../packages/client/vite.config.ts)
emits both projections. [AWS assembly](../../../packages/aws/src/release.ts) uses
server admission and the selected modeline. The [packager](../../../packages/aws/src/index.ts)
carries the setting into Lambda and ECS templates. [Server routes](../../../packages/server/src/app.ts)
independently gate the bootstrap and expose the public opt-in. The
[registry](../../../packages/client/src/panel-registry.tsx) keeps host evidence visible
without creating a widget session on mismatch. [Widget presentation](../../../packages/client/src/widget-presentation.tsx)
pairs each renderer and disclosure. [Failure reports](../../../packages/client/src/useWidgetFailures.ts)
belong to mounted panels. Proxy authority is unchanged.

### Test walkthrough

- [testCoreCommands](../../../scripts/test-packaged-configuration.mjs#L19)
  admits built-ins in both modes, then varies only the flag for the widget. The
  prior CLI accepted it by default. [AWS packaging](../../../scripts/test-packaged-configuration.mjs#L107)
  checks both deployment handoffs and the actual board inside the Lambda ZIP.
  [Packaged startup](../../../scripts/test-packaged-configuration.mjs#L149)
  requires a safe field location and remedy. [Frame replay](../../../scripts/test-packaged-configuration.mjs#L307)
  distinguishes a disabled 404 from the executable response previously returned.
- [Extracted client](../../../scripts/published/client.test.mjs#L56) checks bytes,
  digest and modeline. [Packaged editor schemas](../../../scripts/published/client.test.mjs#L108)
  exercises the extracted schemas against ordinary and widget boards.
  [The pinned release showcase fits a laptop panel after a version change](../../../e2e/remote-panel.spec.ts#L284)
  also covers wall and compact sizes. A separate local run used the extracted
  candidate board and module in those same scenarios with intercepted origins.
- [Keeps host evidence without requesting a frame or module](../../../e2e/remote-panel.spec.ts#L170)
  covers missing and false mode against an enabled server. The previous renderer
  requested the frame. [An open client cannot reload its frame from a disabled server](../../../e2e/remote-panel.spec.ts#L198)
  observes the actual refusal after a successful mount.
- [Host discloses one byte changed](../../../e2e/remote-panel.spec.ts#L414),
  [a module cannot read dashboard storage](../../../e2e/remote-panel.spec.ts#L513),
  [widget read from unlisted CORS-enabled origin](../../../e2e/remote-panel.spec.ts#L546)
  and [matches whole-panel deliveries and allowed connections even after a crash](../../../e2e/oidc-session.spec.ts#L617)
  retain isolation and disclosure evidence with preview enabled.
- [The supported contract refuses the widget even on a loose panel](../../../packages/shared/test/config/widget.test.ts#L13)
  failed when the disabled field admitted widgets. [Prerelease accepts the reviewed module with a canonical extra origin](../../../packages/shared/test/config/widget.test.ts#L28)
  failed when the enabled field refused them. Relaxing URL, digest or connection
  validation separately exposed the corresponding [refusal rows](../../../packages/shared/test/config/widget.test.ts#L41).
- [Identifies disabled widgets without claiming reading or connection permissions](../../../packages/client/test/SecurityDetails.test.tsx#L15)
  caught the old grant language. The missing and false browser cases above caught
  the old data notice. The authenticated crash case caught a missing crash label
  in Security details while retaining its receipt and origin checks.

### Whole-change review

Production review separated the host evidence from session creation and kept
downloads aligned with the selected schema. Test review kept the normal public
fixture disabled and added a preview hostname within the same process. The
Security details fixture now renders waiting text when its frame wins the race
against the first poll. The hook exposed an empty mount that prevented delivery.
The rollback test checks the response status because a navigation warning alone
could also appear on a successful reload. Reviewed layout through browser
visibility, overflow and source-link assertions. No new published screenshots.

Follow-up production review removed repeated mode decisions from validation,
publication and widget presentation while retaining separate execution guards.
Test review moved field permutations to shared validation and kept a malformed
pin at the CLI boundary. Lambda and ECS each describe how to read their deployed
setting and board. Both run the same handoff assertions.
