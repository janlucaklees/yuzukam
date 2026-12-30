---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Rewrite the app in Solid 2

What: Replace Svelte and SvelteKit with Solid 2, after the release 1.0.0. There is no update to SvelteKit 3 before.
Why: JLK decided it on 2026-12-30. Until then `bun audit` keeps reporting four advisories for SvelteKit, one of them
high, and one for its package `cookie`. The high one is about remote functions, which Yuzukam doesn't use.
Where: `src/`, `package.json`.
