---

area: test-architecture
review: design
---

# DASH-137 — Get more evidence from expensive test setup

## Outcome

Which expensive parts of `npm run check` could prove more per invocation?
Give maintainers a ranked set of changes worth making and explain where
fresh setup earns its cost. Look for useful observations we can make during
an existing scenario as well as preparation we can safely share.

## Trust boundary

[Evidence over assertion](../../implementation-status.md#product-principles)
applies to the tests themselves. For each proposed reuse, name the fault a
fresh instance can expose. Could an earlier request, cached asset, credential
or interaction make a broken case pass? Keep independent actions readable,
individually runnable and diagnosable. A slow setup phase alone says little
about which part is expensive or whether sharing it is safe.

## Feature flow

The [gate](../../../scripts/check.mjs) starts both browser suites after
the build, authentication and browser preparation on this machine. The
installer packs a fresh client. The main worker packs again when two
OIDC cases need client widgets. The [review](../../logs/browser-test-audit.md#which-setup-earned-its-cost)
traces the decision to keep that work independent and the observations
that warrant changing the contributor example.

## Evidence

One local check for `140e93d` took 55.9s. Main Chromium ran 230 cases in
46.5s, overlapping 23 installed cases in 32.4s. Main Testmints phases
summed to about 110s of setup out of 227s across workers. Published packages
took 36.2s, the container endpoint 15.9s and Vitest 9.3s. These are leads,
not projected savings. Recheck the current workload and distinguish work
removed from time saved waiting for the last stage.

Start with these questions and follow the measurements beyond them.

- Could the [compact and wide examples](../../../examples/widget-test/queue.spec.mjs)
  also prove [grid allocation](../../../scripts/widget-install/contracts.spec.mjs#L73)
  without burdening the starter with internal checks?
- Can one [dialog opening](../../../e2e/oidc-session.spec.ts#L311) prove both
  background isolation and focus restoration? Account for different viewports
  and the effect of the first interaction on the second.
- Which [contributor cases](../../../e2e/contributors.spec.ts) need a new
  board to expose a distinct failure? Which need only a real browser?
- Can [installed HTTPS fixtures](../../../scripts/widget-install/contracts.spec.mjs#L96)
  reuse certificate preparation without sharing mutable service or viewer
  state or masking trust failures?
- Which [AWS CLI checks](../../../packages/aws/test/cli-format.test.ts)
  need separate processes to prove invocation, output or exit behavior?

For the strongest candidate, compare a reversible trial with the baseline
under equivalent load and worker settings. Repeat before claiming a speedup.
Compare scenario identities, skips, nested runs and assertions. If cases
combine, map each original failure to a surviving assertion and demonstrate
it still fails for the intended fault. Check focused and full runs. Report
uncertainty or a reason to keep isolation if a fair trial is impractical.

## Delivery

`[none]` for findings and linked [work cards](../README.md) for worthwhile
changes. Keep trials out of the delivered tree. No worker tuning or suite
changes in this review.

## Plan

Complete. Keep the existing gate and pursue the keyboard example in
[DASH-140](../active/DASH-140-keyboard-after-resize.md).

## Execution log

The [December 26 sample](../../logs/browser-test-audit.md#december-26-verification-review)
also puts the two Security examples near the top for setup. Compare all
four phases so moving a wait into exercise cannot count as savings. The
[Testmints comparison example](https://github.com/robertfmurdock/testmints-js/blob/f680416/examples/compare.mts)
expects saved runs. For existing main attachments, group by attempt and
reconcile titles with JUnit first. Installed timings retain only rounded
phases by title. Count actual launches independently where resource events
are unavailable.

## Closeout review

### Evidence walkthrough

[Two alternating pairs](../../logs/browser-test-audit.md#a-late-reader-for-the-installed-client)
matched all four suite inventories. A late archive reader removed three
npm calls. The gap before the first packaged example shrank by about
two seconds, but the worker already finished early. A changed module
failed the heading check. Filtered extraction passed independently after
restoration. The effect on elapsed time was inconsistent under varying load.

### Whole-change review

Preserve fresh services, identity and browser state. The [ranked review](../../logs/browser-test-audit.md#which-setup-earned-its-cost)
identifies what each repeated setup buys. Strengthen the keyboard example
on its existing board. A disposable trial demonstrated that the previous
resize kept both dimensions unchanged and that long credits remained
available after a real shrink. All trial edits were removed.

## Result

No runner, dependency, product or test changes. [DASH-140](../active/DASH-140-keyboard-after-resize.md)
owns the evidence gap. Revisit archive reuse if the packaged widget
fixture repeatedly determines the wait.
