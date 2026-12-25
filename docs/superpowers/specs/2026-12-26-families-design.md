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

1. **A family code made on the first device (chosen).** 12 characters, shown as text and as a QR code. All
   protection comes from it, and the server never gets it.
2. **A PIN chosen by the user.** Easier to type, but the server could simply try all of them, and with it
   everybody who gets hold of what the server stores or sees.
3. **A short PIN that changes, checked with a password-authenticated key exchange.** Shortest to type, but it
   needs cryptography that browsers don't have built in, and both devices awake at the same time.

## How it works

- **The code:** 11 random characters (55 bits) of an alphabet without look-alikes, and a check character that
  finds typing errors. It is stored on the device and stays there until someone leaves the family.
- **The link in the QR code** carries the code behind the `#`, which browsers don't send to the server. The app
  always asks before it joins: otherwise a link from a stranger could make a camera theirs.
- **Two secrets from one code:** PBKDF2 (600,000 rounds), then HKDF. One is the id of the family's room on the
  server, the other the key for the messages. Neither tells anything about the other.
- **The server** passes messages on within a room. It sees who sends to whom and what kind of message it is,
  not what is in it.
- **Messages** are encrypted and authenticated (AES-256-GCM), together with their sender, recipient and kind. They
  contain the fingerprints that a video connection is checked against, so nobody without the code can put
  themselves in between.
- **Only in the home network:** the app hands out and accepts only addresses of private networks and the
  `.local` names of browsers. Without any other address, a connection to the outside can't come about.
- **After sleeping:** the app regularly asks the server for a sign of life. A connection that died while the
  device slept is noticed within seconds and made anew.

## Limits, to be said openly

- The app comes from the server. Whoever takes over the server could deliver a changed app that gives the code
  away. No web app can prevent that.
- The server sees the internet address of each family and when it is connected. It stores and logs neither.
- Messages can be held back or repeated by the server. That can interrupt, but not listen in.
- A VPN into the home network counts as the home network.
- Finding each other needs the internet. A running picture goes on without it.

## What goes away

The PIN of the server (`YUZUKAM_PIN`, `YUZUKAM_SECRET`). Every device is paired anew once after the update.
