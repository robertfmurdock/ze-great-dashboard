---

area: remote-panels
review: allowlist
---

# DASH-50 — Keep a board and its widget in sync on deployment

## Outcome

A team maintains a board alongside its request widget. After publishing a
UI fix, its normal production deployment should put the board on that
immutable release. Viewers see the fix on reload. Once an administrator
opts in, routine releases need no admin stack update, privilege change,
separate GitHub variable or manual pin copying. See
[#124](https://github.com/robertfmurdock/ze-great-dashboard/issues/124).

## Trust boundary

Today the administrator approves each exact package. Keep that default.
Shared maintenance alone grants no access. Opting in would trust future
code from a specific publisher for a specific widget with the full approved
response. The administrator must control the production release source,
widget identity, endpoint, resource, credential, viewer restrictions and
disclosures independently of the board and publisher. Changes outside
that scope require fresh approval. Secrets stay server-side.

## Feature flow

Investigate whether an administrator-controlled deployment step can issue
an exact grant for each verified release while preserving the runtime
[allowlist](../../../packages/server/src/allowlist.ts). The ordinary deployer
must be able to trigger this step without gaining authority to edit policy
or write arbitrary grants.

```mermaid
flowchart TD
  A[Administrator sets release policy] --> C{Eligible production release?}
  B[Board and widget deploy together] --> C
  C -->|Yes| D{Artifacts verified and scope unchanged?}
  C -->|No| E[Keep previous deployment]
  D -->|No| E
  D -->|Yes| F[Record version and pins with exact board and grant]
  F --> G[Activate together and serve on reload]
```

Resolve the latest eligible release once per deployment. Keep versioned
URLs and immutable caching. A mutable loader would defeat pinning. For
pages, a verified HTML download cannot attest later navigation or code
served by the trusted origin.

## Evidence

- Use a fixture publisher and two immutable releases. Deploy a visible
  error-state fix with unchanged admin inputs. Reload the packaged board,
  verify the new UI and matching grant, then roll back from the recorded
  version and pins without resolving latest again. Check current policy
  still permits rollback.
- Without opt-in, prove the second release gets no access. With opt-in,
  vary each protected field independently, substitute a board-selected
  release, corrupt bytes or interrupt activation. Show the old pair remains
  usable, no mixed pair goes live and denied requests make zero upstream
  calls. Verify revocation prevents further advancement.

## Delivery

`[none]` for the decision. **Human allowlist review required** before
changing approval authority. Any new contract starts as `[minor]` behind
`ENABLE_PRERELEASE_FEATURES=true`. Prove disabled input is rejected and
cannot execute, then prove the workflow enabled. RoB reviews the trust
model and evidence before graduation.

## Plan

1. Trace who can write the board, policy and effective grant in a fixture
   deployment. Show RoB how release identity is established, what a
   compromised deployer could change and how to return to manual pins.
   Record whether the existing runtime checks suffice and any operational
   cost. If authority cannot be separated, bring that gap to review.
2. After review, exercise the agreed workflow end to end with the fixture
   and publish operator instructions. No consumer integration is required.
