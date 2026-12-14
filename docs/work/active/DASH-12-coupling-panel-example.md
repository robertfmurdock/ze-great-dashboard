---

area: remote-panels
review: standard
---

# DASH-12 — Render a Coupling panel from a module Coupling hosts

## Outcome

A team that uses Coupling can add a panel whose presentation is built, versioned and hosted
by Coupling, and see their current pairing on the wall. It is the second independently
hosted example required by the [1.0 commitment](../../1.0-commitment.md), and it is the
whole-panel counterpart to [DASH-10](DASH-10-contributors-slot-example.md).

## Trust boundary

Coupling owns and hosts the module. The board pins its version, plus integrity once
[DASH-7](DASH-7-remote-module-integrity.md) lands. The data authority is whatever
[DASH-11](DASH-11-coupling-data-authority.md) settled. The module renders only what that
authority supplies.

Host chrome from [DASH-6](DASH-6-remote-panel-frame.md) still states the panel's status.
A Coupling outage, an unreadable party, or a stale reading must show through it, even if
the module would draw something cheerful. Pairing names on a wall are personal data;
follow the same display decision as [DASH-9](DASH-9-pipeline-contributors.md). The
operator can leave by removing the panel, and no dashboard state depends on Coupling.

## Evidence

Run the published Coupling module against a packaged dashboard in a real browser. Replay
four Coupling readings through the chosen authority:

- a current pairing;
- no pairing;
- an error;
- a stale reading.

The module renders the pairing, and the host chrome matches each state. As a negative
control, feed an `error` envelope to a module build that ignores state. Host disclosure
must still be visible and accurate. A board example passes `validate`.

## Delivery

`[none]` for the dashboard. Release the module from Coupling's own repository; track any
Coupling-side work there and link it back here. Add the board example and a short consumer
note when the module is published. Depends on [DASH-6](DASH-6-remote-panel-frame.md) and
[DASH-11](DASH-11-coupling-data-authority.md).
