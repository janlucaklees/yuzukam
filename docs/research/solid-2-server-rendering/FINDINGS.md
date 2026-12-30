---
topic: solid-2-server-rendering
created: 2026-12-30
last_verified: 2026-12-30
status: active
depth: deep
anchors: required
related: [writing-solid-2, solid-2-libraries]
sources:
  - id: npm-solidjs-start
    url: 'https://registry.npmjs.org/@solidjs/start'
    fetched: 2026-12-30
  - id: npm-vite-plugin
    url: 'https://registry.npmjs.org/@solidjs/vite-plugin'
    fetched: 2026-12-30
  - id: npm-tanstack-start
    url: 'https://registry.npmjs.org/@tanstack/solid-start'
    fetched: 2026-12-30
  - id: npm-start-server-core
    url: 'https://registry.npmjs.org/@tanstack/start-server-core'
    fetched: 2026-12-30
  - id: tanstack-rc12-handler
    url: 'https://unpkg.com/@tanstack/solid-start@2.0.0-rc.12/dist/esm/createSolidStartHandler.js'
    fetched: 2026-12-30
  - id: tanstack-8964
    url: 'https://github.com/TanStack/router/issues/8964'
    fetched: 2026-12-30
  - id: tanstack-9022
    url: 'https://github.com/TanStack/router/issues/9022'
    fetched: 2026-12-30
  - id: solid-rc-notes
    url: 'https://github.com/solidjs/solid/releases/tag/v2.0.0-rc.0'
    fetched: 2026-12-30
  - id: infoq-solidstart
    url: 'https://www.infoq.com/news/2026/09/solid-start-v2/'
    fetched: 2026-12-30
  - id: start-pr-2091
    url: 'https://github.com/solidjs/solid-start/pull/2091'
    fetched: 2026-12-30
  - id: vite-plugin-readme
    url: 'https://unpkg.com/@solidjs/vite-plugin@3.0.1/README.md'
    fetched: 2026-12-30
  - id: vite-plugin-source
    url: 'https://unpkg.com/@solidjs/vite-plugin@3.0.1/dist/esm/index.mjs'
    fetched: 2026-12-30
  - id: example-ssr
    url: 'https://github.com/solidjs/solid-vite-plugin/tree/main/examples/ssr'
    fetched: 2026-12-30
  - id: example-ssr-server
    url: 'https://github.com/solidjs/solid-vite-plugin/blob/main/examples/ssr/server.js'
    fetched: 2026-12-30
  - id: solid-deployment
    url: 'https://docs.solidjs.com/building-apps/deployment.md'
    fetched: 2026-12-30
  - id: solid-app-structure
    url: 'https://docs.solidjs.com/building-apps/app-structure.md'
    fetched: 2026-12-30
  - id: solid-rendering-ssr
    url: 'https://docs.solidjs.com/concepts/rendering-and-ssr.md'
    fetched: 2026-12-30
  - id: solid-ssr-safe-code
    url: 'https://docs.solidjs.com/guides/ssr-safe-code.md'
    fetched: 2026-12-30
  - id: solid-rendering-mode
    url: 'https://docs.solidjs.com/guides/choose-a-rendering-mode.md'
    fetched: 2026-12-30
  - id: solid-docs-live
    url: 'https://docs.solidjs.com/reference/solid-web/rendering-ssr/hydration-script.md'
    fetched: 2026-12-30
  - id: solid-web-package
    url: 'https://unpkg.com/@solidjs/web@2.0.6/package.json'
    fetched: 2026-12-30
  - id: solid-web-server
    url: 'https://unpkg.com/@solidjs/web@2.0.6/dist/server.js'
    fetched: 2026-12-30
  - id: solid-web-client
    url: 'https://unpkg.com/@solidjs/web@2.0.6/dist/web.dev.js'
    fetched: 2026-12-30
  - id: solid-server-source
    url: 'https://unpkg.com/solid-js@2.0.6/dist/server.js'
    fetched: 2026-12-30
  - id: solid-cheatsheet
    url: 'https://unpkg.com/solid-js@2.0.6/CHEATSHEET.md'
    fetched: 2026-12-30
  - id: migration-guide
    url: 'https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/MIGRATION.md'
    fetched: 2026-12-30
  - id: rfc-ssr-http
    url: 'https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/12-ssr-http.md'
    fetched: 2026-12-30
  - id: rfc-async-data
    url: 'https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/05-async-data.md'
    fetched: 2026-12-30
  - id: rfc-control-flow
    url: 'https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/03-control-flow.md'
    fetched: 2026-12-30
  - id: issue-5828
    url: 'https://github.com/solidjs/solid/issues/5828'
    fetched: 2026-12-30
  - id: issue-5480
    url: 'https://github.com/solidjs/solid/issues/5480'
    fetched: 2026-12-30
  - id: issue-5502
    url: 'https://github.com/solidjs/solid/issues/5502'
    fetched: 2026-12-30
  - id: issue-5430
    url: 'https://github.com/solidjs/solid/issues/5430'
    fetched: 2026-12-30
  - id: issue-4174
    url: 'https://github.com/solidjs/solid/issues/4174'
    fetched: 2026-12-30
  - id: vite-ssr
    url: 'https://vite.dev/guide/ssr.md'
    fetched: 2026-12-30
  - id: vite-build
    url: 'https://vite.dev/guide/build.md'
    fetched: 2026-12-30
  - id: bun-15
    url: 'https://bun.com/blog/bun-v1.5.md'
    fetched: 2026-12-30
  - id: bun-websockets
    url: 'https://bun.com/docs/runtime/http/websockets.md'
    fetched: 2026-12-30
  - id: bun-module-resolution
    url: 'https://bun.com/docs/runtime/module-resolution.md'
    fetched: 2026-12-30
  - id: bun-node-compat
    url: 'https://bun.com/docs/runtime/nodejs-compat.md'
    fetched: 2026-12-30
  - id: bun-vite-guide
    url: 'https://bun.com/docs/guides/ecosystem/vite.md'
    fetched: 2026-12-30
  - id: bun-12212
    url: 'https://github.com/oven-sh/bun/issues/12212'
    fetched: 2026-12-30
  - id: paraglide-middleware
    url: 'https://unpkg.com/@inlang/paraglide-js@3.5.1/dist/compiler/server/middleware.js'
    fetched: 2026-12-30
  - id: paraglide-server-file
    url: 'https://unpkg.com/@inlang/paraglide-js@3.5.1/dist/compiler/server/create-server-file.js'
    fetched: 2026-12-30
  - id: paraglide-get-locale
    url: 'https://unpkg.com/@inlang/paraglide-js@3.5.1/dist/compiler/runtime/get-locale.js'
    fetched: 2026-12-30
  - id: paraglide-strategy-source
    url: 'https://unpkg.com/@inlang/paraglide-js@3.5.1/dist/compiler/runtime/strategy.js'
    fetched: 2026-12-30
  - id: paraglide-strategy
    url: 'https://paraglidejs.com/strategy'
    fetched: 2026-12-30
  - id: csp3-spec
    url: 'https://www.w3.org/TR/CSP3/'
    fetched: 2026-12-30
  - id: mdn-csp
    url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP'
    fetched: 2026-12-30
  - id: mdn-cache-match
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/Cache/match'
    fetched: 2026-12-30
  - id: mdn-xff
    url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Forwarded-For'
    fetched: 2026-12-30
  - id: kinlan-nonce-sw
    url: 'https://paul.kinlan.me/using-nonce-with-service-workers/'
    fetched: 2026-12-30
  - id: workbox-app-shell
    url: 'https://developer.chrome.com/docs/workbox/app-shell-model'
    fetched: 2026-12-30
  - id: workbox-routing
    url: 'https://developer.chrome.com/docs/workbox/modules/workbox-routing.md'
    fetched: 2026-12-30
  - id: workbox-strategies
    url: 'https://developer.chrome.com/docs/workbox/caching-strategies-overview.md'
    fetched: 2026-12-30
  - id: cloudflare-skew
    url: 'https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/index.md'
    fetched: 2026-12-30
  - id: archibald-versions
    url: 'https://jakearchibald.com/2020/multiple-versions-same-time/'
    fetched: 2026-12-30
  - id: nginx-websocket
    url: 'https://nginx.org/en/docs/http/websocket.html'
    fetched: 2026-12-30
  - id: webdev-rendering
    url: 'https://web.dev/articles/rendering-on-the-web.md'
    fetched: 2026-12-30
  - id: server-trial
    url: 'raw/2026-12-30-trial.md'
    fetched: 2026-12-30
raw:
  - path: raw/2026-12-30-trial.md
    note: own trial: Solid's server mode under Bun, and two servers behind one address
    added: 2026-12-30
---

# A server of its own for a Solid 2 app

## Summary

- No published `@solidjs/start` release declares Solid 2 support, and none is planned: the Solid team retired it. "Start mode" inside `@solidjs/vite-plugin` 3.0.1 replaces it.
- Recommendation: `solid({ start: true, ssr: true })` with your own pair of entry files. Behind it, a small Bun server serves `dist/client` first and hands the rest to the built `handleRequest`. TanStack Start for Solid 2 is still a release candidate and too large for three pages.
- Do not hydrate. Render the legal pages as HTML without scripts. On `/`, render only a frame with an empty mount node, and start the app with `render()`. This avoids hydration mismatches, the open hydration bugs and all inline scripts, so `script-src 'self'` can stay.
- A language stored only in localStorage is invisible to the server. Let the server use Accept-Language, keep the frame of `/` free of text, and pass the chosen language in the links to the legal pages.
- Route by path in the reverse proxy. Do not forward WebSockets through the frontend server.
- Strongest objection: Solid's own guide points an app like this to a static shell plus prerendered pages, with no rendering server at all. Our own trial covers the build, rendering, strict rules for scripts and path routing; the rest marked "inference" is not tried.

## Findings

### a) Options for the server

**SolidStart is out.** Across all npm versions, every `@solidjs/start` release that declares a `solid-js` dependency asks for `^1.9.x`, and 76 older versions declare none. The alpha, beta and rc tags are all 2.0.0 prereleases, and the latest is 2.2.6 of 2026-12-28 [@npm-solidjs-start]. The Solid 2.0 RC announcement says: "instead of shipping a hollow 3.0, we're retiring it. Start mode replaces SolidStart", with only maintenance releases to follow [@solid-rc-notes]. InfoQ reports the same [@infoq-solidstart]. The upgrade pull request to the Solid 2 beta was closed on 2026-08-16 [@start-pr-2091].

**Start mode is the official answer.** The plugin README calls it "the plugin's application layer, in place of SolidStart". It owns the entries, dev serving and the build, and `ssr: true` turns on server rendering [@vite-plugin-readme]. The build produces `dist/client` plus `dist/server/server.js`, which exports `handleRequest(request)` and a default `{ fetch }` [@vite-plugin-readme; @solid-deployment].

| Option                                     | State on 2026-12-30                                                                    | What it needs                                              | Fit for this app                   | Source                                  |
| ------------------------------------------ | -------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------- | --------------------------------------- |
| `@solidjs/start` 2.2.6                     | Maintenance only, Solid 1                                                              | `solid-js ^1.9.15`                                         | Not usable                         | [@npm-solidjs-start; @solid-rc-notes]   |
| Start mode in `@solidjs/vite-plugin` 3.0.1 | Stable since 2026-11-17; only the variant without `ssr: true` is labelled experimental | Vite 8 or 9, Node >= 22.12                                 | Best fit                           | [@npm-vite-plugin; @vite-plugin-readme] |
| `@tanstack/solid-start` 2.0.0-rc.12        | Release candidate of 2026-11-23; the `latest` tag (1.170.3) is a different line        | Solid >= 2.0.1, TanStack Router and several start packages | Works on paper, too much machinery | [@npm-tanstack-start]                   |
| Own server on `ssr: true` alone            | Supported "integrator path"                                                            | Own dev server, production server and manifest handling    | Possible, more code for no gain    | [@example-ssr]                          |

- **TanStack risk:** release candidate 11 shipped with an import that its pinned dependency does not export, and that issue is still open [@tanstack-8964]. In rc.12 the handler imports a different path, which that dependency does export [@tanstack-rc12-handler; @npm-start-server-core]. A second open issue reports CSS being both inlined and linked with Solid 2 [@tanstack-9022].

**Bun support**

- **Production (documented):** Solid's docs name Bun as a runtime that starts modules with a default `fetch` export. They add that you must configure static files yourself and that the runtime still needs the bundle's production dependencies [@solid-deployment]. Every request that reaches the handler renders a page, so assets must be served first [@solid-deployment].
- **Package resolution:** Bun honours the `node` export condition [@bun-module-resolution]. `@solidjs/web` maps `node` to its server build and has no `bun` entry [@solid-web-package]. Inference: Bun loads the correct server build.
- **Request scope:** Solid's request event and Paraglide both use `AsyncLocalStorage` [@rfc-ssr-http; @paraglide-server-file], which Bun implements [@bun-node-compat].
- **Development and build:** Bun documents running Vite with `bunx --bun vite` [@bun-vite-guide]. No statement was found that Solid's native compiler is tested under Bun, but in our trial the build, the development server and the built server all worked under Bun 1.5.0 on Debian [@server-trial].
- **`nodeServer: true`:** this emits a server on `node:http` that already handles static files, caching and compression [@vite-plugin-readme]. Inference: it probably runs under Bun, but no source says so.

**Recommendation:** use start mode with authored entries and about 20 to 40 lines of `Bun.serve`. Leave server functions off, so the frontend server holds no logic. Three fixed pages need no router (inference) [@solid-deployment; @server-trial].

### b) Minimal setup with Vite 8

**Start mode, no hand-written dev server**

- `vite` serves rendered pages with hot reload. A plain `vite build` builds the client first, then the server, which embeds the client manifest [@vite-plugin-readme].
- Without entry files, the plugin generates both from `src/App.tsx` and `src/Document.tsx` [@vite-plugin-readme].
- The generated client entry hydrates the whole `document` [@vite-plugin-source].
- Authored entries must come as a pair under `ssr: true`. The server entry exports `render(request, context)` and may return a stream, an HTML string or a `Response` [@solid-app-structure].
- With authored entries, the server document owns its `<script>` tag, and `context.clientEntry` holds the hashed URL [@solid-app-structure]. The production handler injects the client script only for generated entries [@vite-plugin-source]. A legal page can therefore ship without any script.

**Suggested shape (inference from the contracts above)**

- `entry-server.tsx`: `/privacy` and `/imprint` return `renderToString(..., { noScripts: true })`. `/` returns a document with a frame, an empty `<div id="app">` and `<script type="module" src={context.clientEntry}>` [@solid-app-structure; @solid-web-server].
- `entry-client.tsx`: `render(() => <App />, document.getElementById("app")!)` [@solid-rendering-ssr].
- `server.ts`: `Bun.serve` looks up a file in `dist/client`, otherwise calls `handleRequest`. Never serve dot paths such as `.vite/manifest.json`; the emitted Node server refuses them too [@solid-deployment].

**Manual setup.** The official example uses Vite in middleware mode, `vite build` plus `vite build --ssr`, `virtual:solid-manifest`, and `hydrate(() => <App />, document)` [@example-ssr]. Its server is built on `node:http` [@example-ssr-server]. Combining `vite.createServer` with `Bun.serve` is still an open question at Bun [@bun-12212]. Vite calls its SSR interface a "low-level API meant for library and framework authors" [@vite-ssr].

**Templates.** The README names `solid-v2/bare` as the minimal start and `solid-v2/fullstack` as the one with streaming SSR [@vite-plugin-readme].

**Whole document or root element**

- `hydrate()` accepts a container as well as the document, and `NoHydration` with `Hydration id` plus `renderId` limits it to one region [@solid-rendering-ssr].
- A failed module preload leaves a hydrated document non-interactive, while an element root falls back to client rendering [@solid-web-client].
- If you ever hydrate, use a root element (inference; see #5480 below) [@solid-web-client; @issue-5480].

### c) Hydration rules and pitfalls

- **Same structure on both sides.** Solid finds nodes by hydration key and position. It does not compare text: a differing text gives no warning and the server's text stays [@solid-ssr-safe-code]. Inference: a wrong language in static text would stay wrong silently.
- **What a mismatch does.** If the client renders something the server did not, it creates a detached element that never appears. If the server rendered something extra, that stays without handlers [@solid-ssr-safe-code]. The checks print warnings in development [@solid-ssr-safe-code].
- **Device state.** Start with the server's value, then read `matchMedia`, storage or similar in `onSettled` and set the signal. `isHydrating()` tells hydration from later client rendering [@solid-ssr-safe-code].
- **`isServer`** prevents crashes but "does not make the two renders agree"; keep it out of JSX that decides which elements exist [@solid-ssr-safe-code].
- **`clientOnly(() => import(...))`** renders the fallback on the server, never starts the import there, and swaps after hydration [@migration-guide; @rfc-control-flow]. If you hydrate at all, one `clientOnly` around the app is the simplest safe form (inference).
- **`ssrSource: "client"`** never computes on the server. Without a declared `loadingValue` it must sit under a `Loading` boundary, or the render fails [@rfc-async-data].
- **Module scope** runs once per server process and is shared by all requests. A signal or store there is one object for every visitor [@solid-ssr-safe-code; @solid-cheatsheet].

| Issue (all open) | Effect                                                                                                            | Matters here?                                       | Source                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------- |
| #5828            | A nested ternary shifts the key of a sibling `Show`; its button stays dead, in production too                     | Yes, if hydrating ordinary markup                   | [@issue-5828]                      |
| #5480            | Extensions such as Dark Reader put styles into `<head>`; whole-document hydration crashes and the page stays dead | Yes, with generated entries                         | [@issue-5480; @vite-plugin-source] |
| #5502            | A streamed `Loading` with an empty fallback shows its text twice                                                  | Only with streaming                                 | [@issue-5502]                      |
| #5430            | `ssrSource: "client"` shifts signal names; DOM hydration is unaffected                                            | No, only with signal identities (server components) | [@issue-5430]                      |
| #4174            | No hydration data format that works with fixed hashes                                                             | Yes, for CSP                                        | [@issue-4174]                      |

Inference: none of the five applies when nothing is hydrated [@issue-5828; @issue-5480; @issue-5502; @issue-5430; @issue-4174].

### d) Content-Security-Policy

**What Solid puts into the page.** The server code can emit these inline scripts [@solid-web-server]:

1. The bootstrap from `HydrationScript`, constant for a given event list [@solid-web-server].
2. A data script with serialized values, whose content varies [@solid-web-server].
3. A short end-of-shell marker, constant for a given `renderId` [@solid-web-server].
4. Further scripts for streamed fragments and late redirects [@solid-web-server].

The rendered Solid docs site shows the first three in practice [@solid-docs-live].

| Approach                                                | Works with `script-src 'self'`?        | Notes                                                                              | Source                             |
| ------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------- |
| No hydration, `noScripts: true`, external module script | Yes, unchanged; confirmed in our trial | `noScripts` suppresses the data script and the marker; leave out `HydrationScript` | [@solid-web-server; @server-trial] |
| Hydration with a nonce                                  | Needs `'nonce-…'`                      | Supported: set `event.nonce` in middleware; authored entries must pass it on       | [@vite-plugin-readme]              |
| Hydration with fixed hashes                             | Only without a data script             | Issue #4174: "the data scripts' bodies differ per page"                            | [@issue-4174]                      |

- **When there is no data script (inference from source).** Purely synchronous content and `clientOnly` serialize nothing. Async reads, bare `ssrSource: "client"` under `Loading`, and lazy module maps do [@solid-server-source; @solid-web-server]. Bootstrap and marker could then be allowed by two hashes, which may change with any Solid update.
- **`hydrate()` needs the bootstrap.** It reads `globalThis._$HY` without a guard [@solid-web-client]. Inference: hydrating without any inline script fails.
- **Development** injects inline scripts and styles of its own [@vite-plugin-source]. Inference: the dev policy must be looser, or use the nonce.

**Nonce and service worker**

- The CSP specification requires a unique value each time a policy is transmitted [@csp3-spec]. MDN adds that a nonce rules out static HTML [@mdn-csp].
- Inference: a page stored together with its headers keeps a matching nonce and would still run, but the same nonce is replayed on every start, which weakens it [@csp3-spec].
- One blog claims browsers refuse a reused nonce [@kinlan-nonce-sw]. The specification's section on nonce reuse contains no such rule [@csp3-spec].
- Conclusion: a nonce is a poor match for a page a service worker stores. Having no inline script avoids the question [@csp3-spec; @solid-web-server].

### e) Leaving out hydration

**Is it supported?** Yes for the parts, not as a named recipe [@solid-rendering-ssr].

- The docs describe `render` for mounting into a container and advise dividing hydration only when server and client "intentionally manage different parts of the document" [@solid-rendering-ssr].
- The plugin's client mode does nearly this itself: it renders the document shell on the server, never the app, and mounts with `render()` [@vite-plugin-readme].

**Details to respect**

- `render()` into a container that already has children adds to them instead of replacing them (inference from source) [@solid-web-client]. Use an empty mount node, or remove the placeholder first.
- With `ssr: true` the client code is compiled as hydratable [@vite-plugin-readme]. Outside hydration such templates are simply cloned [@solid-web-client]. Inference: `render()` works with it; Solid's own fallback after a failed preload takes this path. Our trial confirms it [@server-trial].
- `NoHydration` renders children without hydration keys or serialized state [@solid-rendering-ssr]; wrap the legal pages in it for clean HTML.

**Trade-offs**

|                                | `render()` into a frame                         | `hydrate()`                                                                      |
| ------------------------------ | ----------------------------------------------- | -------------------------------------------------------------------------------- |
| Mismatches                     | None possible (inference)                       | Every device value needs care [@solid-ssr-safe-code]                             |
| Clicks before the script loads | Lost, but the frame has no controls (inference) | Queued by the bootstrap [@solid-app-structure]                                   |
| Inline scripts                 | None [@solid-web-server]                        | At least the bootstrap [@solid-web-client]                                       |
| Gain from SSR on `/`           | Early frame only (inference)                    | Little more, since the content is device-only (inference) [@solid-ssr-safe-code] |

### f) Service worker plus SSR

**Patterns**

- **App shell:** store a minimal HTML, CSS and JavaScript frame at install and answer navigations from it [@workbox-app-shell; @workbox-routing].
- **Network first:** try the network, store the page, fall back to the stored copy when offline. Workbox recommends this for HTML when freshness matters but offline access is needed [@workbox-strategies].

**Recommendation (inference).** Make the frame of `/` identical for everyone: no text, no language, no nonce. Store it at install together with exactly the assets it names. Use network-first with a short timeout for `/`, falling back to the stored frame. The legal pages can use network-first too [@workbox-app-shell; @workbox-strategies].

**Language in the stored page**

- `Cache.match` respects `Vary` unless `ignoreVary: true` is set [@mdn-cache-match]. Paraglide's middleware adds `Vary: Accept-Language` when `preferredLanguage` is used [@paraglide-middleware]. Inference: a stored page can therefore be missed after a language change, so pass `ignoreVary: true` for the offline fallback.
- With a text-free frame, the app sets `<html lang>` and all text itself (inference) [@paraglide-strategy].

**Version skew**

- A page from version A can request files that version B no longer has; the advice is to keep the assets of earlier releases [@cloudflare-skew]. With container builds "the old static assets are likely gone" [@archibald-versions].
- Vite fires `vite:preloadError` when an old chunk is missing, and advises `Cache-Control: no-cache` for the HTML [@vite-build].
- Inference: storing page and assets as one set per service worker version covers installed clients. Keeping at least one older release's assets covers the rest. Reload on `vite:preloadError` only when online and no session is running, because a reload would interrupt the monitor [@vite-build; @archibald-versions].

### g) Paraglide JS 3.5.1 on the server

- **How it works.** `paraglideMiddleware(request, resolve)` determines the locale, runs `resolve` inside `AsyncLocalStorage`, and `getLocale()` reads it there [@paraglide-middleware; @paraglide-get-locale]. The generated file loads `async_hooks` [@paraglide-server-file], whose `AsyncLocalStorage` Bun implements [@bun-node-compat]. Keep it enabled; the substitute used when it is disabled stores one shared value [@paraglide-middleware].
- **Where to put it (inference).** In `start.middleware`: `paraglideMiddleware(event.request, () => next())`. Render to a finished string rather than a stream, so all messages resolve inside that scope [@paraglide-middleware; @vite-plugin-readme].
- **Strategies.** `localStorage` is browser-only and skipped on the server. `preferredLanguage` uses Accept-Language on the server and `navigator.languages` in the browser [@paraglide-strategy]. The order `["localStorage", "preferredLanguage", "baseLocale"]` therefore works on both sides (inference).
- **The gap.** Paraglide states that the first document request "cannot read `localStorage`" and suggests a server-visible strategy such as a cookie [@paraglide-strategy].
- **Without a cookie (recommendation, inference).** Links from the app carry the language, for example `/privacy?lang=ja`. A custom server strategy placed first reads it, and direct visits fall back to Accept-Language. Custom names must start with `custom-` [@paraglide-strategy-source]. Plain links on the legal page can switch the language without any script.
- **Privacy side effect (inference).** The language then appears in the URL and possibly in access logs. It is a low-sensitivity value, but check it against your privacy promise [@paraglide-strategy].
- **`overwriteGetLocale`** replaces the function completely, including the server's `AsyncLocalStorage` lookup [@paraglide-get-locale]. Call it only in the client entry, never in a module the server also loads (inference).

### h) Two servers behind one address

| Question           | Path routing in the reverse proxy                                    | Frontend server forwards `/api`                                           | Source                              |
| ------------------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------- |
| WebSockets         | Standard proxy feature; Upgrade headers must be passed on explicitly | You write a bridge between two sockets                                    | [@nginx-websocket; @bun-websockets] |
| Origin check       | Browser's Origin reaches the backend (inference)                     | The bridge opens a new connection and must copy Origin itself (inference) | [@bun-websockets]                   |
| X-Forwarded-For    | Hop count unchanged (inference)                                      | One more trusted hop to configure                                         | [@mdn-xff]                          |
| Limits per address | Unchanged (inference)                                                | All users share one address if the header is mishandled (inference)       | [@mdn-xff]                          |
| Frontend deploy    | WebSockets keep running (inference)                                  | A restart cuts every WebSocket (inference)                                | [@bun-websockets]                   |

- **Forwarding addresses.** MDN says rate limiting "must only" use addresses added by a trusted proxy, and that nothing in the header is trustworthy if the server is also directly reachable [@mdn-xff].
- **Bun 1.5.** Neither the WebSocket docs nor the 1.5 release post describes a ready-made WebSocket reverse proxy [@bun-websockets; @bun-15]. The parts exist: a client that accepts custom headers and subprotocols, and `pause()`/`resume()` for backpressure [@bun-websockets]. Defaults are a 120-second idle limit and 16 MB per message [@bun-websockets].
- **Origin.** Bun's docs advise checking Origin against an allowlist, because the same-origin policy does not cover WebSocket handshakes [@bun-websockets].
- **Rolling deploys (inference).** Both layouts have the same problem: an open or stored page can be older than the backend. Change the API additively, deploy the backend first, and send a protocol version when the WebSocket opens [@cloudflare-skew].
- **Tried out:** with path routing and two servers all 71 tests of this app's server interface pass unchanged, given a proxy that changes nothing itself. Behind Caddy 69 pass and behind nginx 65, because of habits of those proxies [@server-trial].
- **Recommendation:** path routing in the reverse proxy, with only the backend's paths going to the backend [@nginx-websocket; @mdn-xff; @server-trial].

## Insights

- **The framework layer has moved into the build plugin.** Server functions went into core, serving into start mode, and routing into a neutral package [@solid-rc-notes]. Waiting for a "SolidStart 3" would be waiting for something that was cancelled.
- **One decision settles four parts.** Not hydrating removes mismatches, the inline scripts and the nonce problem in the service worker, and it leaves the language choice to the device. Inference from [@solid-ssr-safe-code; @solid-web-server; @csp3-spec].
- **The hydration path is still moving.** Two of the five issues examined were filed within the last ten days, and #5828 was filed today [@issue-5828; @issue-5502]. Inference: the less this app hydrates, the less it depends on that.
- **Per-request rendering earns its place only on the legal pages, and only for the language.** The text itself changes only with a deploy. Inference: rendering 2 pages × 3 languages at build time and choosing the file by Accept-Language gives the same result with less running code [@solid-rendering-mode].
- **Offline start and per-request HTML pull against each other.** The more `/` varies per request, the less useful its stored copy is. Inference from [@mdn-cache-match; @workbox-app-shell].
- **Remaining disagreements.** (1) Whether browsers reject reused nonces: a blog says yes, the specification does not say so [@kinlan-nonce-sw; @csp3-spec]. (2) Solid's guide favours the simplest mode, while your goal is a rendering server [@solid-rendering-mode].
- **Single-sourced.** The TanStack rc.11 packaging fault rests on one issue plus the package manifest [@tanstack-8964; @npm-start-server-core]. Behaviour read only from Solid's published code is not promised in its docs [@solid-web-client; @solid-web-server].

## Strongest objection

Solid's own guide says that if the content does not have to be in the HTML you should "use the static shell and stop here", and that content which does not change between deploys should be prerendered [@solid-rendering-mode]; web.dev adds that server rendering with rehydration is "rarely the best option" [@webdev-rendering]. For this app that means a rendering server adds a process to run and update for almost no visible gain on `/` [@solid-rendering-mode].

## Discarded approaches

| Approach | Why dropped | Date |
| -------- | ----------- | ---- |

## Open questions

- Does a page stored by the service worker start offline as designed here (same frame for everyone, `ignoreVary`)? Not tried.
- How does the app behave while page and backend have different versions? Not tried.

## Timeline

- 2026-12-30 - initial entry
