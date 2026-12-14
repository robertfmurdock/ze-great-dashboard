---

area: work-cards
review: standard
---

# DASH-4 — Make the evidence behind a handoff easy to find

## Outcome

A contributor picking up an initiative can find one open decision, see what could
mislead someone and identify the observation that would settle it. Someone reviewing
finished work can follow the same ID back to the evidence and its limits.

## Trust boundary

Moving a file to the archive can make an unresolved question look settled. Keep the
disposition in Result and link to the evidence. Leave current capability claims in
[implementation status](../../implementation-status.md). Keep cards readable in Git
so contributors on Node 22 can participate without installing the Node 23+ CLI.

## Evidence

In a temporary copy, move DASH-2 to the archive and leave the initiative link untouched.
Looking up the card by ID still succeeds, so that check alone misses the broken handoff.
Run `npm run cards -- references DASH-2` and compare the reported target with the path
from `npm run cards -- explain DASH-2`. Update the link and repeat. Both paths should
now point to the archive.

## Delivery

`[none]` for the [card format](../README.md), [workspace settings](../../../.work-cards),
optional npm command and [agent skill](../../../.agents/skills/work-cards/SKILL.md).
The pinned CLI needs a separate download and manual upgrade review. Routine fixes can
still go straight to code.

## Result

Written after the integration. The reference report showed the stale active path and
then the corrected archive path. The CLI also found the archived missing-checks example
and the open provider investigation together by area. The [decision log](../../logs/work-cards-log.md)
records why we kept the tool optional. Whether another contributor can pick up an open
card without reconstructing the plan from conversation remains untested.
