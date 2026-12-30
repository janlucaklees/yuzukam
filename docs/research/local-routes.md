# How a page can tell that a connection stays in the local network

Researched on 2026-12-26 for the rule that picture and sound never leave the home network.

**Since 2026-12-30 the app no longer checks the route.** It still names and accepts only local addresses, but relies on
the encryption between the devices, not on the network they are in. The check refused connections at home, above all
where devices have a public and a private IPv6 address: 42 of 62 there. What it could have become instead, with
measurements: [home-route-check](home-route-check/README.md).

## The question

The app used to filter the addresses the devices name to each other, and to rely on that: without another
address there is no way out. Is that enough? And if not, what can a page know about the route in use?

## What the filter can't see

A device also accepts a connection check from an address nobody has named. The browser then adds that address by
itself, as a candidate of the type `prflx` ([RFC 8445, 7.3.1.3](https://www.rfc-editor.org/rfc/rfc8445#section-7.3.1.3)).
So filtering what is _named_ does not limit what is _used_. Only the route itself shows it.

## What the browser says about the route

`getStats()` names the pair in use: `selectedCandidatePairId` in the entry `transport`
([webrtc-stats](https://www.w3.org/TR/webrtc-stats/#dom-rtctransportstats-selectedcandidatepairid)); Firefox also marks
the pair itself with `selected`. Each side of the pair has a type and, where the browser gives it out, an address.

| What it says            | What it means                                                                                                                                                                                                                                         |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| own candidate `host`    | The device sends from an address of its own, and the other side sees that same address. When something in between translates it, the own candidate becomes `prflx` ([RFC 8445, 7.2.5.3.1](https://www.rfc-editor.org/rfc/rfc8445#section-7.2.5.3.1)). |
| other candidate `host`  | It was named by the other device, so it has passed the filter.                                                                                                                                                                                        |
| other candidate `prflx` | Nobody has named it, or not yet. The browser withholds its address on purpose ([webrtc-stats](https://www.w3.org/TR/webrtc-stats/#dom-rtcicecandidatestats-address)). It proves nothing in either direction.                                          |

A named `.local` address passes too: it can be looked up only by asking the local network
([mDNS draft](https://datatracker.ietf.org/doc/html/draft-ietf-mmusic-mdns-ice-candidates-03)).

## `prflx` is also normal at home

It appears whenever the check arrives before the name of the other device was looked up, which the
[mDNS draft, 3.3.1](https://datatracker.ietf.org/doc/html/draft-ietf-mmusic-mdns-ice-candidates-03#section-3.3.1)
describes. Measured in the test network, two runs each:

| Camera   | Monitor                                  | Camera sees the monitor as         | Monitor sees the camera as |
| -------- | ---------------------------------------- | ---------------------------------- | -------------------------- |
| Chromium | Chromium, with permission for the camera | `host`                             | `host`                     |
| Firefox  | Firefox                                  | `prflx`, for seconds or for good   | `host`                     |
| Firefox  | Chromium, without permission             | `prflx`, for good, without address | `host`                     |

Demanding a proof from _both_ devices would therefore break connections at home. But at least one side could always
tell.

## What the app did with it until then

- The route is proven when the own candidate is `host`, and the other one is `host` with a private or a `.local`
  address, or with none given out.
- The proof of one device is enough. It is about the same route, and it reaches the other device over the encrypted
  connection to a member of the family.
- It does not count for a device whose own report speaks against it: without a proof of its own, it sees a public
  address at one end, or a candidate of the type `srflx` or `relay`. `prflx` or a withheld address is no such sign.
- A public address of its own is no such sign either when the device has the proof itself. Measured with IPv6: a
  camera in Chromium reaches the `.local` name of a monitor without permission from its public address, at home.
- Until then neither side sends picture, sound or names. Without a proof within five seconds the connection ends.
- The app asks again every second, because a route can change while it is in use.

## What this can't tell

- A device that can't tell by itself believes the other one. A changed app on a device of the family could confirm
  falsely.
- A private address says "not over the open internet", not "at home". The network of a hotel, and the one some
  providers put many customers in, look the same.
- A VPN looks like a local network.
- When the route changes, up to a second passes before the app notices.
- Not measured: Safari. It is supposed to give out the same entries.
