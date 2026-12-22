---

area: remote-panels
review: standard
---

# DASH-37 — Explain why a publisher page cannot load

## Outcome

A viewer seeing a blocked panel knows who can help. In
[#119](https://github.com/robertfmurdock/ze-great-dashboard/issues/119)
the warning left a signed-in viewer wondering whether the publisher refused them.

## Trust boundary

Dashboard can identify its own origin and whether it received positive approval.
Missing approval alone cannot identify a missing grant, missing bearer or viewer
problem. Keep private policy details out of the warning. Preserve the refusal.

## Feature flow

Blocked page → panel alert → footer Warnings → affected panel and remedy.
A shared origin requires a dedicated publisher origin. Otherwise the viewer
can ask the board administrator to check approval for this release. Signed-in
viewers also get directions to Security → External widgets.

## Closeout review

### Component map

[WidgetRequestPanel](../../../packages/client/src/WidgetRequestPanel.tsx)
owns the public decision and stops before creating a session. It checks the
origin first because a grant cannot resolve that conflict.
[App](../../../packages/client/src/App.tsx) passes the board and layout to
[BoardWarnings](../../../packages/client/src/BoardWarnings.tsx), which applies
the same decision to visible preview panels. Each blocked page adds one to
the layout issue count. Only the layout section offers downloads. Neither
path needs a Security response or a change to server policy.

### Test walkthrough

- [Publisher pages](../../../e2e/widget-upgrades-pages.spec.ts#L88) starts with a working
  page. “Unapproved page never contacts its publisher” failed on the previous
  ambiguous alert. It checks the replacement, no frame and no page requests
  or exchanges. “Warning access” opens details by keyboard and touch without
  layout advice. “Restoring approval” reloads an overlapping board and checks
  the live page and single remaining warning. The clean board has no control.
- [BoardWarnings](../../../packages/client/test/BoardWarnings.test.tsx) covers
  the combined count, both downloads, labeled panel, Security pointer and
  token exclusion. The shared-origin scenario uses the published HTTPS page
  and sets the app's observed origin to match. The packaged fixture serves
  HTTP, which fails manifest validation before the origin decision.
  Removing origin priority, dropping pages from the count and reversing
  the Security condition each broke the corresponding scenario.

### Design and test review

At 390×844 the previous footer squeezed its sentence into a narrow column.
Stacking the text above wrapping controls keeps the labeled trigger visible.
At 1920×1080 the footer stays on one line. Both captures showed the full
new alert. The browser owns input and reload evidence. The client test
owns the mixed dialog details so the reload setup only waits for the count.

## Result

The viewer can distinguish an origin conflict from unconfirmed approval.
The dashboard still cannot diagnose why approval is absent. The preview
switch, credential handling and grants are unchanged.
