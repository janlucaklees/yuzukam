---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Improve how a device makes sure that a connection stays at home

What: Rethink the check of the route as a whole. Today a device that can't tell by itself believes the other one, so a
changed app on a device of the family could confirm falsely.
Why: JLK sees a general need for improvement here. Demanding a proof from both devices is no way out: browsers at home
often withhold what it takes, Firefox above all.
Where: `src/lib/homeNetwork.ts`, `src/lib/PeerConnectionHandler.ts`, `docs/research/local-routes.md`; related: T-005.
