---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Report a new device as let in only once the answer has reached it

What: When the inviting device loses the server while someone compares the numbers, "let it in" reports success, but the
answer is never sent. Declining has the same problem.
Why: Nobody gets in by it, but the message is wrong and the new device needs another code. Codex found it too.
Where: `accept` and `close` in `src/lib/family/pairing.ts`, `sendMessage` in `src/lib/SignalingSocket.ts`.
