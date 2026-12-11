# GitHub check-run capture

`multiple-runs.json` is a reduced, redacted response from the public dashboard repository's
`GET /repos/{owner}/{repo}/commits/{ref}/check-runs?filter=all&per_page=100`, captured on
2026-12-11. It contains repeated Actions checks and a third-party check for one commit. It retains
the observed names, statuses, conclusions, provider names, timestamps, and output structure;
run and app IDs, commit SHA, details links, and the URL in the output summary were replaced.
Unrelated fields were omitted. This completed response does not establish the shape of an active
update or pagination; controlled test data covers only representative cases until those captures
are available.
