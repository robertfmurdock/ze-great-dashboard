---

area: test-architecture
review: design
---

# DASH-117 — Decide who should produce the release archives

## Outcome

Decide whether installed, published and OIDC checks should consume one set
of immutable tarballs, request fewer packages or continue packing independently.

## Trust boundary

The package under test must come from the current build. Preserve a fresh
offline install, actual archive contents, independent expectations, version
checks and isolation between simultaneous invocations.

## Feature flow

The [browser runner](../../../scripts/test-browser.mjs) starts [offline installation](../../../scripts/test-widget-install.mjs) and [OIDC](../../../e2e/oidc-session.spec.ts) with private workspaces. Both use [pack](../../../scripts/published/fixtures.mjs). [Publication](../../../scripts/test-published-packages.mjs) owns a fresh dry run, release archives and separate [snapshot](../../../scripts/published/registry.test.mjs).

## Evidence

Count actual invocations and measure packing, extraction, installation and
waiting. Check that missing widget contents or the wrong version break the
intended consumer. Exercise a changed input and a focused run without any
prior gate. A shared producer must fail its consumers on failure.

## Delivery

`[none]` Local verification only. Apply the [experiment rules](../../logs/browser-test-audit.md#how-to-judge-a-pilot).

## Plan

Rejected a browser-scoped handoff after alternating four local gates. A subset would require a new production pack mode. Keep the independent producers.

## Execution log

Opened from the [local verification architecture review](../../logs/browser-test-audit.md#local-verification-architecture-review).

## Closeout review

### Evidence walkthrough

The [alternating trial](../../logs/browser-test-audit.md#when-sharing-added-a-wait) removed one pack. Invalid producer input stopped both readers. A 9.8.8 tools manifest failed the 9.8.7 check. Both packaged OIDC examples also passed a filtered rebuild.

### Whole-change review

Sharing would require a second focused path and a new prerequisite before any browser worker starts. The independent design still verifies real archives. No persistent state, new command or release change remains.

## Result

See the [verification design](../../logs/browser-test-audit.md#local-verification-architecture-review) for measurements and limits.
