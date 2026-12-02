# Upstream response fixtures

There are two deliberately distinct evidence levels for CI adapters:

- **Controlled conformance** is required for every registered adapter. The shared server route
  contract exercises deterministic, minimal upstream responses through
  `/api/panel/{board}/{panelId}`. It proves the browser-visible proxy envelope, cache relay,
  conditional requests, unauthorized disclosure, and allowlist boundary. These inputs are not
  captures and must never be presented as real-provider fixtures.
- **Fixture qualification** is replayable, redacted real-provider responses for the lifecycle and
  failure scenarios below. It is required before a provider is described as fully supported.

Fixtures preserve real upstream API shapes for adapter tests. Capture a response from the real API,
redact identifying values without changing its structure, and commit one file per scenario.

## Required scenarios

For each signal source, capture distinct responses for:

- a successful run;
- warning or partial-success states such as Azure DevOps `partiallySucceeded`;
- cancelled and in-progress runs;
- a completed run with no test results;
- authentication failure, rate limiting, and a missing pipeline when available.

These states have different dashboard meanings and upstream response shapes. Adapter tests should
replay the captured bodies through the adapter interface.

## Redaction

Remove tokens, internal hostnames, and personal information. Preserve fields and value types,
replacing identifying values with shape-compatible examples where a test depends on them. Keep
useful protocol metadata such as status codes, cache headers, and error envelopes.

## Current captures

`github-actions/` contains redacted workflow-run responses for `success`, `failure`, `in_progress`,
and `cancelled`; its README records the capture details.

`azure-devops/` contains anonymous Build API captures for the lifecycle, an empty build list, and
a provider 401. Its README records the capture and replay boundaries.

| Adapter        | Controlled conformance | Fixture qualification                                                                                                          |
| -------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| GitHub Actions | Required and covered   | Partial: success, failure, in-progress, and cancelled runs are captured; warning/partial success and failure responses remain. |
| GitLab CI      | Required and covered   | Not yet captured.                                                                                                              |
| Azure DevOps   | Required and covered   | Partial: build lifecycle, no-runs, and 401 are captured. Provider outage and throttling responses remain.                      |
