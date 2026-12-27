---

area: pipeline-motion
review: design
---

# DASH-154 — Can the snowman start its clocks outside render?

## Outcome

Trial moving two render-time clock reads to the animation lifecycle while
keeping the snow scene continuous. Keep the simpler verified version.

## Trust boundary

The scene is decorative. Preserve the run's actual progress and overdue
status, Pause and system reduced motion. The [purity reports](../../logs/browser-test-audit.md#when-react-diagnostics-help)
alone establish no visible defect.

## Feature flow

[SnowmanField](../../../packages/client/src/SnowmanField.tsx#L31)
starts the unestimated clock in a mount effect. A progress effect
records the reading and its timestamp together. Drawing uses that same
reading for both elapsed time and simulation options. Dimensions and
motion changes restart the drawing effect independently of both clocks.

## Evidence

- Characterize elapsed time in each mode across resize and Pause with
  controlled animation frames. Update progress between frames with an
  estimate. Resetting the mount clock on resize or keeping the original
  progress timestamp should break the corresponding example.
- Reuse the [static scenes](../../../packages/client/test/animation/SnowmanField.test.tsx)
  and [packaged field](../../../e2e/running-animations.spec.ts#L186).
  Check frame cleanup and compare the visible scene before and after.

## Delivery

`[none]` for equivalent behavior or findings. Keep the scope local to
SnowmanField. No lint integration or repeat of the dashboard audit.

## Plan

Closed with both clocks initialized after commit. [DASH-156](DASH-156-react-lint.md) owns lint integration.

## Execution log

Opened from [DASH-150](../archived/DASH-150-compiler-diagnostics.md).

## Closeout review

### Test walkthrough

The [moving field tests](../../../packages/client/test/animation/SnowmanField.test.tsx#L103)
observe elapsed milliseconds passed to the real simulation on a controlled frame.
Both passed before and after. Resetting mount time on resize and resume produced
16 ms instead of 1040 and 2016 ms. Reusing the initial timestamp at 40% progress
produced 4528 ms instead of 4016 ms. Pause and unmount both stopped advances.

### Whole-change review

The original progress effect already ran before drawing. Starting the mount
clock there on every reading would lose elapsed time, so it has its own effect.
The first interval now excludes time spent waiting for the initial commit.
The [packaged field](../../../e2e/running-animations.spec.ts#L355) still
responded to reduced motion. Temporary before and after browser captures
compared compact and larger panels. The small slot showed only a glyph and
sparse snow. A six-row field showed accumulation, Running and elapsed time
in motion and on Pause. Capture times differed, so the comparison establishes
framing and legibility, not identical particle positions.

## Result

Kept the change and removed the redundant progress ref. No change to the
pipeline reading, status or estimate.
