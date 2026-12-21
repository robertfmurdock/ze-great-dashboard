---

area: aws
review: design
---

# DASH-40 — Carry operator-owned AWS extensions across dashboard upgrades

## Outcome

An AWS team can use the packaged Lambda artifacts in its existing deployment
and retain local configuration across upgrades without forking or patching
generated YAML. [#121](https://github.com/robertfmurdock/ze-great-dashboard/issues/121)
provides the first example, widget grants and a dedicated operator-owned secret.
The default deployment keeps working on its own.

## Trust boundary

Dashboard owns the documented artifacts, their compatibility and local
validation. Operators own their infrastructure tooling, IAM, secrets, network,
costs, review and deployment. Keep the packager offline with respect to AWS.
A valid template cannot establish effective cloud permissions or prove deployment.

## Feature flow

The [operator](../../../examples/aws/README.md) runs the packaged Lambda CLI,
then [composes](../../../examples/aws/compose.mjs) a separate template from
template.yml and parameters.json. The grant and retry budget stay in operator
files. CloudFormation resolves the whole dedicated bearer map into the Lambda
environment with the reviewed execution role permission. The original ZIP,
runtime role and source reference stay intact. The server checks viewer approval
and grants before attaching a bearer. ECS uses task execution role injection.

## Plan

Local acceptance complete. Keep the packaging interface unchanged.

## Execution log

RoB selected the operator example and deployment-time resolution.
[Decision and limits](../../logs/aws-bootstrap-log.md#2026-12-21--lambda-composition).

## Closeout review

### Test walkthrough

The [packaged check](../../../scripts/test-aws-composition.mjs#L16) uses
the incidents board, rejects ASSET_PATH and NODE_OPTIONS, reparses the result
and removes the three additions to compare the entire original template.
Reversible faults in collision handling, setting admission, secret selection
and wildcard IAM each failed the intended assertion.
[Cold starts](../../../scripts/test-aws-composition.mjs#L73) substitute a
synthetic map, observe one authorized POST, then change only the grant scope
(403) or disable preview (503) with no more upstream calls. Checks cover
artifacts, unzipped board, HTML, board and widget replies and
[captured logs](../../../scripts/test-packaged-configuration.mjs#L463).

### Whole-change review

The existing handoff suffices. No packaging switch, IAM default, proxy rule
or runtime change is needed. The example depends on the Lambda resource layout
and the operator's review of the resolved environment and stack.

## Result

The same example passed with installed 0.44.1 and 0.44.2. Unextended reference
board packages differed in template and parameters only by asset URL and ZIP
key. The release gate exercises the staged CLI. Local evidence excludes live
AWS resolution, IAM, ECS execution and consumer migration.
