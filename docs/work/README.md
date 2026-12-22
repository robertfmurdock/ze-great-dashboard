# Work cards

Open [active work](active/) to pick up a decision or a shippable change. Start with the
[missing checks example](archived/DASH-1-missing-checks.md) to see how a small omission
could lead a team to trust an incomplete reading. The [remote panel review](archived/DASH-6-remote-panel.md#feature-flow)
shows how a larger change connects a diagram, delivery decisions and named scenarios.
See the [contributors review](archived/DASH-7-pipeline-contributors.md#closeout-review) for how a design
decision shaped independently releasable slices.

Keep a card when a slice benefits from review, a handoff or an explicit decision under
uncertainty. A routine fix can go straight to code. An initiative owns the larger sequence.
Link to it and write down just enough for someone else to take the next step. Active means
open. It implies neither priority nor permission to deploy.

## Keep cards independently deliverable

Give each card one independently deliverable outcome. Keep tightly dependent slices
together. A separate integration card needs its own acceptance outcome beyond tracking
other cards. One contributor carries the current slice through implementation, tests
and review across the layers it touches.

Deliver recommendations as playable work cards. For each recommended change,
create or update a card and link it from the findings. A contributor should be
able to see the evidence for the change, the outcome they own, where to start
and how to verify success. If the evidence supports leaving things as they
are, record why in the findings.

When two cards need the same change, either contributor can deliver it first. Coordinate
concurrent edits. The other contributor reuses the committed change and applicable
evidence. Avoid plans where each contributor waits for the other to deliver a piece.

Before making one card wait for another, look for a smaller useful outcome or an
existing contract. Avoid speculative abstractions and duplicate implementations just
to let cards proceed independently. A preferred order alone doesn't justify a blocker.
For an unavoidable prerequisite, name the missing capability, why shipping without it
would be unsafe and the observable condition that unblocks the work. On resume, check
what has landed and remove satisfied prerequisites from the plan.

## Read and find

Read or edit the Markdown directly on any machine. For the
[work-cards CLI](https://github.com/robertfmurdock/ze-great-tools/tree/main/command-line-tools/work-cards-cli),
run `npm ci` from the project root with Node.js 26+ and npm 11+. Then use the local CLI.

```sh
npm run cards -- list
npm run cards -- list --status all --filter-field area --filter-value github-checks
npm run cards -- list --filter-field review --filter-value allowlist
npm run cards -- explain DASH-1 --section Evidence
npm run cards -- explain DASH-6 --section "Test walkthrough"
npm run cards -- example
npm run cards -- next
```

## Plan one outcome

Check both directories for related work. Use the suggested ID in
`active/DASH-<number>-<slug>.md` and the title. Check again before merging concurrent work.
The suggestion reserves nothing. Copy the example's frontmatter. Use a short initiative
name for `area` and the strongest review needed for `review` (`standard`, `design` or
`allowlist`). A field helps find work. It cannot grant approval.

Record decisions and their reasons. Keep each requirement in one place, link shared
procedures and put lasting conventions in the guidance that owns them. Skip the history
of editing the card. Offer a rough estimate only when it would help decide whether to
start, including the main uncertainty that could expand the work.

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
- **Feature flow** — Trace one caller or viewer goal through the actual owners. Show what
  crosses each boundary, what works today and where proposed work ends. Use a small
  Mermaid diagram when branches, independent sources or trust boundaries interact.
  A short path in prose works for a simple fix.
- **Evidence** — Name a realistic input, the interface to exercise and the observable
  result. Which broken implementation would fail here? Demonstrate that failure and the
  corrected result. For a defect, explain how it escaped and which existing or improved
  check will catch a recurrence. State what each check cannot establish. For discovery,
  separate observations from assumptions and name the closest evidence for conditions
  you cannot reproduce.

  Separate required proof from optional verification. Flag any need for maintainer
  action, provider cooperation, extra infrastructure or observation time during planning
  or as soon as it emerges. Explain which decision depends on it, why existing evidence
  falls short and who can obtain it. Consumer adoption never gates an extension API.
- **Delivery** — Bound the change and state the expected release marker. Keep every
  commit independently push-ready and mark its actual impact. Call out allowlist changes
  for human review in the summary and commit message. Apply the
  [repository rules](../../AGENTS.md) even when a card omits a risk.
- **Plan** — List remaining independently releasable slices in order, next action first.
  Name the observable outcome, owner and evidence in the same terms as the flow.
  Group changes so each slice remains useful and safe if work stops there. Name
  decisions and blockers where they affect the work. For visible changes, plan the baseline and rendered
  review at the sizes and states that matter.
- **Execution log** — As work lands, note the slice, what changed the next step and why.
  Link significant reasoning to [the logs](../logging-guidance.md). Skip check transcripts.

Keep this proportionate. A small card can use a sentence per section. Before writing
tests, check the slice against the flow and identify the failure the scenario must
expose. Update the flow and remaining plan when the design changes. Revisit affected
cards and initiatives when a shared capability lands or an assumption changes. Replace
conditional plans with the actual owner and identify any decision still open.

## Connect a card to history

Put a card ID such as [DASH-5](archived/DASH-5-contribution-metadata.md) in brackets at the
end of a commit subject when the change advances that card.
A link in a plan alone does not establish delivery. A contribution can span several commits
and advance several cards. See [contribution checks](../contributing.md#contribution-checks).

## Close or reopen

Draft the [closeout review](closeout.md) while fixes can still change the outcome.
Keep **Plan** current until acceptance, then replace completed steps with the disposition.
Preserve the execution log. Add **Result** with what changed, what remains uncertain and links
to evidence. If work stopped, say why and what would reopen it. Update the initiative and
[implementation status](../implementation-status.md) where appropriate. Preserve significant
decisions in the [logs](../logging-guidance.md). Archive location alone proves no delivery.

Treat archived cards as snapshots. Repair moved links and label later observations.
Reopen for a direct continuation, explain why and refresh the review when closing again.
Link distinct later outcomes from their own cards. There is no general backfill requirement.

Before moving a card, run `npm run cards -- references DASH-1` and
`npm run cards -- explain DASH-1` with its ID. Move the file between sibling directories
with its name intact. Update incoming links and check both reports again. The scanner sees
inline Markdown links only. Check other references such as `exampleFile` in
[.work-cards](../../.work-cards) separately. Run `npm run check` before completion.
