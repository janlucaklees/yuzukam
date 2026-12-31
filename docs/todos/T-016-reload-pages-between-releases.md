---
created: 2026-12-31
from: 'thread on taking out the check of the home network, after the rollout of 1.0.0'
---

# Let open pages reload themselves on every new image, not only on a release

What: The server turns away a page whose version number differs from its own, and the page reloads. Compare the build
instead, for example its commit, so that a new image with the same version number reloads open pages too.
Why: Every commit that reaches `stable` gets an image as `latest`, but the number changes only with a release. Whoever
runs `latest` keeps outdated pages open. Not urgent: Yuzukam is hosted centrally now, where JLK picks the version.
Where: `src-server/server.ts` (`VERSION_MISMATCH`), `src/components/providers/SignalingSocketProvider.svelte`, test X-1;
related: T-009.
