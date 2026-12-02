# Azure DevOps Build API captures

Captured anonymously on 2026-12-02 using API version 7.1. Each fixture records the capture URL,
HTTP status, response Date, and a minimized JSON body. Lifecycle and empty-list captures came
from the public Azure SDK project. The 401 came from an anonymous read of a restricted project.
Its message was redacted. It demonstrates access denial at the provider boundary. A request with
a revoked or insufficiently scoped credential still needs live verification.

Build lists retain the fields consumed by the adapter and the definition ID needed to replay the
request. Timeline captures retain representative records in source order, including the first
in-progress record and its parent where applicable. Identities, commit metadata, unrelated links,
and other unused fields were omitted. Public build IDs and PR refs preserve traceability.

Some capture requests used status or result filters to select representative builds. The replay
matches the dashboard's normal definition-specific request and supplies the corresponding capture.
The running and queued timelines were fetched for the build IDs in their respective Build Lists.
The fixtures run offline through the normal panel route with a dummy credential resolver.

Microsoft plans to end anonymous access to public projects as they convert to private in 2027.
The saved responses preserve the wire evidence after the public URLs stop working.
