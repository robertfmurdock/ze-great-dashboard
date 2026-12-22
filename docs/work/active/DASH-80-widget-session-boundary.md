---

area: test-architecture
review: standard
---

# DASH-80 — Exercise browser enforcement without booting the dashboard

## Outcome

Run policy and module variations against the packaged frame where the dashboard adds no
distinct observation.

## Trust boundary

Preserve browser integrity checks, origin enforcement, absence of module contact and truthful
host warnings. A request session has different permissions from a push session.

## Feature flow

The [request harness](../../../e2e/widget-requests.spec.ts#L31) bundles the session once
per file execution and mounts a fresh instance for each caller. [Remote refusals](../../../e2e/remote-panel.spec.ts#L95) boot a board per
variation. The [session](../../../packages/client/src/widget-session.ts#L63) takes an
optional exchange that selects the isolated protocol.

## Evidence

Keep one full board per distinct host transition, including blocked statement, module
refusal, crash and retained source. Pilot policy redirect and CORS (2–3) using a genuine push
session without an exchange. Check reason, ordered requests and absence of evaluation. Then
assess module CORS (18), empty render (21) and actual permitted and denied connections (25,
27–28). Account for every removed host assertion via a retained witness or component check.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Sketch mount as the exercise. Keep the Vite bundle in one existing file and scope its setup
to actual callers. Avoid branching fixtures that encode expected outcomes. Allow an otherwise
blocked load and remove a needed connection permission separately as controls. Confirm the
intended assertions fail. Compare focused and full discovery, build count, board starts and
timing before expanding the pilot. Stop if the harness costs more than it saves.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
