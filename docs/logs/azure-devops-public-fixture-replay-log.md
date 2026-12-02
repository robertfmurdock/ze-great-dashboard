# Azure DevOps public fixture replay

Recorded 2026-12-02.

Anonymous reads of the public Azure SDK project provided genuine Build List responses for
success, failure, partial success, cancellation, queueing, running, and a branch with no runs.
Timeline reads were also available for queued and running builds. The API uses
`partiallySucceeded` for the partial-success result and can omit fields on active builds.
A restricted endpoint returned a JSON 401 to an anonymous request. The queued Timeline contained
an unnamed pending record, so that replay also checks that the build state survives an unavailable
activity label.

The captured bodies are minimized and replayed through the bounded panel route. That lets the
suite check the actual dashboard output while avoiding live dependencies and retaining the existing
credential contract. Reversible faults confirmed that the tests detect flattening partial success
to passed, choosing a pending record as active, and conflating no runs or authorization denial
with a generic upstream error.

The 401 establishes the provider error shape and resulting panel state. Private credential
failure, a genuine upstream outage, and throttling still need live evidence. A controlled 503
exercises the service-error mapping separately from a connection failure. Microsoft plans
to retire public access in 2027, so public builds serve as capture sources rather than a live
reference dependency.

## Testmints follow-up

Recorded 2026-12-02.

Review exposed an ambiguity in the queued case. The unnamed pending record causes the Timeline
parser to reject the response. An absent activity label therefore cannot establish how the adapter
handles a valid Timeline with no active records. The queued scenario now explicitly checks that the
panel still reports the build when Timeline activity is unavailable. Temporarily propagating the
parse failure made the panel return an error and failed that scenario.

The running scenario separately checks active-step selection and parent attribution. Setup selects
the known phase and parent from the capture and carries their names into verification. The expected
normalized kind remains explicit. The capture retains a pending record before the active phase,
so selecting pending work fails the activity assertion. Both scenarios exercise one panel request
and share assertions for the source evidence returned by that request.
