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
  `.local` names of browsers. Without any other address, a connection to the outside can't come about.
- **After sleeping:** the app regularly asks the server for a sign of life. A connection that died while the
  device slept is noticed within seconds and made anew.

## Limits, to be said openly

- The app comes from the server. Whoever takes over the server could deliver a changed app that gives the secret
  away. No web app can prevent that.
- The server sees the internet address of each family and when it is connected. It stores and logs neither.
- Messages can be held back or repeated by the server. That can interrupt, but not listen in.
- A VPN into the home network counts as the home network.
- Finding each other needs the internet. A running picture goes on without it.

## What goes away

The PIN of the server (`YUZUKAM_PIN`, `YUZUKAM_SECRET`). Every device is paired anew once after the update.
