# Remote panel decisions

## 2026-12-14 — Whole-panel isolation spike

Playwright Chromium 156 and Firefox 157, fresh headless contexts with intercepted HTTP
dashboard and HTTPS module test sites, reported opaque origins in scripts-only frames.
Both imported a blob after a matching SHA-256 fetch and rejected the same source plus a
space before import. This works even on the HTTP fixture where Web Crypto is unavailable.
At 1280×720 and 3840×2160 the sample 45vw × 30vh panel measured 576×216 and 1728×648.
A 20vw × 6vh slot measured 256×43 and 768×130. That small height rules out assuming
the whole-panel layout will fit a slot.

Both reported a synthetic Secure SameSite=None cookie in first-party and explicitly
credentialed embedded fetches with credentialed CORS for the opaque origin. Interception
observes browser request headers, not real provider acceptance or normal user tracking
protection. Never promise sign-in or assume ambient credentials are impossible. The
[design](../remote-panel-design.md) separates the credential-free download from author
requests. Public hosting remains pending by operator choice.

## Packaged frame evidence

The browser fixture serves the example file at the board's separate HTTPS origin through
Playwright routing. Omitting a CORS header in an intercepted response still let the module
load. Naming a different allowed origin produced a real browser refusal. The browser
cannot reliably distinguish that refusal from a network error, so the host reports both
possibilities. An empty mount has its own disclosure.

Temporarily removing both sandbox restrictions and accepting a non-opaque handshake let
the storage probe read a count. Widening connect-src let the excluded service respond.
Skipping SRI lost the one-byte failure disclosure. Lying about origin status left the
hostile widget visible without the source warning. Dropping the update message left the
showcase at its first version. Each broke the corresponding browser assertion. A fixture
origin proves browser behavior, not availability or headers at a future public deployment.

Collapsing download, timeout and empty failures into a generic crash, and misreporting a
crash as a timeout, broke each matching disclosure assertion. First-poll transport failure
also needed separate evidence. A missed refresh test starts with a confirmed reading,
whereas the original update-health path discarded failures before the first confirmation.
Aborting that first proxy request reproduced a perpetual loading notice. Widget panels now
report unavailability without inventing a confirmation time.

## 2026-12-14 — Authoring and wall readability

A disposable HTTP value module in a separate directory used only the documented render
context. It showed a changed reading and then an offline error in Chromium through the
development dashboard. The exercise revealed a missing local feedback loop. The guide now
includes a two-file preview with controlled readings. A click and Right Arrow exercised
change, repeat, error and recovery. This was an author simulation by someone familiar with
the code. An independent author's first attempt and public hosting remain unobserved.

The showcase compares delivered readings. A busy widget can skip intermediate polls, so
claiming the previous poll would overstate the evidence. A repeated value clears the
comparison and an error clears the baseline. The illustrated parcel is decorative. The
value and comparison remain text. On a 1280 × 720 display the 4 × 4 panel originally
wrapped the authority notice and reserved source-link space down the entire panel.
Keeping that space beside the host controls and shortening the age gave the module 383 × 101
pixels instead of 343 × 87. The disclosure still names unverified data and opens an
explanation. The laptop, wall and compact browser checks include clipping. Temporarily
forcing a 22em frame pushed the version out of view and failed the compact assertion.
A 390 × 844 phone preview also fit. The [board guide image](../assets/remote-release.png)
is the laptop panel after the simulated 5.8.1 to 5.9.2 change.

The bootstrap is type-checked with the server and delivered as two self-contained functions.
Their emitted JavaScript is the CSP hash input. Capturing an outer helper would break the
frame when a bundler renames or inserts bindings. In addition to the container browser suite,
Chromium mounted the example using local responses from the packaged and minified Lambda
handlers. No AWS deployment was involved. Hashing an extra space caused an inline script
CSP refusal before the disposable module mounted.

### Test miss during layout review

The initial geometry check established that both controls were visible. It missed the
source link covering the top edge of the disclosure button because it measured clipping
and clicked the center. The packaged compact case reproduced 7.28 pixels of overlap when
we compared both clickable rectangles. Reserving the corner across the host evidence
kept the full frame width and separated the targets in all four measured layouts.

## 2026-12-14 — Publishing through the client package

The showcase rides the existing client npm publication. Only the reviewed module and
a public example board go in the sibling `widgets/` directory. The preview and any
operator configuration stay out. The existing CloudFront upload takes only `client/`.
The packaged board gets its URL and schema version at pack time so a tag calculation
cannot leave a guessed version in a copyable example. The reviewed source pin remains
authoritative. A one-byte edit caused packaging to refuse the stale pin.

This shares publication cadence while allowing boards to select widget and client
versions separately. Sharing a CDN also permits connections to other publishers'
paths on that origin. The guides distinguish that convenience from a dedicated origin.

The previous tarball lacked the widget directory. The new extracted example passed
the built validator and rendered two controlled readings in Chromium using the
extracted module at its simulated jsDelivr URL. Both jsDelivr and UNPKG returned the
same bytes as npm for an existing 0.34.2 client script with an opaque-origin request.
That release predates the widget. The first live widget check still needs publication.

## 2026-12-15 — First public release widget

The [published widget procedure](../test-architecture.md#verify-a-published-widget)
used client 0.35.0. Only AGENTS.md differed between the tag and the checkout at
the start of the review. Docker occupied port 3000, so the development server used
3218. The [card result](../work/archived/DASH-6-remote-panel.md#result) records the
public bytes, headers and Chromium observations. The two identical observation times
matter. A comparison can advance on a repeated delivery without a new upstream sample.
