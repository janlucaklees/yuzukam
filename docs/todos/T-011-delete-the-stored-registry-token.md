---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Delete the stored registry token

What: Delete the secret `GHCR_TOKEN` of the repository and revoke the token itself.
Why: The image is published with the workflow's own token now. It waits for the first image that was published that way.
Where: Settings of the repository on GitHub, `.github/workflows/image.yml`.
