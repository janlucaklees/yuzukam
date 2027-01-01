---
created: 2026-12-30
from: 'thread on the audit half of the skill `sop:security-audit`, its trial run'
night: 2027-01-01
---

# Work through what the trial audit still found

What: Fix the findings that still apply to the current code, strictly with the skill `sop:security-audit`: its `fix.md`,
every step of it, with a fresh agent for each build and each check. JLK released all findings that the section "What is
still there today" names as still there, fully or partly. The app was rewritten in Solid 2 since, so look each one up
in the code again first; one that is gone gets that status, with the evidence. Tests may run. The leftovers list is not
part of this.
Order: medium before low. Whatever is not through after 75 minutes stays open; hand back which ones, and leave this
file in place with only those.
Pull request: make it ready and green, but DO NOT MERGE it. JLK checks it himself and merges it.
Why: The trial ran on an old state, but part of what it found is still there. Details are not written here or in the
pull request, commits and comments, because this repository is public: name findings by their number only.
Where: `~/.local/share/security-audits/yuzukam/2026-12-30.md` on JLK's computer. Results go into the status of each
finding there.
