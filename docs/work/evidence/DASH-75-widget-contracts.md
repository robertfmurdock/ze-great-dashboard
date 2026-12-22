# Widget contracts from production callers

Independent first pass at `96d2bb2`, before reading tests or costs. Each
refusal starts with an otherwise eligible example and changes one condition.
For a refused API call observe zero upstream work. IDs are local to this map.

## Authority and delivery

1. **Enablement.** Parse an eligible push panel, GitHub slot, request or display
   with the feature on, then off. [Schema](../../../packages/shared/src/board-config.ts#L188)
   must reject disabled input even through loose fields. [Startup](../../../packages/server/src/startup.ts#L45)
   must reject disabled grants. Exercise frame and POST routes directly while
   off and [render an old board](../../../packages/client/src/panel-registry.tsx#L94)
   in a disabled client. Each can bypass earlier validation. Only actual
   premature browser contact requires observing the network.
2. **Manifest.** [Parse](../../../packages/shared/src/widget-manifest.ts#L4)
   ordered query variants and named, static and deferred files. Change one
   origin, alias, declaration, size or page-only restriction. Reject duplicate
   targets, invalid disclosure and unsupported options. Change whitespace under
   an old pin at [admission](../../../packages/server/src/allowlist.ts#L135).
   A schema cannot prove what raw bytes were approved.
3. **Viewer and secret isolation.** Boot an approved protected board. Change
   the viewer set or omit required public approval and observe refusal before
   credential use. An anonymous grant still requires viewer approval. Exercise
   [two hosts](../../../packages/server/src/hosted-deployments.ts#L35) with
   the same panel and different grants to catch inherited authority. At
   [startup](../../../packages/server/src/startup.ts#L84) try to use a reserved
   credential as an ordinary source. At the HTTP app refuse an ineligible
   viewer before provider work.
4. **Reading permission.** Compare board and poll responses through the
   [actual routes](../../../packages/server/src/app.ts#L194) with an independently
   prepared [scope](../../../packages/server/src/allowlist.ts#L219). Preserve
   binding under key reordering, secret rotation and placement. Changing a
   credentialed source, recipient or options must remove its binding while
   retaining built-in evidence. Check public, obsolete and modern callers,
   cache controls and absence of credentials. Startup and handlers must agree
   on panel identity.
5. **Request authority.** POST an exact board, panel, package, endpoint,
   resource and body through the [HTTP app](../../../packages/server/src/app.ts#L183).
   Observe one configured destination and the selected bearer or anonymous
   call. Change an address, pin, grant multiplicity, bearer or page origin.
   [Admission](../../../packages/server/src/allowlist.ts#L302) separates a page
   that can mount without a bearer from permission to obtain data. Compare
   board, disclosure and POST together. Display-only requires its own exact
   grant. A grant matcher alone misses route and credential wiring.
6. **Exchange.** At the route check media type, UTF-8 and the 8,192-byte
   wrapper limit. At [widgetExchange](../../../packages/server/src/widget-exchange.ts#L4)
   exercise streams, cancellation, full JSON including null and application
   errors, malformed or oversized replies, timeout and busy recovery. Hold
   four requests or start 60 in a minute across grants to expose accidental
   per-call limits. Real HTTP for redirects and compressed bodies catches
   platform behavior a synthetic response misses.

## Client responsibilities

7. **Reading lifetime.** Mount the [poller](../../../packages/client/src/usePanelSignals.ts#L323)
   with [grant tracking](../../../packages/client/src/useWidgetReadings.ts#L9)
   and registry. Change a matching header to missing or wrong, including on
   304 or malformed responses. Observe removal, denial and retained host
   status. Distinguish a lost poll, a regressed reading and same-ID replacement.
   A live board poll into a module catches a lost header or wrong envelope
   crossing the server, React and frame.
8. **Contributors.** At [the slot](../../../packages/client/src/ContributorSlot.tsx#L11)
   deliver complete eligible names including repeated coauthors. Verify the
   projection excludes identifiers and unrelated config. Partial, stale or
   rejected input keeps built-in evidence. Real tile resize, overflow and
   pending acknowledgements expose clipping and stale visible names.
9. **Author statement.** [Read bounded bytes](../../../packages/client/src/widget-policy.ts#L6)
   with valid pins, then blank, malformed or oversized bytes. At
   [launch](../../../packages/client/src/widget-session.ts#L186) hold or refuse
   the statement. Check a separate policy deadline and no frame delivery before
   verification. Chromium observes CORS, redirects, integrity enforcement,
   credential omission and actual order of contact.
10. **Push modules.** Load an approved self-contained module in the
    [sandbox](../../../packages/client/src/RemotePanel.tsx#L103). Verify local
    rendering without request capability, changed bytes never evaluated,
    source evidence outside the frame, and real permitted and blocked network
    attempts. [Response headers](../../../packages/server/src/widget-frame.ts#L14)
    cannot alone prove browser enforcement for storage, blobs, scripts or
    nested content.
11. **Request modules.** Give [the bootstrap](../../../packages/server/src/widget-bootstrap.ts#L32)
    a resource with null data. Exercise aliases, public queries and shared
    runtime, then select a deferred dependency. Static corruption prevents
    startup while deferred corruption fails on selection. Actual browser
    resolution and publisher logs distinguish blocked contact, download,
    verification and execution.
12. **Images.** At [grant selection](../../../packages/server/src/allowlist.ts#L312)
    vary image approval, package pin and publishers independently. Check
    headers through the route. In Chromium verify actual image traffic,
    redirect refusal and fallback without loss of the reading. Alter the
    [frame greeting](../../../packages/client/src/widget-session.ts#L133) to
    expose disagreement about the exact binding. Image access grants no fetch
    or script access.
13. **Publisher pages.** [Render](../../../packages/client/src/WidgetRequestPanel.tsx#L19)
    same-origin and unapproved pages with no contact. Request pages require
    statement and HTML checks, then a separate navigation. Transfer a port
    only to the exact window, origin and greeting. Display-only pages have
    optional HTML checks, no statement fetch, data or exchange channel. Use
    real frames for sibling senders, redirects, referrer, second navigation
    and dashboard framing refusal. A load event cannot attest content or
    readiness.
14. **Session.** At [startWidget](../../../packages/client/src/widget-session.ts#L76)
    push new readings while busy, acknowledge and observe only the latest
    pending one. Close during launch or exchange and observe abort and no
    late delivery. Complete calls in reverse, ignore malformed requests,
    replay motion changes at subscription. Use controlled ports and time
    for sequencing. Actual port transfer, child exceptions, failed callbacks,
    navigation and visible animation need browser witnesses. The publisher
    owns reduced motion.
15. **Status and disclosure.** Fail a request after success and advance time
    through [the two-minute threshold](../../../packages/client/src/WidgetRequestPanel.tsx#L148).
    Preserve prior age, separate transport from domain errors and reset on
    binding change. Open [Security](../../../packages/client/src/SecurityDetails.tsx#L46)
    with matching, missing and changed grants. Check running versus future
    access, verified statement, page check choice and failure in components.
    One live composition catches wrong panel joins or evidence lost on
    unmount. Real geometry catches competing header and frame content.

## Release boundaries

16. **Promotion.** In a temporary directory run the [example job](../../../examples/widgets/local-production-job.mjs#L10)
    with an approved successor, then an ineligible or revoked version. Check
    the exact board, viewer and grant change together. Failed approval,
    immutable file conflict or altered bytes must preserve the active version.
    Recheck rollback under current approval. Use actual files, local TLS and
    startup. This cannot establish production identity separation or cutover.
17. **Packaging and cache.** Check [packed files](../../../scripts/package-layout.mjs#L7)
    against versioned URLs and bytes. Load an actual showcase via the built
    client and server to expose omitted assets, hash drift and bootstrap
    transpilation. Reload a switched release and observe changed interpretation
    and stale binding refusal. Warm HTTPS publisher logs can establish
    revalidation under the tested conditions only.

## Questions from inspection

- Compare [the disclosure design](../../remote-panel-design.md#widget-disclosure-in-security-details)
  with [the conditional policy link](../../../packages/client/src/widget-presentation.tsx#L212)
  after failed verification. Which parts should remain visible?
- Compare [migration wording](../../board-configuration.md#L793) requiring a
  credential with the missing-bearer and explicit anonymous paths.
- [Display status](../../../packages/client/src/widget-presentation.tsx#L99)
  derives a match from current readiness. Is earlier evidence required after
  subsequent navigation? Can an older Security response replace a newer one
  on close and reopen? These are open questions, not reproduced defects.
- Potential design seams are reading authority within polling, sequencing
  within frame navigation and status within exchange rendering. Consider
  extraction only if a real caller needs it and evidence warrants it.
