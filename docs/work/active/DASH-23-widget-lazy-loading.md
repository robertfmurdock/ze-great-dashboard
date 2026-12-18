---

area: remote-panels
review: allowlist
---

# DASH-23 — Load chart code only when a viewer opens the detail

## Outcome

A viewer can read the incident summary without paying for chart code. Opening
the detail loads the chart once and uses the summary’s existing runtime instance.

## Trust boundary

**Ownership over extraction.** A publisher can observe which optional file a
widget selects and when, even if the host accepts only listed identities.
Show the operator who could receive that signal before approval. Review this
disclosure with the owner before enabling deferred requests. Keep private
readings and bearer credentials out of asset requests. A failed chart must
never look like an empty or healthy incident history.

## Feature flow

The author builds a chart behind a dynamic import. The operator approves
the whole package. The summary renders first. On expansion the loader resolves
the chart within that package, verifies its bytes and shares the mounted
runtime. Apply [package acceptance](../../remote-panels-initiative.md#package-acceptance)
to deferred and nested imports.

## Evidence

With a cold cache, compare transferred bytes against the same chart loaded
eagerly. At summary readiness verify zero chart requests, including preloads.
Open, close and reopen the detail. Check origin traffic, one chart evaluation
and runtime object identity within the mount. Report bytes before and after
expansion. An eager preload should fail the initial request assertion even
when evaluation waits for the click.

From the working fixture, separately corrupt the lazy file, redirect it and
request an undeclared identity. Check zero execution of rejected code, zero
contact with alternate destinations and a visible failure. Review the summary,
open chart and unavailable detail at realistic tile sizes.

## Delivery

`[minor]` in incubation. Ship a working author example, operator disclosure
and browser evidence. Require human review of allowlist changes.

## Plan

Start with the author's entry URL and generated file URLs and digests.
Follow the [accepted loading direction](../../logs/remote-panels.md#2026-12-18--eager-upgrade-acceptance).
Let the browser resolve ordinary relative imports and share module instances.
Evaluate a dashboard package directory first. Preserve conditional reuse
across releases and repeat the warm upgrade and withdrawal checks if delivery
changes. Keep artifact URLs stable for unchanged files without letting
a new package inherit an old grant.
[Browser enforcement evidence](../../logs/remote-panels.md#2026-12-18--browser-enforcement-and-package-approval)
shows why the server must match exact request targets and refuse redirects
if it serves that directory. Review server fetch authority, cost, cache
reuse and query logging before adopting it. If server retrieval is
unacceptable, reconsider [client-side lookup](../archived/DASH-21-widget-loader-experiment.md)
with its build trade-off. Keep API request bodies independent. Review
selection timing and withdrawal before adoption.

Deliver expansion through a packaged request panel with
controlled origins, including shared package support if needed. Verify both
switch settings and review disclosure and failure states before graduation.
Cross-version caching is measured separately in [DASH-22](../archived/DASH-22-widget-upgrades.md).

Reuse [DASH-22's shared checks](../archived/DASH-22-widget-upgrades.md#closeout-review).
Its entire import list downloads before mount and blob URLs expire after
render. A deferred path needs separate transfer and lifetime evidence.

## Directory review

[Two-browser measurements](../../logs/remote-panels.md#2026-12-18--deferred-directory-traffic)
support relative imports and conditional reuse for a controlled publisher.
Production still uses eager imports. Review this proposed operator warning
before enabling deferred retrieval, alongside the actual package destinations.

> The dashboard server will contact the listed publishers for widget files.
> A widget can choose which optional files to load and when. Even cache
> checks can reveal a viewer action or information derived from private
> readings. Trust the author with that choice and the publishers with that
> signal. Removing a chart can block the next load. It cannot recall code
> already running in a viewer's tab.

RoB to review whether server retrieval and this disclosure are acceptable.
Proposed boundary for the packaged slice:

- Require independent administrator approval of exact outbound files. A
  board edit alone must never direct the server to an internal service.
  Keep credential grants separate and bound to the whole release.
- Reject unlisted targets and redirects. Check ingress and application logs
  for rejected query data before deployment. A refusal can still be logged.
- Bound decoded bytes, time and concurrent fetches. Budget for a full body
  per request when publisher validators differ. Verify cached bytes and
  recheck withdrawal on the next load. Exercise two releases sharing a
  dependency without sharing grants.

After review, carry the accepted approach through the packaged panel and
repeat the evidence above with real admission, grants and failure UI.
