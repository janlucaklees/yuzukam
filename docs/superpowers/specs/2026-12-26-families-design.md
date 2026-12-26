# Families: one server for everybody

Asked for by JLK on 2026-12-26: Yuzukam stays a web app, one central server hosts it for all, the video
goes directly between the devices and never leaves the home network, and devices that were paired once stay
paired.

## Goal

- Nobody has to host anything. Open the address, pair the devices once, done.
- A laptop that is folded open finds the others again by itself, without a PIN.
- Whoever runs the server, or listens in between, can neither watch nor put themselves in between.

Not part of it: watching from outside the home network, installable apps, finding devices without the
internet.

## Approaches

1. **A one-time code that hands over a random secret (chosen).** 12 characters, as text and as a QR code, valid for one
   device and ten minutes. What protects the family is a random 256-bit secret nobody ever sees or types.
2. **A lasting family code.** Simpler, and a device can join while all others are off. But the code is then the
   secret itself: whoever reads it once, stays in. JLK asked for something safer after the pairing.
3. **A PIN chosen by the user.** Easier to type, but the server could simply try all of them.

## How it works

- **The code:** 12 random characters (60 bits) of an alphabet without look-alikes. With 8, whoever runs the server
  could have worked out all codes once, in advance, and put themselves in between while a device is paired. PBKDF2 (600,000 rounds) turns it
  into a room on the server for just this pairing, and a key for the messages in it.
- **The handover:** both devices make a key pair for this one time (ECDH, P-256). The family's secret is encrypted with
  what results from them, inside messages that are already protected by the code. Someone who records all of it and
  finds the code later still can't read the secret.
- **The link in the QR code** carries the code behind the `#`, which browsers don't send to the server. The app
  always asks before it joins: otherwise a link from a stranger could make a camera theirs.
- **Two uses of the secret** (HKDF): the id of the family's room on the server, and the key for the messages.
  Neither tells anything about the other.
- **On the device** the secret is stored encrypted, with a key the browser does not give out. A script inside the page
  could still use it; the page's rules keep foreign scripts out.
- **Over the connection itself:** names and battery levels go from device to device over a data channel of the video
  connection. Over the server go only a device's presence with its type (a camera connects to monitors only), the
  descriptions and addresses for the connection, and the pairing.
- **The server** passes messages on within a room. It sees who sends to whom and what kind of message it is,
  not what is in it.
- **Messages** are encrypted and authenticated (AES-256-GCM), together with their sender, recipient and kind. They
  contain the fingerprints that a video connection is checked against, so nobody without the secret can put
  themselves in between.
- **Only in the home network:** the app hands out and accepts only addresses of private networks and the
  `.local` names of browsers, written the one way browsers write them. A browser can still reach the other
  device from an address nobody told it. So each side reads from the browser which route the connection has
  taken, on connecting, on every change and every second, and lets picture, sound, name and battery level
  through only while the other end is an address it was told. What the browser said holds for three seconds;
  without a new answer the route counts as unknown again. After a change, only what it says a tenth of a
  second later counts, and only when it says it twice a tenth of a second apart, because a browser may
  repeat an older answer or answer with what it began to collect before the change. A connection that was
  never connected before needs one answer only, because the app asks nothing before that. A connection that
  is being checked stays alive, also without the server, and the monitor keeps its picture element, black
  and silent. One that does not show its route within five seconds is ended. Only the time in which it is
  connected counts: the five seconds pause while it is interrupted, so that one that comes and goes is ended
  as well, and one that is merely interrupted is not. The answering device waits a second with the caller's
  addresses, so that the caller reaches it first; the other way round, browsers often can't tell that the
  route is a told one. Why:
  `docs/research/2026-12-26-route-of-a-webrtc-connection.md`.
- **After sleeping:** the app regularly asks the server for a sign of life. A connection that died while the
  device slept is noticed within seconds and made anew.

## Limits, to be said openly

- The app comes from the server. Whoever takes over the server could deliver a changed app that gives the secret
  away. No web app can prevent that.
- The server sees the internet address of each family and when it is connected. It stores and logs neither. To
  limit what one address may do, it counts connections and sent bytes per address, in memory, for at most
  five minutes after the last connection: `2026-12-26-server-limits-design.md`.
- Messages can be held back or repeated by the server. That can interrupt, but not listen in.
- Every private network counts as the home network: a page sees addresses, not which network they belong to.
- Over a routed VPN, or across a second router at home, a device that does not film is seen only as found
  during the checks: it tells a `.local` name that can't be looked up there. That route can't be proven, so
  there is no picture. It works where the name can be looked up or both devices tell their addresses.
- For a moment after a connection changes its route, picture and sound can run over the new one unchecked.
- Finding each other needs the internet. A running picture goes on without it.

## What goes away

The PIN of the server (`YUZUKAM_PIN`, `YUZUKAM_SECRET`). Every device is paired anew once after the update.
