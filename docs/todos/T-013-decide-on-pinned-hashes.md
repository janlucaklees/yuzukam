---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Decide whether actions and the base image stay pinned to a hash

What: Approve the deviation from the standard, or go back to version tags.
Why: The fix for the publishing job pins them, the standard uses tags. JLK wants to decide it apart from the security fixes.
Where: `docs/deviations.md`, `Dockerfile`, `.github/workflows/`.
