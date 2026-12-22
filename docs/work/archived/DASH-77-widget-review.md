---

area: test-architecture
review: design
---

# DASH-77 — Decide which widget integrations need browser coverage

## Outcome

Give maintainers a defensible minimum set of integration checks, a list of
missing evidence and independently playable changes ranked by benefit and
risk. Keeping the existing checks is a valid finding.

## Trust boundary

Evidence over assertion. Preserve independent controls for trust boundaries,
actual delivery, loss of access and visible failure. A repeated assertion
can protect a distinct handoff. Require a concrete fault before declaring
two checks interchangeable.

## Feature flow

Run [the production review](DASH-75-widget-contracts.md) and
[the test inventory](DASH-76-widget-evidence.md) sequentially in separate
contexts. Both can start independently. Give each reviewer only their own brief
and record both first passes in the repository. The lead then compares them by behavior and
resolves disagreements against source and approved contracts.

## Evidence

Account for every inventoried case and every proposed contract, including
ones with no current witness. For each retained browser check name the fault
a smaller test would miss. For each move or consolidation name the replacement,
the surviving integration evidence and the negative control. Document remaining
uncertainty and the cost of fixtures, suites and invocations.

Separate test-only moves from production design proposals. Where a real caller
would benefit from a narrower interface, require characterization before edits,
preservation of observable behavior and review of the proposed ownership change.

## Delivery

`[none]` Review and documentation only. Leave production, tests and runners unchanged.

## Plan

Complete. Open implementation cards for the supported changes.

## Execution log

Opened for the independent widget test review.
The contract reviewer finished before the test reviewer started. Each had
a fresh context. Both accounts were preserved before deciding which actions
to propose. The lead checked the call sites, observations and timing join.

## Result

The [decision record](../../logs/widget-test-review.md) accounts for all 17
groups and 121 cases. It links the ordered follow-ups, including a limited
frame experiment and a separate proposal to investigate stale Security
details. It makes no savings claim.

## Closeout review

### Evidence walkthrough

A display and a request page can both navigate. Only the latter may
receive a channel. The existing weather and cross-site POST assertions
could miss an unexpected reply from the host. Conversely, moving the
native disclosure controls to text tests could lose real input evidence.

### Whole-change review

The review challenges the number of board launches independently of browser
registrations. It leaves production boundaries intact until a specific
problem is demonstrated. Each follow-up owns its controls and measurements.
Compare combined delivery with the original ledger after implementation.
