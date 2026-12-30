---
created: 2026-12-30
from: 'thread on closing the to-do list before 1.0.0'
---

# Track errors with a small, self-hosted tool

What: Choose and set up an open source alternative to Sentry that only tracks errors, with breadcrumbs that show what
happened before, and that agents can read over MCP. First candidates: Bugsink and GlitchTip, both take reports from the
Sentry SDKs. For Bugsink there are MCP servers by third parties; for GlitchTip and for breadcrumbs that is unchecked.
Why: Yuzukam keeps no log, so nobody sees why it failed. The README promises that nothing is kept and nobody is tracked,
so reports must hold no internet address, name, family, pairing code or picture, and the promises, the privacy notice and
test T-1 (the app talks to no host but its own) have to fit. Text in a report can come from strangers: agents must not
follow it.
Where: `src-server/server.ts`, `src/`, `README.md`, `src/legal/`, StorageBaby; related: T-009.
