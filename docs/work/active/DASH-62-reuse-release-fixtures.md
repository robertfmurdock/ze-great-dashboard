---

area: test-architecture
review: standard
---

# DASH-62 — Reuse identical release packages during checks

## Outcome

Contributors can exercise real packaged widgets without rebuilding three tarballs for every
disclosure scenario.

## Trust boundary

Consumer evidence depends on the exact release inputs. Keep snapshots, distinct versions,
independent staging checks and mutable project directories isolated.

## Feature flow

[pack](../../../scripts/published/fixtures.mjs) supplies the published smoke run, installed
widget tests and two [OIDC disclosure setups](../../../e2e/oidc-session.spec.ts#L447). Reuse
identical immutable outputs within a run and parse fresh boards per scenario.

## Evidence

Count actual pack invocations before and after. Both disclosures must still show the shipped
policy and rendering. Omit a packaged policy as a fault and confirm the intended disclosure
check catches the loss. Verify standalone commands, concurrent runs and cleanup on failure.

## Delivery

`[none]` Check fixtures only. Preserve offline installation and release validation. A new
dependency between formerly concurrent stages could erase the saving.

## Plan

Start by sharing the two OIDC setups. Compare elapsed gate time before extending reuse across
runners. Retain separate preparation wherever the inputs or tested action differ.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).
