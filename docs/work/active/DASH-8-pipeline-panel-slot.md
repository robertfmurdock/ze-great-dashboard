---

area: remote-panels
review: design
---

# DASH-8 — Let a remote component render a named region of the pipeline panel

## Outcome

A board owner can add a remote feature to an ordinary pipeline panel without giving up the
built-in layout, status or timing. Motivating case: a contributors region. This defines
the slot contract that [DASH-10](DASH-10-contributors-slot-example.md) exercises.

## Trust boundary

A slot receives a declared projection of the host panel's envelope, not the whole
envelope. The slot has no network authority beyond its frame's CSP. The pipeline panel's
status glyph, label, run detail, elapsed time and source link stay host-rendered, and they
stay readable whatever the slot does.

If a slot fails, is slow or overflows, the host collapses it to a small disclosure. The
pipeline evidence is never degraded or blanked. Each slot's sizing is defined at laptop and
wall sizes and in compact layouts, and slots must respect [motion design](../../motion-design.md).
Measure the cost of one frame per slot per panel on a full board. Use the isolation choice
from [DASH-2](DASH-2-remote-panel-design.md).

## Evidence

Run a fixture slot inside a pipeline panel in a real browser, with three scenarios:

- **Renders:** the slot renders its projection, and the pipeline status remains correct.
- **Fails:** a throwing slot and a slot that never responds each leave the pipeline
  status, timing and link readable, plus a slot failure disclosure.
- **Contained:** an oversized slot stays inside its declared bounds.

For each failure scenario, include a negative control in which slot failure propagates and
blanks the panel. The test must fail on the readable-pipeline assertion. Check the
projection at the client interface: a field missing from the declared projection must not
reach the frame.

## Delivery

`[minor]` for the slot config and contract on `pipeline-status` only. Other panel types
wait for a concrete use. Register slot capability through the panel registry contract. Put
slot fields and their cross-field rules in the shared schema. Depends on
[DASH-6](DASH-6-remote-panel-frame.md).
