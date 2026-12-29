---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Pin the two helper images of the publishing job

What: The Docker actions are pinned to a hash, but still pull `tonistiigi/binfmt:latest` and
`moby/buildkit:buildx-stable-1`. The inputs `image` and `driver-opts` can pin both.
Why: Both take part in building the image that all families get.
Where: `.github/workflows/image.yml`.
