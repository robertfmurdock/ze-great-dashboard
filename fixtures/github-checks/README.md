# GitHub check-run capture

`multiple-runs.json` is a reduced, redacted response from the public dashboard repository's
`GET /repos/{owner}/{repo}/commits/{ref}/check-runs?filter=all&per_page=100`, captured on
2026-12-11. It contains repeated Actions checks and a third-party check for one commit. It retains
the observed names, statuses, conclusions, provider names, timestamps, and output structure;
run and app IDs, commit SHA, details links, and the URL in the output summary were replaced.
Unrelated fields were omitted. This completed response does not establish the shape of an active
update or pagination; controlled test data covers only representative cases until those captures
are available.

`active-external.json` retains one active Azure Pipelines check from a public Microsoft VS Code
response captured on 2026-12-11. The original first page contained 100 of 104 reported checks;
the fixture deliberately retains one and sets `total_count` to one, so it is not pagination
evidence. The repository, commit, IDs and links are replaced. Its details URL preserves the
observed structure: a build identifier in the query string, with a separate GitHub check-run URL.
