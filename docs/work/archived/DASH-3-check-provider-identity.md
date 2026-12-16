---

area: github-checks
review: design
---

# DASH-3 — Determine what a check name proves across providers

## Outcome

Decide what a viewer can infer when two integrations publish the same check name on one
commit. Feed that decision into [identity and breadth](../../github-checks-initiative.md#incremental-delivery)
before widening the selector contract.

## Trust boundary

GitHub chooses which latest results reach the dashboard. The dashboard then filters one page.
Separate what GitHub omitted from what we discarded. A name alone cannot establish who
produced a result. Keep the existing credential and request budget.

## Evidence

The [route scenario](../../../packages/server/test/adapters/github-actions.test.ts) already
keeps same-name results from two providers in a controlled response. Find a real commit
with two providers using the same name and different conclusions. Compare
redacted provider evidence with the latest page and replay it through the existing panel
route. Record provider IDs, conclusions and what a viewer can distinguish. If the live case
is unavailable, label controlled replay separately and leave GitHub's behavior unresolved.

With both entries present, check that collapsing by name would lose a specific provider's
conclusion. A single-provider fixture cannot expose that loss. If the current route already
loses it, preserve the failing reproduction before planning a fix.

## Delivery

`[none]` for the findings and selection recommendation. Record limitations in the initiative
and link the evidence. Keep changes to selection, request count and public configuration
outside this investigation.

## Result

Closed on 2026-12-16 with the controlled fallback. Keep all matching run IDs. A viewer can
infer that a named check was observed on the commit. Only a returned app identifies its
producer. See the [selection recommendation](../../github-checks-initiative.md).

### Live evidence

Compared exact names across app IDs in 848 runs from the HEAD commits of this dashboard,
VS Code, TypeScript, Node.js, Rust, Angular, React and Next.js. Read `filter=all` with
100 per page, following remaining pages by SHA for this investigation. No sampled name
spanned apps on the same commit. Reopen the upstream question when a commit with conflicting
conclusions from different apps becomes available.

On [TypeScript 816b345](https://github.com/microsoft/TypeScript/commit/816b34561a402533c2fb3d386047be625d538b58),
the check-runs endpoint returned 54 runs with `all` and 53 with `latest`. Both fit on one
page. These are the relevant rows with IDs replaced consistently within this table.

| Name             | App | Suite | Run | Conclusion | In latest |
| ---------------- | --- | ----- | --- | ---------- | --------- |
| build            | A   | 1     | 1   | success    | yes       |
| build            | A   | 2     | 2   | success    | yes       |
| GitOps/GitHubPop | B   | 3     | 3   | success    | yes       |
| GitOps/GitHubPop | B   | 3     | 4   | success    | no        |

This rules out assuming one latest result per app and name. It does not establish a general
suite filtering rule or tell us which apps survive a collision.

### Controlled replay

The [panel route scenario](../../../packages/server/test/adapters/github-actions.test.ts)
adds a synthetic failure to the [redacted capture](../../../fixtures/github-checks/README.md).
Both checks are called `Socket Security: Project Report`. Socket Security (app 2, run 1005)
succeeds and Another provider (app 99, run 9999) fails. These IDs belong only to the fixture.

## Closeout review

### Component map

[GitHub checks](../../../packages/server/src/adapters/github-checks.ts) preserves each returned
run. [Workflow selection](../../../packages/server/src/adapters/github-actions.ts) filters by
name and reports missing names. The [panel](../../../packages/client/src/GithubChecks.tsx)
shows each conclusion and available provider name. It displays no app ID, so identical display
names could still look alike. If one app is absent, the other satisfies the name.

### Test walkthrough

“keeps conflicting same-name checks on the displayed commit separate from workflow status”
checks both run IDs, app identities and conclusions alongside the passing workflow. Temporarily
keeping only the first run per name dropped app 99's failure and failed the response assertion.
Restoring the filter passed. Viewer behavior was reviewed in code.

### Whole-change review

The existing route preserves both results within its single check request. No production
refactor or extra authority is needed. Comparing suite IDs exposed a repeat that a count-only
comparison would have missed. Keep suite identity in future captures.
