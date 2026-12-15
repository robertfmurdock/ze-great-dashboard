# Remote renderer design

This resolves the whole-panel decisions in the original Widget Extensibility sketch for
[DASH-6](work/archived/DASH-6-remote-panel.md). The operator reviews the module as a recipient
of every pushed reading, including links and errors.

## Authority

Keep the actual signal as the panel type. An optional strict `widget` block selects replacement
presentation in the registry. Start with scalar HTTP values and pipeline status. Both have a
single envelope and a host-readable status. Grouped facts and multi-request aggregates need
separate decisions about partial observations. The proxy still addresses exactly the same
panel and never sees the module as a fetch target. No trusted mode, new adapter or credential
handoff. The host keeps identity, source, observation age, delayed updates and status visible.
Widget-owned evidence always carries a separate authority warning. Report bounded failure
categories through the diagnostic sink, never exception text from foreign code.

## Execution

Serve a versioned, environment-free bootstrap route from the dashboard server outside the
immutable client path and bearer API. Require an opaque scripts-only sandbox, including on
the document response. Only a same-origin dashboard parent should frame it. Transfer a private
MessageChannel once, then send only public config and the selected envelope. A new document
cannot inherit the port. Restrict connections before import to the canonical HTTPS module
origin and declared HTTPS origins plus local blob access for verification. Disable network
script dependencies, workers, frames, forms and base changes. Fetch without credentials or
redirects, verify the exact immutable blob with browser SRI, then import that same blob.
Dynamic import alone has no digest argument. Require one self-contained reviewed bundle.
Mount once, push subsequent readings to subscribers and allow best-effort cleanup. Bound
startup and update acknowledgements. Distinguish a rejected download, bad digest, render
failure, empty mount and timeout.

This protects host DOM and storage. It cannot establish truth inside the widget, prevent
approved code sharing data with its servers, or provide process isolation. CSP connection
rules do not prevent all channels such as navigating the frame itself. A blocked event loop
can also delay timers. Keep board authority outside the frame. Browser privacy policy and
the module service own sign-in. No guaranteed cookies, popup flow or host login relay.

## Reuse

A pipeline contributors slot should use the same isolation with a separately typed projection,
a bounded region and a collapsible failure notice. Never forward an entire envelope to a slot.
Contributor identity, consent, provider coverage, final compact sizing and motion remain
DASH-2/DASH-7 decisions. Synthetic measurements alone cannot settle them. No host theme
objects cross the boundary. Authors size to the frame and respect reduced motion.
