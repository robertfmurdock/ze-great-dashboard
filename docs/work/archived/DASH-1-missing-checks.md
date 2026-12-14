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

## Evidence

Configure two distinct names and return only one from GitHub. Through the panel route,
expect the returned check and the missing name together. The old implementation silently
dropped the latter. A fixture selecting only the returned check would let that defect pass.
Verify that the viewer can read the missing name alongside the available result.

## Delivery

`[patch]` for the signal and presentation fix. Update the board guide alongside the change.
Leave broader provider identity and pagination questions in the
[GitHub Checks initiative](../../github-checks-initiative.md).

## Result

Retrospective example from the [missing checks investigation](../../logs/github-checks-log.md#missing-selected-checks).
The route assertion failed on the old behavior. The corrected signal carries missing names
and the [component scenario](../../../packages/client/test/GithubChecks.test.tsx) checks visible disclosure.
The one-page limit remains.
