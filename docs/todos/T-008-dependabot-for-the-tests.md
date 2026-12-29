---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Let Dependabot watch the packages and the image of the tests

What: Add `/e2e` to Dependabot, for its packages and its Dockerfile, and pin the Bun image there to a hash.
Why: Only the folder `/` is watched, so what the tests use grows old unnoticed.
Where: `.github/dependabot.yml`, `e2e/package.json`, `e2e/Dockerfile`.
