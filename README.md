# Yuzukam

A privacy-first baby monitor that runs in the browser. Nothing to install, nothing to host, no account.

<p align="center">
<img src="static/mockup/mockup.png" alt="A mockup illustration showing a laptop and a smartphone side by side. The laptop screen displays a cute baby wrapped in a blanket with a yuzu fruit for a head, labeled 'You' with the text 'Papa is watching' below. The smartphone shows the same baby image, labeled 'Yuzu-chan'. Above the laptop is the text 'Put this next to your child,' and above the phone is the text 'Keep watch on your phone,' with arrows pointing to each device.">
</p>

## About

Yuzukam turns devices you already have into a baby monitor. An old laptop next to the bed films, your phone
shows the picture. You open the same web page on both and pair them once.

One server delivers the app for everybody and introduces your devices to each other. Picture and sound go
directly from device to device and never leave your home network.

## Getting started

You need two devices in the same network, each with a current browser, and an internet connection.

1. **Open Yuzukam on the first device** and choose “I’m the first”. It shows a QR code and a pairing code.
2. **Scan the QR code with the second device**, or open Yuzukam there, choose “There are others” and type the
   code. Then confirm.
3. **Choose where each device stays:** “With the baby” films, “With me” shows the picture.

> ⚙️ Click the gear icon in the top right to give the device a name (e.g. “nursery” or your baby's name) or to
> change where it stays.

You do this once. From then on it is enough to open the page, or to unfold the laptop on which it is still open:
the devices find each other again by themselves.

- **More devices:** press “Add a device” in the settings of any paired device.
- **Removing a device:** press “Leave the family” in its settings. If a device got lost, leave the family on all
  the others and pair them anew. The lost one then no longer finds them.

## How it stays private

**Picture and sound stay at home.** They go straight from one device to the other over WebRTC, encrypted. Yuzukam
hands out and accepts only addresses that exist within a local network, so there is no way for them to the
internet, and none over the server. Each device then checks which way its connection really takes, again whenever
that changes, and sends or shows picture and sound only once this is a way to one of those addresses. If it can't
find that out, there is no picture, and it says so. This also means that you can't watch from elsewhere.

**The server only introduces your devices to each other.** It delivers the web page and passes on the few messages
with which two devices find each other. Everything else, such as the name and the battery level of a device, goes
directly between the devices.

**Not even the server can listen in or put itself in between.** Your devices share a secret that the server never
gets. With it they encrypt every message they send over the server, and recognise whether a message really comes
from the family. The keys that protect picture and sound are checked that way too. So nobody without the secret can
pass themselves off as one of your devices.

**The pairing code is only for pairing.** It works for one device and for ten minutes at most. It has
far too many possibilities to try them all, even for the server. With it the new device receives the secret, encrypted. In the QR code it is in the part of the address that browsers don't send to
the server. The secret itself is random, is never shown, and is stored encrypted, with a key that the browser does
not give out.

**Nothing is kept on the server.** No recordings, no accounts, no analytics, no tracking. The server stores nothing
and writes no log of who connects. Only an error message can contain an internet address. So that nobody can
overload it, the server counts per internet address how many connections it has and how much it has sent. That
is in memory only, never written down, and forgotten at most five minutes after the last device of that address
has left.

**Your device remembers only what it needs.** That is its family, a random id, and what you set, such as its name, the
camera and the language, and whether camera, microphone and sound are switched on. It makes up the id when it first connects in a family. "Leave the family" deletes all of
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
- Over a VPN into your home there is usually no picture. A device that does not film hides its address behind a
  name, and most VPNs don't pass on the question who has that name. The other device then can't check the way
  to it. The same goes for a second router in your home that makes a network of its own. Where two devices do
  find each other that way, they count as being at home.
- A browser says that a connection has changed its way only after it has done so. For that moment, until
  Yuzukam has checked the new way and stopped what does not pass, picture and sound can run over it.
- Yuzukam can tell a local network from the internet, but not your home from another local network. Two of your
  paired devices that meet in the network of a company or a hotel connect there as well.
- Some networks keep devices apart from each other, mostly guest networks. No picture gets through there. The
  same goes for a network in which devices can't find each other by name: browsers hide the address of a device
  that does not film behind such a name.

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

The server keeps no data and starts without settings. To run it for others, set the following where the
container is started. This is the whole list:

1. **The trusted proxy.** Behind a reverse proxy, set `TRUSTED_PROXIES` to the address from which the proxy's
   requests reach the server. The server limits what one internet address may do, and takes the address of a
   device from the `X-Forwarded-For` header only when the request comes from there.
   - **Until it is set, the limits per address protect nothing and harm everybody:** every device counts as
     the proxy, and all families together share what one address gets, which is 50 connections and one
     allowance each of new connections and of bytes. A single visitor can use those up; then nobody else gets
     in, and every connected device is closed within seconds.
   - To find the value, start the server without it and open the app through the proxy. The server then logs
     that a request named a forwarded address, and from which address it came, if that is one within a
     network of your own. The address of the proxy is the value. A device of that same network which reaches
     the server without the proxy, and names a forwarded address, is logged the same way: take the address
     you know to be the proxy's. Each such address is logged once. An address on the internet is never logged;
     if your proxy has one, you know it.
   - Never name more than the proxy: whoever is named can make up addresses.
   - Only the proxy may be able to reach the server's port. Where a forwarded port makes every sender look
     like one address, and the port can be reached without the proxy, naming that address lets anybody make
     up addresses.
   - Also pass on the `Host` header unchanged; otherwise the server refuses its own page as a foreign one.
2. **Memory: 1 GB, no swap beyond it, and a restart when the container ends**
   (`--memory 1g --memory-swap 1g --restart always`). With swap, a container at its limit is not ended but
   slowed down.
3. **Two settings of the operating system, for the container alone, and both of them:**
   `--sysctl "net.ipv4.tcp_wmem=4096 16384 131072" --sysctl net.ipv4.tcp_orphan_retries=1`.
   - The first has the system keep at most 128 KiB for a connection whose device does not read, instead of
     up to 4 MiB.
   - Together they have the system drop what is still on its way when the server ends such a connection. By
     default it keeps that for some six minutes, and the server cannot throw it away. Either one alone does
     not do it. That the pair does is measured on one system, not understood; if it fails on yours, the
     memory limit of 2 is what remains.
   - The price: a device whose line stalls for a second just when the server ends its connection may not
     learn why, and connects again to find out.
4. **A health check that ends a server which hangs.** The image brings one: `/api/status` every ten seconds,
   three seconds to answer. Docker only marks the container; have it restarted when it is unhealthy. Where the
   deployment sets a health command of its own, that replaces the image's: give it a timeout, as in
   `wget -q -T 3 -O /dev/null http://127.0.0.1:3000/api/status`, every ten seconds.
5. **In this order when the server updates itself from the image:** first 1 to 4, then the new image. The image
   before it runs unchanged with all of them set.

The server runs without 2 and 3 as well. What its own limits bound then, and what not, is in the document
linked below. A reverse proxy keeps data for devices that do not read too, in the memory of its own machine,
where no setting of this container reaches.

| Setting                           | Default | Meaning                                                                                          |
| --------------------------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `TRUSTED_PROXIES`                 | nobody  | addresses and ranges, separated by commas: `192.0.2.7, 10.89.0.0/24, fd00::/8`                   |
| `PORT`                            | 3000    | the port the server listens on                                                                   |
| `MAX_CONNECTIONS`                 | 400     | connections in all; each can take 1.5 MB of memory, so raise the memory limit with it            |
| `MAX_CONNECTIONS_PER_ADDRESS`     | 50      | connections of one internet address at the same time                                             |
| `MAX_NEW_CONNECTIONS_PER_ADDRESS` | 200     | connections one address may open at once; that many again come back within 100 seconds           |
| `MAX_TRAFFIC_PER_ADDRESS`         | 8388608 | bytes one address may have the server send at once; that many again come back within 256 seconds |

A setting that is wrong ends the start. These limits bound the memory of the server, and with 2 and 3 that of
its container; they do not keep it reachable against somebody who wants it gone, which eight internet
addresses are enough for. Why these numbers,
and what remains:
[docs/superpowers/specs/2026-12-26-server-limits-design.md](./docs/superpowers/specs/2026-12-26-server-limits-design.md).

### Texts and languages

The texts are in `messages/`, one file per language, and
[Paraglide](https://paraglidejs.com) turns them into typed functions with each start and build. Where a
text has several lines, the app shows one of them at random. A build fails when a language lacks a text,
or when the Japanese font lacks a character. For the latter, run `mise run font:japanese`.

To add a language, add its file, name it in `project.inlang/settings.json`, and add it to the choice in
`src/components/Settings.svelte`.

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
stays at home.
