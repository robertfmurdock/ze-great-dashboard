---

area: remote-panels
review: standard
---

# DASH-10 — Host an example contributors slot independently

## Outcome

A prospective widget author can see and copy a working remote slot that renders a run's
contributors playfully inside the ordinary pipeline panel. It is one of the two
independently hosted examples required by the [1.0 commitment](../../1.0-commitment.md).

## Trust boundary

The example is deployed from a different origin than the dashboard client and has its own
version path. It uses only the slot projection from [DASH-9](DASH-9-pipeline-contributors.md),
through the contract in [DASH-8](DASH-8-pipeline-panel-slot.md). It needs no `connect`
origins; if it shows avatars, it uses only the image origins the design permits.

Playful is fine, but motion can't be the only carrier of meaning, and it must honor
`prefers-reduced-motion`. The accessible representation names the same contributors.
Status colors are never reused as categorical colors. Decide where the example lives:
a separate repository or an `examples/` package deployed separately. The operator should
be able to self-host a copy.

## Evidence

Run the published example against a packaged dashboard in a real browser. It renders the
projected contributors and shows the same names to assistive technology. Under reduced
motion it holds still. If the example is unreachable, the pipeline panel stays readable
and shows slot failure disclosure. Pin the example to a version, plus integrity once
[DASH-7](DASH-7-remote-module-integrity.md) lands. Add a board example that passes
`validate`.

## Delivery

`[none]` for the dashboard if it lives elsewhere. Use the example's own release process.
If it ships in this repository's published assets, mark that change for its actual
impact. Link the example from [DASH-13](DASH-13-widget-author-guide.md).
