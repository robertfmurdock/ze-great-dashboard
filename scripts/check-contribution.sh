#!/bin/sh
set -eu

PATH="$PWD/.dashboard-tools/node_modules/.bin:$PATH"
command -v digger >/dev/null || { echo 'Install Digger with npm run setup:digger or put digger on PATH.' >&2; exit 1; }
command -v jq >/dev/null || { echo 'Install jq to check contribution metadata.' >&2; exit 1; }
if [ "$(git rev-parse --is-shallow-repository)" = true ]; then
  echo 'Contribution checks need release history. Run git fetch --unshallow --tags.' >&2
  exit 1
fi

head=$(git rev-parse HEAD)
tip=${1:-$head}
repo=.
# Digger reads HEAD. A refspec can push a different tip without checking it out.
if [ "$tip" != "$head" ]; then
  repo=$(mktemp -d)
  trap 'rm -rf "$repo"' EXIT
  git clone --quiet --shared --no-checkout . "$repo"
  git -C "$repo" update-ref --no-deref HEAD "$tip"
  cp .digger .tagger "$repo/"
fi

report=$(digger current-contribution-data "$repo" --format=json)
printf '%s\n' "$report" | jq -e --arg tip "$tip" '
  if .status != "success" or .data.lastCommit != $tip then
    error("Digger did not report the proposed contribution tip " + $tip)
  elif .data.semver == null then
    error("Missing semver decision. Include [major], [minor], [patch] or [none] in a commit subject since the last release.")
  elif (.data.storyIds | length) == 0 then
    error("Missing story attribution. Include a [DASH-123] card ID or [no-story] since the last release.")
  else true end
' >/dev/null
