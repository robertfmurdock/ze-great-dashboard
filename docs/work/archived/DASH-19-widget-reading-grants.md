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

[DASH-18](DASH-18-widget-requests.md) now separates the request credential map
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

The grant change was a [patch]. The rollback correction is [minor] because
older dashboard clients also need an [upgrade](../../board-configuration.md#upgrade-displays-that-use-source-credentials)
for credentialed reads in supported mode. Both modes reserve `WIDGET_READING_GRANTS`
as a credential name and reject panel requests from opaque origins or marked as cross-site.
Apply the [shared release checks](../../remote-panels-initiative.md#privileged-widget-access).
No dependency on DASH-18, a request API, a live
provider account or a new manifest format.

## Plan

Complete for incubation. Reload displays once when switching from the earlier
order-sensitive build. Stable promotion requires separate owner review.

## Execution log

- [Design decisions](../../logs/remote-panels.md#2026-12-18--privileged-widget-access).
- The original packaged browser accepted both correctly pinned replacements.
  Both refusal cases failed while their positive controls passed. Direct opaque
  requests reached the provider fixture before enforcement.
- [Binding and restart boundary](../../logs/remote-panels.md#2026-12-18--bound-reading-delivery-dash-19).
- 2026-12-18 — RoB approved the allowlist through `3657bb6` for incubation,
  including the client upgrade and restrictions in both modes described above.
  This covers grants (`a40bd43`), rollback (`a399716`), adaptive polling
  (`c9493b5`) and field ordering (`3657bb6`).

## Result

[Manual grants](../../board-configuration.md#approve-a-widget-reading) cover
credentialed pipeline envelopes and names. An unchanged grant follows placement
and credential value rotation. Revocation affects new responses after restart.
A disconnected viewer can retain an earlier disclosure. Approval covers the exact
source, pinned recipient and disclosure scope. Object field order is ignored
and array order is preserved. Administrators still grant access individually.

## Closeout review

### Component map

[Startup](../../../packages/server/src/startup.ts) supplies independent JSON
settings to the [allowlist](../../../packages/server/src/allowlist.ts).
[Board and panel routes](../../../packages/server/src/app.ts) disclose matching
public bindings without extra adapter calls. The [polling hook](../../../packages/client/src/usePanelSignals.ts)
checks the response and owns the decision for both [rendering](../../../packages/client/src/panel-registry.tsx)
and [Security details](../../../packages/client/src/widget-presentation.tsx).
The host keeps the built-in renderer on refusal and preserves existing author
policy, slot minimization and private channel checks on approval.

### Test walkthrough

- [example administrator grant admits the contributor showcase](../../../packages/server/test/widget-reading.test.ts#L207)
  loads the real board and grant. [placement preserves Azure approval](../../../packages/server/test/widget-reading.test.ts#L95)
  also covers GitHub. The [denial rows](../../../packages/server/test/widget-reading.test.ts#L81)
  vary independent fields. [token rotation preserves disclosure for the same recipient](../../../packages/server/test/widget-reading.test.ts#L107)
  checks the credential on the upstream request. [rollback refuses an opaque frame before fetching](../../../packages/server/test/widget-reading.test.ts#L172)
  requires zero provider calls.
- [whole and names replacement denied before startup](../../../e2e/contributors.spec.ts#L548)
  check no module requests and retained timing against [approved collectors](../../../e2e/contributors.spec.ts#L559).
  The packaged browser uses real app route decisions with controlled readings and
  publisher responses. [Revocation](../../../e2e/contributors.spec.ts#L528) withdraws
  the binding after first delivery. [A different recipient](../../../e2e/contributors.spec.ts#L512)
  must fail before startup. [Late response](../../../packages/client/test/usePanelSignals.test.tsx#L669)
  completes the old request after the replacement reading.
- [Denied slot layout](../../../e2e/contributors.spec.ts#L384) exercises narrow and
  wall displays with live timing, test totals and contributor detail. During review
  the timing check selected screen-reader text. Check the actual compact clock.

- [An approved replacement keeps completion polling without receiving the retained duration](../../../packages/client/test/usePanelSignals.test.tsx#L627)
  checks that the widget receives the original source envelope while the host
  schedules a five-second poll using the local estimate. Sharing the source
  envelope with the scheduler caused a fifteen-second delay.
- [A new deployment without the grant withdraws the frame on the next poll](../../../e2e/widget-upgrades-deployments.spec.ts#L11)
  uses a packaged client, two independently booted host configurations, a TLS
  publisher and a GitLab fixture requiring its token. The next poll reaches the
  deployment without a grant after the provider changes from failed to passed.
  A simulated HTTP 503 removed the frame but left the failed result visible,
  so the new status assertion failed as intended. The browser keeps its original
  session. [The current client](../../../e2e/widget-upgrades-deployments.spec.ts#L43)
  must still show the private pipeline with incubation off.

- [Reordering source keys or nested widget settings](../../../packages/server/test/widget-reading.test.ts#L304)
  compares the original board approval with the next server's poll header. Both
  previously changed after a formatting-only edit. [Reordering a connection list](../../../packages/server/test/widget-reading.test.ts#L319)
  still requires an exact grant. Sorting arrays during serialization made this
  refusal fail.

### Design and test review

Review found that local estimates entered the approved envelope and rollback
removed the old-client refusal. Both failed on the prior implementation. The
browser now keeps the source envelope for whole widgets. The server rejects
obsolete dashboard polls before calling the adapter in both modes. Enabling
only the server check broke the packaged built-in test until the current client
advertised the protocol in both modes.

One client decision avoids disagreeing disclosures. Moving raw envelopes into the
Security dialog was unnecessary. Reusing the same app routes for browser fixtures
catches changes in the binding format. Controlled observations isolate browser
presentation from GitHub's live activity.

### 2026-12-18 follow-up review after approval

The [polling hook](../../../packages/client/src/usePanelSignals.ts) now delegates
binding checks and display selection to [useWidgetReadings](../../../packages/client/src/useWidgetReadings.ts).
Polling still schedules from the host estimate. The completion and late-response
scenarios above cover the caller across this split. The allowlist now lists the
scope fields in `panelReadingScope`. The grant comparison and poll binding still
use the same serialized fields. On 2026-12-18, RoB reviewed and approved the
allowlist refactor in `8f9916f` for incubation. The scope of the earlier
approval through `3657bb6` remains unchanged.

[A failed poll without a binding withdraws widget access but keeps the last host reading](../../../packages/client/test/usePanelSignals.test.tsx#L703)
starts with a successful delivery and follows it with an unreadable HTTP 503.
Removing revocation made the access assertion fail. The packaged withdrawal
scenario above separately proves that a successful poll updates the built-in
display. Keeping both checks covers the different outcomes without adding
another browser fixture.
