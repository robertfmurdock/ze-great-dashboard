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

Today [DASH-6](../archived/DASH-6-remote-panel.md#result) accepts a widget by
default. Target flow follows Coupling's shared runtime switch and schema extension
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
  Host --> Frame[Sandbox checks module pin before execution]
```

## Delivery

Planning is `[none]`. **Resolve the transition before the first behavior commit.**
Rob reports no widget users, but 0.35.0 published a working contract. Moving it
behind a switch changes default acceptance. [What 1.0 means](../../1.0-commitment.md)
allows pre-1.0 scope reduction. [Contribution rules](../../contributing.md)
currently mark breaking changes `[major]`. Check the actual version calculation
in CI. Agree the one-time migration marker with Rob and record it before committing
the move. Do not imply 1.0 readiness or apply the new exception retroactively.

## Plan

1. **Establish the rule with the first gated feature.** Update
   [AGENTS.md](../../../AGENTS.md), [contribution guidance](../../contributing.md)
   and the [principles archive](../../logs/agent-guidance-principles.md#feature-incubation--2026-12-16)
   in the implementation change. Mark the archived guidance promoted. Require
   agents to identify new unsettled contracts on the card, start them behind the
   shared switch, describe off/on evidence and name the review needed to graduate.
   Explain release markers with examples. A published change confined to incubation
   can ship as a feature or fix without a major bump. Supported breakage still
   follows normal rules. Never use incubation to hide a regression. Promotion
   requires explicit owner review, stable documentation and tests, then removal
   of that feature's gate and admission to the supported schema.
2. **Enforce one decision end to end.** Start with the existing
   [widget board](../../../boards/remote.yaml) passing through the built validator
   and packaged server. Add the failing off-mode checks below first. Compose
   [shared validation](../../../packages/shared/src/board-config.ts) for both modes.
   Publish standard and clearly marked prerelease editor schemas with the same
   immutable client. Keep existing standard modelines valid. Carry explicit mode
   through core validation and assembly, [AWS assembly](../../../packages/aws/src/release.ts),
   server startup and deployment inputs. Keep local tooling and deployed runtime
   consistent. Inject only the public mode through `window.env`. Gate the
   [frame route](../../../packages/server/src/app.ts) and
   [renderer selection](../../../packages/client/src/panel-registry.tsx).
   Missing mode fails closed. Preserve host evidence on a client/server mismatch.
3. **Ship the migration with the gate.** Update operator and author guides,
   package READMEs, generated example and [packaging](../../../scripts/publish-packages.mjs).
   Label incubating entry points and explain that one switch opts into all of them.
   Show validation, enablement and rollback to a built-in board before disabling.
   Validate the published example and migrated copy, including the modeline.
   Apply the real-board rule in AGENTS.md. Rob reports no widget users. If no
   such board exists, record that gap and use the extracted released example as
   representative evidence. Resolve how to handle that case in the guidance
   before claiming the migration requirement is met.
   Keep all release checks running. Update implementation status and both dependent
   plans. Review the whole change before archiving.

These steps belong together for release. Keep every intermediate commit usable.
After this card, [DASH-9](DASH-9-widget-policy.md#plan) requires the author policy
inside incubation, then [DASH-7](DASH-7-pipeline-contributors.md#plan) adds the
separately consented slot and second showcase there. Neither belongs in this card.
Review the widget contract for promotion after both. Incubation alone cannot
satisfy the [1.0 extension commitment](../../1.0-commitment.md).

## Evidence

- **Same board, same artifacts, different mode.** Run ordinary boards in both
  modes. With mode on, prove the extracted showcase mounts and updates. With mode
  absent or false, reject the same widget in the built CLI, assembly and startup
  with its field path and how to enable or remove it. A prerelease modeline alone
  must fail. Check malformed flag values cannot enable it. The loose panel schema
  can accept unknown keys. Remove explicit refusal and catch that false acceptance.
- **No execution through another path.** Replay an accepted frame URL directly
  with mode off. Expect no bootstrap. Feed a widget board to the disabled client
  and observe zero frame and module requests. Test mixed versions, including a
  previously open client. Bypass each gate separately to expose the request or
  executable response. Explain what disabling cannot revoke in a running frame.
- **No reduced safety in preview.** Run the existing sandbox, digest, connection,
  failed-render and Security details cases enabled. Keep ordinary release smoke
  tests disabled-mode by default. Exercise both generated editor schemas on actual
  board inputs and the packed example against its pin. Change a byte and verify
  packaging fails. Include both modes in `npm run check`.
