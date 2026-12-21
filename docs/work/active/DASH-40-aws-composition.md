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

The [Lambda template](../../../packages/aws/template.yml) exposes a source
secret reference. That map serves a different purpose from widget bearers.
Trace the existing package outputs into a small consumer-owned fixture.
Identify the smallest stable inputs and outputs the team needs to compose
with its stack. Try a documented handoff using existing artifacts before
introducing new packaging options. Keep any new interface useful for another
runtime setting without building a general template editor or provisioning tool.

The operator supplies configuration and a reference. Show where the runtime
gets the value and which principal needs access to that exact secret. Produce
a reviewable final template and permission diff before the operator runs
anything. Document which pieces also work with [ECS](../../../packages/aws/template-ecs.yml)
and where task configuration or role ownership differs.

## Evidence

- Package the default fixture without extensions and compare its deployment
  inputs and permissions with the current release.
- Compose a Lambda fixture with widget configuration and a second ordinary
  setting. Run the same extension against two package versions. Validate the
  combined result each time, inspect the scoped permission and exercise the
  runtime with a synthetic secret. Check generated files, logs, board and
  browser responses for the sentinel value.
- From that success, collide with a Dashboard-owned setting and try an
  unsupported override. Show actionable failures before deployment. Identify
  which checks belong to the consumer's composition tool.
- Prove the packaged path preserves preview gating and grant enforcement.
  Confirm removing the extension restores the default path.

## Plan

Agree the ownership and compatibility boundary with RoB using the Lambda
fixture. Ship the smallest reusable pieces, an upgrade example and checks
together. Document any new tool cost and how to remove it. Keep deployment
commands explicit and operator-run. No live account or consumer migration
is required for local acceptance.
