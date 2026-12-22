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

1. Collect both independent records before making removal decisions. Record
   disagreements, gaps and dispositions in a linked review.
2. Open a card per supported change. Prioritize gaps at trust boundaries and
   high recurring costs with clear replacements. Prefer a small reversible
   first slice. Reuse existing runners and follow [verification guidance](../../agents/testing.md#verification-cost).
3. Each follow-up owns its focused fault checks, restored green results and
   comparable costs. Compare the combined workload against the inventory
   after delivery. Record load, case mix, board starts, fixture complexity
   and elapsed time. Leave unsupported savings claims open.

## Execution log

Opened for the independent widget test review.
