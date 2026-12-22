---

area: test-architecture
review: standard
---

# DASH-72 — Test remote widget decisions at their narrowest real interface

## Outcome

Remove full-board startup where a widget, policy reader or panel owns the outcome.

## Trust boundary

Preserve real browser enforcement of integrity, origin, sandbox and refusal before evaluation. A mock of the decision would obscure regressions.

## Feature flow

[App](../../../packages/client/src/App.tsx) passes first-poll health to
[RemotePanel](../../../packages/client/src/RemotePanel.tsx). Once a reading arrives,
the [session](../../../packages/client/src/widget-session.ts#L185) checks the
[policy](../../../packages/client/src/widget-policy.ts) before launching the frame.
The [release example](../../../examples/widgets/release.mjs) compares delivered versions.

## Evidence

Use a prior reading to distinguish unchanged from changed. Distinguish a failed initial poll from a pending one. For each moved assertion show an eligible control and a reversible fault.

## Delivery

`[none]` Test and contributor evidence only. Keep the existing runners.

## Plan

Complete. Five browser scenarios moved to the client Vitest project, with a positive
policy boundary case added and repeat delivery retained in the laptop layout case.

## Execution log

Opened from the [Playwright review](../../logs/browser-test-audit.md).

2026-12-22 — The policy reader accepted correctly pinned UTF-8 at 65,536 bytes using
native Node fetch. Data URLs keep policy inputs local. The release module runs in a
detached DOM and the first poll uses the existing App fixture. No new test command.

## Result

The remote spec now has 29 cases. The three focused Vitest files passed all 17 tests
after restoring five faults. The three packaged showcase cases passed in 3.0 seconds.
These focused runs do not establish an elapsed gate saving.

## Closeout review

### Test walkthrough

Numbers refer to the [original inventory](../../logs/browser-test-audit.md#inventory-at-c2b1ee9).

- **101–103** keep [changed bytes, CORS and redirect](../../../e2e/remote-panel.spec.ts#L74)
  in Chromium. They check no module request or evaluation and preserve the source,
  link and warning.
- **104–106** use [pinned policy bytes](../../../packages/client/test/widget-policy.test.ts#L15)
  and the public failure messages. Raising the byte limit by one, accepting whitespace
  and allowing replacement characters admitted all three invalid inputs. The exact
  limit still passed. Browser cases above cover the shared refusal path independently.
- **107–110** keep [withdrawal on reload](../../../e2e/remote-panel.spec.ts#L115),
  legacy startup and stalled download. **111–113** keep [disabled client modes](../../../e2e/remote-panel.spec.ts#L168)
  and rollback. Observe real requests, frame navigation and premature evaluation.
- **114–118** keep [header space](../../../e2e/remote-panel.spec.ts#L236) and
  [showcase fit](../../../e2e/remote-panel.spec.ts#L295). Laptop starts with Published
  version and requires Same as last reading after an unchanged poll. Wall and compact
  panels require the earlier version alongside the new one.
- **119** delivers a change and then the same version to the [release callback](../../../packages/client/test/release-widget.test.mjs#L11).
  Returning early for equal values left the previous comparison in place and failed
  the new text assertion. The starting comparison rules out a missing first change.
- **120–121** keep [native disclosure and a delayed poll](../../../e2e/remote-panel.spec.ts#L348)
  with the live frame. **122–126** distinguish [refusal before evaluation](../../../e2e/remote-panel.spec.ts#L420)
  from throw, empty render and a stalled mount with a diagnostic download.
- **127–132** keep [conflicting host and frame evidence](../../../e2e/remote-panel.spec.ts#L493),
  sandbox storage refusal and four real connection permissions, including zero
  requests to an unlisted CORS-enabled host.
- **133** rejects the [pending first poll](../../../packages/client/test/App.test.tsx#L323)
  after seeing Loading signal. Ignoring update health in RemotePanel lost the
  unavailable warning. The real hook, registry and panel participate.
- **134** keeps the [development frame](../../../e2e/remote-panel.spec.ts#L574)
  because packaging alone cannot expose a tsx bootstrap failure.

### Whole-change review

The direct policy checks do not exercise browser enforcement. The retained browser
refusals exercise the session branch shared by all reader errors. The direct example
test cannot detect a missing repeat delivery, so the laptop case still requires that
transition without a separate board launch. No product or runner changes.
