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

Complete. Use the independent map as the starting point for comparison.

## Execution log

Opened for the independent widget test review.
A reviewer with a fresh context read the pitch, approved contracts and
production callers without tests, prior test audits or timing data.

## Result

[Seventeen contract groups](../evidence/DASH-75-widget-contracts.md) distinguish
server authorization, client decisions, browser enforcement and release behavior.
The final section preserves the reviewer's questions as hypotheses.

## Closeout review

### Evidence walkthrough

Follow groups 3–5 from viewer admission to page approval and data access.
An approved page without a bearer exposes a distinction a single pass/fail
grant check would lose. Groups 9–14 separate permission, delivery and execution.
Groups 16–17 distinguish artifact evidence from rollout guarantees.

### Whole-change review

The map identifies where real collaborators could disagree even if their
individual checks passed. It predicts useful evidence without assuming which
tests exist. No production design change or runtime defect was established.
