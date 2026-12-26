# Deviations from the standard

**R3 One URL per branch.**
Instead: `mise run try` publishes a port, which follows from the folder of the
checkout. Everything else is reached through Traefik.
Reason: it is for phones and tablets in the home network. They can't reach an
address under `.localhost`, and browsers give out the camera only over HTTPS.
Ends: permanent
Approved: open
