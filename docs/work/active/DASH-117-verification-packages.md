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

[Published checks](../../../scripts/test-published-packages.mjs),
[installed tests](../../../scripts/test-widget-install.mjs) and the
[OIDC fixture](../../../e2e/oidc-session.spec.ts) call [pack](../../../scripts/published/fixtures.mjs).
Trace staging, versions, generated files and actual reads before assuming
they are equivalent. Separate the [registry snapshot](../../../scripts/published/registry.test.mjs).

## Evidence

Count actual invocations and measure packing, extraction, installation and
waiting. Check that missing widget contents or the wrong version break the
intended consumer. Exercise a changed input and a focused run without any
prior gate. A shared producer must fail its consumers on failure.

## Delivery

`[none]` Local verification only. Apply the [experiment rules](../../logs/browser-test-audit.md#how-to-judge-a-pilot).

## Plan

Compare removing unnecessary archive requests with producing identical
archives once per run. Include any new dependency before browser startup.
Try the smaller useful handoff first. Keep extraction and writable consumer
trees private. Follow the [delivery safeguards](../../agents/delivery.md#release-rehearsals).

## Execution log

Opened from the [local verification architecture review](../../logs/browser-test-audit.md#local-verification-architecture-review).
