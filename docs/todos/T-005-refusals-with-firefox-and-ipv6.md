---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Stop refusing connections at home with Firefox and IPv6

What: Where devices have a public and a private IPv6 address, 42 of 62 connections were refused with Firefox as the camera
and Chromium without camera permission as the monitor. Neither side can prove the route. A second try right after it was
refused in 29 of 42 cases, so the check itself has to change.
Why: Many real homes have such addresses. The parent sees a refusal although both devices are at home.
Where: `isHomeRoute` in `src/lib/homeNetwork.ts`, `docs/research/local-routes.md`; related: T-003.
