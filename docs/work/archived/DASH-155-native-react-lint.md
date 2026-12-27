---

area: test-architecture
review: design
---

# DASH-155 — Can React lint use the native TypeScript 7 backend?

## Outcome

Test the experimental tsgo backend on the dashboard's TypeScript 7.1.2.
Compare findings and elapsed time with the [previous audit](DASH-150-compiler-diagnostics.md)
and a TypeScript 6 project service.

## Trust boundary

A parser option alone cannot establish which compiler ran. Check the launched
binary, file count, parser failures and React rule output. A compiler skip
alone establishes no visible regression.

## Feature flow

Start with the [isolated audit](../../logs/browser-test-audit.md#when-react-diagnostics-help)
from the repository root at 8f44f2e. Include the two arguments
`typescript@6.0.3 @typescript/native@npm:typescript@7.1.2` in the audit
install. Use the same recommended rules and set the following in the flat config.

```js
languageOptions: {
  parser,
  parserOptions: {
    tsconfigRootDir: process.cwd(),
    projectService: { EXPERIMENTAL_backend: 'tsgo' },
  },
},
```

Use `true` for the classic project service and `false` for the earlier
audit. Add `-f json` to the ESLint invocation. Keep the dashboard's
own compiler and dependency tree unchanged.

## Evidence

Compare fresh processes against identical inputs. Check a known unsafe
render and a safe counterpart. Try installation with only TypeScript 7.

## Delivery

`[none]` for findings only.

## Plan

Closed. Keep the existing isolated audit for React rules. Reconsider the
native backend if a rule needs project information or the parser drops
its dependency on the older API.

## Execution log

The isolated install selected TypeScript 6.0.3 even without an explicit
classic pin. Tracing Node's child process launch showed the native compiler
running with `--api` in the dashboard directory. That binary reported 7.1.2.
An isolated npm dry run with 7.1.2 as the ordinary typescript package
failed peer resolution. Ignoring peers in a disposable copy yielded a
parser import failure before ESLint could select the backend. Parser 8.77.0
checks the classic package's major version at startup.

## Closeout review

### Evidence walkthrough

Each mode processed 84 client sources with zero parse failures. The final
JSON comparisons matched file, rule, line, column and message on all 60
reports (52 refs, five effect state updates, two purity and one use-memo).
In a separate TSX fixture the native run flagged Date.now() and a ref read
during render. Rendering the prop directly produced no report.

Four interleaved runs per mode on Node 26.15.1 took the following wall
times in milliseconds, excluding initial verification runs.

| Project service | Runs                   | Median |
| --------------- | ---------------------- | -----: |
| Disabled        | 1535, 1506, 1456, 1472 |   1489 |
| Native 7.1.2    | 1834, 1667, 1673, 1689 |   1681 |
| Classic 6.0.3   | 2320, 2221, 2154, 2176 | 2198.5 |

### Whole-change review

The use-memo report on [useReducedMotion](../../../packages/client/src/motion-preference.ts#L7)
also appeared without a project service. Running the adopted compiler preset
directly on the hook confirmed a skip for the named factory. An in-memory
trial with `useMemo(() => systemPreference(), [])` compiled. No evidence
of a broken preference or measurable user impact. Leave the hook unchanged
during this tooling trial.

## Result

Native analysis works alongside the classic dependency. The recommended
React rules gained no findings from project analysis on this snapshot.
These measurements do not cover editor use, typed rule suites or CI.
