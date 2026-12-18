---

area: remote-panels
review: allowlist
---

# DASH-19 — Prevent replacement widgets from inheriting credentialed readings

## Outcome

An administrator can allow a specific renderer to receive a private pipeline reading
or a contributor slot to receive names. A board editor who upgrades that renderer
cannot transfer the permission, even when the new package passes every integrity
and author policy check. Built-in panels remain useful without a widget grant.

[DASH-18](../archived/DASH-18-widget-requests.md) now separates the request credential map
from adapter credentials. Reuse its server-owned approval and disclosure pattern
in [allowlist.ts](../../../packages/server/src/allowlist.ts). Never interpret an
HTTP request grant as permission to push a built-in reading. The push contract
still needs its own source, module, policy and disclosure scope.

## Trust boundary

**Ownership over extraction.** Today [whole panels and slots](../../remote-panel-design.md)
verify code and policy. Those checks establish which code runs. The server administrator
must independently decide which code may receive evidence obtained with a credential.
Apply the [grant rules](../../remote-panels-initiative.md#privileged-widget-access)
to initial, updated and retained readings. A names-only grant cannot authorize the
whole envelope. Preserve existing contributor consent and field minimization.

Keep ordinary provider reads and board viewer authorization intact. Never pass a
credential to a widget. A denied widget must not obscure the host's source, age,
stale or error evidence. Explain denial in host-owned text with a glyph and in
Security details where available, without exposing secrets. Operators can withdraw
a grant and retain built-in presentation. No extra upstream calls for authorization.

## Feature flow

```mermaid
flowchart TD
    A[Server grant] --> S[Server matches configured source and recipient]
    B[Board panel and widget pins] --> S
    P[Existing provider adapter] --> H[Host receives authorized reading]
    S -->|permitted recipient and scope| H
    H -->|no matching grant| F[Built-in evidence and denial]
    H -->|verified whole panel| W[Approved envelope]
    H -->|verified slot and contributor consent| C[Names only]
```

Bind the server decision to the exact current recipient before frame startup and
delivery through the widget session. Prevent reuse across configuration changes,
cached responses or late callbacks. Cover alternate paths such as a frame calling
the panel route directly. Fail closed if the host cannot establish authorization.

## Evidence

- **Valid replacement, denied access.** Start with a working credentialed pipeline
  and separately hosted module. Replace only the renderer with a working collector,
  updating its pin correctly and keeping the request and policy unchanged. In a real
  browser verify visible denial, intact built-in evidence and no initial or subsequent
  delivery. Explicitly grant the replacement and prove the collector can observe
  the expected reading. Repeat for the names-only slot.
- **Scope stays narrow.** Preserve the same approval when only placement changes
  [within one shared policy](../../remote-panels-initiative.md#independent-board-audiences).
  Change source or resource,
  swap slot for whole panel and bypass the host via a direct request. Demonstrate
  that private data cannot reach the unapproved frame. Distinguish authorized host
  polling from refused upstream operations, which must make zero upstream calls.
  Exercise representative provider credential paths, including Azure and GitHub.
- **Rotation and revocation.** Rotate the credential with the grant intact, then
  exercise revocation at the documented configuration reload boundary. Verify that
  retained values and in-flight responses cannot cross into a replacement session.
  Check a missing grant, a changed policy pin and a mismatched grant independently.
- **Preserve the board.** Compare working and denied layouts at wall and narrow sizes
  with test totals, timing, animation, contributor detail and stale or failed data.
  Confirm unchanged built-in and uncredentialed behavior, including disabled incubation.

## Delivery

Expected [patch] for tightening incubating widget access. Document migration for
existing prerelease widgets, including manual grants. Keep supported behavior intact.
Apply the [shared release checks](../../remote-panels-initiative.md#privileged-widget-access).
Human allowlist review required. No dependency on DASH-18, a request API, a live
provider account or a new manifest format.

## Plan

1. Trace credentials, public board configuration, rendering and frame delivery for
   both existing paths. Establish the replacement scenario on prior code. Decide
   how to bind today's module and policy pins, source scope and disclosure permissions
   to one grant. Verify how old hosts and changed configurations fail closed.
2. Ship enforcement, denial presentation, Security details and operator migration
   together with the packaged browser evidence. Recheck the existing showcases and
   document when revocation takes effect and what already disclosed data cannot be
   recalled. Reconcile whichever grant implementation exists.

## Execution log

Planned. [Design decisions](../../logs/remote-panels.md#2026-12-18--privileged-widget-access).
