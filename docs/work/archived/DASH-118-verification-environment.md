---

area: test-architecture
review: design
---

# DASH-118 — Find the minimum fresh verification environment

## Outcome

Identify which environment costs a local developer can avoid while retaining
real packaged startup, browser trust and live admission evidence.

## Trust boundary

Keep credentials scoped to their current owners. Preserve strict and skipped
provider modes, unlisted-user denial, the isolated certificate exception and
loopback services. No saved sessions or persistent service by default.

## Feature flow

[Endpoint setup](../../../scripts/container-endpoint-docker.mjs) and the [dashboard](../../../scripts/browser-fixture.mjs) build different [image defaults](../../../Dockerfile). [Provider calls](../../../scripts/auth0-functional-provider.mjs) have different admission requirements. See the [environment comparison](../evidence/DASH-116-verification-architecture.md#ranked-alternatives).

## Evidence

Distinguish cached layers from actual builds. Record which settings are baked
into each image and which can vary at runtime. Show what rejects a wrong
release or asset origin. Check failure before readiness, interrupted cleanup
and independent simultaneous runs for any changed owner.

## Delivery

`[none]` Local verification only. Apply the [experiment rules](../../logs/browser-test-audit.md#how-to-judge-a-pilot).

## Plan

Keep isolated launches. A warm image build accounts for little of the elapsed wait and service reuse would require cross-run invalidation.

## Execution log

Opened from the [local verification architecture review](../../logs/browser-test-audit.md#local-verification-architecture-review).

## Closeout review

### Evidence walkthrough

An instrumented local endpoint run passed allowed and unlisted checks. Provider resolution and tokens took 3.04s. Startup took 6.37s including 0.50s for the image with 14 cached steps. Cleanup took 3.33s. Hosted asset checks observe effective URLs. The endpoint does not independently assert the baked release.

### Whole-change review

Keep the cache at Docker's layer boundary. The endpoint finished before the browser in all four gates. No shared credentials, service, cleanup or interruption behavior changed. No cold image timing inferred.

## Result

See the [verification design](../../logs/browser-test-audit.md#local-verification-architecture-review) for measurements and limits.
