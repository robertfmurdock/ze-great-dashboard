# Widgets

- Keep widget tests easy to try with a built module, sample replies and different panel sizes.
  Keep hosting setup and proxy enforcement checks out of the starter example.
- Before adding widget loader features, reconsider ownership. Prefer a stable host protocol
  that lets publishers evolve their builds and browsers resolve modules. Preserve existing
  executable and data grant checks unless a replacement trust model is explicitly approved.
- Never proxy or host widget code on the dashboard server. The viewer’s browser retrieves it directly from the publisher.
- For request modules trust approved code publishers with widget data. Enforce publisher origins and executable pins independently. Leave module resolution to the browser, caching to publishers and package size review to operators.
- For request modules block external images by default. Let administrators approve exact HTTPS image origins for a pinned package. Disclose that each provider can receive widget data in URLs. Image permission grants no script or direct fetch access.
- For publisher pages the administrator approves a dedicated HTTPS origin. The
  board author selects the page. No per-viewer prompt is required. Publishers
  control dependencies, images, storage and network access. An HTML digest
  checks one download and cannot attest navigation. Keep Dashboard documents
  out of publisher frames.
  - Request pages require a pinned release. Trust every deployer with the full
    reply. Check both the sender origin and frame window.
  - Display-only pages require an exact URL grant. The administrator supplies
    the policy link and decides whether to require an HTML check. Show that
    choice and its outcome in Security details. Give displays no channel,
    readings or proxy permissions. Never infer display approval from a
    request grant missing its bearer.
- Require [an exact board and panel](../board-configuration.md#approve-an-embedded-widget)
  for each embedded widget grant, including public contributor names.
  The board owner controls layout inside that panel. Moving the widget
  to a different panel needs its own approval. Keep standalone grants
  separate. Review ID reuse for misleading associations.
- For widget-initiated requests the widget builds the entire request body. The dashboard
  verifies the configured package and attaches the credential only at the granted endpoint.
  Any authorized viewer can submit a body directly. Leave API permissions to the upstream
  service or gateway. Never treat a package pin as proof of who sent an HTTP request.
- Identical POSTs can be intentional writes. Keep one-shot requests independent.
  Only [approved subscriptions](../board-configuration.md#share-scheduled-reads)
  share a schedule inside one viewer's open board. Check the current membership
  at each exchange. Late subscribers wait for the next read without replay.
- Use [bounded field lists](../board-configuration.md#choose-head-commit-fields)
  for build evidence. Keep selection and approval exact. Avoid a new named
  combination for every subset. Preserve existing names-only grants.
- A [build transfer](../board-configuration.md#approve-contributor-names-for-a-service)
  needs one approval covering both the reading and the destination. Never
  compose independent grants. Replace the session on run, commit or ordered
  name changes so a late reply cannot repaint another crew. Require explicit
  `share_reads` on each participating transfer. Bind every member's current
  scope to the group so a source change invalidates even an unchanged
  sibling's old schedule. Check the initiating transfer on every POST.
- The dashboard owns identity disclosure policy, and the widget owns personalization.
  Where Security details is available, disclose what each external widget can receive.
  Explain why operators must trust its author. For the planned widget contract, pin both
  the module and author policy and require both checks before execution.
- Use each showcase as the contract's working-case release test module, written solely against
  the published API. Dependency breakage must fail before merge. Keep hostile and failure
  controls in tiny separate modules.
- The administrator alone can opt a specific request widget or
  [embedded module](../widget-production-releases.md#update-one-embedded-module)
  into trusting a publisher's future production releases with its approved
  response or selected reading. Keep the embedded host fixed. Keep manual
  exact approval by default. Co-maintenance gives no authority. A protected job
  can issue each exact grant within that approval. Keep policy, release selection
  and activation outside the ordinary deployer's control.
  Page releases in the same job require separate opt-in and administrator trust in
  every deployer on the dedicated origin with the full reply. Set
  `trustedPageOrigin` to the approved publisher origin for page-only releases,
  separate from the API. A verified HTML download cannot constrain navigation.
  Module approval never carries over.
