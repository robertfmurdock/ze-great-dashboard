---

area: test-architecture
review: standard
---

# DASH-156 — Catch impure renders and unsupported memo callbacks

## Outcome

Run two React rules on the client in the existing lint stage. Keep the
project on TypeScript 7 without a second TypeScript installation.

## Trust boundary

Lint can detect unsafe source patterns. Only the compiled application can
show whether a viewer sees the current reading.

## Feature flow

[Check](../../../scripts/check.mjs) runs [lint](../../../package.json)
in CI and pre-commit. Biome checks the repository. [ESLint](../../../eslint.config.js)
runs React's purity and use-memo rules on client TS and TSX. Babel parses
TypeScript syntax and enables JSX only for TSX. No project service runs.

## Evidence

Reproduce the [original clock findings](DASH-150-compiler-diagnostics.md)
and [memo skip](DASH-155-native-react-lint.md). Exercise both fixes in
the application and verify the same lint command from a clean install.

## Delivery

[Contributor instructions](../../contributing.md#contribution-checks)
cover both tools. All three additional direct dependencies are development
tools. No change to the shipped package contract.

## Plan

Closed. Limit enforcement to the two rules with demonstrated value here.

## Execution log

A clean npm ci with scripts disabled reproduced the three current errors
on the prior sources. Both historical Date.now reads in running-timing.ts
and TimeAge.tsx from before DASH-147 also failed purity in isolation.
Enabling JSX in .ts rejected a valid angle-bracket assertion, so the
configuration now selects syntax by extension.

## Closeout review

### Evidence walkthrough

[Snowman clocks](DASH-154-snowman-clock.md) now start after commit.
[useReducedMotion](../../../packages/client/src/motion-preference.ts#L7)
uses an inline memo callback. The [preference tests](../../../packages/client/test/animation/motion-preference.test.tsx)
exercise live changes, Pause and cleanup. All 84 files parsed without
errors after the fixes and the clean install passed lint.

### Whole-change review

ESLint hosts the React plugin and Babel's parser reuses the client's Babel 8
core. The plugin brings its own Babel 7 dependency. npm added 108 packages
locally. The clean lint run took about 2.5 seconds including Biome. The
[full audit](../../logs/browser-test-audit.md#when-react-diagnostics-help)
still applies for ref and effect investigations. Enabling those rules
would need separate review of initialization and reset behavior.

## Result

Both rules block the existing gate. No exemptions or experimental parser
settings. Packaged behavior checks remain in place.
