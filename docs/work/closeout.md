# Review the whole change

Start on the [card](README.md) when the feature works across slices, even if release
observation is pending. Keep a single-slice review brief. Label retrospective observations
and gaps. Archive location proves neither a plan nor a passing result.

## Find the delivered scope

Compare the combined delivery diff with current callers, tests, examples and guides.
Include work before the card ID, exclude unrelated commits and account for shared changes.

## Update Feature flow

Use the final flow as the component map. Trace one ordinary task from the caller.
Link changed and reused components, identify callers and show what crosses each boundary.
Diagram the main handoffs when useful and explain branches alongside them. Check every
addition has a supported use. Who decides what can be fetched, what reaches the browser
and what viewers see when readings are partial, stale or wrong? Reconcile design and
operator guidance.

## Draft Closeout review on the card

Review tests and design separately, using the flow's names and order.

### Test walkthrough

Follow the ordinary-use scenario inward, including consequential failures at each handoff.
Link exact scenario names and source lines, generated rows or script checks. Review setup,
action and assertions with Testmints where applicable. Explain what each assertion
distinguishes, which fault breaks it and what remains unproven. Reuse existing evidence.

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

Trace unclear handoffs again. Correct overclaims, simplify ownership or strengthen
the scenario as needed. Reproduce a product gap before fixing it under the [release rules](../../AGENTS.md#release-evidence).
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
