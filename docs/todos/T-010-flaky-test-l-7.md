---
created: 2026-12-29
from: 'thread on finishing the security fixes, branch fix/security-audit-2'
---

# Make the test L-7 for the family confirmation reliable

What: Now and then "every text of screen 3/4, family-confirmation, fits" doesn't find the screen after opening the pairing
link. Find out whether the test is too fast or the app misses the link.
Why: It already happened before the security fixes. A test that fails by chance hides real errors.
Where: `openLink` in `e2e/specs/browser/languages.spec.ts`, `takeOffer` in `src/components/guards/RequireFamily.svelte`.
