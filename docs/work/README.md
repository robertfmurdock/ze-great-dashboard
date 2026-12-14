# Work cards

Open [active work](active/) to pick up a decision or a shippable change. Start with the
[missing checks example](archived/DASH-1-missing-checks.md) to see how a small omission
could lead a team to trust an incomplete reading.

Keep a card when a slice benefits from review, a handoff or an explicit decision under
uncertainty. A routine fix can go straight to code. An initiative owns the larger sequence.
Link to it and write down just enough for someone else to take the next step. Active means
open. It implies neither priority nor permission to deploy.

Give each card one independently deliverable outcome. Keep tightly dependent slices
together on that card rather than splitting them into a chain of cards. Don't open an
umbrella card that only tracks others. When two cards need the same change, whichever
lands first delivers it and the other reuses it. Use a cross-card prerequisite only as a
last resort, and name the missing capability and the observable condition that unblocks it.

## Read and find

Read or edit the Markdown directly on any machine. With Node 23+ and npm 11+ run these
from the project root. The first invocation downloads the pinned
[work-cards CLI](https://github.com/robertfmurdock/ze-great-tools/tree/main/command-line-tools/work-cards-cli)
into npm's cache. Node 24 matches CI. The dashboard still supports Node 22.

```sh
npm run cards -- list
npm run cards -- list --status all --filter-field area --filter-value github-checks
npm run cards -- list --filter-field review --filter-value allowlist
npm run cards -- explain DASH-1 --section Evidence
npm run cards -- example
npm run cards -- next
```

## Write one reviewable slice

Check both directories for related work. Use the suggested ID in
`active/DASH-<number>-<slug>.md` and the title. Check again before merging concurrent work.
The suggestion reserves nothing. Copy the example's frontmatter. Use a short initiative
name for `area` and the strongest review needed for `review` (`standard`, `design` or
`allowlist`). A field helps find work. It cannot grant approval.

Use the following headings so readers can ask for a single section. Choose the
[product principle](../implementation-status.md#product-principles) most at risk and show
how it changes the decision.

- **Outcome** — Who can make a better decision after this change? What would they see or
  be able to do? For discovery, name the question the evidence must settle.
- **Trust boundary** — What could give someone false confidence? Identify the authority
  behind a reading and what happens when it is stale, partial or unreadable. For wall
  displays, preserve meaning without color or motion. For integration work, identify who
  owns credentials, what reaches the browser and what the operator must pay for or adopt.
  Explain any new dependency and how the operator can leave.
- **Evidence** — Name a realistic input, the interface to exercise and the observable
  result. Which broken implementation would fail here? Demonstrate that failure and the
  corrected result. For discovery, separate observations from assumptions and name the
  closest evidence for conditions you cannot reproduce.
- **Delivery** — Bound the change and state the expected release marker. Keep every
  commit independently push-ready and mark its actual impact. Call out allowlist changes
  for human review in the summary and commit message. Apply the
  [repository rules](../../AGENTS.md) even when a card omits a risk.

## Connect a card to history

Put a card ID such as [DASH-5](archived/DASH-5-contribution-metadata.md) in brackets at the
end of a commit subject when the change advances that card.
A link in a plan alone does not establish delivery. A contribution can span several commits
and advance several cards. See [contribution checks](../contributing.md#contribution-checks).

## Close or reopen

Add **Result** with what changed, what remains uncertain and links to evidence. If work
stopped, say why and what would reopen it. Update the initiative and
[implementation status](../implementation-status.md) where appropriate. Preserve significant
decisions in the [logs](../logging-guidance.md). Archive location alone proves no delivery.

Before moving a card, run `npm run cards -- references DASH-1` and
`npm run cards -- explain DASH-1` with its ID. Move the file between sibling directories
with its name intact. Update incoming links and check both reports again. The scanner sees
inline Markdown links only. Check other references such as `exampleFile` in
[.work-cards](../../.work-cards) separately. Run `npm run check` before completion.
