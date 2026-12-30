# Panels

## Readings and diagnostics

- Stateless server, no database or persistent history. Cache immutable templates by asset path,
  disposable on restart. Browser history caches bounded public readings. Current polling renders
  first and remains authoritative. Opportunistically repair missing, expired or disconnected test history
  on a sparse cadence from a small source window without delaying polling. Disclose incomplete evidence.
- Upstream failure returns HTTP 200 with `state: "error"`. Reserve 5xx for proxy failures.
  Unreadable panels must disclose failure, never appear healthy or blank.
- Keep credentials and server adapters server-only. Keep `App` compositional. Client lifecycle
  emits public evidence via `DiagnosticSink` without accessing storage or Diagnostics UI.
  Define compact public diagnostic projections alongside presentation. Register each symbol,
  renderer, observation strategy and projection under one typed contract in
  `packages/client/src/panel-registry.tsx`. Derive supported types solely there.

## Layout

- Start with DOM reading and focus order. Use native CSS sizing, grid,
  flex and container queries. Keep the supported arrangements few enough
  to sketch and test. Each block declares its minimum in CSS and the
  panel owns placement. Reserve script for decisions that need measured
  evidence, such as whether the first failed check is visible before a
  widget starts.
- [Build requests](../work/archived/DASH-174-build-detail-reflow.md#result)
  reserve different widths beside status and below it. A wrapped column
  can still be too narrow for a full row. Check each arrangement against
  its own minimum and the first result inside any scrolling report.
  Reuse an applied placement while checking fresh evidence on each poll.
  [Poll with a later result focused](../work/archived/DASH-176-compact-build-checks.md#test-walkthrough).
  A temporary layout can reset a report’s scroll position.
- [Grouped facts](../work/archived/DASH-175-grouped-fact-reflow.md#result)
  and [build details](../work/archived/DASH-173-contributor-position.md#result)
  both use grid tracks for placement and let text wrap. Grouped facts
  are primary evidence. They can reflow in place without a startup
  decision. Test the painted warning and age inside the cell. Outer
  bounds alone can pass when a parent clips the entire group.

## Visual review

- At equal panel size and density, preserve the same evidence across screen sizes
  when it fits. Respect explicit text scaling even when less fits.
- Review new panel evidence alongside competing content at realistic panel sizes. For pipelines,
  include test results, age, duration and animation. Prefer tapping existing content for details.
- Keep panel-scale running animations filling the panel. They can run behind readable
  text. Adjust contrast or intensity when evidence competes with motion.
- Iterate visually with `npm run dev`. Scale font size with viewport for laptops and wall TVs.
  Every status needs a glyph and label. Reserve good/warning/serious/critical colors for status,
  never categorical series. Computationally recheck CVD separation and dark-surface contrast
  after status color changes in `styles.css`. Prefer symbols for panel evidence with detail on
  hover, focus or tap. Follow [motion design](../motion-design.md) for layout and animation.
