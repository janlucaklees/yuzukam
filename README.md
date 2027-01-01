# Yuzukam

A privacy-first baby monitor that runs in the browser. Nothing to install, nothing to host, no account.

<p align="center">
<img src="scripts/mockup/mockup.png" alt="A mockup illustration showing a laptop and a smartphone side by side. The laptop screen displays a cute baby wrapped in a blanket with a yuzu fruit for a head, labeled 'You' with the text 'Papa is watching' below. The smartphone shows the same baby image, labeled 'Yuzu-chan'. Above the laptop is the text 'Put this next to your child,' and above the phone is the text 'Keep watch on your phone,' with arrows pointing to each device.">
</p>

## About

Yuzukam turns devices you already have into a baby monitor. An old laptop next to the bed films, your phone
shows the picture. You open the same web page on both and pair them once.

One server delivers the app for everybody and introduces your devices to each other. Picture and sound go
directly from device to device, encrypted, and never over the server.

## Getting started

You need two devices in the same network, each with a current browser, and an internet connection.

1. **Open Yuzukam on the first device** and choose “I’m the first”. It shows a QR code and a pairing code.
2. **Scan the QR code with the second device**, or open Yuzukam there, choose “There are others” and type the
   code. Both devices then show the same number: compare it, and let the new device in on the first one.
3. **Choose where each device stays:** “With the baby” films, “With me” shows the picture.

> ⚙️ Click the gear icon in the top right to give the device a name (e.g. “nursery” or your baby's name) or to
> change where it stays.

You do this once. From then on it is enough to open the page, or to unfold the laptop on which it is still open:
the devices find each other again by themselves.

- **More devices:** press “Add a device” in the settings of any paired device.
- **Removing a device:** press “Leave the family” in its settings. If a device got lost, leave the family on all
  the others and pair them anew. The lost one then no longer finds them.

## How it stays private

**Picture and sound go straight from one device to the other,** over WebRTC, encrypted, and never over the server. Only
devices of your family can take part, in whatever network they are. The devices tell each other only addresses of local
networks, so they normally find each other only within the same one. Yuzukam doesn't check which way the connection then
takes: what keeps it private is the encryption. ([Why](docs/research/local-routes.md))

**The server only introduces your devices to each other.** It delivers the web page and passes on the few messages
with which two devices find each other. Everything else, such as the name and the battery level of a device, goes
directly between the devices. When two devices want to connect, it compares their internet addresses and tells both
whether they are probably in the same network, but not the addresses. With that the app can say what may help when no
connection comes about.

**Not even the server can listen in or put itself in between.** Your devices share a secret that the server never
gets. With it they encrypt every message they send over the server, and recognise whether a message really comes
from the family, and whether it is new. The keys that protect picture and sound are checked that way too. So nobody
without the secret can pass themselves off as one of your devices.

**The pairing code is only for pairing.** It works for one device and for ten minutes at most, and the secret is handed
over only after you have let the new device in. Both devices show a number that follows from the keys they have just
exchanged. If it is the same, nobody is in between. The code has
far too many possibilities to try them all, even for the server. With it the new device receives the secret, encrypted. In the QR code it is in the part of the address that browsers don't send to
the server. The secret itself is random, is never shown, and is stored encrypted, with a key that the browser does
not give out.

**Nothing is kept on the server.** No recordings, no accounts, no analytics, no tracking. The server stores nothing
and writes no log of who connects. So that nobody can overload it, it counts in memory how much each internet address
uses it, and forgets the address at most two minutes after the last device there has disconnected. Only an
error message can contain an internet address.

**Your device remembers only what it needs.** That is its family, a random key from which its id follows, and what you set, such as its name, the
camera and the language, and whether camera, microphone and sound are switched on. It makes up the key when it first connects in a family. "Leave the family" deletes all of
that. A copy of the app stays, so that it starts without internet; it contains nothing about you.

The privacy notice is in the app, linked from the first page and from the settings.

### What this can't do

- The app comes from the server, as with every web page. Whoever took over the server could deliver a changed app.
  You can read the code here, but not check that the server delivers exactly this one.
- The server does see your internet address, how many of your devices are connected, and when. Each device and each
  family has a random id that stays the same, by which the server can recognise them. It also sees which device sends
  a message to which, of what kind and how large, and can tell from that which device films. It can't read the content.
- Someone who can use one of your paired devices can watch, and can add more devices.
- A browser that deletes the data of the page forgets the pairing. Safari may do so when you haven't opened Yuzukam
  for a week; adding it to the home screen should prevent that. Then pair the device again.
- Without internet your devices can't find each other. A picture that is already running goes on.
- Yuzukam doesn't make sure that the connection stays in your home. In a hotel, or where a provider puts several
  customers into one network, the picture can travel through that network, encrypted. The same goes for a VPN.
- Some networks keep devices apart from each other, mostly guest networks. No picture gets through there. It can also
  fail where something between the devices translates addresses, such as a second router. After 15 seconds the app says
  so, but it can only guess the reason.
- When you pair a device, someone who has seen the code can answer it first and take it into a family of their own,
  and then watch through it. The devices you already have stay safe. So compare the numbers: if the first device
  shows none, or another one, leave the family on the new device and start over.
- The clocks of your devices may differ by five minutes at most. Otherwise they ignore each other.
- The server could deliver a message again within these five minutes to a page that was just reloaded. That can disturb a
  connection, but not listen in.

## Features

- Supports watching multiple babies from multiple devices simultaneously
- Lets you name devices for clarity (e.g. "nursery", "living room", or your child's name)
- Reconnects by itself after a device slept, lost its network or was restarted
- Speaks English, German and Japanese: the language of your browser, or the one you choose in the
  settings
- Runs in any modern browser, on Linux, Windows and probably Mac!
- Gives new life to old devices

## Development

You need [mise](https://mise.jdx.dev), Docker, [Nix](https://nixos.org), lefthook, reuse, and
[Traefik](https://traefik.io) on port 80 with the Docker network `traefik_network`.

```bash
mise trust && mise run init && mise run start
```

It prints the address, which has the name of the branch in it, so several checkouts can run at the same time.
`mise tasks` lists everything else.

Browsers give out camera and microphone only on `localhost` or over HTTPS. To try your checkout on other devices
in your network, such as your phone, start it with a certificate of its own:

```bash
mise run try
```

It prints the address to open. Each browser warns about the certificate once, because nobody but your computer
vouches for it; continue anyway. Only the copy for offline use is missing this way. `mise run try:stop` ends it.

### Running the server

The app consists of two servers from the same image, behind one address. The frontend delivers the pages and answers on
port 3000. The backend introduces the devices to each other and answers on port 3001; it runs with the command
`run server.js`. In front of them, a reverse proxy sends everything under `/api/` to the backend and the rest to the
frontend. This `compose.yml` brings one along, Caddy, which also gets the certificate:

```yaml
services:
  backend:
    image: ghcr.io/janlucaklees/yuzukam
    command: ['run', 'server.js']
    restart: unless-stopped
    mem_limit: 512m
    environment:
      # The network below, in which only Caddy talks to the backend.
      TRUSTED_PROXIES: '172.30.0.0/24'
      MAX_CONNECTIONS: '1000'

  frontend:
    image: ghcr.io/janlucaklees/yuzukam
    restart: unless-stopped
    mem_limit: 256m

  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports: ['80:80', '443:443']
    configs:
      - source: caddyfile
        target: /etc/caddy/Caddyfile
    volumes: ['caddy:/data']

networks:
  default:
    ipam:
      config:
        - subnet: 172.30.0.0/24

configs:
  caddyfile:
    content: |
      yuzukam.example.org {
        reverse_proxy /api/* backend:3001
        reverse_proxy frontend:3000
      }

volumes:
  caddy:
```

If you have a reverse proxy already, leave out `caddy` and give yours the rule for `/api/`. Up to version 1 there was only
one server: a setup from then shows the app after an update, but the app can't reach its server until the backend is
added.

Neither of the two keeps any data. The frontend needs no settings. Without `TRUSTED_PROXIES` and `MAX_CONNECTIONS` the
backend does not start, and says which one is missing. On the internet, these are needed:

- **`Host` passed on:** a reverse proxy has to leave the `Host` header unchanged. Otherwise the server refuses its own
  page as a foreign one.
- **`TRUSTED_PROXIES`:** the addresses or networks the reverse proxy connects from, separated by commas
  (`10.89.0.0/24,fd00::/64`). Only from these is the header `X-Forwarded-For` believed. The proxy has to add the
  address of the client to it. When the proxy is not among them, all its users count as one address and together reach
  its limits; the server then writes one line about it into its log. Name nothing else here: whoever connects from
  such an address can pretend to be anybody. Without a proxy, set it to `none`.
- **A memory limit** for each container, such as 512 MB for the backend, and **a restart** when it ends. The backend ends connections that
  don't read what they get, but what the system itself holds for them is not counted. This limit is what stops that.
- **A health check** that restarts it: `wget -q -T 2 -O /dev/null http://127.0.0.1:3001/api/status` inside the container of
  the backend, and the same with `http://127.0.0.1:3000/` for the frontend.
  The image brings it along, but Podman ignores that for images in the OCI format, so it has to be set there again.
- **`MAX_CONNECTIONS`:** how many devices can be connected at once, such as 1000. Up to 256 kB can wait in memory for
  each.

Limits for each internet address, where IPv6 addresses count together by their first 64 bits: 40 devices at once; 60
new connections, then one per second; 4 MB of messages, then 64 kB per second. Every message counts, with at least 512
bytes, and one to several devices counts once for each of them. The app waits longer after each failed attempt, up to 30
seconds. Somebody with very many addresses can still use up all connections.

The image is `ghcr.io/janlucaklees/yuzukam`. `latest` always is the newest one, also between two releases. To
decide yourself when a new version runs, name the version of a [release](https://github.com/janlucaklees/yuzukam/releases),
such as `ghcr.io/janlucaklees/yuzukam:1.0.0`. To be sure that nobody can exchange it, name its hash, in Docker as in
Podman: `ghcr.io/janlucaklees/yuzukam@sha256:…`. This command shows it:

```bash
docker buildx imagetools inspect ghcr.io/janlucaklees/yuzukam:1.0.0
```

### Texts and languages

The texts are in `messages/`, one file per language, and
[Paraglide](https://paraglidejs.com) turns them into typed functions with each start and build. Where a
text has several lines, the app shows one of them at random. A build fails when a language lacks a text,
or when the Japanese font lacks a character. For the latter, run `mise run font:japanese`.

To add a language, add its file, name it in `project.inlang/settings.json`, and add it to the choice in
`src/components/Settings.tsx`.

## Tests

The end-to-end tests run in Chromium, a few in Firefox, against the production image built from your checkout.

```bash
mise run test:smoke       # the most important cases; also on every commit
mise run test:regression  # everything
mise run test:regression specs/browser/watching.spec.ts  # one file
```

Each run gets containers of its own, so several can go at the same time. They are removed when the run
passes. When it fails they stay, and the run prints how to remove them. What is tested is described in
[docs/testcases.md](./docs/testcases.md).

---

## Donations

The most valuable contribution to this project is your time and ideas. A project
becomes meaningful through people participating in it.

If you would like to support the project financially, you can do so through the following options:

- [PayPal](https://www.paypal.com/donate/?hosted_button_id=9ZYAV83CAZ5A4)

Thank you for using, sharing, contributing and/or supporting the project in whatever way makes sense
to you.

---

## License

The source code for this project is free for noncommercial use under the
[PolyForm Noncommercial License 1.0.0](./LICENSES/PolyForm-Noncommercial-1.0.0.txt). For commercial
use, a separate license is available on request: <email@janlucaklees.de>. Versions published before
23 December 2026, v0.3.0 included, stay available under the Mozilla Public License 2.0.

For details on third-party licensing, Docker image usage, bundled libraries, and UI asset rights,
please refer to the [NOTICE.md](./NOTICE.md) file.

---

**Yuzukam** is a baby monitor for privacy-conscious parents. It gives old devices a second life, and what they see
stays in the family.
