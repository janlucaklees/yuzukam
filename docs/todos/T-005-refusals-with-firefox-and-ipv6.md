---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Stop refusing connections at home with Firefox and private IPv6 addresses

What: In a test network with private IPv6 addresses, 2 of 24 connections were refused. Both had Firefox as the camera and
Chromium without camera permission as the monitor; neither side could prove the route.
Why: It could hit real homes. The camera only tries again after half a minute.
Where: `isHomeRoute` in `src/lib/homeNetwork.ts`, `docs/research/local-routes.md`; related: T-003.
