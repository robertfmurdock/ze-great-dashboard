---

area: github-checks
review: standard
---

# DASH-1 — Disclose missing selected GitHub checks

## Outcome

A viewer who asked for two checks can see which one GitHub returned and which one the
dashboard could not find. A single green result can otherwise look like complete evidence.

## Trust boundary

The server observes one page for the selected workflow commit. An absent name might be on
another page. Say which names were missing from the observation without claiming those checks
never ran. Keep the workflow status independent. No extra requests or new proxy authority.

## Feature flow

A viewer reads the pipeline panel → the check summary lists returned and missing
names → the panel route compares the selection with one page for the workflow commit.

## Evidence

Configure two distinct names and return only one from GitHub. Through the panel route,
expect the returned check and the missing name together. The old implementation silently
dropped the latter. A fixture selecting only the returned check would let that defect pass.
Verify that the viewer can read the missing name alongside the available result.

## Delivery

`[patch]` for the signal and presentation fix. Update the board guide alongside the change.
Leave broader provider identity and pagination questions in the
[GitHub Checks initiative](../../github-checks-initiative.md).

## Plan

Complete. This retrospective example has no remaining implementation steps.

## Execution log

- Reconstructed from `2bfdd96` and the [investigation](../../logs/github-checks-log.md#missing-selected-checks).
  Selecting only a returned name hid the omission. Adding an absent selection exposed it
  at the route before the signal and display changed.

## Result

The viewer gets a warning alongside the returned checks. Pagination and
[provider identity](DASH-3-check-provider-identity.md) remain separate questions.

## Closeout review

### Component map

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx#L211) delegates to
[GithubChecks](../../../packages/client/src/GithubChecks.tsx#L23), which now lists
each missing name and includes it in the [diagnostic projection](../../../packages/client/src/GithubChecks.tsx#L89).
The [shared evidence](../../../packages/shared/src/envelope.ts#L120) carries the
[adapter’s comparison](../../../packages/server/src/adapters/github-actions.ts#L538)
of distinct requested names with returned checks. Workflow status stays independent.

### Test walkthrough

A viewer can tell which selected check was absent even when the workflow passed.

- [shows active check activity and its source details](../../../packages/client/test/GithubChecks.test.tsx#L7)
  checks the active result and missing-name warning after opening the summary. Removing
  the warning loses the text assertion. This checks DOM content, not wall legibility.
- [reads selected checks for the displayed workflow commit and keeps workflow status](../../../packages/server/test/adapters/github-actions.test.ts#L645)
  expects both same-name providers and the missing name alongside a passed workflow.
  The old route failed that missing-name assertion.

### Whole-change review

DASH-8 reviewed the fix retrospectively. The adapter already has both inputs and the
display needs no second fetch or inference. Keep the paired assertions together because
the omission matters precisely when another result is present. The original opens check activity and source details on a pipeline panel scenario
(now [consolidated](DASH-73-browser-arrangement.md)) supplied an empty missing list, so it cannot establish the warning. The two named
scenarios cover the route and component separately.
