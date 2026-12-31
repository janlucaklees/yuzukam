# Yuzukam

A baby monitor in the browser. Picture and sound go straight from device to
device; the server only introduces the devices of a family to each other.

- First thing in a fresh clone or worktree: `mise trust && mise run init`.
- `mise tasks` lists the commands. Before a commit: `mise run check`.
- `README.md`: what the app promises about privacy. A change must keep it true.
- `docs/testcases.md`: every test case with its number; tests carry the number.
- `docs/superpowers/specs/`: why things are built the way they are.
- `docs/deviations.md`: where this project differs from the standard, and why.
- `src-server/` introduces the devices, `src-frontend/` delivers the pages, `src/` is
  the app, `src/types/` what they share.
- Texts are in `messages/`, always in all three languages. When the Japanese
  font lacks a character, `mise run font:japanese` adds it.
- `mise run try` runs the app over HTTPS for phones in the home network.
