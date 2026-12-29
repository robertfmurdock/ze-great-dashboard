# Agent-guidance principles

This is an append-oriented record of user-provided guidance about engineering and test design. It is
for posterity and future context when revising contributor guidance; it is not an automatically
loaded instruction source. Current rules remain in `AGENTS.md` and `CLAUDE.md`.

## Evidence-design caution — 2026-10-06 to 2026-10-07

While reviewing synthetic Testmints comprehension studies, Rob's direction was that the test should
be the behavioral specification presented to the agent: avoid contaminating an experiment with
production-code or task-text clues about the intended behavior. The studies were not sufficient to
prove a general Testmints advantage. This remains a caution about claims of effectiveness, not a
reason to abandon the phase discipline for readability and review.

## Dashboard migration phase and scenario coaching — 2026-10-22 to 2026-10-23

During the first dashboard migrations, Rob corrected mechanical conversions that left `expect`s
outside verify or emptied exercise. The action belongs in exercise and passes the responses or
objects needed by verify forward. As setups become structurally complex, arrange them in setup and
consume them in exercise; do not make a shared fixture object a constraint that prevents a scenario
from arranging its own meaningful world.

In the API-auth review, he described the intended arrangement boundary directly:

> “the thing i'm reaching for is that the setup is sort of 'arrange', and the more complicated a
> structure is, the better off we'd be defining it in the setup and then using it in the exercise.
> i'd like to avoid feeling locked into a shared fixture object for tests.”

He repeatedly used the question “what is the subject?” as a review test. A scenario that happened
to parse configuration and derive a permitted call, for example, mixed two distinct boundaries and
should be split. Related scenarios may be grouped with nested `describe`s, with values and helper
functions scoped to the group that uses them. A local expected-rejection wrapper was acceptable as
a temporary expression of the phase boundary, but not as a reason to normalize assertion during
exercise or build a dashboard-wide abstraction.

The same reviews set the balance between explicitness and reuse. A generic scenario factory made
GitLab cases difficult to visualize even when it reduced duplication. Rob accepted a data structure
and loop only when cases are “extremely consistent and simple”; descriptor fields should use
`expected` language and reveal their roles. Otherwise, explicit scenarios are easier to review.
Fixture builders, splitting, and inlining are warranted only when they improve immediate
readability—not merely to minimize line count. Test names must not promise a broader contract than
the subject actually exercises.

The review comments preserve why those constraints matter. On a mixed schema/call-derivation test:

> “what is the subject of \"defaults to GitLab.com and accepts nested projects and a self-managed
> path prefix\"? i'm reading it and not quite sure if its correctly factored or not”

And when an error-suite factory had become hard to inspect:

> “I have mixed feelings about the way we've refactored test suites like gitlabErrorScenario -
> yeah, we're minimizing code reuse, but its hard to quickly visualize what each test case does -
> are there alternatives that get us as much of hte value? or am i crazy”

The resulting exception was deliberately narrow:

> “i'm not opposed to using a datastructure and a for loop for some of this stuff as well, when it
> is extremely consistent and simple”

For such descriptors, he added:

> “probably should use some 'expected' language in the data structures so its easier to modify
> things in the future. and adjust any other names to compensate”

Two concrete phase corrections are worth retaining. Constructing an app, client, memory store, or
other world that enables a request belongs in setup when the request is the feature-owning trigger;
otherwise the setup work obscures the inflection point. Conversely, do not force all setup through a
large shared fixture: small fixtures may be inlined when that is clearer, and a scenario may compose
its own structured input with shared low-level ingredients. This was the intended balance behind
the API-auth and pipeline-adapter refactors.

The pipeline-adapter review made that distinction concrete:

> “is it just me or would it make more sense for the pipelineAdapterApp(adapter, fetcher) to be run
> in the setup instead of the exercise? like the request is the workhorse function trigger?”

Rob also rejected the idea that an ordinary expected exception should make exercise semantically
successful by itself. The temporary local `rejects` wrapper instead makes an unexpected resolution
fail and forwards the captured error to verify. It was approved for a particular test while the
adapter lacks a first-class form; promotion remains conditional on whether it proves valuable in
Testmints proper.

## Adapter and HTTP evidence refinements — 2026-10-23

The next conversions reinforced that one request can be the subject even when the implementation
performs internal work such as a token refresh or replay. Put the request, response, and recorded
upstream evidence through the real adapter or route boundary; do not replace it with source-shaped
mock assertions. When the contract is cache reuse, renewal, or idempotence, the deliberately
repeated adapter call is the visible exercise rather than accidental duplication.

In this period Rob also asked that the log construction and other meaningful mutable collaborators
be arranged in setup. A scenario should create a distinctive value once and carry it through the
call and its observation, rather than repeat disconnected literals. This is a readability rule:
the value's journey should reveal what the test proves.

## Readability, comments, and grouping review — 2026-10-26

Several short migration reviews made the presentation standard more concrete. Before adding a
helper, enum, index module, or fixture builder, ask whether it makes the case easier to see at the
call site; scope modules and variables to their actual boundary. Group after identifying a shared
contract, not merely because neighboring tests touch the same file. Revisit names after refactoring:
a name that describes a broad configuration failure, for example, is misleading when the scenario
only proves one particular invalid condition.

Code structure should carry as much explanation as possible. Rob's preference was to reserve
comments for emergencies that truly need to call a reader's attention; improve names, grouping,
data flow, and types first. This is particularly important in test code, where an explanatory
comment can otherwise conceal that the scenario itself is not legible.

He paired that preference with a constraint on refactoring effort:

> “ok do the splitting and do the fixture builders but only if that actually improves readability”

The same review cycle distinguished a uniform table from a disguised decision tree. An input/output
matrix is useful when every row has the same subject and observable contract; it is not a license to
put branching setup or assertions in the descriptor. The table's identifiers should make expected
results and scenario inputs editable without reverse-engineering generic terminology.

## Component boundaries, browser setup, and cleanup — 2026-10-26 to 2026-10-27

Rob directed detailed component testing toward the component's own stable boundary, leaving parents
to demonstrate composition. An integrated test remains appropriate for a subtle or unpredictable
interaction, although such interactions should not be introduced casually. This reinforces the
real-interface standard: do not repeat a child's structural proof at parent or browser level.

His stated boundary was:

> “its appropriate to demonstrate that an integrated component is used somehow, but when possible
> we should prefer detailed testing of that component at its own boundary. the exceptions would be
> when there's an unpredicable or subtle interaction”

For UI scenarios, a render may be setup when a later user interaction is the inflection point; that
keeps the interaction visible in exercise. Conversely, screen and container queries are
observations and may live in verify. Use the ordinary RTL render path by default; custom rendering
and client fixtures must be important and relevant to the particular scenario, not migration
ceremony. Likewise, Testmints does not itself require removing `afterEach(cleanup)`: retain genuine
suite cleanup and remove a fixture only when its fetch, timer, storage, or other isolation is not
needed.

These were direct corrections to over-generalized client setup:

> “i feel like we're overusing client test fixture when we might not need it”

> “nothing about testmints says that we have to remove afterEach(cleanup)... why are we doing that?”

And the preferred default was explicit:

> “ensure that [helpers are] only used _when important and relevant to the particular test_ so the
> normal default is out of the box RTL render”

Tests of time-dependent UI need a named behavior, not a vague timeline. Controlled time and an
ordered lifecycle can remain one exercise when the sequence itself is the contract. If they prove
independent behavior, split them; use browser frames or animation events rather than wall-clock
sleeps when browser animation is the evidence.

Related browser-runner work established a separate evidence boundary: compatibility must be proved
in the runner that supplies browser fixtures and runs in CI, not inferred from the Vitest suite.
That does not make browser tests a default; it explains why a browser-only contract needs a runner
specific check and environment setup.

## Testmints as a feature-boundary diagnostic — 2026-10-28

The following statements are quoted from Rob during the falling-shapes simulation refactor:

> “the testmints form is intended to ensure that each test is focused on one scenario and its
> outputs, with a clear inflection point (or subject) that 'owns' the feature from an outside
> perspective (the internals are irrelevant). existing test code that doesn't meet this form is
> suspect because its unclear what value it is intended to produce”

> “i don't advocate 'keep the test in native vitest'”

The result is a diagnostic standard: when phases produce observation harvesting, expose multiple
inflection points, or force incidental-DOM assertions, split the contracts or extract a narrower
production boundary until setup, exercise, and verification reveal a real feature. The response is
not to retain native Vitest merely because the existing test does not fit the form.

The falling-shapes work made that concrete. The old component timeline mixed geometry, motion
preference, scheduling, placement, and CSS details. The extraction retained the legacy proof while
it established a simulation boundary, then replaced it with direct transition scenarios and thin
component-boundary tests. Its reduced-motion test kept the settled visual composition and dropped
an unproven mechanism assertion about starting an interval. This does not prohibit timer evidence;
it requires the feature that makes it valuable to be named.

Related same-day guidance was equally direct:

> “as a general rule, its fine IMO to put queries of the screen in the verify section”

> “if some of these tests have variables that are similar its fine to factor those into variables
> outside of the setup scope”

The context remains that static, context-free defaults may be file-scoped while scenario-specific
values and fresh mutable collaborators remain setup-owned. Several assertions about one execution
belong together, but cadence and settlement become separate scenarios when they represent different
subjects.

## Deliberately deferred choices — as of 2026-10-28

The installed Vitest adapter remains the dashboard migration boundary. The archive did not justify
shared Testmints infrastructure, reporting artifacts, a project-wide fixture/template layer, or a
dashboard-specific expected-rejection abstraction. First-class rejected-exercise semantics remain
an upstream design question. Playwright compatibility was explored separately; browser tests remain
for browser-only behavior and do not expand this Vitest-focused migration rule.

## Repository-wide browser cleanup — 2026-10-28

While promoting the migration feedback into current guidance, Rob clarified that browser-test
cleanup is already registered globally in this repository. Guidance should therefore not preserve
an exception for suite-local `afterEach(cleanup)`: it will not serve a suite here. This corrects the
historical caution against mechanically removing it without changing the broader phase discipline.

## Feature behavior belongs behind one typed contract — 2026-11-02

While reviewing the test-results polling omission, Rob called out the root structure:

> "separate lists of supported types" yikes, that's very anti-polymorphism. we can do better.
> make more intentional use of the type system.

The renderer registry admitted test-count while a separate polling selector omitted it. The
response was to make each feature register its symbol, renderer, observation strategy, and public
diagnostic projection under one required TypeScript contract. Supported client types derive from
that registry. The lifecycle handles a closed, exhaustively checked union of observation protocols,
not a second enumeration of feature names. This records the reasoning behind the refactor; it does
not add a new requirement for a general plugin framework or class hierarchy.

## Symbol-first panel evidence — 2026-11-04

While choosing how to expose recent test-count changes, Rob tightened the presentation goal:

> try to stick to symbols and not words for communication, and save mouseover or some kind of
> click on for further explanation. real estate is a premium here

The resulting feature uses one direction symbol and signed count beside the current evidence,
with a small neutral sparkline only when space allows. The interpretation changes with observed
history; the visible explanation does not grow into another persistent row. Hover, keyboard focus,
and tap expose the comparison and its limitations. This records the preference for compact panel
evidence; it does not replace labels needed to understand status or inaccessible/error states.

## Source history as a slowly repaired lens — 2026-11-05

Rob clarified the attribution and intent of the architectural shorthand:

> "lens not ledger" was an AI's summary of my perspective, but i think we can hold to that.

He then described the desired priority for trend evidence:

> this trend information is a sort of slow, self-healing process that happens on a more rare
> cadence that doesn't disrupt the normal priorities of the board

The accepted refinement bootstraps a clean browser and repairs a long-disconnected one from a
bounded source-history window. The source owns the history; browser storage caches public readings
for presentation. Rob selected daily eligibility plus recovery after an hour-long observation gap.
Normal polling supplies scheduling opportunities rather than a separate history polling loop.
This principle is deliberately reflected in the Signals and state guidance in AGENTS.md and
CLAUDE.md: current evidence remains authoritative and historical context repairs opportunistically.

## A passing test must be capable of exposing the claimed breakage — 2026-11-05

After reviewing recent Testmints migration lessons, Rob raised the broader evidence concern:

> this makes me wonder if we're consistently validating our tests do what they say they do when
> the feature is broken in some way... the way humans have traditionally done this is by writing
> the test before the feature exists and see it fail. a test that could never fail is actively
> misleading

The immediate examples were a throttle test masked by the separate daily-refresh condition and a
cancellation test that never delivered the late result it claimed to suppress. The follow-up uses
small reversible faults as negative controls where the working feature already exists, checking
that the intended behavioral assertion fails before restoring green. This is promoted into both
current guidance files as a contract-level evidence discipline, not a requirement for a mutation
framework, per-assertion executions, or additional shared Testmints infrastructure.

## Shared teardown belongs in ordinary runner hooks — 2026-11-05

Reviewing the outgoing Testmints migrations, Rob corrected the tendency to relocate every teardown
into each scenario's setup:

> i'm still seeing in outgoing changes a tendency to force all cleanups into the setup cleanup,
> even when using the vitest after would be sufficient. the testmints cleanup functionality is best
> suited to one time cleanup operations specific to one test's setup, not a place to repeat code
> for the sake of repeating code

The client already has shared React cleanup in its Vitest setup file. Global/mock restoration and
startup clock/environment teardown can likewise stay in suite `afterEach` hooks. Core's disposable
release directories remain scenario-owned resources acquired and released through `scope.using()`.
This distinction is promoted into AGENTS.md and CLAUDE.md: phase clarity does not require moving
ordinary runner lifecycle behavior into every Testmints setup.

## Await observable completion instead of assuming event-loop progress — 2026-11-05

After a migrated startup deadline scenario passed locally but failed on main, Rob clarified:

> generally we should await for our expectations to be fulfilled rather than assume that one tick
> or event pump will be sufficient

The test had advanced fake time and inspected a promise callback's mutable snapshot while real
board-config I/O could still be pending. It now awaits startup completion and separately checks
the last template-attempt time. A deliberately delayed board response reproduces the previously
unprotected scheduling condition without relying on a slow CI disk. The general rule is promoted
into AGENTS.md and CLAUDE.md: await completion or a bounded observable condition; an event-loop pump
is not evidence that unrelated asynchronous prerequisites have finished.

## Keep React testing lessons together — 2026-11-05

After the empty-act review, Rob requested:

> seems like we should consolidate some of our react specific test guidelines and add these
> problems to that group

AGENTS.md and CLAUDE.md now have a matching React/browser testing section covering interface choice,
accessible interactions, explicit awaits and query semantics, live-state condition waits, meaningful
`act` operations, animation synchronization, and the existing shared React cleanup hook. General
async-completion guidance remains applicable outside React, while Testmints retains its general
phase and resource-ownership rules. This consolidates current guidance without rewriting the earlier
migration records that explain how these lessons were learned.

## Reconsider test ownership before migrating phases — 2026-11-05

While reviewing the schema test's `exercise: readFile(...)`, Rob endorsed the lesson that the
behavior and its owning boundary should be identified before assigning Testmints phases:

> i like that lesson. i think you're telling me that this test should dissolve into other tests...
> which already kind of exist

Reading an already-built file retrieved evidence but did not execute schema generation or the
build. The shared serializer scenario already owned content and determinism; the published-package
check already owned delivery. The client test therefore dissolved into those existing scenarios:
content assertions moved into the serializer test, and the package check compares published bytes
with generated bytes. Migration may relocate or remove a test instead of preserving its original
registration inside new phases. This entry archives the accepted lesson; current agent guidance
has not been expanded in this slice.

## Expose arranged data once — 2026-11-05

After reviewing redundant setup aliases and repeated cadence cases, Rob clarified:

> if possible, there's no need to have the data in multiple places in a setup object when you can
> just reference the one place.

Snowman setups had returned the same scene as both `input` and `first`, `rolling`, or `scene`.
Other examples returned a fetch mock alongside the dependency object already containing it, or
rollup observations alongside the input already owning them. These now expose one location and
exercise/verification read that location. A descriptor table replaces the uniform cadence cases;
no helper hides test registration or subject execution. Captured pre-action DOM identity and state
remain separate because their historical values are required for rerender/remount evidence. The
one-location preference is promoted into AGENTS.md and CLAUDE.md alongside existing data-flow
instructions, with that historical-snapshot distinction.

Rob also noted that he plans explicit Testmints template support for truly repeated test logic and
asked to defer the broader fixture refactor for now. This cleanup therefore adds no fixture or
macro abstraction; prospective template support is context, not a claim about the installed adapter.

## Testmints semantics should inform decisions — 2026-11-05

After the migration and whole-suite review, Rob clarified the purpose of the system:

> the point of testmints was never to add features - it was to add semantics that can and should
> inform decisions
>
> a "mechanical" conversion that doesn't resolve a semantic discrepency of course is low value.
> at worst it even be actively misleading!

This corrects framing the semantic improvements as a useful side effect of adopting the phase
syntax. They are the intended purpose. When a scenario does not fit the meaning of its phases,
that discrepancy should inform decisions about its subject, ownership, inputs, action, and evidence.
Merely assigning existing code to setup/exercise/verify can imply a coherent boundary the test does
not actually have. Relocating, splitting, consolidating, or dissolving a test can therefore be the
successful migration outcome. This entry preserves the clarification alongside the earlier concrete
ownership examples; it does not introduce another layer of migration infrastructure.

## Make incoherence visible, and write with Testmints by default — 2026-11-05

Rob explained why imperfect Testmints tests can still be useful review material:

> one of my hopes is that even a "bad" testmints test will highlight its own incoherence and raise
> questions, lol. a lot of my probing came from that kind of review

He then set the ongoing expectation:

> since we're no longer in migration mode, we should tweak the guidance to focus less on
> "migrating" and more on "all tests should be written with testmints" from here on out. we're
> in a new era

The phase semantics should expose questions, not certify coherence merely by being present.
AGENTS.md and CLAUDE.md now promote that principle together with the ongoing Testmints requirement
for all new or changed Vitest scenarios. Their runner boundary remains explicit: Playwright browser
and Node script suites retain their integrations and follow the same scenario and evidence rules.
The fuller conversation is preserved in the migration log's closing entry.

## 2026-11-12 — Browser scenario boundaries

Rob: “we shouldn't design the tests for retries IMO”

This came up after the running-board and test-count journeys began reusing a loaded
dashboard. Choose scenario boundaries based on the behavior being proved and the
setup it needs. Retry granularity should not drive where a journey is split.

## 2026-11-12 — Testing Library principles in browser tests

Rob: “generally imo e2e tests should attempt to follow the same princples as hte testing library tests for most normal situatiosn”

This came up while improving browser evidence after the Testmints migration. For ordinary
interactions, prefer accessible roles and names, user actions, and observable outcomes. Use
browser measurements when the contract is itself geometry, motion, or document navigation.

## Preserve visual continuity through layout changes

On 2026-11-13 Rob noticed that elements shared by stable build states and the pending state jumped when their positions changed. He asked that “these elements animated their way to their new positions by default” and wanted the design objectives captured “to lay a good foundation for future transition and animation work.” The build panel is the first application of the [motion design guidance](../motion-design.md).

## 2026-11-13 — Share the dashboard process across E2E scenarios

After browser and hosted HTTP scenarios moved to one packaged dashboard process, Rob described
his operating theory for sticking to one server process:

> - ensure that useful features are added to the server
> - minimize wasted time in e2e tests starting / stopping the server

Hosting multiple dashboard configurations on one listener was the first example. Evaluate the
theory by whether shared scenarios drive capabilities operators can use and reduce repeated
startup and shutdown time. Tests whose subject is startup or a distinct packaging contract
still own that lifecycle.

## Testmints is the standard for Playwright too — 2026-11-13

Rob asked to make Testmints explicitly the standard for Playwright tests, on the same footing as
Vitest. The browser suite already uses the Playwright adapter. AGENTS.md and CLAUDE.md now require
the matching adapter for every new or changed scenario in either runner.

## One standard for script tests — 2026-11-13

Rob questioned whether the separate Node runner deserved special treatment without a concrete
justification. The script tests now use the same Vitest and Testmints path as the package tests.
Vitest can still run the real subprocess checks for watcher startup and signal forwarding.
The CI summary combines the Vitest and Playwright reports under the existing summary schema.
The native experiment templates remain comparison controls.

## A closed change's builds are not current evidence — 2026-12-04

Investigating a red updates panel whose cause was a merged pull request's failed build, Rob said:
"if a PR is merged its builds should be no longer relevant to be checked". When the resulting
trade-offs were laid out — merged-with-failing-optional-check and closed-unmerged-failing pull
requests would no longer appear — he judged them "good. we don't want those things." The dashboard
reports current state; what landed belongs to the target branch's own pipeline panel, and merge
policy is the repository's to enforce, not the dashboard's to compensate for by retaining past
changes. Recorded in `docs/change-health.md`.

## Turn self-review into guidance — 2026-12-04

After asking how well a completed slice met the repository's standards, and receiving a list of
misses, Rob asked to rework it to the standards and to "update repo guidance so you're less likely
to make these mistakes next time." Shortfalls an agent finds in its own work are evidence about
where guidance is missing or easy to skip; the corrections went into `CLAUDE.md` and `AGENTS.md`.

## Keep agent knowledge in the repository, and keep promotion current — 2026-12-07

A comment cleanup exposed that two "review against this repository's norms" passes had missed the
2026-10-26 comment principle. It lived only in this archive, the reviews consulted only the loaded
guidance files, and it had never been promoted. Asked why, the agent proposed a private agent
memory note. Rob rejected that:

> no memory work please - keep it all in repo.

He also asked whether this document's archival framing still fit, guessing that it did. It does.
This file keeps Rob's words, the context, and the history of corrections, and it stays
append-only. AGENTS.md has to stay short, current, and imperative. The failure was promotion lag,
not the framing. AGENTS.md now says to promote a settled principle in the same change that records
it, to note promotion status here, and to read this archive during norms reviews. It also says
that agent knowledge stays in the repository, and it carries forward the 2026-12-04 "turn
self-review into guidance" lesson.

This change promoted these previously unpromoted principles into AGENTS.md:

- Comments are reserved for facts a reader could break (2026-10-26).
- Test names must not promise a broader contract than the scenario exercises (2026-10-22 to
  2026-10-26).
- Feature behavior is registered once, under the panel registry's typed contract (2026-11-02).
  This replaced the stale "introduce a registry later" line.
- Panel evidence is symbol-first (2026-11-04).
- Browser-test principles (2026-11-12, 2026-11-13): Testing Library practice, boundaries that are
  not driven by retries, and one shared dashboard process.

They were not mirrored into CLAUDE.md, which has drifted from AGENTS.md; Rob is considering making
AGENTS.md the only guidance source.

## Every commit is push-ready — 2026-12-11

After the agent marked a user-facing GitHub Checks feature `[none]` because it was still local and
part of an ongoing initiative, Rob corrected the assumption:

> dude commits shoudl always assume that the commits will be pushed

He then asked to update repository guidance to prevent a repeat. Release markers must describe the
actual change in each push-ready commit, not defer a release decision because the branch has not
yet been pushed. The feature and its user-facing fix were corrected to `[minor]` and `[patch]`;
preparatory and documentation-only commits remained `[none]`. Promoted to AGENTS.md in the same
change.

## Integratable contributions — 2026-12-14

Discussing where to enforce story attribution, Rob explained the unit Digger measures:

> the digger contribution bias is intentional to allow ranges of commits to be the unit that's meaningful rather than just single commits - that's a way to in theory introduce flexibility into the tool, and try to anchor on "integratable unit" rather than just commit by commit, which would be very inflexible

He identified the boundary and chose the exception explicitly:

> pre-push makes sense because the part of our process that 'tags' the contribution boundary is the release anyway

> Require a DASH ID or explicit [no-story] for every contribution.

Promoted to AGENTS.md. The earlier push-ready rule still applies to each commit. Attribution
can span the contribution. The dashboard owns its acceptance policy in jq.

## Outcome-owned work cards — 2026-12-14

After the agent split the remote panels initiative into eight chained implementation cards
(frame runtime, pinning, slot contract, contributor data, Coupling data, two examples and an
author guide), Rob objected to the structure:

> hm. work card sequences i'm not a fan of... consider work card guidance from ../Coupling I think i have some notes on that there

Coupling's work checklist (_Keep Cards Independently Deliverable_) prefers one card per
independently deliverable outcome, keeps tightly dependent slices on one card, avoids umbrella
cards, and lets overlapping cards reuse whichever shared change lands first, with cross-card
prerequisites as a last resort. The eight cards were consolidated into two outcome cards, DASH-6
and DASH-7. Promoted to `docs/work/README.md`.

## Extension APIs end at the contract — 2026-12-14

Reviewing DASH-6, Rob noticed the card could not close until Coupling integrated with a feature
the card itself delivered. He restructured it:

> i don't particularly think this repository needs to worry about what coupling does, we just need to define and test that the api works as intended

The dashboard owns the remote panel API and its fixture-module evidence. Consumers own what they
build on it, including their module's authentication and any data they serve. DASH-6 was rewritten
to the API outcome, and the initiative dropped the Coupling-specific server source. Recorded in the
remote panels initiative. Rob then asked for it as general guidance:

> we probably should get "mind your own backyard" "do not covet thy neighbor's features or backlog" rule somehow into guidance lol

Promoted to AGENTS.md under _Feature-module evolution_ as **Mind your own backyard**.

## Showcases are working-case evidence — 2026-12-14

Rob wanted a showcase example for remote panels without caring which card owned it, and asked:

> we do need some kind of showcase example, and i'm not particular about which card it lands on. what does our philosophy of testing suggest?

The agent answered that the showcase should be the realistic working-case module in the contract's
release evidence. A separate showcase would duplicate that scenario, and an untested one would rot.
Failure and hostile modules stay minimal. Rob agreed: "hell yeah, now you're getting it." DASH-6 and
DASH-7 each now carry their showcase as their working-case module. Promoted to AGENTS.md beside
**Mind your own backyard**.

## Releasable increments and card completion — 2026-12-14

While discussing what still belonged on DASH-6 after its first releasable implementation,
Rob clarified:

> yes, in our world, commiting is calling something releasable. if we need to make incremental progress without affecting customers, we code such that it does not affect consumers.

An outcome can still need refinement or publication after a safe increment ships. The code
owns consumer exposure during that interval. Promoted to AGENTS.md under release evidence.

## Reviews while writing work cards — 2026-12-15

While comparing the dashboard’s cards with Coupling, Rob identified what was missing:

> hey for this card's work card rules, i'm missing the plan, diagram, and test review aspects that ../Coupling does. especially the links to specific tests that emphasize the feature. and i believe the review associated with generating those sections was likely helping firm up the relationships between all of the tasks and helping make the final refactoring and updating passes more effective.

Promoted to [AGENTS.md](../../AGENTS.md) and the [card review procedure](../work/closeout.md).
Draft the walkthrough while it can still change the implementation and related plans.

## Keeping the work-card process small — 2026-12-15

When discussing whether to review observations after a fixed number of cards, Rob said:

> ok for now leave the process reviews for when i ask for them. go ahead and update the process with this in mind, i think this is good

> agents tend to love buerocracy, so anything that puts pressure to cut and simplify is good

Promoted to [AGENTS.md](../../AGENTS.md) and [card closeout](../work/closeout.md#process-retrospective).
Collect useful examples as they happen. Leave cross-card reviews to Rob’s request and
consider what can be removed first.

## Widget identity disclosure — 2026-12-15

While discussing optional identifiers for contributor personalization, Rob said:

> My suspicion is that we want to give people control of what gets sent to the widget, and make it clear that they have to trust the widget author in order for it to be safe

Rob endorsed the formulation “the dashboard owns identity disclosure policy, and the widget owns personalization.” He added:

> yeah i think what's being transmitted to outside widget earns a place in the security disclosure panel when that's enabled on a board

Promoted to [AGENTS.md](../../AGENTS.md) and the [renderer design](../remote-panel-design.md#widget-disclosure-in-security-details).
The identifier representation remains open. [DASH-7](../work/archived/DASH-7-pipeline-contributors.md#plan)
owns the planned dialog changes.

## Pin the widget author's policy — 2026-12-15

Discussing how operators can review a statement that the publisher can later change,
Rob said:

> ahhh, yeah. so we can ensure that we hash-pin the security policy as well.

> yeah. and if they don't like it they can always take it down

Promoted to [AGENTS.md](../../AGENTS.md) and the [policy design](../remote-panel-design.md#pinned-author-policy).
[DASH-9](../work/archived/DASH-9-widget-policy.md) now owns the shared disclosure and
policy gate. DASH-7 owns their use in the contributors slot.

## Feature incubation — 2026-12-16

While discussing the cost of changing the published widget contract before
its first known adoption, Rob said:

> nobody is using widget configurations yet. hm we probably need to introduce a 'feature incubating' feature that allows us to clearly fully iterate within an 'incubating' feature in such a way that doesn't affect the officially supported surface area
>
> see how ../Coupling treats prerelease mode i think its called

After reviewing the shared switch, separate schemas and promotion sequence:

> yeah you've got it. write up a work card for introducing incubation by moving the remote widgets in there, like you suggest in the sequence. write it in such a way a fresh agent can pick it up and know what to do safely. obviously these principles need to be added to the guidance during that card bc otherwise agents won't take advantage of it correctly

Promoted in [DASH-12](../work/archived/DASH-12-feature-incubation.md) to
[AGENTS.md](../../AGENTS.md#feature-incubation) and [contributing](../contributing.md#feature-incubation).
For the one-time transition of the published contract, Rob chose:

> Yes, use [minor] for this migration

## Repeated decisions — 2026-12-16

During the [DASH-12](../work/archived/DASH-12-feature-incubation.md) follow-up,
Rob prioritized a single owner for the runtime and editor schema selection.

> do all of those recommendations, especially #1. i've noticed that agents are a little too comfortable with introducing repeated if branching in code, heh

Promoted to [AGENTS.md](../../AGENTS.md#release-evidence). Look for a shared
decision before adding another conditional. Server and client enforcement still
need independent evidence.

## CI failures as red runs — 2026-12-16

When a published-packages check failed only in CI (Node 26.13.1 on Linux) and local reproduction
on Node 26.15 passed, Rob accepted the CI failure as the red run for the fix:

> yeah i think the build failure is a sufficient red run for me - build processes qualify as tests on the fly. you can make and commit the change and we'll see if it resolves the problem correctly

Not yet promoted. It refines "Reproduce production and release test misses before fixing" in
[AGENTS.md](../../AGENTS.md#release-evidence): a failing build counts as the red run, and the next
build on the fix is the green evidence.

## Review alignment while the change can still improve — 2026-12-16

After the first paired widget implementation on DASH-9, Rob asked:

> how well has this work aligned with the repository's philosophies and objectives, and should we do another refactor pass

He then requested:

> do the additional pass.
>
> if there's a way we could incorporate the question i asked in the last turn into the regular work card process, i suspect that would be good.

Promoted to [AGENTS.md](../../AGENTS.md) and the existing
[whole-change review](../work/closeout.md#whole-change-review).
Use the evidence to decide whether a further pass would improve this change.

## Independent cards and when to estimate — 2026-12-16

After comparing Coupling's card guidance with the dashboard's, Rob said:

> ok yeah, lets incorporate the strenths you're seeing. unsurpringly i agree with most of it. and estimation seems less relevant for this repo as things are generally consistently small, whereas with the UIs in Coupling it can become more notable - i'm using that to decide whether to start a card or not, having had some 'small' things blow up in my face recently, heh

Promoted to [AGENTS.md](../../AGENTS.md) and the [work-card guide](../work/README.md).
Keep ownership clear across layers, justify unavoidable blockers and separate required
evidence from optional checks. Reserve estimates for decisions about starting work.

## Space in pipeline panels — 2026-12-17

During DASH-17 review, RoB said:

> maybe a tap for details instead of reserving all that space for a button too

> i know these panels are pretty competitive for space so we gotta be hella efficient. i mean we've got test results, update time, duration, animation, etc

Promoted the crowded-panel review principle to AGENTS.md. The row interaction remains
specific to prerelease check progress pending owner review.

## Server authority over widget data access — 2026-12-18

While reviewing [#107](https://github.com/robertfmurdock/ze-great-dashboard/issues/107),
RoB described the risk of a malicious widget upgrade:

> broadly i think we're in fine enough shape for known targets like github and azure but the open widget thing i wouldn't want people to convince someone to 'update' to the latest version, have it be malicious, and do some data harvesting

He proposed separate server properties for the credential and its authorization policy,
clarifying what the grant covers:

> *access to endpoints that use that secret, yadda yadda you know what i mean

RoB endorsed this principle:

> The server administrator owns both the credential and the policy governing which widget packages may receive data obtained through it.

Promoted to [AGENTS.md](../../AGENTS.md) as a design requirement. A board edit alone
must never transfer access to a new package, even when the request is unchanged.
This applies to widget-initiated requests and host-provided credentialed readings.
The grant format and runtime enforcement remain open work.

## Widget grants and placement — 2026-12-18

Reviewing the [DASH-18](../work/archived/DASH-18-widget-requests.md) grant, RoB said:

> i'd strike board and panel for now and add these things as considerations when we support multiple independent boards on the same server deployment - i feel like there's somethign written about that somewhere already

Recorded in the [initiative](../remote-panels-initiative.md#independent-board-audiences).
This is a provisional decision for boards sharing a policy. Revisit before separating
audiences inside a deployment. No general placement rule promoted to AGENTS.md.

On responsibility for requests, RoB added:

> the server supplying graphql or request text seems like a violation of previous conversations. it shouldnt' get involved

> Let the upstream credential or gateway enforce scope. Any viewer can send any body it permits at the exact endpoint.

> we really don't want to be getting into the business of taking accountability for the api's own security model

> my thinking is we prove: the known widget is going through an authorized dashboard to produce its request, the dashboard server therefore knows the widget is the one that is authorized, and can bind the credential and pass on the request to the authority

Promoted request ownership and upstream enforcement to [AGENTS.md](../../AGENTS.md).
The browser checks the running widget. The server checks authorization of the
configured widget binding. Direct viewer calls preclude proving code provenance
for an individual HTTP request.

## Pre-1.0 release markers — 2026-12-18

During DASH-18 review, reserving two credential names raised the question of
triggering a 1.0 release before the product meets its commitments. RoB decided:

> Use [minor] for pre-1.0 breaking changes going forward and update the rule

> yeah the rule is same as normal semver where <1.0 is treated slightly differently when it comes to major

Promoted to [AGENTS.md](../../AGENTS.md#checks-and-commits) and
[contributing](../contributing.md#contribution-checks). Migration evidence still applies.

## Ownership, proportionality and architectural precedence — 2026-12-18

After [DASH-18](../work/archived/DASH-18-widget-requests.md), we reviewed why
the original adapter design led to widget operation templates and why reserving
two credential names prompted a proposal for separate secret storage. Codex proposed:

> **Establish ownership before designing enforcement.** Identify which participant owns each decision and what the dashboard can independently verify. Leave other systems responsible for their own policies. Require a concrete failure that each additional restriction prevents.

> **Keep solutions proportional to demonstrated risk.** Distinguish known consumer impact from hypothetical compatibility concerns. Prefer a documented restriction or simple migration when it adequately addresses the problem.

The proposal also clarified when later architectural decisions supersede the
original pitch. RoB approved all three changes:

> i agree good suggestions. do em

Promoted to [AGENTS.md](../../AGENTS.md#team-visible-trust-dashboard). A later
approved decision takes precedence within its scope. For example, widgets own
their request bodies while built-in adapters still construct their own calls.

## Widget delivery — 2026-12-18

During DASH-23 directory review, RoB clarified who serves widget files.

> we're not proxying or hosting the widgets... i dont see the issue or even option her

> no i do not approve proxying widget code

Promoted to [widget guidance](../agents/widgets.md). The dashboard
server's widget bootstrap and credentialed API exchange remain separate.

## Widget publisher trust — 2026-12-18

Reviewing the DASH-23 browser loader, RoB said:

> yeah i feel like if the approved oublisher is approved and weve even added a layer of protection from slippage weve done our duty

After the direct import experiment, RoB accepted native resolution, publisher
cache controls and package size review:

> ok finally. i agree

Promoted to [widget guidance](../agents/widgets.md) for request widgets.

## Promotion card scope — 2026-12-18

After DASH-24 specified which other widgets should remain in preview, RoB said:

> cards for promoting things dont need to enumerate all the other things that dont get promoted... that might change by the time the card is picked up

Promoted to [AGENTS.md](../../AGENTS.md#feature-incubation).

## Request widget image providers — 2026-12-18

Reviewing issue #109, RoB approved opt-in destinations for images:

> well i feel strongly that we should allow an include list of servers trusted for images if that's possible. it feels like a very dumb thing to prevent, and adding a small amount of opt-in protection gives us basically everything important

Promoted to [widget guidance](../agents/widgets.md).
[DASH-28](../work/archived/DASH-28-widget-image-origins.md) owns implementation and browser evidence.

## Federated application ownership — 2026-12-18

Considering publisher autonomy and release controls on
[DASH-32](../work/archived/DASH-32-widget-publisher-origin.md), RoB said

> i mean, according to the principle of federated web apps / modularized web apps i dont have an intrinsic oroboem with them evolving their own apps, though i think its readonable to add hashing and whitelist rules to keep it a little under control in some way

> yeah i really didnt like the module loading rabbithole from earlier. was a sign that somethign was wrong.

RoB approved investigating federation as the primary extension model.
Promoted the design review principle to [widget guidance](../agents/widgets.md).
Publisher-origin authority and release controls remain open.

## Immutable publisher entrypoints — 2026-12-18

Discussing [DASH-32](../work/archived/DASH-32-widget-publisher-origin.md),
RoB scoped the risk addressed by fetching a page before framing it.

> yeah i think if the publisher is trusted and ssl is doing its thing that seems very reasonable to make the same request twice. i mean especially if it has immutable looking headers.impersonation of a trusted publisher seems really hard. and compromising a teusted publisher is a bigger deal than we can fix

Recorded for the experiment. The proposed check targets accidental release
drift at a trusted publisher. No promotion to a production grant rule.

## Publisher page opt-in — 2026-12-18

Reviewing [DASH-33](../work/archived/DASH-33-federated-request-panel.md),
RoB accepted publisher control of dependencies, storage, network access
and onward sharing of the full response on these grounds.

> 1. yep, on the grounds that its another opt in that board users are choosing to embrace.

Asked whether this means the server administrator and board author opt in
without a separate consent prompt for each viewer, RoB confirmed

> yes that is.

After discussion of the exact origin, release grant and framing decision,
RoB concluded

> ok good. all approved. time for refactors and testing improvmene ts and close out work yeah?

Promoted to [widget guidance](../agents/widgets.md) for preview
request pages. This does not choose a default extension model.

## Widget author testing — 2026-12-19

After reviewing the DASH-30 setup, RoB asked

> shouldn't it be crazy simple to plug into as a test harness? why so much stuff?

He clarified the purpose

> yeah we can focus on simplicity of experience, encouraging the widget author to look at the panel in various configurations, and not overcooking it - we don't need to solve everything about hosting they could imagine, we just need to make it easy for them to see how it looks on a dashboard and find the things that might break

Promoted to AGENTS.md under Signals and panels for widget test examples.

## Reusing command approvals — 2026-12-19

During DASH-35, custom Playwright invocations with environment assignments
and output redirection prompted repeatedly despite existing npm script approvals.
RoB asked

> i'm tired of approving. how can we fix this

After discussing direct invocations and reusable prefixes, he added

> ok good. fix it on your side in such a way that future agents don't do this to me again

Promoted to [AGENTS.md](../../AGENTS.md#commands) for repository commands
and focused browser tests. The sandbox and its permission rules stay in place.

## Panel-scale animation — 2026-12-19

After the first DASH-35 layout put the running field in the source margin,
RoB asked

> is the animation fully suppressed now? i don't mind an animation behind the text as long as the text remains readable

He clarified the intended scale

> i mean that particular animation, and a bunch of the others, aren't designed for such a tiny area

> i thought it was pretty clear that those animations were designed for filling up the panel

Promoted to [panel guidance](../agents/panels.md#visual-review) for panel-scale
running fields. Inline progress indicators have their own layouts.

## Public displays and AWS composition — 2026-12-21

While scoping [DASH-38](../work/archived/DASH-38-display-only-pages.md)
and [DASH-39](../work/archived/DASH-39-public-widget-requests.md), RoB said

> i imagine a public widget would naturally not get any board data, but mayyyybe could be configured to allow it with an opt in. but like the classic kind of public widget might be a weather thing - its not really about status, just a thing they want to show there for aethetics or other reasons

Recorded in the [initiative](../remote-panels-initiative.md#publisher-applications-and-independent-permissions).
The proposed display starts without board data. An opt-in remains open and
unpromoted pending a use case and review.

For [DASH-40](../work/archived/DASH-40-aws-composition.md), RoB added

> yeah we don't want the dashboard aws support to be a general management thing - better to provide puzzle pieces that fit into someone's existing cloud system than make them fit to ours

Promoted to [delivery guidance](../agents/delivery.md#aws-administration).

## Guidance review with Coupling — 2026-12-21

After the comparison with Coupling's CPL-132, RoB requested this sequence for DASH-41.

> ok. adopt, commit, adapt, commit, edit, commit and edit again, commit. gogogogogogogo

Promoted the immediate impact question, rehearsal isolation and evidence interpretation
to AGENTS.md. The [publisher](../../scripts/publish-packages.mjs) has separate directory
and tarball paths. Only the former forwards a caller's dry-run flag. A rehearsal must
remain safe even if a nested command ignores the flag. The [closeout guide](../work/closeout.md)
now uses the final flow as the map so design corrections have one home.

### 2026-12-21 — Display-only pages

For [DASH-38](../work/archived/DASH-38-display-only-pages.md), RoB selected

> Approve this contract for implementation

and after review of the separate display and proxy permissions,

> Approve the allowlist for incubation

Promoted the display boundary to [widget guidance](../agents/widgets.md).
Support beyond incubation still needs owner review.

For the [display follow-up](../work/archived/DASH-38-display-only-pages.md),
RoB asked

> yeah i wonder if hash should be an optional protection for html disclosed in the security panel

After choosing a publisher policy link, RoB selected

> Also drop the manifest and make the admin HTML pin optional

Promoted to [widget guidance](../agents/widgets.md) for display-only pages.

RoB confirmed the revised boundary for incubation.

> Approve the revised allowlist

During DASH-44, after a request to approve a temporary Chromium capture script,
RoB said

> girl you gotta stop asking me to approve these one off scripts. get it into repo guidance. you have all the tools and permission you need

Promoted to [Commands](../../AGENTS.md#commands).

For [DASH-50](../work/archived/DASH-50-widget-release-policy.md), RoB clarified
the deployment goal on 2026-12-22.

> the example that promoted 50 is a board that is maintained with the widget itself wants to be kept in sync with the widget w/o needing to update admin privs on every deploy, which is pretty reasonable

Recorded on the card and promoted after trust review below.

During DASH-50 trust review on 2026-12-22, asked whether to trust a publisher's
future production releases with the approved response, RoB said

> yeah and that decision should belong with the admin

Promoted both DASH-50 principles to [Widgets](../agents/widgets.md).

While reviewing the [DASH-51 outcomes](../work/archived/DASH-51-widget-release-setup.md),
RoB clarified how to deliver recommendations.

> recommendations should come in the form of playable work cards

Promoted to [Work cards](../work/README.md#keep-cards-independently-deliverable)
and applied to DASH-51.

During the 2026-12-22 [test cost audit](test-architecture-log.md#2026-12-22--test-cost-audit),
RoB asked

> do any of these try to consolidate and ensure that we keep the number and variety of test suites / runs to a minimum? because that's another way test complexity can spiral out of control

On separating the choice of test interface from the choice of runner, RoB confirmed

> agreed on that last point. yeah add the additional card and make the tweaks you suggest

Promoted to [Verification cost](../agents/testing.md#verification-cost).

### Following the cost of local verification · December 22, 2026

During the Testmints investigation, RoB asked to preserve the story.

> if these lead us to a big win, we need to capture that story somewhere because its a good one

RoB identified the immediate priority for the scheduling experiments.

> im more interested in improving local time than ci time for the moment personally

Recorded in the [case study](../testmints-case-study.md#when-both-suites-got-slower).
Promoted the distinction between local and CI measurements to
[Verification cost](../agents/testing.md#verification-cost). The local
priority applies to this investigation.

## 2026-12-22 — Reuse the running application

After the widget review counted board navigations, RoB clarified the aim
behind the earlier shared-server guidance.

> !!! early on i tried to get agents to standardize on launching once and doing as many browser tests as possible using one smartly configured board. this is shocking to me

> yeah application initiatlization IMO shouldn't need to be redone all the time if we're trusting that the application routing system, whatever you will, is relyable. and we should know it is reliable bc we've tested it at lower levels tbh

RoB endorsed investigating whether difficulty sharing a running application
reveals a product design problem.

> yes yes yes.
>
> you're getting it

RoB clarified how the cost of isolation changes the default.

> obviously the interestingness of freshness vs not changes a lot based on the cost of fresh. when fresh is crazy cheap, bias toward it. when not, use it as a way to put architectural pressure on the system

Promoted to [Verification cost](../agents/testing.md#verification-cost).
[DASH-90](../work/archived/DASH-90-running-board.md) owns the first investigation.

### Sharing assets in browser tests · December 22, 2026

RoB endorsed this scope after the [freshness study](application-freshness.md).

> share immutable dependency assets while isolating mutable application state
>
> yes that is what i want

Promoted to [Verification cost](../agents/testing.md#verification-cost).

### Evidence at equal panel sizes · December 22, 2026

For [DASH-98](../work/archived/DASH-98-panel-layout-consistency.md), RoB
answered whether equal panel sizes at the same density should show the same
evidence across screen sizes.

> Yes, preserve evidence when it fits and respect explicit text scaling

Promoted to [Visual review](../agents/panels.md#visual-review).

### Page release delegation · December 22, 2026

For [DASH-132](../work/archived/DASH-132-page-release-approval.md), RoB
set the limit for future administrator delegation of page releases.

> Allow a future opt-in design only when the administrator trusts every deployer on the dedicated origin with the full reply

Promoted to [Widgets](../agents/widgets.md).

### Request page releases · December 22, 2026

For [DASH-134](../work/archived/DASH-134-page-job-design.md), RoB reviewed
a module-only default for the protected job. Setting `trustedPageOrigin`
selects page-only releases from that matching dedicated publisher origin,
separate from the API. The administrator must trust all deployers on the
origin with the full reply.

> Approve this contract for the preview example

Promoted to the [widget guide](../agents/widgets.md).

### Sequential card ownership and visual review · December 22, 2026

RoB asked for one agent at a time and clarified the commit boundary
after six cards shared a single commit.

> yeah if they're worked sequentially and all ran full checks, may as well commit lol. tell me about the spin off cards

Promoted to [Sequential card work](../../AGENTS.md#sequential-card-work).

During the DASH-133 review RoB asked for the screenshots in Rex.

> i need to see these better - send them to rex

After comparing the inline PNGs, RoB approved retaining the viewer and
its instructions. Promoted to [Visual review in Rex](../agents/testing.md#visual-review-in-rex).

### Shipping confidence · December 26, 2026

During the DASH-136 code review, RoB made shipping confidence an explicit
condition for every commit.

> add to our guidanxe that you should never intentionally commit a state you would be uncomfortable shipping

Promoted to [Checks and commits](../../AGENTS.md#checks-and-commits).

### React ecosystem direction · December 27, 2026

RoB set the preference for the [React Compiler experiment](../work/archived/DASH-146-react-compiler.md).

> ok write a card for the experiment. we should be mildly biased in favor of adopting the most recommended way forward by the react group, to stay at the edge of that ecosystem's feature development, but need to do our due diligence, hence the experiment

Promoted to [dependency selection](../agents/delivery.md#dependencies).

### Build panel composition · December 28, 2026

Discussing an allocated widget region or replacement of a built-in
presentation after DASH-157, RoB said

> i kind of think 2 or 3... recently we did some work to help organize stuff in the build panel and i think we should aim for some kind of simple normal block model rules for how elements are included in there, snd the widget would plug into such a system

Recorded as the design direction for [DASH-160](../work/archived/DASH-160-build-panel-blocks.md).
Specific layout and replacement rules await review before promotion.

### Widget placement · December 28, 2026

RoB approved the preview allowlist for [selected readings](../work/archived/DASH-158-build-widget-readings.md#result)
and [independent requests](../work/archived/DASH-159-build-widget-requests.md#result).
Asked whether an approved request module can move between a whole panel
and a build without another grant, RoB said

> approve. i think they can remain independent of placement. what coyld go wrong

Promoted to [widget guidance](../agents/widgets.md). Boards in one configuration
share an audience policy. A copied widget can increase traffic or imply a
relationship to the wrong build. Details shows the host and resource even
when the board label changes. Combined access remains a separate decision.

### Embedded widget hosts · December 28, 2026

RoB clarified the scope of the preceding approval.

> hm i would say placement into a particular panel yes, placement within that panel no - you have to declare which panels will hold it and the board owner can move them within that panel

> yeah i dont see how this would be relevant for entire-panel widgets

This supersedes the earlier interpretation. Promoted to [widget guidance](../agents/widgets.md).
An embedded grant names the board and panel. Layout stays with the board
owner. Whole-panel grants retain their existing scope.

### Embedded production releases · December 28, 2026

After reviewing the host restriction RoB said

> i do think we need admins to allow a widget to dynamically update optionally, similarly to what we did for panel widgets

Promoted to [widget guidance](../agents/widgets.md) for the
[protected deployment job](../work/archived/DASH-166-embedded-releases.md).
The administrator can opt in one host and publisher. Viewers see the
new pinned version after deployment and reload.

### Shared widget reads · December 28, 2026

RoB described how matching requests should follow one schedule

> i feel like there should be a way to have them recognize that theyre the same widget asking for the same thing and therefore out the request on the same dashboard timing

For a panel that joins after the last reply, RoB chose

> Wait for the next scheduled refresh (normally up to 60 seconds)

Promoted to [widget guidance](../agents/widgets.md) for
[DASH-168](../work/archived/DASH-168-share-widget-reads.md).

### Selecting build fields · December 29, 2026

Reviewing separate tags for the SHA alone and the SHA with names in
[DASH-169](../work/archived/DASH-169-build-widget-head-sha.md), RoB said

> bounded list of fields feels better then little field macros

Promoted to [widget guidance](../agents/widgets.md) for build evidence.

### Sharing scheduled reads with build transfers · December 29, 2026

Reviewing explicit per-transfer approval, one viewer's matching reads,
stale membership checks and independent one-shot results for
[DASH-170](../work/archived/DASH-170-transfer-subscriptions.md), RoB chose

> Approve this opt-in design for preview

Promoted to [widget guidance](../agents/widgets.md) for preview.

### Build detail layout · December 29, 2026

Reviewing CSS sizing and placement for DASH-173, RoB said

> yeah we should maximize use off css and dom norms, and if anything subset them down to simple things we can easily plan.  please do the pass you mention

Promoted to [panel layout guidance](../agents/panels.md#layout).
