---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Count every message to the server for its internet address

What: Messages that are not passed on (unfitting ones, signs of life) count only for their connection, not for the address.
Why: A new connection starts with a fresh allowance. The limit on new connections keeps that small.
Where: `src-server/server.ts`, `src-server/AddressLimits.ts`, `src-server/Allowance.ts`.
