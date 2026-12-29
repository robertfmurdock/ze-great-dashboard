---

area: remote-panels
review: design
---

# DASH-135 — What should Dashboard automate when one widget on a board advances?

## Outcome

Decide with RoB whether [#124](https://github.com/robertfmurdock/ze-great-dashboard/issues/124)
needs anything beyond the [protected job example](../../widget-production-releases.md).
[DASH-51](../archived/DASH-51-widget-release-setup.md#result) found that the job
removed routine pin edits for one panel. It still generates a whole board
and one grant. [DASH-166](../archived/DASH-166-embedded-releases.md)
now demonstrates preserving a protected snapshot for one embedded module.
Use that comparison when assessing general whole-panel integration.
What must an operator repeat to keep an existing board intact?

## Trust boundary

Preserve operator ownership. The administrator chooses the promotion source,
publisher, mode, viewer policy and exact access scope. Only the protected job
can issue the matching grant. The deployer can trigger it. Manual approval
remains the default. The operator owns credentials, activation and recovery.

## Feature flow

Use a local board with two approved widgets and a native panel. Promote a
fix for one widget. Follow the [walkthrough](../../../scripts/production-walkthrough.mjs)
from the promotion record through verification, paired board and grant
selection, reload and rollback. Identify where an operator must replace
the [example's board construction](../../../examples/widgets/production-release.mjs).

## Evidence

- Start with the existing page and module fixtures under separate approvals.
  Use [DASH-31](DASH-31-vite-widget-plugin.md) output when available.
  Record one-time setup and routine actions by role, including any copied
  values, custom code and privileges. Compare with manual approval.
- In an isolated local trial compare the parsed board and grants before and
  after. Only the intended package and matching pin should change. Verify
  the other widget still works. Try replacing the entire grant list to
  demonstrate the comparison catches lost access. Reject a changed policy
  pin without disturbing the active pair. Restore the saved release.
- Separate repeated Dashboard work from provider identity, artifact retention
  and fleet cutover. Local files cannot establish production permissions.

## Delivery

`[none]` for findings and a decision on this card. No published tool, runtime
change, live deployment or change to approval policy.

## Plan

1. Run the existing example against the board scenario. Record the first
   missing operation and the smallest local adaptation that demonstrates it.
2. Review the before/after files and repeated steps with RoB. Compare keeping
   the example, improving the guide and extracting a helper or command.
   Recommend the smallest option justified by the trial. Agree on ownership
   and any public inputs and outputs before starting implementation.
3. Record the decision and link a delivery card only for agreed follow-up.
   State what remains for #124 without requiring a consumer deployment.
