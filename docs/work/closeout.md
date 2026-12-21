# Review the whole change

Use this pass before archiving a [work card](README.md). Start the write-up as soon
as the feature works across slices, even when a release observation is still pending.
A one-slice review can be brief. Mark retrospective observations and missing evidence
honestly. Never reconstruct a plan or a passing result from the archive location.

## Find the delivered scope

Gather the delivery commits, including work before the card had an ID. Compare the
combined diff with the current callers, tests, examples and guides. Account for unrelated
commits in the range and changes shared with neighboring cards. Start with one ordinary
user task. Use the same names and order for the flow and walkthrough so
a reader can follow the task without knowing the implementation.

## Update Feature flow

Use the final Feature flow as the component map. Keep one account of the shipped design.

Trace the shipped path from the caller. Link the meaningful components and say what
changed, what was reused, who calls each one and what passes between them. Keep the
main handoffs in the diagram and explain branches in the map. Check that every addition
has a supported use. Who decides what can be fetched, what reaches the browser and what
the viewer sees when the source is partial, stale or wrong? Reconcile the map with the
owning design and any affected operator guidance.

## Draft Closeout review on the card

Use the following subheadings. Review production design and test clarity separately.

### Test walkthrough

Start with what someone can accomplish. Follow the outermost ordinary-use scenario
inward, adding consequential failures where they affect that same task. For each
important handoff, link the specific scenario using its exact name and a source line
anchor. For generated cases identify the row too. For scripts link the check itself.
Read setup, action and assertions with Testmints where applicable. Explain what the
assertion distinguishes, the fault that would break it and the limits of the evidence.
Reuse existing proof. A list of files or suite results leaves the reader to infer the claim.

For a release, follow the artifact from producer to consumer and separate simulated
delivery from public readback. For an investigation use **Evidence walkthrough** to
connect question, observation, limitations and decision. For a refactor show which
caller behavior held across the changed boundary.

### Whole-change review

How well does the combined change serve the repository’s principles and the card’s
objective? Would another refactor help? Answer from the production flow and test
walkthrough while there is time to act. Look for split decisions, unused wiring,
overlapping scenarios or evidence that tests the wrong interface.
For UI, compare the rendered page with the baseline, including compact and wall
layouts, accessible meaning and failure states. Distinguish earlier captures from new
observations.

If a handoff is hard to explain, trace it again. Correct the account if it overclaims.
Simplify unclear ownership or strengthen the existing scenario if the difficulty is in
the code. Reproduce a product gap before fixing it under the [release rules](../../AGENTS.md#release-evidence).
Fix in-scope findings and recheck the integrated result. Keep separate outcomes on
their own cards. Record what each review changed or why the design held, deliberate
departures and remaining gaps. A clean review needs no invented refactor or extra sign-off.

Refresh the flow, links and walkthrough after fixes. Promote lasting rules to their
owning guidance, reconcile related plans, then [close or reopen](README.md#close-or-reopen).
Review never grants permission to change proxy authority, push or deploy.

## Process retrospective

At closeout, ask what we could cut, combine or simplify without losing useful evidence.
What changed the result? Where did the process cost more than it helped, or miss
something important? What would we try differently?

If something stands out, append a few lines to the [shared log](../logs/work-card-retrospectives.md)
with the date, card link and concrete example. Label uncertainties. Skip the entry
when nothing stands out. These prompts need no checklist or extra section on the card.

Review the accumulated observations only when Rob asks. Look for recurring costs,
misses and practices worth keeping. Consider removing or simplifying an existing rule
before proposing another. Explain what evidence a change would preserve or lose.
