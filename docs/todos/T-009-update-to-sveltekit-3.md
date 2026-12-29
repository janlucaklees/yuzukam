---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Update to SvelteKit 3

What: `bun audit` still reports four advisories for SvelteKit, one of them high, and one for its package `cookie`. They end
only with the next major version.
Why: The high one is about remote functions, which Yuzukam doesn't use, so it can wait.
Where: `package.json`, `bun.lock`.
