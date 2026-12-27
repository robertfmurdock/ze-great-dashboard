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
evaluates two timestamps on every render. The ref retains its initial
values. Without an estimate, frames measure from mount. With an estimate,
the progress effect already timestamps each new reading. Dimensions and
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

Trace which timestamps survive a restart, then trial initialization at
commit and check whether the result preserves those lifetimes.

## Execution log

Opened from [DASH-150](../archived/DASH-150-compiler-diagnostics.md).
