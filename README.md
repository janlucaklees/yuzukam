# Yuzukam

A privacy-first, self-hosted baby monitor for your local network.

<p align="center">
<img src="static/mockup/mockup.png" alt="A mockup illustration showing a laptop and a smartphone side by side. The laptop screen displays a cute baby wrapped in a blanket with a yuzu fruit for a head, labeled 'You' with the text 'Papa is watching' below. The smartphone shows the same baby image, labeled 'Yuzu-chan'. Above the laptop is the text 'Put this next to your child,' and above the phone is the text 'Keep watch on your phone,' with arrows pointing to each device.">
</p>

## About

Yuzukam is a baby monitoring web-app meant to be self hosted in your local network - no data
stored, no cloud-connection, no subscriptions. Designed for privacy-minded parents that host their
own stuff.

## Setup

To use Yuzukam in your local network, some setup is required:
Browsers block webcam and microphone access on non-secure pages.
You’ll need to either enable HTTPS in your network or use a Chromium-based browser with a security
exception.

The following steps walk you through the best option of using a official letsencrypt certificate for
your local network.

### 1. Prerequisites

- **A home server** (or any other always-on device on your LAN) to run Yuzukam on.
- **A domain you own.**
- **A DNS provider that lets you manage records programmatically** (i.e. has an API) - most do.
- **A DNS server on your local network** that you control, e.g. AdGuard Home, Pi-hole, or your
  router's built-in DNS settings.

If you're already self-hosting things at home, there's a good chance you already have all of this.

### 2. Host Yuzukam

Run Yuzukam on your home server (or any other always-on device on your LAN) using Docker Compose or
the containerization system of your choice. Setup a reverse proxy that terminates HTTPS, like
Traefik - which also can create and renew the certificate automatically. The proxy has to pass on the
`Host` header unchanged (Traefik does); otherwise Yuzukam refuses its own page as a foreign one.
A detailed guide is in the making.

Yuzukam takes two environment variables:

- `YUZUKAM_PIN` is required. It is what you enter once on every device. Choose it yourself, with at least
  6 characters; letters and symbols are fine too. Without it the container stops right after the start,
  again and again, and says why in its log (`docker compose logs yuzukam`).
- `YUZUKAM_SECRET` is optional, but you want it. It is what Yuzukam recognises a device by that has
  entered the PIN. You never enter it anywhere. Without one of at least 32 characters, every device
  asks for the PIN again after each restart.

```yaml
services:
  yuzukam:
    image: ghcr.io/janlucaklees/yuzukam:latest
    restart: unless-stopped
    environment:
      # Both from a file named .env next to this one.
      YUZUKAM_PIN: '${YUZUKAM_PIN}'
      YUZUKAM_SECRET: '${YUZUKAM_SECRET}'
```

Put your PIN into the `.env` file:

```bash
YUZUKAM_PIN='your own PIN'
```

This adds a random secret to it:

```bash
echo "YUZUKAM_SECRET='$(openssl rand -hex 32)'" >> .env
```

- Always put the PIN in quotes, wherever you set it, or it may arrive as a different one: in a YAML
  file, `0123456` without quotes is a number and becomes `42798`.
- Take a long one, such as four random words, if your Yuzukam can be reached from the internet.
- Every device asks for the PIN once and remembers that it may come in.
- To change the PIN, change the variable and start the container anew. Every device then asks for the
  new one. Do this when a device gets lost. A new secret signs every device out as well, with the PIN
  staying the same.
- After five wrong PINs, only one more try per minute is possible, for all devices together. Devices
  that are already in don't notice.

### 3. Prepare your camera device

Choose a device to place near your baby - usually an old laptop or something with a webcam and
microphone.

### 4. Start monitoring your baby

Open Yuzukam in the browser on your camera device, enter the PIN and choose “With the
baby”. Position it so the webcam faces your baby.

> ⚙️ Click the gear icon in the top right to give the device a name (e.g. “nursery” or your baby's
> name).

Then, from any other device in your home network, open the same Yuzukam address, enter
the PIN and choose “With me” to monitor the stream.

> 🖥️ Each device asks only on first launch whether it stays with the baby or with you, and neither
> films nor shows anything until you choose. The choice is saved on the device. To change it later, click the gear icon in the top right
> and change where the device stays.

### Alternatives (not recommended)

If setting up a domain and DNS provider isn't an option for you, two fallbacks exist:

- **Chrome insecure-origin override**: in a Chromium-based browser (Chrome, Brave, Edge), visit
  [chrome://flags/#unsafely-treat-insecure-origin-as-secure](chrome://flags/#unsafely-treat-insecure-origin-as-secure)
  and add your host device's address as `http://<host>:<port>`. Desktop Chromium only - no mobile,
  no Safari/Firefox.
- **Self-signed / local CA certificate**: skips the domain/DNS requirement, but reliably installing
  a custom CA across every OS and browser today is enough of a hassle (some browsers keep their own
  certificate store instead of trusting the OS's) that it isn't recommended.

## Features

- Supports watching multiple babies from multiple devices simultaneously
- Lets you name devices for clarity (e.g. "nursery", "living room", or your child's name)
- Speaks English, German and Japanese: the language of your browser, or the one you choose in the
  settings
- Runs in any modern browser, on Linux, Windows and probably Mac!
- Gives new life to old devices

## Privacy

- ❌ No internet streaming (local network only)
- ❌ No recording or cloud storage
- ❌ No phoning home, no analytics, no tracking
- ❌ No account needed, no subscriptions
- 🔒 Only devices that know your PIN get in

## Development

`make start` runs Yuzukam on <http://localhost:5173>. It takes the PIN from your shell or from a file
named `.env`, which git ignores. Without a PIN the server does not start and says so in the output:

```bash
echo "YUZUKAM_PIN='choose-one'" >> .env
echo "YUZUKAM_SECRET='$(openssl rand -hex 32)'" >> .env
```

### Texts and languages

The texts are in `messages/`, one file per language, and
[Paraglide](https://paraglidejs.com) turns them into typed functions with each start and build. Where a
text has several lines, the app shows one of them at random. A build fails when a language lacks a text,
or when the Japanese font lacks a character. For the latter, run `scripts/build-japanese-font.sh`.

To add a language, add its file, name it in `project.inlang/settings.json`, and add it to the choice in
`src/components/Settings.svelte`.

## Tests

The end-to-end tests run in Chromium, a few in Firefox, against the production image built from your checkout. You need
[mise](https://mise.jdx.dev) and Docker; everything else is in containers.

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

**Yuzukam** is a self-hosted, local-only baby monitor built for privacy-conscious parents and DIY
home server setups. It runs entirely offline and is ideal for repurposing old devices as secure,
cloud-free baby cams.
