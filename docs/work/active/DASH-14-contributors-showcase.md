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

## Plan

1. Capture the current example in the real frame at 1280×720 and 3840×2160.
   Start with the single-author case that exposed the white strip. Compare it
   with several credits in 4×4 and 6×6 panels.
2. Iterate with `npm run dev` and the prerelease switch enabled. Review the same
   views side by side. Check the design with motion off before adding any
   [animation](../../motion-design.md).
3. Refresh the [example board](../../../boards/contributors.yaml) module pin,
   review the [policy](../../../examples/widgets/contributors.txt) against the
   finished module and verify the extracted package.

## Evidence

- Compare before and after at both sizes. Look for a bright empty strip, tiny
  faces, clipped names or decorations competing with running and failed status.
  Use rendered review for visual judgment.
- Reuse [Contributor layout](../../../e2e/contributors.spec.ts#L345) for resizing,
  keyboard detail, author-only updates and live reduced motion. Check long and
  repeated names, reachable overflow and unchanged polls. Removing the final
  credit must fail the visible and accessible name checks.
- Exercise the [packaged example](../../../e2e/oidc-session.spec.ts#L476).
  A one-byte module edit with the old pin must fail staging. Keep the existing
  shallow-panel fallback and plain detail available.

## Delivery

One `[patch]` for the incubating showcase, reviewed pins and focused evidence.
Graduation remains a separate owner decision.
