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
