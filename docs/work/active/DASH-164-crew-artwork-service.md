---

area: remote-panels
review: allowlist
---

# DASH-164 — Let an approved crew module request changing artwork

## Outcome

A team can decorate current credits with artwork maintained by a service.
Review [DASH-163](../archived/DASH-163-combined-widget-access.md) with
RoB before choosing this over bundled artwork. Settle whether changing
art justifies letting names reach the service and when to refresh it.

## Trust boundary

**Ownership over extraction.** Apply the [combined approval](../../build-panel-widgets.md#when-one-module-needs-both)
even with a public repository and anonymous service. Preserve ordered
names and repeats. No identifiers, host-supplied request template, new
image permission or automatic inheritance from single-purpose widgets.
Human review required for allowlist changes.

## Feature flow

Board author selects the crew and pinned request module → shared schema →
one server approval for projection and destination → fresh checked
reading and eligible block → isolated session → module-authored POST
→ authorized exchange → current art. Keep native credit detail, build
freshness and request status available independently.

## Evidence

- Reproduce [the delayed reply](../../logs/remote-panels.md#which-name-survives)
  through a packaged dashboard with a controlled endpoint. Prove current
  content after a different run with equal names, changed co-author order,
  resize, permission withdrawal and a delayed reply. Check exchange age
  resets and keyboard focus survives fallback. Count requests through a
  changed delivery after an unrelated poll.
- Start from an approved example. Change package, projection, provider
  selection, resource, endpoint or viewer approval one at a time. Replace
  the grant with two ordinary grants. Check no unauthorized frame payload
  and zero upstream requests per refused POST. Try old tabs, direct calls,
  other configured routes and the reverse use of a combined grant on an
  independent panel. Keep the built-in reading available to eligible viewers.
- Inspect Security details, public source detail and bounded diagnostics.
  Compare failed exchange, stale response, service error in successful JSON
  and a fresh response while the build source fails. Keep the host's
  status clear and plain fallback usable.

## Delivery

Conditional preview feature `[minor]`. Off rejects the field, frame and
route. On exercise exact accepted and denied scopes with real interfaces.
Require owner review of the new authority, examples and rollback.

## Plan

1. Resolve the disclosure choice and independently test the grant matrix,
   including the [approved host panel](../../board-configuration.md#approve-an-embedded-widget).
2. Deliver validation, authorization, session isolation, fixture, author
   and operator guides together. Reuse existing block behavior. If a
   bundled mapping suffices, record the decision and retire this proposal.
