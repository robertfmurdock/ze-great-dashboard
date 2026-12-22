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

Compare [endpoint setup](../../../scripts/container-endpoint-docker.mjs)
and [dashboard setup](../../../scripts/browser-fixture.mjs) with the
[Dockerfile](../../../Dockerfile), [browser services](../../../compose.playwright.yml)
and [authentication callers](../../../scripts/auth0-functional-provider.mjs).

## Evidence

Distinguish cached layers from actual builds. Record which settings are baked
into each image and which can vary at runtime. Show what rejects a wrong
release or asset origin. Check failure before readiness, interrupted cleanup
and independent simultaneous runs for any changed owner.

## Delivery

`[none]` Local verification only. Apply the [experiment rules](../../logs/browser-test-audit.md#how-to-judge-a-pilot).

## Plan

Measure startup, provider calls and cleanup separately. Compare keeping
isolated launches with sharing only proven identical build inputs. Model
the cost of invalidation, stale state and crashes before considering a
longer lifetime. Pilot one change only if it shortens the measured wait or
removes meaningful complexity.

## Execution log

Opened from the [local verification architecture review](../../logs/browser-test-audit.md#local-verification-architecture-review).
