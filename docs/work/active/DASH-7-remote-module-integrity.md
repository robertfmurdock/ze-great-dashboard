---

area: remote-panels
review: design
---

# DASH-7 — Pin remote widget code by content, not just by URL

## Outcome

A board owner can be sure the code a panel runs is the code that was reviewed in the board
change. Replacing what is served at a pinned URL should fail visibly. It should not
silently run new code.

## Trust boundary

A versioned path is only a convention, because the widget host can overwrite it. Integrity
metadata ties the reviewed board config to exact bytes. That includes integrity for modules
the entry module imports, where the platform supports it. [DASH-2](DASH-2-remote-panel-design.md)
decides whether integrity is optional, required for deployed boards, or required only when
`connect` is non-empty. Integrity of a dynamic `import()` needs import-map or equivalent
support. Record which browsers enforce it.

An integrity mismatch must render as host-owned failure disclosure that names the integrity
check, not as a generic load error. It must never fall back to running the unverified module.

## Evidence

In a real browser, serve the fixture widget with a correct hash; it must render. Then
change one byte of the served module while keeping the config the same. The panel must
show integrity failure disclosure, and the widget code must not run. Prove that by
checking that no side effect it would have produced appears. Run a negative control that
drops the integrity attribute: the mismatch test must fail on that assertion. Test
malformed and wrong-algorithm hashes through the shared schema's `validate` CLI.

## Delivery

`[minor]` for the config field and enforcement. If the design requires integrity on
deployed boards, that makes it a breaking board-config change, released as `[major]` or
behind a migration. Prove it against a real consumer board with before and after examples
in the consumer guide. Depends on [DASH-6](DASH-6-remote-panel-frame.md).
