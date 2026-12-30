# Deviations from the standard

**R3 One URL per branch.**
Instead: `mise run try` publishes a port, which follows from the folder of the
checkout. Everything else is reached through Traefik.
Reason: it is for phones and tablets in the home network. They can't reach an
address under `.localhost`, and browsers give out the camera only over HTTPS.
Ends: permanent
Approved: JLK, 2026-12-26

**R13 Release Please makes the releases.**
Instead: 1.0.0 is set by hand in `package.json`, once.
Reason: pages that are still open learn from the version that they have to
renew themselves. The change to families has to carry a new one as soon as it
ships, and Release Please runs only after that. It arrives at 1.0.0 as well.
Ends: with the release 1.0.0
Approved: JLK, 2026-12-26

**Actions by version tag (the standard's reference).**
Instead: the actions, the base image of the app and the images that take part in
publishing it are pinned to a hash, with the version beside it, and Dependabot
proposes the updates.
Reason: a tag can be moved to other code. That code would run with the right to
move `stable` and to publish the image all families get.
Ends: permanent
Approved: JLK, 2026-12-30

**Settings are required at start.**
Instead: `TRUSTED_PROXIES` and `MAX_CONNECTIONS` may be missing. Without the
first, no proxy is believed, and the server says so once it meets one.
Reason: the default is the safe one, and the server runs without settings
everywhere else. An improper value ends the start.
Ends: permanent
Approved: open, from the security audit of 2026-12-26
