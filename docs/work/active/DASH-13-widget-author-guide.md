---

area: remote-panels
review: standard
---

# DASH-13 — Explain how to write, host and pin a widget

## Outcome

A widget author can decide whether their idea fits the extension contract, then build,
host, pin and test it locally against `npm run dev` without reading dashboard source. A
board owner can see what a remote widget can and can't do before allowing one.

## Trust boundary

The guide states the security limits, not just the happy path:

- no credentials in the frame;
- no host storage;
- network access only to the widget's own origin plus `connect`;
- host-owned status that a widget can't override.

It also covers what the board owner takes on. Reviewing a widget URL or integrity change
is reviewing code that runs on their wall, and the guide says so. Keep contributor
mechanics in contributor docs. Separate what is supported from what is provisional.

## Evidence

Review the guide as a first-time author with no repository context, following the
repository's consumer-documentation checklist. Copy its minimal widget and board example
into a clean directory and run them against `npm run dev` and the packaged server. The
widget must render, and a deliberately broken copy must show host failure disclosure.
Every command, field and link must match the shipped contract. Re-read the code fences
after `npm run format`.

## Delivery

`[none]` unless the guide ships in a published package. Link both independently hosted
examples, [DASH-10](DASH-10-contributors-slot-example.md) and
[DASH-12](DASH-12-coupling-panel-example.md). Write it when
[DASH-6](DASH-6-remote-panel-frame.md) ships, and extend it as slots and integrity land.
