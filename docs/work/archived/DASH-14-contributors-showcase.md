---

area: remote-panels
review: design
---

# DASH-14 — Make the head commit crew readable and playful on a dark pipeline panel

## Outcome

A viewer across the room can pick out the head commit author and distinguish
co-authors at a glance. In the [0.37.0 example](../archived/DASH-7-pipeline-contributors.md#result),
a single small badge sits at the left of a bright white strip. The faces are easy
to miss, and the empty space draws more attention than the name.

Give the row a deliberate dark surface, clearer names and larger, expressive faces.
Make one author look as intentional as a group. Keep pipeline status the first
thing a viewer notices. Use the [release showcase](../../../examples/widgets/release.mjs)
as a reference for contrast and character within a much smaller space.

## Feature flow

The host verifies the pinned policy and module → the [crew](../../../examples/widgets/contributors.mjs)
receives complete names → it draws the author and ordered co-authors in the existing
two-em row → the next reading replaces the credits. The host keeps the External
label, Head commit detail, timing, status and source action.

## Trust boundary

These are self-reported credits for one commit. Keep the faces decorative and neutral.
Avoid status colors, blame cues and suggestions that a face identifies a real person.
Use only the [published slot API](../../widget-author.md#display-head-commit-contributors).
No avatars, identifiers, extra requests, theme access or changes to the host or its
permissions. Preserve repeated names and give every credit a visible and accessible role.

## Result

The [example board](../../../boards/contributors.yaml) pins a dark, centered row
with decorative robots and a smaller role above each name. Long rows scroll
from the author. The [policy](../../../examples/widgets/contributors.txt)
still describes the module accurately. No storage, requests or forwarding.
Verification covers local artifacts. Graduation remains an owner decision.

## Closeout review

### Component map

The host still checks both pins and supplies only complete credits through the
[published slot](../../widget-author.md#display-head-commit-contributors).
The module inserts names as text beside static SVG. A changed list returns to
the author. In a Chromium probe, an identical update kept the original face
and scroll offset. Head commit detail stays with the host.

### Test walkthrough

- [the packaged head commit slot discloses its names-only grant without identities](../../../e2e/oidc-session.spec.ts#L500)
  exercises the extracted example. Appending one space to the module failed
  [staging](../../../scripts/publish-packages.mjs#L151) against the unchanged pin.
- [shows both credits in a 4×4 panel](../../../e2e/contributors.spec.ts#L124)
  covers 1280 and 3840. [no external requests with shallow layout](../../../e2e/contributors.spec.ts#L148)
  covers the missing frame. [keyboard detail preserves long credits after resize](../../../e2e/contributors.spec.ts#L370)
  checks the independent plain text.
- [scrolling reaches the last credit after long and repeated names](../../../e2e/contributors.spec.ts#L402)
  checks order and reachability. Dropping Pat failed both rendered text and
  accessible name checks. [the showcase replaces both badges on an author-only poll](../../../e2e/contributors.spec.ts#L386)
  catches retained credits. [crew decorations stop on live reduced motion](../../../e2e/contributors.spec.ts#L428)
  checks the preference change.

### Whole-change review

Compared reduced-motion development frames at 1280×720 and 3840×2160 in
4×4 and 6×6 panels. The white strip disappeared. Alex Doe sits centrally
alone and fits with Jo and Sam after tightening the first draft's spacing.
Running and failed glyphs retain the status colors. The host needs no new
layout decision. Screen captures cannot establish readability at a particular
physical viewing distance.
