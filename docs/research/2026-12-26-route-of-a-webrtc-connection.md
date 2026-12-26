# Which route a WebRTC connection really takes, and what a page can prove about it

Researched on 2026-12-26 for the home-network rule of Yuzukam. "Observed" means: tried in the browsers of the test
stack (Playwright 1.66: Chromium 160, Firefox 162), with two connections in one page or two browsers side by
side. Safari was not available; what is said about it comes from its source and is not tried.

## Short answer

- A page can read the route in use from `getStats()`: the `transport` entry names the selected
  `candidate-pair`, which names a local and a remote candidate with their type and, sometimes, address.
- A browser tells the address of the other end only if the page itself gave it that address. An address the
  browser found by itself during the connectivity checks ("peer-reflexive", type `prflx`) is withheld by rule.
  So such a route can never be shown to be at home, and can only be refused.
- What can be proven is therefore: "the other end of the route is an address that went through the app's own
  filter." Proof is a visible address that the filter allows, or the type `host`, which a browser gives only to
  candidates it was told.
- A page cannot tell "my home network" from "some private network". It sees addresses, not networks.

## What the browsers give

### The selected pair as an object

`RTCIceTransport.getSelectedCandidatePair()` returns the pair "on which packets are sent", and
`selectedcandidatepairchange` "MUST be fired any time the selected candidate pair changes"
([webrtc-pc, RTCIceTransport][pc-ice]). Chromium has both since 75, Safari since 16.4, Firefox only since 154
(August 2026) ([browser-compat-data][bcd-ice], [Firefox 154 for developers][fx154]).

Observed: the object is a snapshot of the moment of selection. When the browser later learns that a
peer-reflexive candidate is one it was told after all, `getStats()` shows that, the object does not, and no
event fires. In both browsers the event comes before `connectionState` turns `connected`.

### The selected pair in the statistics

`RTCTransportStats.selectedCandidatePairId` points to the `candidate-pair` entry, whose `localCandidateId` and
`remoteCandidateId` point to `local-candidate` and `remote-candidate` entries with `candidateType`, `address`
and, for a local relay candidate only, `relayProtocol` ([webrtc-stats, RTCIceCandidateStats][stats-candidate]).
Chromium has `selectedCandidatePairId` since 80, Safari since 13.1, Firefox since 153; Firefox before that
marked the pair with a field `selected` of its own, which 162 still sets ([browser-compat-data][bcd-stats]).

### Addresses are withheld on purpose

Both specifications say the same: "By default, the user agent MUST leave the address member as null in the
RTCIceCandidateStats dictionary of any remote candidate", and only once the page has given an address through
`addIceCandidate()` may the browser show it on remote candidates with that address; "this is especially
important for peer reflexive remote candidates" ([webrtc-stats][stats-candidate], and the same for
`RTCIceCandidate.address` in [webrtc-pc][pc-candidate]). libwebrtc implemented exactly that ([commit][libwebrtc]).

Observed, for the remote candidate of the selected pair:

| The other end                                    | Chromium 160: statistics | Chromium 160: pair object      | Firefox 162: statistics | Firefox 162: pair object |
| ------------------------------------------------ | ------------------------ | ------------------------------ | ----------------------- | ------------------------ |
| told with its address                            | `host`, the address      | `host`, the address            | `host`, the address     | `host`, the address      |
| told with a `.local` name                        | `host`, `""`             | `host`, the name               | `host`, the name        | `host`, the name         |
| found during the checks, never told              | `prflx`, `""`            | `prflx`, `redacted-ip.invalid` | `prflx`, `null`         | `prflx`, `null`          |
| found during the checks, its address told later  | `host`, the address      | stays `prflx`, redacted        | `prflx`, the address    | stays `prflx`, `null`    |
| found during the checks, its `.local` name later | `host`, `""`             | stays `prflx`, redacted        | stays `prflx`, `null`   | stays `prflx`, `null`    |

The own end: Chromium shows `""` in the statistics and the `.local` name in the pair object when it hides its
address, Firefox the `.local` name in both.

Safari, from its source: the statistics carry `candidateType`, and the address of every `host` and `prflx`
candidate is emptied ([LibWebRTCStatsCollector.cpp][webkit-stats]). It builds on libwebrtc, so a peer-reflexive
candidate should turn into `host` as in Chromium. Not tried.

### The last row is the normal case, not an exotic one

A monitor never asks for a camera, so its browser hides its address behind a `.local` name. The camera has
to look that name up, while the monitor already knows the camera's address and reaches it first. Observed with
messages delayed by 30 ms, as a server would: the camera then always sees the monitor as `prflx`. Chromium
resolves that into `host` shortly after, Firefox never does. A Firefox camera could then not prove any route to
a monitor.

Observed too: if the answering side (the monitor) gives the caller's addresses to its browser only once it is
connected, or after a second, the caller (the camera) reaches it first. Then the camera sees `host`, and the
monitor sees the camera as `prflx` whose real address it is told right after, which both browsers resolve. All
four pairings of the two browsers were provable on both sides that way.

Observed on the way: Chromium without the permission to film names an address, hidden or not, only if the
device has a default route. The test stack had none, so a monitor without permission told nothing and was only
ever found during the checks (case P-5). The stack now has a default route that leads nowhere, and P-5 runs
over a `.local` name.

### Can the route change?

Yes. The specification expects it (the event above), and `selectedCandidatePairChanges` counts it
([webrtc-stats][stats-candidate]). A page notices through the event, where it exists, or by reading the
statistics again. Neither comes before the change: the browser switches first and tells afterwards, so for a
moment media can run over a route that is not checked yet.

An answer can also be older than the question: libwebrtc, on which Chromium and Safari build, repeats its last
statistics report for 50 ms ([rtc_stats_collector.h][libwebrtc-cache]). `peer_connection.cc` clears that store
when candidates are added and when the connection state changes; a place that clears it when the selected pair
changes was not found. So right after a change `getStats()` may still describe the old route. Whether Firefox
does the same was not looked up.

Observed: in both browsers the transport of the data channel and of every receiver in use (two of four on the
monitor; the two transceivers that were not agreed on have none) is there when the connection is `connected`, and a listener attached to it then gets the event (cases H-17 and H-18, with an
event made by the test). A real change of the route was not brought about, so that either browser fires the
event by itself is what the documentation says, not what was seen.

### Home network or just a private network?

A page can't tell. It gets no network name, no router, no interface (webrtc-pc keeps even the reason for a
blocked address from it). What it can check is the kind of address: private and link-local ranges, and
`.local` names, which are looked up only among the devices of one network. A `10.x` address in a company or
hotel network looks the same as one at home, and so does any network joined by VPN.

## How a description and an address line can be read differently

Observed, for a description given to `setRemoteDescription`:

| Between two lines            | Chromium 160      | Firefox 162            |
| ---------------------------- | ----------------- | ---------------------- |
| `\r\n`, `\n`, `\r\r\n`       | reads two lines   | reads two lines        |
| `\r`                         | one line          | one line               |
| `\n\r`                       | refuses the whole | accepts, second unread |
| vertical tab, form feed, NUL | one line          | one line               |
| U+2028, U+0085               | one line          | refuses the whole      |

Observed, for a candidate given to `addIceCandidate` (tried by connecting over it):

| Written as                                   | Chromium 160 | Firefox 162                    |
| -------------------------------------------- | ------------ | ------------------------------ |
| `a=candidate:…`                              | accepts      | accepts                        |
| `UDP` instead of `udp`                       | accepts      | accepts                        |
| `CANDIDATE:… TYP HOST`                       | refuses      | accepts and connects           |
| two spaces between two fields                | refuses      | accepts and connects, reads on |
| tabs between fields                          | refuses      | accepts, does not connect      |
| a second candidate after a line ending       | refuses      | accepts, reads the first only  |
| `typ host typ srflx`                         | reads `host` | reads `host`                   |
| `10.300.1.1`, `192.168.1.010` as the address | accepts      | accepts                        |

So a filter must not decide how lenient a browser is. It splits at every line ending and joins again with
`\r\n`, and it accepts a candidate only in the one way of writing that both browsers produce themselves.

## What this means for Yuzukam

1. Read the route from `getStats()`, on connecting, on `selectedcandidatepairchange`, and every second, because
   a route becomes provable without any event.
2. Proof for the other end: a visible address that the filter allows (type `host` or `prflx`), or type `host`
   without an address. The second rests on two things: a browser types only told candidates as `host`, and the
   filter lets through nothing but home addresses and `.local` names. For the own end: type `host`. Its address
   says nothing about where the packets go.
3. Everything else is unknown and gets no picture: `prflx` without an address, missing entries, a part of the
   connection without a route, statistics that can't be read. An answer holds for three seconds, so that a
   browser that stops answering does not keep an old proof alive. After a change of route, only a look that
   begins a tenth of a second later can prove the new one, and it takes two such looks a tenth of a second
   apart: libwebrtc answers a look that arrives while it is still collecting for an earlier one with that
   earlier collection (`RTCStatsCollector::GetStatsReportInternal` in [rtc_stats_collector.cc][libwebrtc-gather]).
   On a connection that was never connected no earlier look exists, so there one is enough.
4. The answering side waits with the caller's addresses, see above. Where a camera can't look up the monitor's
   `.local` name at all, there is no proof and so no picture any more. That is so over a routed VPN and
   across a second router at home, which carry no name lookup.
5. Not closed: a private network that is not the home, and the moment between a change of route and its check.

[pc-ice]: https://w3c.github.io/webrtc-pc/#rtcicetransport
[pc-candidate]: https://w3c.github.io/webrtc-pc/#dom-rtcicecandidate-address
[stats-candidate]: https://w3c.github.io/webrtc-stats/#icecandidate-dict*
[bcd-ice]: https://github.com/mdn/browser-compat-data/blob/main/api/RTCIceTransport.json
[bcd-stats]: https://github.com/mdn/browser-compat-data/blob/main/api/RTCStatsReport.json
[fx154]: https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/154
[libwebrtc]: https://webrtc.googlesource.com/src/+/7627fdd68a31f4873d32e2af4c78e0f16eab3bd8
[libwebrtc-gather]: https://webrtc.googlesource.com/src/+/refs/heads/main/pc/rtc_stats_collector.cc
[libwebrtc-cache]: https://webrtc.googlesource.com/src/+/refs/heads/main/pc/rtc_stats_collector.h
[webkit-stats]: https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/mediastream/libwebrtc/LibWebRTCStatsCollector.cpp
