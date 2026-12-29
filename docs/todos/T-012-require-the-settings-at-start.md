---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Require the settings of the server at its start

What: Finish and merge the draft pull request 28. The server then refuses to start without `TRUSTED_PROXIES` and `MAX_CONNECTIONS`.
Why: JLK wants no silent defaults. It is built and reviewed; the whole test suite has to run once more on its last commit. The two settings have to be live on the host first.
Where: <https://github.com/janlucaklees/yuzukam/pull/28>, `docs/deviations.md`.
