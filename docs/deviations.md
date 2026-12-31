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

**Interfaces are specified in OpenAPI.**
Instead: the types that server and app share are in `src/types/`, for every message
between them.
Reason: the interface is a WebSocket, which OpenAPI can't describe, and one
address that answers without content. AsyncAPI could, but both sides are in this
repository and share the types already.
Ends: when somebody else is to build an app for the server
Approved: JLK, 2026-12-31
