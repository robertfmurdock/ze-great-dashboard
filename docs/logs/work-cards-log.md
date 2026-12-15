# Work cards in the dashboard

## 2026-12-14 — Keeping intent close to evidence

The initiatives describe several possible changes at once. The missing-check fix showed why
a smaller unit matters. A successful response with one matching name told us nothing about
a second missing name. The archived example preserves that distinction and links back to the
investigation. The two open design questions have different evidence needs, so neither card
assumes a particular implementation or expands the release commitment.

We chose Git-backed Markdown with the upstream Node CLI as an optional reader. The npm
release at 5.4.0 has no dependencies but requires Node 23. A root development dependency
would put that constraint on Node 22 contributors. The pinned npm script costs a separate
download and manual version review outside lockfile automation. When upgrading, compare
`npm run --silent cards -- skill` with the checked-in skill and retain the repository commands.
The cards remain usable offline and add no requirement to the product or release gate.

Area and review are useful to search before starting work. Delivery evidence belongs in the
result and linked records. Duplicating completion flags or test counts in metadata would let a
card drift away from the evidence it claims. The old Stage 1 summary in agent guidance was
already an example of that drift, so it now points at the living status document.

## 2026-12-14 — Contribution evidence at push time

Digger 5.4.0 already distinguishes deliberate non-release work from missing intent.
The two unmarked single-commit releases 0.34.1 and 0.34.2 omitted the semver property.
The subsequent documentation contribution returned `"None"`. Tagger's implicit patch
fallback explains why the unmarked commits shipped. The updater now states that existing
patch intent explicitly. There was no missing upstream capability to request.

The dashboard uses jq to require both decisions over Digger's release window. Its configured
story pattern also accepts `no-story`. Reports therefore include that sentinel, which a consumer
counting actual cards should exclude. The check cannot establish that a card is relevant or
that every individual commit chose the right marker.

Digger reads HEAD. For another outgoing branch the check uses a temporary local clone sharing
Git objects, so checking its tip leaves the contributor's checkout alone. The pinned npm tool
has no runtime dependencies. A separate install keeps its Node 23 floor out of dashboard
packages at the cost of a manual version update, a CI install and a jq prerequisite. Branch
builds fetch full history so the same rule applies before merge.

## 2026-12-15 — Reviewing the accumulated change

DASH-8 tried the review on a small retrospective fix and an open feature. Following
DASH-1’s named scenarios showed where the warning is asserted and where the browser
fixture supplies no missing check. Following DASH-6’s fixture and package checks left
one unanswered question about live delivery. The published version allowed us to
resolve it and remove a conditional frame implementation from DASH-7.

These findings depended on reading assertions and revisiting related plans. A heading
check would have accepted the same sections with incorrect claims. Keep this a review
responsibility and use the existing section lookup for navigation.

## 2026-12-15 — Separating development and consumer runtimes

The Node 22 workaround in DASH-4 and DASH-5 mixed the contributor environment with
consumer compatibility. Node 26 now covers development, CI and the Docker server.
Keep the package builds, AWS doctor and Lambda target on their existing Node 22 contract.

Root development installs now always download two more CLI packages, each with no
runtime dependencies. This trades optional downloads for lockfile integrity and daily
update review. Work-cards no longer fetches on first use. The hook selects local Digger
directly, so a global install cannot mask a missing binary. Neither tool ships in the
runtime image. Keep legacy .dashboard-tools directories ignored for existing checkouts.
