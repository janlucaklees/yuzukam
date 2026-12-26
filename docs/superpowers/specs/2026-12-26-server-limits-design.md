# Limits of the server

Asked for by JLK on 2026-12-26, after the security audit: the server took any number of connections and
messages from anybody, and kept every message for a device that did not take it. 19 such devices and 19 MB of
messages ended a server with 512 MB of memory (finding F2), and 3000 connections from one address were all
accepted, each with a fresh allowance of messages (finding F4).

## What it is for

- Nobody can make the server itself keep more than a stated amount of memory, with or without belonging to a
  family: 460 MiB (482 MB) for messages, see "The memory".
- With the settings for the container that the README lists, the same holds for the container as a whole:
  about 650 MB of its 1 GB, as far as was measured. Without them the operating system keeps more than the server can bound; how much,
  and what an address can do with that, is under "Without the settings".
- Nobody can use the server as a free line for other data worth the effort.
- A family never notices any of it: not with 20 devices, not when all of them come back at once after the
  server was restarted, and not when several families share one internet address.

What it is not for: keeping the server reachable against somebody who wants it gone. Eight addresses can hold
every connection. No limit here lets fewer addresses, or anything cheaper than holding connections, keep
everybody out. See "Not done".

## What the app really sends

Measured in the tests, with the messages as they go over the line (sealed):

| Message                         | Chromium            | Firefox             |
| ------------------------------- | ------------------- | ------------------- |
| description (offer or answer)   | 7.4 to 8.3 kB       | 4.4 to 5.0 kB       |
| address of a device (candidate) | 0.43 kB, 1 per pair | 0.38 kB, 3 to 5     |
| introduction, presence          | 0.2 kB              | 0.2 kB              |
| sign of life                    | 18 bytes, every 5 s | 18 bytes, every 5 s |

Two devices that find each other exchange about 8 messages and 17 kB. A device that joins 19 others sends
fewer than 100 messages and receives about 210 kB at once. In the largest family, 10 cameras and 10 monitors
that all connect at the same moment have the server send about 1,600 messages and 2 MB together. A device
holds one connection, and two for a moment while it connects anew.

## The limits

| Limit                                      | Value                          | Why this much                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------ | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Size of a message                          | 32 KiB (was 64)                | Four times the largest one measured. A browser that describes more than today still fits; a larger one ends the connection.                                                                                                                                                                                                                                                                     |
| Messages of one connection                 | 500 at once, then 20 a second  | As before. Five times what a device sends that joins 19 others.                                                                                                                                                                                                                                                                                                                                 |
| Bytes one address may have the server send | 8 MiB at once, 32 KiB a second | More than three times what the largest family needs when all connect at once; all of it is back after 256 seconds. Counted as it leaves: a message that is passed on counts with the bytes it then has, the name of its sender included, once for everybody it goes to, and 256 bytes more each time, so that tiny ones are not free. An answer of the server counts as the message it answers. |
| A connection from which nothing comes      | ended after 120 seconds        | What Bun does by itself when nothing goes either way, now said in the code so that it stays; and the server ends it when something is to be sent to a device not heard for that long. The app gives a sign of life every 5 seconds, so 24 of them have to be missing.                                                                                                                           |
| Connections in all                         | 400                            | Follows from the memory, see below. A hundred families of four at the same time.                                                                                                                                                                                                                                                                                                                |
| Connections of one address                 | 50                             | Two full families and their moment of connecting anew, or twelve families of four, behind one address, as with a mobile provider or an office.                                                                                                                                                                                                                                                  |
| New connections of one address             | 200 at once, 2 a second        | Each of 50 devices connects twice when a new version arrives: once to learn of it, once after loading it. Twice that, for devices that come and go. All are back after 100 seconds.                                                                                                                                                                                                             |
| Devices in a room                          | 20                             | As before.                                                                                                                                                                                                                                                                                                                                                                                      |
| What waits for a device that doesn't read  | 512 KiB                        | Two and a half times the 210 kB that honestly come at once, for a phone on a bad line. The connection of a device with more waiting is ended, and the app connects again.                                                                                                                                                                                                                       |
| Addresses remembered                       | 10,000                         | 25 times the connections there can be. About 600 bytes each, so 6 MB. When full, addresses with nothing against them are forgotten at once, at most once a second; further ones are refused until then.                                                                                                                                                                                         |

A request that does not become a connection costs its address nothing. One that does not ask for a WebSocket
leaves no entry in the list of addresses either; one that asks but lacks what a WebSocket needs leaves an
entry with nothing against it, which is forgotten with the next look, 30 seconds at most, or at once when
the list is full.

The limit on bytes per address is what makes the server useless as a line for other data: after the first
8 MiB an address gets 32 KiB a second passed on, whatever number of connections it opens. What it sends
and the server does not pass on (padding, unknown fields) is bounded only by the messages of one connection;
nothing of it is kept or sent to anybody. Rooms need
no limit of their own: an address has at most as many as it has connections.

Plain requests for the page and its files are not limited. They cost the server little, and the proxy in front
of it is the better place for that.

**How much the two caps are worth.** 50 per address and 400 in all means eight addresses can hold every
connection, and with IPv6 that is eight of the 256 networks a single home line often has. A cap per address
does not stop anybody who has several addresses; it only keeps one household, one office or one mistake from
taking everything. More connections in all would not change that, only cost more memory. Keeping such a
visitor out takes something in front of the server that can see and block where connections come from.

## The memory

Everything is measured with Bun 1.3.14 in the image, on Linux 7.3, with a client that really reads nothing.

- **In the server, for open connections.** For a connection the server keeps at most what waits for its
  device and one message more; then it ends the connection. The memory this takes is about twice the bytes
  that wait, because the buffer grows in steps. Measured with 20 to 160 connections that read nothing: 0.5 MiB
  for each with 236 KiB waiting, 0.64 to 0.86 MiB with 440 KiB. At the limit of 512 KiB that makes about
  1.15 MiB, which is worked out from those and not measured. 400 × 1.15 MiB = 460 MiB, which is 482 MB, and that only if every
  connection there is belongs to someone who does not read. One address alone gets to 58 MiB.
- **In the operating system, for open connections.** Before anything waits in the server, the system takes a
  part into its own buffer for the connection. How much is the system's setting (`net.ipv4.tcp_wmem`), by
  default up to 4 MiB for one connection, and it occupies about 2.2 times its bytes. With the setting at
  128 KiB it is at most 0.29 MB, so 400 × 0.29 = 115 MB.
- **In the operating system, for connections that have ended.** See "What stays behind". With the setting
  for it, nothing was left in the runs with both settings.
- **The rest:** the server itself, 25 to 40 MB when busy, and the list of addresses, 6 MB.

Together at most about 650 MB with the settings (482 + 115 + 40 + 6). The container gets 1 GB. Whoever raises `MAX_CONNECTIONS`
has to raise the memory with it: 1.5 MB for each.

Considered: keeping the 512 MB and halving the connections instead. Dropped, because a memory limit costs
nothing while it is not reached, and honest use stays below 100 MB.

## What stays behind

When the server ends a connection, or the device only half closes it, what the system had taken for that
device and not yet delivered stays with the system for as long as the device holds its end and the system
does not give up. The server cannot throw it away: Bun's own closing at the limit, `close()` and
`terminate()` all leave it (tried; none of them resets the connection, and Bun offers nothing that does).

Measured with the defaults of the system: 0.64 MB for each connection that was filled until the server ended
it, 0.08 MB for one that was sent 600 kB and then half closed. All of it was gone 340 to 390 seconds after
the last one ended, none of it earlier.

**What ends it, as far as measured: `net.ipv4.tcp_orphan_retries=1` together with `net.ipv4.tcp_wmem` at
128 KiB.** A container can set both for itself. With clients that hold their ends and read nothing:

| Settings for the container                   | What stayed behind                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| none                                         | all of it, for 340 to 390 seconds                                                                      |
| `tcp_wmem` at 128 KiB alone                  | 130 to 158 kB for every connection (18 of 18), as long                                                 |
| `tcp_orphan_retries=1` alone                 | nothing in four runs of 4 to 10; 0.8 to 1.35 MB each for 5 and 11 of 18 in two others, for 340 seconds |
| both                                         | nothing: 0 of 54 in three runs of 18, and 0 of 18 in one more                                          |
| `tcp_orphan_retries=2`, `3`, `4` alone       | all of it, for more than the 45 seconds watched                                                        |
| `tcp_rto_max_ms=10000` alone (Linux 6.15 on) | gone after 10 to 21 seconds, one run of 10                                                             |

What this is worth, and what not:

- **Only the pair is shown to work, and why it works is not understood.** The kernel's documentation speaks
  of `tcp_orphan_retries` only for data that was sent and not acknowledged. What stays behind here is data
  that could not be sent, because the device takes none; the connections that survived the one setting alone
  were waiting in that state (FIN_WAIT1, asking the device now and then whether it takes anything again).
  Nothing in the kernel's source that was read explains why the smaller buffer makes the difference.
- It is measurement on one system (Linux 7.3), against clients that simply do not read. A client that shapes
  its own side of the connection on purpose was not tried.
- **If it fails, the worst case is the one under "Without the settings"**: what stays behind is bounded by
  what the addresses may have had sent, and when the container's memory is full, the server is started again.
- `tcp_max_orphans` and `tcp_mem`, which bound all of it for the whole machine, cannot be set for a container
  (tried: the container does not start). `tcp_retries2` can be, and was not tried: it would shorten every
  open connection's patience with a bad line.

What `tcp_orphan_retries=1` costs, by the kernel's source and not measured: it holds for every connection
the server has closed. What the server sent last, the reason for closing included, is then repeated once when
it does not arrive, and not for more than a minute and a half as by default. A device whose line stalls for a second at that moment sees its connection
end without a reason, connects again and is told then. `tcp_rto_max_ms=10000` would cost less but needs a
newer system, leaves 20 seconds, and changes how long every open connection waits for a line that is gone; it
is the second choice.

**So the server does not count what stays behind.** An earlier version did: it had every device prove with
an answer that it had read, counted the bytes not proven read against the address for ten minutes, and
refused everybody once 32 MiB were counted. That is gone, for three reasons. It let a few addresses keep
everybody out for ten minutes with a handful of short connections, which is worse than the restart it was to
prevent. It charged devices that had read everything and only not answered. And with the two settings above
nothing was left to count in any run; where they are missing or should fail, what stays behind is bounded as
described next, without the server counting it.

### Without the settings

This is the server right after the image is updated, before anybody has set anything for its container, and
wherever somebody runs the image as it is.

- The server's own memory is bounded as above: 460 MiB and the rest.
- For an open connection the system keeps what it likes up to its own limit. Measured: 0.22 MB for one that
  was sent 1 MiB, 0.64 to 1.3 MB for one that was filled until it was ended. 400 connections come to some
  90 to 520 MB.
- What stays behind lives six minutes. No limit of the server names it, but one bounds it: every byte that
  stays behind is a byte the server sent, and almost every byte it sends is counted against the address that
  had it sent. So in six and a half minutes one address can leave behind at most its 8 MiB and 390 × 32 KiB
  more, 20 MiB, which would occupy 44 MB. Measured, one address that spent its 8 MiB on connections that read
  nothing left 2.0 MB behind (0.28 MB with the buffer at 128 KiB), because most of what it has sent is
  dropped by the server or taken by the device. Not counted against anybody are the few hundred bytes the
  server itself says when a device comes or goes: at most 4 kB for each new connection in a full room, which
  the limit on new connections keeps to 8 kB a second per address.
- **With N addresses:** at most N × 44 MB, measured about N × 2 MB at once. 1 GB of what stays behind takes
  25 addresses by the bound and some hundreds by what was measured, kept up for six minutes.
- **25 is not the fewest that reach the memory limit.** The eight addresses that can hold all 400 connections
  can also fill them, open and unread, at their steady 32 KiB a second each: 256 KiB a second together, so
  1 GB in about an hour, as far as the system keeps that much for open connections (up to 4 MiB each by its
  default). Where the container has a memory limit that ends in a restart, which does no more harm than
  holding the connections already does; with the buffer at 128 KiB it does not happen.
- **What happens when the memory is full** (measured with a container of 64 MB and 150 to 300 such
  connections): with swap, the container is not ended; the system moves the server out to swap, where it
  still answered the health check with 60 MB left behind. Without swap, the system ended the server for its
  memory after 35 to 53 seconds, with 33 MB left behind and the rest taken by the server while it passed the
  data on. A container that starts again starts with nothing left behind (that it does was not measured
  here). Hence "no swap beyond it" in the README.

So the worst that many addresses can do to the server's memory is to have its container restarted, where it
has a memory limit, or to take as much of the machine's memory as the bound above says, where it has none.
The devices find a restarted server within seconds, and pictures that are running go on, since they do not
pass the server.

### Behind a reverse proxy

Measured once with Traefik 3.7.9 with its defaults between the client and the server, each in a container
of its own, four connections that read nothing:

- The server still ends each of them, after 4.5 to 6 MB instead of 2 MB, because the proxy takes a part
  first.
- After that the server's system keeps 1.3 MB for each, unchanged for the 45 seconds watched; with
  `tcp_orphan_retries=1` alone, nothing in the two runs made, which the table above shows is not to be
  relied on without the smaller buffer.
- **The proxy keeps 2 to 4 MB for each in the memory of its own machine, and for as long as the device holds
  its end**: eight minutes when the measurement stopped, with no sign of an end. Presumably the proxy does
  not notice that the server has ended the connection, because it is waiting to hand on data to a device that
  takes none.
  No setting of the server or its container reaches this. What bounds it from here is again only what an
  address may have sent: 8 MiB, then 32 KiB a second, without an end to how long it stays.
- Whether the proxy can bound it itself was tried, not solved. Traefik's `inFlightReq` at 3 did count the
  ended connections: the fourth was refused while three were still held. But in the one attempt to have it
  count per address, a second address was refused as well. A limit there that counts everybody together would
  be a way to keep all families out with three connections, so it must not be set before it is shown to
  count per address. That belongs to the deployment, not to this repository.

Not measured: the deployment as it is, where the proxy runs on the machine itself and reaches the container
through a forwarded port.

## Whose address

The limits per address count the other end of the connection, which nobody can make up. Behind a reverse proxy
that is the proxy for everybody, so the server can be told whom to believe: `TRUSTED_PROXIES`, a list of
addresses and ranges. From those, and only from those, it takes the address out of `X-Forwarded-For`: the last
entry that is not a trusted proxy itself. Everything before that entry is what the sender claims.

- **Without the setting, or with a wrong one, behind a proxy, the limits per address protect nothing and
  harm everybody.** Every device then counts as the proxy and shares the limits of one address: 50
  connections for all families together, one allowance of new connections, one allowance of bytes. A single
  visitor can use those up. Then nobody else gets in, and every device that is connected is closed with its
  next sign of life, within five seconds.
- With too wide a setting, anybody who reaches the server directly can make up an address for every
  connection, and the limits per address are worth nothing. The limits in all still hold.
- The server says so in its log when a request names a forwarded address but comes from somewhere the
  setting does not list, whether the setting is empty or not. It names the sender of that request only when
  that is an address within a network of one's own (10.x, 172.16 to 172.31.x, 192.168.x, 127.x, 169.254.x,
  `::1`, `fc00::/7`, `fe80::/10`). That is the proxy or the forwarding in front of the server, and then
  exactly the value the setting needs; or a device of that same network that reaches the server without the
  proxy, which the operator has to tell apart. Each such sender is named once, eight of them at most. A sender
  with an address on the internet is not named: without a proxy it would be a visitor, and the server writes
  down no visitor. All of those together are mentioned once, apart from the named ones, so that a visitor
  cannot use up the one mention the proxy needs. An operator whose proxy has a public address knows it.
- An entry of `X-Forwarded-For` may carry a port, as some proxies write it: `192.0.2.7:1234`,
  `[2001:db8::1]:443`. An entry that still cannot be read as an address (empty, `unknown`, an address with a
  zone such as `fe80::1%eth0`) ends the search: the request counts for whoever passed it on last, in the worst
  case the proxy itself, where it shares the limits of one address with every other such request.
- IPv6 addresses count by their first 64 bits, since a household has that many addresses and more. An IPv4
  address written as an IPv6 one counts as the IPv4 address.

Considered and dropped: a setting that has to be there, or the server does not start. The image updates itself
where it runs today, so it would have stopped the server until somebody set it.

## What the server remembers

Per address: how many connections it has, and how much of its two allowances is used. In memory only, never
in a log or an error message, and forgotten once the address has no connection and both allowances are full
again: at most 256 seconds after its last connection ended or it last had anything sent, checked every
30 seconds, so within five minutes.

A device that vanishes without closing stays counted as connected until the server ends its connection for
silence. Bun does that 120 seconds after anything last went over the connection, in either direction,
unless the browser still answers Bun's own pings, in which case the device has not vanished
(tried: a silent connection alone was ended after 120 seconds, one that another device wrote to every ten
seconds was still there after 250). So the server also ends a connection the moment something is to be sent
to a device not heard for 120 seconds. At the latest that is 240 seconds after the device was last heard:
written to just before the 120 are over, and never again. The allowances fill up meanwhile, so the address
is still forgotten within 256 + 30 seconds of when its device was last heard.

## What a refused device does

- **The server takes no more connections, or none from this address:** answered with 429 before the
  connection comes about. A page cannot see that answer, only that the connection failed.
- **The address has had too much sent:** its connection is closed with code 4429, as a single connection that
  floods always was.
- **The family has 20 devices:** the connection comes about and is closed at once with code 4420. That used to
  be a 429 as well; with a code the app can tell it from a full server.

The app used to ask again every three seconds for ever. Now it waits 3, 6, 12 and 24 seconds after the first
four attempts in a row that fail, and 30 seconds after every further one, each up to 30 % longer by chance so
that devices which lost the server together do not come back in the same instant. A connection that lasted ten
seconds makes the next attempt a first one again; after such a one it waits 3 seconds twice. So a server that
was restarted is found as fast as before.

While it waits, the app says why instead of showing an empty page: that the family is full and a device has
to leave it, which does not pass by itself; or, after the server has answered twice in a row but not taken the
connection, that the server is not letting the device in right now. Twice, so that a server which was gone
and comes back in between is not taken for a full one.

## The container

What has to be set where the container is started is listed in the README under "Running the server". In
short: the trusted proxy and nobody else able to reach the port, 1 GB of memory without swap beyond it, the
system's buffer for a connection at 128 KiB together with one attempt for what stays behind, a restart when
it ends, and a health check.

- **Health check:** the image brings one that asks `/api/status` every ten seconds with a timeout of three; a
  server that hangs does not answer (tried: a stopped server is unhealthy after 38 seconds). It applies only
  where nothing else is set: a deployment that sets its own check replaces it. `/api/status` is exempt from
  every limit, or a full server would pass for a dead one. The image asks with `wget`, because a second Bun
  for every check would take a good part of the memory.
- The tests run the server with the 1 GB and without the settings for the system, as it runs where nobody
  has set them. What the settings change was measured by hand, as written above; no test repeats it. The
  tests of the server's interface were run once with both settings and passed.

## Not done

- **Staying reachable under attack.** Eight addresses can hold all 400 connections and keep every family out
  for as long as they hold them; with IPv6 one home line has that many. Families that are connected keep
  their picture, which does not go over the server, but cannot find each other anew. The server survives it
  and is back the moment it stops. Preventing it takes a proxy or a provider in front that limits and blocks
  by where connections come from.
- No limit for all addresses together on bytes or new connections.
- Nothing in the server bounds what the operating system keeps, for open connections or ended ones. The two
  settings for the container do; without them it is what "Without the settings" says.
- What a reverse proxy keeps for devices that do not read.
