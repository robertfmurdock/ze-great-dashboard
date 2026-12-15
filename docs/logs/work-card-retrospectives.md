# Work-card retrospectives

Append observations from [card closeout](../work/closeout.md#process-retrospective) here.

## 2026-12-15 — [DASH-8](../work/archived/DASH-8-card-reviews.md)

- Tracing [the widget tests](../work/archived/DASH-6-remote-panel.md#test-walkthrough)
  showed that public delivery was still unverified. A live check closed DASH-6.
  Tracing frame ownership also [clarified which work still depends on slot design](../work/active/DASH-7-pipeline-contributors.md#plan).
- Neither [missing-check scenario](../work/archived/DASH-1-missing-checks.md#test-walkthrough)
  names the omission. We justified keeping the assertions together, but may have
  accepted names that make the feature hard to find without the card.
- Both examples were retrospective. We still do not know whether updating the plan
  during implementation changes decisions. On a long card like DASH-6, could the
  walkthrough replace repeated evidence descriptions once the work ships?

## 2026-12-15 — [DASH-2](../work/archived/DASH-2-remote-panel-design.md#result)

The synthetic slot rectangle missed a shallow panel whose frame could acknowledge
a render entirely below the tile. Reusing the shipped session in the real panel
made that visible without building a second bootstrap. Start similar sizing probes
with the smallest supported host and record its baseline before adding content.
