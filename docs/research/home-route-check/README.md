# Better ways to make sure that a connection stays at home

Worked out and measured on 2026-12-30 for the to-do T-003. It builds on [local-routes.md](../local-routes.md), which
explains the words used here.

**What came of it:** JLK decided on 2026-12-30 to remove the check instead of improving it. What keeps picture and sound
private is the encryption between the devices, in any network. The check protected little beyond that and refused
connections at home. The approaches below were not built.

## What the open point is worth

A device without a proof of its own believes the other one. The question is what a changed app on a device of the
family gains by lying.

- **At home: nothing.** As a monitor it gets the picture anyway, and can pass it on to anywhere. No check of the route
  can prevent that.
- **From elsewhere: watching without being at home**, if its packets reach the camera at all. The camera sends only to
  addresses of home networks, so the liar has to reach it first. That takes a port that the router forwards, a VPN, or
  IPv6 without a firewall. This is reasoned from the code and the standard, not tried with a real router.
- **IPv6 without a firewall is mostly caught already.** A camera that sees a public address of its own believes nobody
  (H-7). Tried with a device that names no address, and sends to the camera's public one:

| Camera                                            | The connection comes about | The camera sees its own address | It believes the liar |
| ------------------------------------------------- | -------------------------- | ------------------------------- | -------------------- |
| Firefox, whether it films or not                  | yes                        | yes, public                     | no                   |
| Chromium with permission, whether it films or not | yes                        | yes, public                     | no                   |
| Chromium without permission                       | yes                        | no                              | yes                  |

The last line does not matter for the picture today: a camera has the permission. The Firefox of the tests does not
hide its addresses, even with the setting for it switched on; one at a family's home may.

A monitor that believes a lying camera gives away its name and its battery level, no picture.

## Why Firefox often has no proof

Not because it withholds something for good, but because of the order. The monitor's first packet arrives before the
camera has looked up the monitor's name. The camera then keeps the other end as `prflx`. If the monitor doesn't know the
camera's addresses yet, only the camera can start, and it can do so only towards an address it was told. Then it always
has the proof.

"Later" means that the monitor is told the camera's addresses 1.5 seconds later, "never" that it is not told them. No
monitor had the permission for the camera.

**In the app itself,** with Firefox as camera, Chromium as monitor and private IPv6 addresses:

| Camera's addresses | Runs | Picture | Refused | Camera has the proof | Monitor has the proof |
| ------------------ | ---- | ------- | ------- | -------------------- | --------------------- |
| at once, as today  | 52   | 52      | 0       | 3                    | 52                    |
| later              | 14   | 14      | 0       | 14                   | 14, once it was told  |
| never              | 12   | 12      | 0       | 12                   | 0                     |

The picture was there within a second each time. With "later" each connection was watched for six more seconds, far
beyond the moment the monitor was told: no camera lost its proof.

**In a page of its own that connects as the app does,** with two containers in one network (Playwright 1.66). Addresses
reached the other side up to 0.2 seconds late, at random, as over a server. "Refused" follows the rule of the app.

| Network      | Camera → monitor    | Camera's addresses | Runs | Camera has the proof | Refused | Not connected |
| ------------ | ------------------- | ------------------ | ---- | -------------------- | ------- | ------------- |
| private IPv6 | Firefox → Chromium  | at once, as today  | 42   | 24                   | 0       | 0             |
| private IPv6 | Firefox → Chromium  | later              | 27   | 27                   | 0       | 0             |
| private IPv6 | Firefox → Chromium  | never              | 14   | 14                   | 0       | 0             |
| public IPv6  | Firefox → Chromium  | at once, as today  | 7    | 4                    | 0       | 0             |
| public IPv6  | Firefox → Chromium  | later              | 14   | 14                   | 0       | 0             |
| only IPv4    | Firefox → Firefox   | at once, as today  | 8    | 4                    | 0       | 0             |
| only IPv4    | Chromium → Chromium | later              | 10   | 10                   | 0       | 0             |
| only IPv4    | Chromium → Firefox  | later              | 7    | 7                    | 0       | 0             |
| only IPv4    | Chromium → Firefox  | never              | 8    | 8                    | 0       | 0             |

Most of the runs with "later" ended before the monitor was told. The 14 marked `watchedLonger` in `runs.jsonl` went on
for five seconds after it: no camera lost its proof. A monitor in Chromium then had one too, in 7 of 7 runs, one in
Firefox in none of 7. In the runs that are not marked, the monitors in Firefox had the permission and gave out their
real addresses.

## Homes with a public and a private IPv6 address

This is where the refusals of T-005 come from, which another session found. The monitor then sends from an address its
browser didn't know of, and neither side has a proof. Firefox as camera and Chromium as monitor, in the app, with
throwaway builds of the approaches below. Each connection was watched for four seconds or more.

| Build                | Connections | First try refused |
| -------------------- | ----------- | ----------------- |
| as it was            | 62          | 42                |
| as it was, once more | 20          | 11                |
| approach 2           | 54          | 0                 |
| approach 3           | 54          | 0                 |
| without the check    | 20          | 0                 |

With private addresses only, nothing was refused in 232 connections. A home with such addresses in which names can't be
looked up was not tried; approach 2 should then refuse as often as before.

## Homes where names can't be looked up

Some networks don't pass on the lookup of `.local` names (mDNS). Tried once per line, with these packets dropped, and a
monitor in Chromium that gives out only a name:

| Camera              | At once, as today | Later                   | Never          |
| ------------------- | ----------------- | ----------------------- | -------------- |
| Firefox or Chromium | connects          | connects, after 1.6 sec | never connects |

So the app works there today, because the camera names its real address. The README says it doesn't. In these homes
the camera has no proof of its own and depends on the monitor's word.

## The approaches

1. **Leave the check, and say what it can't do.**
2. **The camera first, then as today.** The monitor is told the camera's addresses about 1.5 seconds later. At most homes
   the camera then knows by itself. Where it doesn't, it believes the monitor as today, but only when it sees that its
   own address is a private one. In all 29 runs of this kind it saw that.
3. **The camera believes nobody.** As 2, but without a proof of its own the camera sends nothing.
4. **As 2, but the server is a second witness.** Where the camera has to believe the monitor, the server also has to say
   that both come from the same internet connection.

|                               | 1    | 2                                                       | 3                                         | 4                                                                 |
| ----------------------------- | ---- | ------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------- |
| A family notices              | none | without name lookup, 1.5 seconds longer until connected | without name lookup, no picture at all    | as 2; without name lookup, none if one device uses a VPN or relay |
| A lying device from elsewhere | open | open, since it can pretend that the lookup fails        | shut out, except over a VPN into the home | as 3, unless the server helps it                                  |
| A lying device at home        | open | open                                                    | open                                      | open                                                              |
| Refusals of T-005             | stay | end where names can be looked up                        | as 2                                      | as 2                                                              |
| Effort                        | tiny | small, in `src/lib`                                     | small, in `src/lib`                       | large: server, protocol, privacy notice                           |

Demanding a proof from _both_ devices stays ruled out: a monitor in Firefox has none even with "later".

Recommended is 2: it makes the word of the other device the exception and costs no home its picture. It is no protection
against a liar, though. Only 3 is, and it costs the homes without name lookup. Which of the two matters more is not a
technical question.

## What is not known

- Phones, Safari, real Wi-Fi and real routers. The lookup of a name may take longer there than 1.5 seconds; then 2 falls
  back to what happens today.
- How many homes can't look up names.
- Only that one pair of browsers was tried in the app itself, and "later" only by delaying what the browser tells it.

## Measuring again

The scripts, the throwaway builds and the raw results are in the commit before the one that removed the check, in this
folder: `git log -- docs/research/home-route-check/net.sh` finds it. They fit the app only as it was then.
