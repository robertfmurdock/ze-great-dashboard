---

area: remote-panels
review: design
---

# DASH-163 — Can the crew use a widget API for artwork?

## Outcome

Before [build readings](../active/DASH-158-build-widget-readings.md) and
[independent requests](../active/DASH-159-build-widget-requests.md) ship, decide
whether the same module can use selected names to request artwork and
what approval and update semantics that requires.

## Trust boundary

**Ownership over extraction.** The administrator controls disclosure
of names and access to the service. The module writes the body and can
forward everything it receives. A viewer can submit an arbitrary body.
A new build must not inherit an old portrait.

## Feature flow

Use a fixture module in the [packaged frame](../../../e2e/widget-requests.spec.ts#L72).
Push synthetic names at mount and give it a controlled exchange. Inspect
the request at the receiving end. No deployed API, new authority or
board schema.

## Evidence

Hold Alex’s artwork until Pat’s appears. Compare reuse with a fresh
frame and force late completion after withdrawal. Repeat the same names
on another poll and count requests. Trace which grant can authorize
both sides and what a viewer can learn or forward.

## Delivery

Design only `[none]`. Keep all experiments disposable and review any new
permission with RoB before granting it.

## Closeout review

### Evidence walkthrough

[The experiment](../../logs/remote-panels.md#which-name-survives) exposed
a late reply overwriting the new crew. Guarding each draw fixed the
example. Replacing the frame also protected an unguarded module. A
fresh reference repeated a call while a [catalogue](../../logs/remote-panels.md#does-art-require-a-lookup-per-run)
served two crews with one lookup.

### Whole-change review

The existing [reading](../../../packages/server/src/allowlist.ts#L261)
and [request](../../../packages/server/src/allowlist.ts#L293) decisions
answer separate questions. The [board schema](../../../packages/shared/src/board-config.ts#L319)
does not admit both on a build. A module receiving names could forward
them in a body even with a public service. Matching both independent
grants would introduce a transfer neither one names. Keep the common
layout rules. Validate who receives what independently of placement.

## Result

Decorated names alone do not require combined access. Use the existing
crew or [DASH-158](../active/DASH-158-build-widget-readings.md) for
bundled artwork. Keep [DASH-159](../active/DASH-159-build-widget-requests.md)
independent of build polls. If service-backed personalization is worth
the added disclosure, review the [combined proposal](../../build-panel-widgets.md#when-one-module-needs-both)
and [DASH-164](../active/DASH-164-crew-artwork-service.md) with RoB.
No combined access was approved or implemented.
