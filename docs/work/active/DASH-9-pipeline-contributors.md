---

area: remote-panels
review: allowlist
---

# DASH-9 — Show who contributed to the selected pipeline run

## Outcome

A viewer can see who is associated with the selected run: commit authors, the triggering
actor or both. That evidence appears in the built-in pipeline panel and in a projection a
contributors slot can render. The pipeline envelope carries no contributor data today.

## Trust boundary

Each provider means something different by a contributor. GitHub Actions and GitLab CI
have actors and head-commit authors; Azure DevOps has `requestedFor` and source-version
authors. Label which relationship is shown. Do not claim "everyone who changed this
build." If a run's contributors can't be read, say so rather than showing an empty crowd.

Names and avatars are personal data on a wall display. Decide during
[DASH-2](DASH-2-remote-panel-design.md):

- whether to show display names, logins or both;
- whether avatars are allowed, and from which origins;
- whether a board can turn contributor display off.

Reading commit authors may need upstream requests the proxy doesn't make today. Any new
request goes into `allowlist.ts` and needs human review. Prefer data already present in
the responses the proxy reads, and measure any added request count.

## Evidence

Replay captured or redacted provider responses through the panel route for each supported
provider. Cover:

- a single author;
- several authors;
- a bot actor;
- a missing or unreadable author source, which must show unavailable evidence, not an
  empty healthy state.

If a new upstream request is added, pair an accepted request with near-miss refusals, and
show that each refusal makes no upstream request. As a negative control, drop the author
mapping for one provider; the route assertion must fail. Check the built-in presentation
at the component interface, and check the accessible name too.

## Delivery

`[minor]`. Call out any allowlist change in the summary and the commit message. Ship
provider by provider if they differ materially. Independent of
[DASH-8](DASH-8-pipeline-panel-slot.md), but it supplies the projection that
[DASH-10](DASH-10-contributors-slot-example.md) renders.
