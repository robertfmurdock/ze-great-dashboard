# npm release visibility

On December 2, 2026, the release job published both 0.31.93 npm tarballs, but the client
version did not resolve from the runner before the retry loop ended. The registry records
the client publication only five seconds before the final lookup. Both exact npm versions
and the versioned GHCR image were available when checked afterward. The failed job skipped
promotion of the image to `latest` and creation of the Git tag.

The build and consumer deployment checks verified the candidate artifacts before publication.
Their success does not establish when the public registry will serve a new version to a
particular runner. That timing cannot be replayed on demand. A controlled clock and delayed
npm response reproduced the five-minute cutoff in the workflow's Bash and confirmed that
the revised step succeeds when the client becomes visible six minutes in.

One 15-minute step timeout covers both packages. The step backs off between polls, stops
checking a package as soon as its exact version resolves, and keeps npm lookup errors in
the job log. To resume patch releases, reconcile the consumed 0.31.93 version by tagging
the commit that produced those artifacts. The next patch can then go through the normal
promotion path.
