---

area: remote-panels
review: allowlist
---

# DASH-164 — Let an approved crew module request changing artwork

## Outcome

A team can decorate current credits with artwork maintained by a service.
After reviewing [DASH-163](DASH-163-combined-widget-access.md), RoB
requested a single explicit transfer grant and fresh sessions for changed
build data. The example looks up art on mount and on manual refresh.

## Trust boundary

**Ownership over extraction.** Apply the [combined approval](../../build-panel-widgets.md#when-one-module-needs-both)
even with a public repository and anonymous service. Preserve ordered
names and repeats. No identifiers, host-supplied request template, new
image permission or automatic inheritance from single-purpose widgets.
Human review required for allowlist changes.

## Feature flow

The [board](../../../boards/crew-art.yaml) selects `contributors-v1`
under the [preview schema](../../../packages/shared/src/board-config.ts).
The [allowlist](../../../packages/server/src/allowlist.ts) matches one
[grant](../../../examples/widgets/crew-art-grants.json). The
[routes](../../../packages/server/src/app.ts) confirm the same approval
on board load and each poll. [Reading admission](../../../packages/client/src/useWidgetReadings.ts)
ties that confirmation to the displayed signal. The
[panel](../../../packages/client/src/PipelinePanel.tsx) uses complete
credits and a known run and commit. The [block](../../../packages/client/src/BuildRequest.tsx)
checks room and replaces the session when this identity changes.
The [module](../../../examples/widgets/crew-art.mjs) receives names,
chooses the body and interprets the reply. The host includes the transfer
digest on each POST for a fresh allowlist check.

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

## Closeout review

### Test walkthrough

The [installed starter](../../../examples/widget-test/build.spec.mjs#L7)
first failed to display Alex's badge with independent request settings.
The transfer fixture now receives Alex and then Pat through the real
adapter. In [Chromium](../../../e2e/crew-art.spec.ts#L243), holding Alex's
second reply through Pat's mount confirmed cancellation and preserved
Pat's credits. Omitting the crew from the session key suppressed new
lookups for changed runs and commits and left Sam ahead of Bea after a
reorder. Skipping [identity checks](../../../packages/client/test/ContributorSlot.test.tsx)
admitted incomplete runs. The [poll tests](../../../packages/client/test/usePanelSignals.test.tsx#L775)
detected both an ordinary reading approval and raw names in diagnostics.

The [route cases](../../../packages/server/test/widget-request.test.ts#L1258)
exercise public and bearer services. Removing source comparisons admitted
a different workflow, branch and credential reference. Omitting the digest
check admitted a stale request. Restored refusals leave the upstream idle.

### Whole-change review

The ordinary reading and request modes keep their own policies. The
combined path reuses the name projection, frame, request limits and
approval checks without granting access to the full pipeline. Public
Details describes the destination. [Security](../../../packages/client/test/SecurityDetails.test.tsx#L584)
distinguishes stale and independent permissions. Browser review exposed
lost focus on withdrawal. Keeping the native panel mounted returns focus
to its source link. The module keeps names visible on an API failure.
An unavailable build removes the frame even after a successful lookup.

## Result

Delivered [local testing](../../../packages/tools/README.md#test-a-widget-inside-a-build),
[author guidance](../../widget-author.md#look-up-artwork-for-the-current-crew)
and [approval and rollback](../../board-configuration.md#approve-contributor-names-for-a-service)
in preview. The example uses controlled services. Human review required for
the allowlist change. Graduation requires owner review. This grant covers
one pinned release and one names projection. It grants no shared polling,
external image access or automatic release updates.

### Follow-up review · 2026-12-28

RoB approved the `contributors-v1` transfer permission in `fc8659b` for
preview. Administrators still approve each transfer for a specific board,
panel, source, workflow, pinned module and destination.
