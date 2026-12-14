---

area: work-cards
review: standard
---

# DASH-5 — Check release intent and story attribution before integration

## Outcome

A contributor can tell before pushing whether a release decision and story attribution
are visible in the history since the last release. The two decisions can land separately.

## Trust boundary

Digger identifies the contribution. The dashboard decides which evidence it needs.
Tagger still determines the release. A marker communicates intent, and review establishes
whether that intent matches the change.

## Evidence

Push a branch to a disposable local remote. Keep a valid story but omit the release marker,
then keep the release marker but leave the only story behind a release tag. Both should
fail for the missing decision. Split the two decisions across commits and verify acceptance.
Exercise explicit no-story maintenance as well as a real card.

## Delivery

`[none]` for contributor guidance, Digger configuration, a pre-push check and the matching
CI policy. Preserve the updater's implicit patch impact with an explicit decision.

## Result

Before installing the hook, Git accepted a local push with a story and no marker. The
[push scenarios](../../../scripts/contribution.test.mjs) now exercise the refusals and
accepted histories against local Git remotes, including a branch other than HEAD.
Digger already distinguished missing intent from explicit `[none]`, as recorded in the
[decision log](../../logs/work-cards-log.md#2026-12-14--contribution-evidence-at-push-time).
These checks establish local behavior. The hosted workflow still needs its first run.
