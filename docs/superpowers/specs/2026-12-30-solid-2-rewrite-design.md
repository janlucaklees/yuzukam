# Rewriting the app in Solid 2

Asked for by JLK on 2026-12-30 (T-009 on the to-do list): the app moves from Svelte 5 to
Solid 2, with the existing structure carried over as directly as sensible. On the same day he decided that the frontend
gets a server of its own.

This is the plan. Building starts once 1.0.0 is out, and ends in a draft pull request. What is said here about Solid 2 is
backed by three research entries, [writing Solid 2](../../research/writing-solid-2/FINDINGS.md),
[libraries](../../research/solid-2-libraries/FINDINGS.md) and
[server](../../research/solid-2-server-rendering/FINDINGS.md). "Tried out" means that it ran in a trial, whose code and
results are there. Taken stock at commit `6cdf9ed`, and brought up to date with `3e278ce`.

## Goal

- The app does the same, looks the same and has the same texts in all three languages.
- Devices that are paired stay paired. What is stored on them keeps its names and its format.
- Every promise in the `README.md` about privacy stays true, now for two servers.
- The existing tests decide whether that worked.

**In short:** about 40 components and everything in `src/lib` keep their name, place and task. Most of it is another
notation. Eight things are not 1:1, and they are where the mistakes would happen.

## How each thing is carried over

One file becomes one file, with the same name and place: `Camera.svelte` becomes `Camera.tsx`. "Same" means that
only the notation changes. Names, test ids, class names and texts stay.

### Kinds of things

| Today                                                         | In Solid 2                                                                                                | 1:1?              |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------- |
| `src/lib` (connections, encryption, pairing, battery)         | the same files; only the type `SvelteMap` in `filterPeersByType.ts` becomes `ReadonlyMap`                 | same              |
| `src/types`, `messages/`, `src/app.css`, fonts, `static/`     | the same files                                                                                            | same              |
| store (`stores/family.ts`, `server.ts`, `mediaDevices.ts`)    | signal at the top of the same file, with the same functions around it; `$family` becomes `family()`       | same              |
| `persistentStore.ts`                                          | signal whose setter also writes to `localStorage`                                                         | nearly, see 1     |
| `stores/locale.ts`                                            | signal, plus Paraglide's `overwriteGetLocale` as today                                                    | same              |
| guard (`guards/Require….svelte`)                              | component with `<Show>` or `<Switch>` around `props.children`                                             | same              |
| `$state`, `$derived`                                          | `createSignal`, `createMemo`                                                                              | same, but see 2   |
| `$effect`                                                     | `createEffect(what it follows, what it does)`                                                             | nearly, see 3     |
| `onMount` with cleanup                                        | what is created goes into the body of the component with `onCleanup`, what is started into `onSettled`    | **no**, see 4     |
| `SvelteMap` of the peers                                      | signal holding a `Map`; each change sets a new one                                                        | nearly, see 5     |
| `{#each … (peer.session)}`                                    | `<For keyed={(peer) => peer.session}>`                                                                    | same, but see 5   |
| `{#key $family}`                                              | `<Show when={family()} keyed>`                                                                            | same              |
| context (`setContext('peers')`)                               | `createContext`, one typed file `src/contexts.ts`                                                         | same              |
| snippets `info`, `notice`, `controls` of `Screen`             | props that hold elements                                                                                  | same              |
| `<video>`                                                     | component `Video.tsx`, used by `Screen` only                                                              | **no**, see 6     |
| `bind:this`, `bind:root`                                      | `ref`                                                                                                     | same              |
| `<svelte:window>`, `<svelte:document>`                        | listener with cleanup                                                                                     | same              |
| `transition:fade`, `transition:slide` (settings only)         | `Transition.tsx` and `src/lib/looks.ts` with the browser's own `element.animate()`, same times and curves | **no**, see 7     |
| `<style>` in Transmitter, Camera, BatteryIndicator, LegalPage | Tailwind classes on the element; the rules for the legal texts as a named block in `app.css`              | **no**, see 8     |
| `svelte-ionicons` (10 icons)                                  | the 10 drawings as components in `src/components/icons/`                                                  | **no**, see 8     |
| routes `/`, `/privacy`, `/imprint`                            | three entries, plain links between them, no router                                                        | see "Two servers" |
| `/mockup` (made the picture in the README)                    | leaves the app that is delivered; a page in `scripts/mockup/`                                             | **no**            |

### Where it is not 1:1, and why

**1. What is stored on the device.** The setter writes to `localStorage` itself and at once. In an effect the writing
would come a moment later, and after `reloadCount.set(1); location.reload()` it would never come: the app would reload
again and again. It skips a value that has not changed, as today. Keys and format stay, so paired devices stay
paired.

**2. Reading right after writing.** In Solid a signal keeps its old value until the running code is done. Whatever is
written and read in one go uses the form `set((old) => …)`. This concerns `restartCount`, `sessionCount`
with the map of peers, and `server`.

**3. Effects have two halves.** The first says what is followed, the second acts. Three rules follow, for every effect:

- A memo goes in front of each value that starts a timer or a connection. Svelte's `$derived` already does that for
  `isReachable`; without it, each battery level of the other device would start the wait of 15 seconds anew, and a
  lost monitor would never be given up.
- The second half returns a cleanup or nothing, so it always has braces.
- Calls into the browser in the second half catch their errors. See 9.

**4. Order.** Svelte starts the inner component first, Solid the outer one, and effects run before `onSettled`. An
object that `onMount` creates today would not be there yet when an effect first asks for it. So each component creates
its object in its body, starts it in `onSettled`, and ends it in `onCleanup`:

| Component                    | In the body                                                               | In `onSettled`                                              | First run of the effects                                       |
| ---------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------- |
| `SignalingSocketProvider`    | socket, all listeners                                                     | —                                                           | —                                                              |
| `PeerProvider`               | `PeerManager`, `BatteryMonitor`, all listeners                            | `initialize()`, then `sendIntroduction()`, then the battery | skipped for `setType`, the type is given to the constructor    |
| `Transmitter`                | channel, connection, listeners, `setToTransmit(stream)`                   | `call()`                                                    | skipped for `setDetails` and `replaceStream`; not for the wait |
| `Receiver`                   | channel, connection, listeners, `setToReceive()`                          | —                                                           | skipped for `setDetails`                                       |
| `Camera`                     | `UserMediaService`, listeners, the effect that follows the chosen devices | —                                                           | not skipped, it starts the camera                              |
| `RequireUserMediaPermission` | helper, listeners                                                         | `initialize()`, then asking                                 | —                                                              |

`sendIntroduction()` stays the first thing sent: otherwise the others start a connection and start over right after.
That a device deletes a peer inside an effect, and so removes the component the effect belongs to, works in Solid:
the connection is closed all the same. Tried out.

**5. The list of peers.** Solid recognises a list entry by the object itself unless told otherwise. Here each battery
level makes a new object, so the default would close and reopen the video each time. `<For>` therefore always gets the
key `session`. A test for it exists: the picture goes on while the details change.

**6. The video element.** Solid makes elements by copying a template. On iOS 27.0 to 27.2 such a copied `<video>` with
a live picture stays black. That is Safari's fault, and fixed in 27.3 of 14 December 2026, but not every iPhone has
that yet. Svelte happens to avoid it, so a plain translation would bring the fault in. An element made with
`document.createElement('video')` is shown. `Video.tsx` does that, in one place, with a comment that names the bug. The tests have no Safari, so **this has to be looked at on an iPhone before anything is released.**

**7. Animations.** Solid brings none. Only the settings have any: the dark background fades, the panel slides in from
the side, both 750 ms and reversible halfway. The browser can do both itself. A library for this one place isn't
worth it. The panel is removed once the animation has ended, which the tests see.

**8. Styles and icons.** Solid has no styles that belong to one component. There are four such blocks, all small. The
icons are ten drawings under the MIT licence; as files of our own they need no package, and the note in `NOTICE.md`
stays.

**9. New: one error can freeze the page.** In Solid an error that nobody catches in an effect, a cleanup, `onSettled`
or a memo stops _all_ updates until the page is reloaded, also in production. The video itself would go on, but a lost
connection would no longer be noticed. Tried out. Three things against it:

- An `<Errored>` around each `Transmitter` and `Receiver`: one broken connection does not touch the others. After a
  few seconds it builds that component anew.
- An `<Errored>` around the whole app: it reloads the page, at most once a minute. Reloading is what the app already
  does by itself in other cases, and it finds the others again.
- The tests fail on every uncaught error already. A run with the development build also fails on each of Solid's own
  warnings.

### Every effect, one by one

| Where                       | Follows                                         | Does                                         | Watch out                                                                                                                                                                                                                                         |
| --------------------------- | ----------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Transmitter`               | own details                                     | `setDetails`                                 | skip first run                                                                                                                                                                                                                                    |
| `Transmitter`               | stream                                          | `replaceStream`                              | skip first run                                                                                                                                                                                                                                    |
| `Transmitter`               | connection state, `isReachable`, `restartCount` | waits, then starts over, or deletes the peer | memo for `isReachable`; `restartCount` has to restart the wait although nothing else changes                                                                                                                                                      |
| `Receiver`                  | own details                                     | `setDetails`                                 | skip first run                                                                                                                                                                                                                                    |
| `Receiver`                  | `isReachable`, connection state                 | deletes the peer                             | memo                                                                                                                                                                                                                                              |
| `Screen`                    | element, stream, muted                          | sets `srcObject`, then plays                 | `muted` has to be set on the element _before_ `play()`, so in this effect and not as an attribute; otherwise the browser refuses                                                                                                                  |
| `Camera`                    | chosen camera and microphone                    | `updateConstraints`                          | today nested inside `onMount`, which Solid forbids; moves to the body                                                                                                                                                                             |
| `RequireServer`             | server state                                    | asks again every 5 seconds                   | a repeated "unreachable" is no change and does not restart the interval                                                                                                                                                                           |
| `RequireUserMediaSelection` | known devices, chosen ones                      | stores the device to be used                 | see below                                                                                                                                                                                                                                         |
| `FamilyInvitation`          | the number of invitations, the secret           | starts an invitation, ends the one before    | must not follow `progress`: after "let it in" the device waits up to ten seconds for the confirmation of the new one, and a restart would end that. The timer for the code reads `progress` only when it runs out, and leaves a waiting one alone |
| `FamilyInvitation`          | whether it is asking                            | scrolls the question into view               | -                                                                                                                                                                                                                                                 |
| `PeerProvider`              | type                                            | `setType`                                    | skip first run                                                                                                                                                                                                                                    |
| `stores/locale.ts`          | language                                        | `<html lang>`                                | outside of components, needs `createRoot`, only in the browser                                                                                                                                                                                    |

`RequireUserMediaSelection` is the one to restructure: whether a choice is needed becomes a memo, only the storing
stays an effect, and the children are shown once the stored devices are the determined ones. Written 1:1, the camera
would start twice.

### Not used, on purpose

Solid 2's main novelty is waiting for data inside the render (`<Loading>`, async memos, actions). Nothing here needs
it, a permission question that nobody answers would block other updates, and most of the open bugs of 2.0.6 are there.
Promises write into a plain signal when they are done, as today. Stores (`createStore`) are not needed either: no
state here is nested.

## Two servers

JLK decided on 2026-12-30 (D7): the app becomes headless. The server that exists stays the backend. The frontend is an
application of its own, with a server of its own that renders pages.

```text
browser ── https ── front door ─┬─ /api/…   → backend   (src-server/)       WebSocket, /api/status
                                └─ the rest → frontend  (src-frontend/)     pages, files, service worker
```

"Front door" is the reverse proxy that already handles HTTPS today, whichever that is. Both servers are behind the
same address, as in the development setup since long.

### What the frontend server does

- It renders `/`, `/privacy` and `/imprint` and delivers the built files. That is all. It needs no settings, not
  those of the backend either, and has no storage, no log, makes no requests of its own, and doesn't look at the visitor's address.
- It starts without the backend and doesn't notice when that is gone. The app says so itself, as today.
- SolidStart, the framework one would expect here, was given up by its makers for Solid 2. What replaces it is built
  into Solid's plugin for Vite ("start mode"). It gives development with instant updates and the build; around it are
  two entries, `src/entry-server.tsx` and `src/entry-client.tsx`, and about 40 lines of Bun that deliver the files.
  Tried out: build, development and operation work under Bun.
- Its file is called `pages.js`: the tests end the backend by looking for `server.js`.

### What can be rendered on the server, and what can't

| Page                   | On the server                                                               | In the browser                                                        |
| ---------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `/privacy`, `/imprint` | everything, in the language the browser asks for (`Accept-Language`)        | takes over, for the back button and a language chosen in the settings |
| `/`                    | the frame: title, icons, an empty place for the app; the same for everybody | everything else                                                       |

The main page has nothing to render for a server. What it shows depends on the family (in IndexedDB), the mode and the
language (in `localStorage`), the camera, and whether there is internet. All of that exists only on the device, and
has to stay there. So the gain is small, and the plan doesn't pretend otherwise: legal pages that can be read before
any script has loaded, and without scripts at all.

**The browser starts the app anew instead of taking over what the server rendered** (`render`, not `hydrate`). For the
legal pages it replaces the text by the same text in one step, which nobody sees. That leaves out a whole class of
faults, where server and device disagree about the language, and it needs no script inside the page. Tried out, with the
strict rules for scripts.

**State of a device may only be made in the browser.** On the server a signal at the top of a file is shared by all
visitors. `localStorage` doesn't exist there either. So everything the server renders is reachable from
`entry-server.tsx` alone, gets the language as a parameter, and imports nothing from `stores/`. A lint rule forbids
that import, and the server would fail at its start.

### What must never reach the frontend server

| What                         | How it stays away                                                                                                                                                      |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| the secret of the family     | lies encrypted in IndexedDB; the page can only send to its own address (`connect-src` follows `default-src 'self'`), and no code sends anything to the frontend server |
| the pairing code             | stays behind the `#`, which browsers don't send. No router, nothing that would turn it into a path or a parameter                                                      |
| names, mode, chosen language | in `localStorage`, never in a cookie. A cookie would be sent with every request, and the README and the privacy notice would no longer be true                         |
| what a page posts            | the server answers only `GET` and `HEAD`, and none of the frameworks' "server functions" exist                                                                         |

A new test proves it: a device is paired and used, while everything that arrives at the frontend server is recorded.
Neither the code nor the secret, the name nor the room may be in it. The promises in `README.md` then hold for both
servers. Two sentences there and in the privacy notice speak of "the server" and stay true, because both belong to
Yuzukam and run on the same machine.

### Offline and the service worker

- The worker stays the one written by hand, under the same address `/service-worker.js`, with the same rules: built
  files from the cache first, everything else from the network first. One rule is added, for the legal pages, see below. Its list of files came from SvelteKit and now
  comes from `scripts/build-service-worker.ts`, which runs after the build.
- `/` is the same for everybody and contains no text, so a stored copy is as good as a fresh one. That is why the frame
  leaves the language out: the app sets it, as today.
- The legal pages depend on the language of the browser and say so (`Vary: Accept-Language`). Without internet, the
  worker takes a stored one in any language (`ignoreVary`), and the app shows the right one.
- The worker stores the page together with its rules (`Content-Security-Policy`). Without a script inside the page,
  the rules are the same for every page and version, and an old copy can't contradict them.
- **Devices that have the Svelte version:** the old worker finds the new one under the same address, installs it, and
  the new one deletes the old copy. The way back works the same. A test starts with the copy of 1.0.0 and updates.

### The check that only the app's own page may connect

`isOwnPage.ts` compares the page's address with the address asked for. Both servers are behind the same address, so it
stays as it is. The front door has to pass on `Host` unchanged, as today.

### Limits and the visitor's address

They are in the backend and stay there. With a front door that sends `/api` straight to the backend, nothing changes:
one proxy in between, named in `TRUSTED_PROXIES`.

The other way, where the frontend server passes `/api` on, was dropped:

- Every connection and every waiting byte would exist twice, and the limit that disconnects a device that doesn't read
  would have to be built twice.
- The frontend server would have to be trusted with everybody's address. A mistake there makes all visitors count as
  one, or lets anybody claim any address.
- A program that opens a WebSocket isn't told why it was refused, so the answers 400, 403, 409, 429 and 503 would be
  lost on the way.
- An overloaded backend would take the pages with it.

Its advantage is that people who host it themselves would need no rule for `/api/` in their proxy.

The frontend server gets no limits of its own. It holds no connections and keeps nothing, and a page takes 0.01 ms to
render, so it is no better a target than the files are today. Its container gets a memory limit.

### Two versions at the same time

During an update one server can be newer than the other for some seconds. Today page and backend can't differ, and a page
that learns it is outdated reloads at once, without a limit. With two servers it would reload in a circle, and use up
the 60 connections of its household.

- Page and backend come from the same image, so they differ only while one of the two restarts.
- After "you are outdated" the page reloads at once, then after 2, 5 and 10 seconds, and from then on every 10 seconds.
  JLK decided on 2026-12-31 that the pause must not keep growing: an app that waits for half an hour has to be reloaded
  by hand after the server is repaired. It counts in `sessionStorage`, and starts over once it is connected. This is the
  one change to how the app behaves, and only shows where the old one would go in circles.

### One image, two entries

One image holds both servers. Which one runs is decided by the command: `pages.js`, the frontend, without anything, or
`server.js`, the backend. The frontend answers on port 3000, the backend on 3001. Both are fixed: no setting that would
have to be given at every start, and both can run in one network. Each entry
has a health check of its own. That way both always have the same version, there is one thing to build, sign, pin and update, and the build
isn't doubled.

**For people who host it themselves** the README gets a `compose.yml` to copy, with three entries: backend, frontend,
and a front door (Caddy, which also gets the certificate). Who has a proxy already leaves out the third and adds one
rule for `/api/`. **This breaks existing setups:** after the update, the old entry runs only the frontend, and
the app says that the server can't be reached. So the recommendation is to release this as version 2.0, which JLK
decides when he sees it.

**StorageBaby:** Cradle can't split an address by path. So `yuzukam` becomes a pod with three containers: a small nginx as
front door, frontend and backend. In a pod they share one network, so nginx takes a port of its own, 8080. nginx tells a
device that was thrown out for flooding another reason than the
backend does (tried out); the app doesn't look at it. nginx writes a log of all requests unless told not to, so its
access log is switched off, as is the one of Caddy in the `compose.yml` above: the README promises that there is none.

`TRUSTED_PROXIES` then has to name two proxies, nginx and Traefik. That is the setting
to check on the live server before anything else: get it wrong, and all families together reach one household's limits. The backend refuses to start when it is missing,
but can't tell that it is wrong.

## How it is proven that nothing changed

- **The 200 existing cases are the measure, and their files stay as they are.** They look at the page from outside,
  through test ids, and don't know Svelte. First they run on 1.0.0 as it is, three times, to know which ones fail by
  chance. Then the same set has to pass three times on the rewrite.
- Only what they run against changes: `e2e/docker-compose.yml` gets the front door and the frontend server.
- The front door in the tests is a small script of our own that passes everything on unchanged. Tried out with
  today's app, split over two servers: all 76 tests of the server pass as they are. In an earlier
  run with 71 tests, 69 passed behind Caddy and 65 behind nginx, because both answer some odd requests themselves. That
  says nothing about Yuzukam, and production already
  has such a proxy in front today. The browser tests in which the server disappears or an added script is refused pass
  that way too (R-1 to R-4, S-1 to S-3, B-2). The script has to reach the backend as 127.0.0.1, from within the same
  container network. Otherwise it has the same address as the tests, and I-38 fails.
- **One line of one test has to change: I-26.** It expects at least one exception for a script inside the page. SvelteKit
  needs that, the new app doesn't. The rule becomes stricter, and what the case describes still holds: the page is limited
  to its own scripts. JLK agreed on 2026-12-31.
- **What the tests don't see:**

| Gap                                                        | Closed by                                                                                                                                                                                                     |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| how it looks                                               | pictures of every screen in three languages, on a phone, a tablet and a laptop, old and new next to each other; once, by a script that isn't kept                                                             |
| Safari and iPhone                                          | JLK's iPhone: film with it, watch on it, switch the camera, lock and unlock it. Best with iOS 27.2 or older too                                                                                               |
| mistakes Solid only reports in development                 | the smoke tests once more against the development build; any of Solid's own warnings fails the run                                                                                                            |
| the update from Svelte to Solid on a device that is paired | new cases: the copy of 1.0.0 with a family, mode, name and language in its storage gets the new version; all of it is still there, it connects without a question, and the old copy is gone. And the way back |
| what the frontend server gets to know                      | new case, see above                                                                                                                                                                                           |
| page and backend of different versions                     | X-2: the pauses between the reloads, and it connects once both are equal                                                                                                                                      |
| one broken connection                                      | new case: a component that throws takes neither the other pictures nor the page with it                                                                                                                       |

## Order of work

Starts once JLK says that 1.0.0 is out. One branch, one **draft** pull request that nobody merges without his word.

1. **Compare with 1.0.0.** This plan is up to date with commit `3e278ce`. Whatever has been added since is entered in the
   tables above. Then the three runs of all tests on 1.0.0, and the pictures of the old look.
2. **The frame.** Vite, Solid, checks, linters, types, image. An empty page passes `mise run check`.
   The builder in the `Dockerfile` changes from Alpine to Debian (see risk 3).
3. **The two servers and the front door,** with the legal pages. Tests for pages, files, headers and languages pass.
4. **iPhone, early.** `Video.tsx` with a live picture through `mise run try`. If that stays black, everything else is in
   vain, so it comes before the rest.
5. **From the outside in:** stores, simple components, guards, family and pairing, settings.
6. **Connections:** `SignalingSocketProvider`, `PeerProvider`, `Camera`, `Transmitter`, `Receiver`. One after the other,
   each with its tests.
7. **Service worker** and the update from 1.0.0. Then the pod for StorageBaby, and the tests of the server once against its
   real nginx. What differs is listed in the pull request; the trial showed six such cases.
8. **Everything:** three full runs, the development build, pictures, iPhone, Codex review and a fresh reviewer.
9. **Texts about the project:** see below. Then the draft pull request, with what JLK has to look at.

Svelte is removed in step 2, not at the end. Both side by side would need two builds that nobody needs later.

New features such as T-001 come after this.

## Risks

| #   | Risk                                                                                              | How likely, how bad                               | What is done                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 1   | Black picture on iPhones with iOS 27.0 to 27.2                                                    | certain without a countermeasure; bad             | `Video.tsx`; step 4                                                                                                 |
| 2   | An error freezes the page, and nobody notices that the connection was lost                        | rare; the worst that can happen to a baby monitor | `<Errored>` at two levels; test                                                                                     |
| 3   | Solid's compiler doesn't run on Alpine with Bun, and its makers don't plan to change that         | certain                                           | builder on Debian (`oven/bun:1.5.0-slim`), the image that is delivered stays on Alpine. Tried out                   |
| 4   | Solid 2 is six weeks old, with six releases since. 2.0.6 has a known hang, fixed for the next one | medium                                            | exact versions; `createRoot` inside effects, which triggers it, isn't used; none of the parts most open bugs are in |
| 5   | A mistake that production hides: stale values, a wait that restarts                               | medium                                            | linter rules for Solid 2, warnings fail the tests, the table of effects above                                       |
| 6   | Wrong `TRUSTED_PROXIES` after the change to a pod: all families share one household's limits      | medium; the service would be down for many        | checked on the live server right after the deploy, before anything else                                             |
| 7   | Existing self-hosted setups break with the update                                                 | certain, for those who follow `latest`            | version 2.0 is recommended, a note in the release and the README                                                    |
| 8   | More to download: the framework grows, about 19 kB compressed in the trial with a few components  | small                                             | measured before and after, in the pull request                                                                      |

## What changes around the app

- **Tools:** `vite.config.ts`, `tsconfig.json`, `eslint.config.js` (`eslint-plugin-solid`, configuration `v2`), Prettier without
  the Svelte plugin, `treefmt.toml`, `mise.toml` (`generate`, `typecheck`), `.gitignore`, `.dockerignore`. TypeScript stays
  at 6.0, because the linter doesn't support 7 yet. `sass` goes, it isn't used.
- **`compose.yml`, `scripts/try.yml`, `e2e/docker-compose.yml`:** the second server.
- **`securityHeaders.ts`:** without the search for scripts inside pages; used by both servers.
- **README.md:** the path to the settings, running the server with two entries. **NOTICE.md:** Solid instead of Svelte.
- **Privacy notice, three languages:** one sentence says that the browser remembers how far one has scrolled. That was
  SvelteKit's doing and is no longer true, so it goes. JLK agreed on 2026-12-31. He also had the sentence about reloading corrected.
- **`docs/deviations.md`:** a new entry. With two parts, the standard asks for a description of the interface in OpenAPI, or for
  JLK's consent to do without, which he gave on 2026-12-31: the interface is a WebSocket, which OpenAPI can't describe,
  and one address that answers without content. Its types are shared in `src/types/`.
- **To-do list:** T-009 is deleted with the pull request.

## As built

What turned out differently, on 2026-12-31:

- **Order of work.** First the split into two servers, still with Svelte, then the app in one go. The smoke tests run on
  every commit, so a half-moved app could not have been committed.
- **"Yes, join" (K-21, K-22),** added to 1.0.0 after this plan, is carried over unchanged: it counts only once the
  question has been visible and in focus for a second. `FamilyConfirmation.tsx` starts anew for each link.
- **The pause between reloads** (`OutdatedReload.ts`) is needed: without it, a page that is newer than the backend
  reloaded about seven times a second until both were equal. Tried out.
- **The update** from 1.0.0 and the way back were tried with a script that isn't kept, because a test against one past
  version is worth something only once. With the pages open and closed, everything stored was still there, the picture
  came back by itself, and the app opened without a network. The old copy goes once all its pages are closed, as before.
- **The look** was compared in pictures of 20 screens, in three languages and four sizes. All texts and positions are the
  same. In the settings, the edges of letters are drawn minimally differently.
- **Size:** the scripts are 73 kB compressed, 90 kB before. Risk 8 didn't come true.
- **Closing the settings.** While they disappear, they are `inert`, as Svelte had done unasked. Otherwise a tap on the
  page right after closing them would be lost (C-25).
- **An error page instead of the app.** A reload during an update can meet the proxy while the pages restart. The service
  worker then opens its copy, which keeps trying. Otherwise the tab would stay on the error page (X-3).
- **Messages between app and server** all have a shared type now, the server's own ones too (`transport.ts`). That is
  JLK's condition for doing without a description of the interface.
- **After the server was gone,** the app tries again every 30 seconds at the latest, not every 60 as in 1.0.0. JLK's wish.
- **New test cases:** X-2, X-3 (see above), W-10 and W-11 (one connection breaks, the app itself breaks), T-6 (what the server of the pages
  gets to know).
- **Not checked:** Safari and iPhones, and the front door of StorageBaby.

## Not part of it

New functions, a new look, new texts; changes to the backend beyond its port and what the headers need;
an update to SvelteKit 3; the colour of the battery symbol, which doesn't change at a low level today; anything on the to-do list, such as the error
tracking (T-014) and the findings of the audit (T-015).
