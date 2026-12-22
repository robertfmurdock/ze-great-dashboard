---

area: test-architecture
review: design
---

# DASH-75 — Derive widget test boundaries from production behavior

## Outcome

Which faults require a browser, a complete dashboard or a packaged deployment?
Give maintainers an independent answer before reading the current suite.

## Trust boundary

Ownership over extraction. Distinguish what the administrator authorizes,
what the server enforces, what a browser enforces and what a publisher can
claim. Keep credentials and grants with their actual owners.

## Feature flow

Start with the [widget guide](../../agents/widgets.md), [author contract](../../widget-author.md)
and [release guide](../../widget-production-releases.md). Trace a reading,
a widget request and a display through actual callers. Follow startup, updates,
loss of authority, failure and replacement where applicable. Include both
module and page behavior.

## Evidence

For each distinct promise record the owner and source location, a plausible
fault, an eligible starting state, one caller action and the observable result.
Name the smallest real interface that exposes it. For each proposed integration
check explain what could fail even if the individual parts passed.

Where a decision is hard to reach, describe the coupling and the caller that
would benefit from changing it. Flag conflicts between code and approved
contracts. A production refactor needs separate review.

## Delivery

`[none]` Review and documentation only. Leave production, tests and runners unchanged.

## Plan

Use a fresh reviewer with only this brief and repository guidance. Read
production code and approved decisions before consulting any tests, timing
reports, earlier test audits or other reviewers' findings. Save the independent
map under this card's Result with source links. Preserve that first pass
when reconciling later.

## Execution log

Opened for the independent widget test review.
