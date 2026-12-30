---

area: remote-panels
review: allowlist
---

# DASH-169 — Let a build widget request the displayed run’s full head SHA

## Outcome

An author can select the GitHub Actions commit SHA alone or alongside
author and co-author names. The module can query the exact build even
after the branch advances. [#134](https://github.com/robertfmurdock/ze-great-dashboard/issues/134)
also needs [DASH-170](DASH-170-transfer-subscriptions.md) to
share a roster while each build performs its own lookup.

## Trust boundary

**Ownership over extraction.** One administrator grant binds fields,
source, workflow, board, panel and pinned recipient. For a service it also
binds the destination and credential choice. The module chooses what to
send. Every authorized viewer can post arbitrary bodies. Review the service
and publisher with all selected data. No repository credentials cross into
the frame. Existing names-only selections stay distinct.

## Feature flow

The [board author](../../board-configuration.md#choose-head-commit-fields)
selects a bounded list. The [shared schema](../../../packages/shared/src/widget-reading.ts)
validates each item, rejects duplicates and normalizes order before
[approval](../../../packages/server/src/allowlist.ts). The [board and poll](../../../packages/server/src/app.ts)
must agree on the approval. The [adapter](../../../packages/server/src/adapters/github-actions.ts)
uses the selected run's head SHA, independent of contributor collection.
[Contributor evidence](../../../packages/server/src/adapters/github-contributors.ts)
requires a matching commit ID. An incomplete list cannot suppress a valid SHA.

The [pipeline](../../../packages/client/src/PipelinePanel.tsx) parses the
signal before [field selection](../../../packages/client/src/ContributorSlot.tsx).
A reading module gets callbacks. A [service block](../../../packages/client/src/BuildRequest.tsx)
starts a new session on changed run, commit, approval or selected values.
The [example](../../../examples/widget-test/commit.mjs) sends only the
SHA and keeps available names on service failure.

## Evidence

Exercise a displayed older run, paired grants, stale callers and delayed
replies with the actual routes and packaged frame. Check disclosure and
withdrawal alongside native build evidence. See the walkthrough below.

## Delivery

`[minor]` preview feature. Human allowlist review required. Upgrade the
server and client together. Keep manual approval for these selections.
Graduation requires RoB's review.

## Plan

Complete for one-shot requests and reading modules. The
[combined example](DASH-170-transfer-subscriptions.md#combined-example)
remains with DASH-170.

## Execution log

[Design review](../../logs/remote-panels.md#2026-12-29--build-evidence-and-shared-reads)
separated field selection from sharing replies. RoB chose
[bounded lists](../../logs/remote-panels.md#2026-12-29--selecting-commit-fields)
over one tag per combination. The original schema rejected both new reading
and transfer selections.

## Closeout review

### Test walkthrough

- The [adapter example](../../../packages/server/test/adapters/github-actions.test.ts#L74)
  places a newer queued commit first. The older running workflow supplies
  the displayed SHA. This controlled choice represents a branch advancing.
- [Reading](../../../packages/shared/test/config/widget.test.ts#L379) and
  [transfer](../../../packages/shared/test/config/widget.test.ts#L478)
  cases exercise preview on and off, wrong source, unknown keys, duplicates
  and missing name consent. The [grant check](../../../packages/server/test/widget-reading.test.ts#L365)
  catches a duplicate before normalization.
- [The approved service](../../../packages/server/test/widget-request.test.ts#L1358)
  accepts reordered fields and a SHA without names. Comparing only transfer
  presence made [two narrower grants](../../../packages/server/test/widget-request.test.ts#L1397)
  approve the full transfer. The restored rule denies each stale POST with
  zero service calls. A [branch switch](../../../packages/server/test/widget-request.test.ts#L1420)
  changes the poll approval and also rejects the old digest.
- [Projection examples](../../../packages/client/test/ContributorSlot.test.tsx#L91)
  caught an unconditional co-author copy in author-only and unavailable
  readings. [Old responses](../../../packages/client/test/useBoardConfig.test.tsx#L87)
  cannot downgrade an unknown selection to an ordinary request.
  [Security](../../../packages/client/test/SecurityDetails.test.tsx#L585)
  distinguishes approved service fields from the reading-only fields.
- The same probe inspects exact payloads in [reading frames](../../../e2e/build-readings.spec.ts#L235)
  and [service frames](../../../e2e/crew-art.spec.ts#L388) for each mode.
  [Identical names](../../../e2e/crew-art.spec.ts#L309) keep the same run
  while only the SHA changes. The first lookup is aborted in the browser
  and finishes upstream after the second result. The current label stays.
  [Lost SHA](../../../e2e/crew-art.spec.ts#L422) removes the frame after
  a service failure. The [installed example](../../../examples/widget-test/build.spec.mjs#L7)
  still shows verified names during that failure.
  Later observation — DASH-170 folds the same-run check into the
  shared roster case and retains a separate failed lookup without sharing.

### Whole-change review

The same field selection feeds both widget modes. The host distinguishes
missing evidence from a failed lookup. The names-only baseline and three-field
Details remained fully visible at 1280×720 and 3840×2160. Enter opened the
disclosure. The longer field list fit with the endpoint and resource.
The compact reading probe renders keys and records full data separately
because a literal 40-character SHA plus JSON exceeded the reading row.
No fit rule changed.

The [compact native check](../../../e2e/board-layout.spec.ts#L960)
caught a clipped timing row at 1280 after a disclosure import changed
stylesheet order. Moving the wording to a [plain module](../../../packages/client/src/commit-fields.ts)
restored the layout at both tested widths without changing the CSS.

## Result

Delivered [author guidance](../../widget-author.md#look-up-the-displayed-commit),
operator approval and the [local test workflow](../../../packages/tools/README.md#test-a-widget-inside-a-build)
with controlled responses. No live provider, consumer deployment or public
publication was tested. Verified names without a SHA remain representable
in the projection but today's GitHub adapter cannot establish those names.

### Follow-up review · 2026-12-29

RoB approved the allowlist change in `934d3d8` for preview. Administrators
still approve the exact field list for each reading or service transfer.
Existing names-only grants cannot authorize additional fields.
