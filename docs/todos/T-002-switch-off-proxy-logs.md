---
created: 2026-12-26
from: 'session on data protection, branch feat/legal-pages'
---

# Switch off the proxy's access log explicitly and keep error logs only briefly

What: Set Traefik's access log to off in its configuration instead of relying on the default, and give the error logs of
the server a short, fixed retention.
Why: The privacy notice says that no log of who connects is written. That holds only as long as nobody switches the log
on. Error logs can contain an internet address and are limited by nothing but their size.
Where: Traefik's container in Cradle and the log settings of StorageBaby; then `src/legal/Privacy*.svelte`, which
describes the error log.
