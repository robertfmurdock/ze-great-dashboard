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
widget tests and a lazy [OIDC worker fixture](../../../e2e/oidc-session.spec.ts#L20).
The fixture extracts the client widgets once. Both disclosures read the files and
[parse fresh boards](../../../e2e/oidc-session.spec.ts#L466) per scenario.

## Evidence

Count actual pack invocations before and after. Both disclosures must still show the shipped
policy and rendering. Omit a packaged policy as a fault and confirm the intended disclosure
check catches the loss. Verify standalone commands, concurrent runs and cleanup on failure.

## Delivery

`[none]` Check fixtures only. Preserve offline installation and release validation. A new
dependency between formerly concurrent stages could erase the saving.

## Plan

Complete within the OIDC worker. Revisit cross-runner sharing if measurements justify it.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).

The [worker measurements](../../logs/test-architecture-log.md#2026-12-22--oidc-package-reuse)
support stopping at the worker boundary.

## Closeout review

### Test walkthrough

- [The packaged head commit slot discloses its names-only grant without identities](../../../e2e/oidc-session.spec.ts#L500)
  waits for the author image, opens Security and checks the grant, origin, policy link,
  exact packaged statement and absence of the author's name.
- [The packaged release board renders its reading and discloses the pinned author statement](../../../e2e/oidc-session.spec.ts#L563)
  opens Security and checks the product, reading, success label, policy link and exact statement.

Returning 404 for the policy blocked rendering too early to isolate the disclosure.
Omitting the statement from the rendered disclosure instead broke both textContent
assertions with the respective shipped text expected. Restored both before measuring.

### Whole-change review

The worker owns a disposable directory. Neither scenario writes the extracted files.
Each parses its own YAML before mutating the reading binding. A replacement worker
packs again, so failed attempts cannot contaminate retries. The standalone published
and installed runners retain their own preparation, offline installs and staging checks.
Sharing across them would require managing lifetimes across processes and introducing
ordering or coordination into parallel stages. The timing evidence does not justify it.

## Result

One fewer three-package build per ordinary gate. Two concurrent focused browser runs
each passed both disclosures with a separate directory. All observed worker directories
were gone after success and failure. End-to-end savings remain uncertain.
