---
created: 2027-01-01
from: 'thread "Yuzukam", the nightly regression run of 2027-01-01'
night: 2027-01-01
---

# Find out why test H-3 failed in the nightly run, and fix the cause

What: In the nightly run of 2027-01-01 the camera of test H-3 did not appear on the monitor within 15 seconds
(`e2e/specs/browser/home-network.spec.ts:145`); the other 270 tests passed, and 15 repetitions on JLK's computer were
green. Find the cause with evidence, by making it happen on purpose, not by guessing. First suspicion, unchecked: the
camera of the test introduces itself once, before the monitor is connected to the server, and nobody tells the monitor
about it afterwards. Say whether a real camera could be missed the same way.
Done when: the cause is shown, and whatever is at fault is repaired, the app (with a test that fails before) or the test.
No longer timeout and no retry as a repair. H-3 then passes many times in a row, also on a busy computer. If the cause
can't be found, hand back what was ruled out and change nothing.
Why: If the app is at fault, a monitor at home could miss a camera too, and nobody would be told.
Where: <https://github.com/janlucaklees/yuzukam/actions/runs/53122067907>, `e2e/support/devices.ts`,
`e2e/support/server.ts`, `src/lib/PeerManager.ts`, `src/lib/SignalingSocket.ts`.
