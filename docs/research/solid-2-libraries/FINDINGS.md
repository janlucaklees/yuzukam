---
topic: solid-2-libraries
created: 2026-12-30
last_verified: 2026-12-30
status: active
depth: deep
anchors: required
related: [writing-solid-2, solid-2-server-rendering]
sources:
  - id: webkit-320979
    url: 'https://bugs.webkit.org/show_bug.cgi?id=320979'
    fetched: 2026-12-30
  - id: webkit-323213
    url: 'https://bugs.webkit.org/show_bug.cgi?id=323213'
    fetched: 2026-12-30
  - id: webkit-330932
    url: 'https://bugs.webkit.org/show_bug.cgi?id=330932'
    fetched: 2026-12-30
  - id: webkit-fix-commit
    url: 'https://github.com/WebKit/WebKit/commit/61b11e2e9afe52d025b99dc454a16912843b4ee9'
    fetched: 2026-12-30
  - id: webkit-tag-7625
    url: 'https://github.com/WebKit/WebKit/blob/WebKit-7625.2.8/Source/WebCore/html/HTMLVideoElement.cpp'
    fetched: 2026-12-30
  - id: webkit-tag-7626
    url: 'https://github.com/WebKit/WebKit/blob/WebKit-7626.1.17/Source/WebCore/html/HTMLVideoElement.cpp'
    fetched: 2026-12-30
  - id: webkit-document-cpp
    url: 'https://github.com/WebKit/WebKit/blob/main/Source/WebCore/dom/Document.cpp'
    fetched: 2026-12-30
  - id: safari-27-2-notes
    url: 'https://developer.apple.com/documentation/safari-release-notes/safari-27_2-release-notes'
    fetched: 2026-12-30
  - id: safari-27-3-notes
    url: 'https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes'
    fetched: 2026-12-30
  - id: solid-issue-2969
    url: 'https://github.com/solidjs/solid/issues/2969'
    fetched: 2026-12-30
  - id: solid-issue-1408
    url: 'https://github.com/solidjs/solid/issues/1408'
    fetched: 2026-12-30
  - id: solid-issue-3195
    url: 'https://github.com/solidjs/solid/issues/3195'
    fetched: 2026-12-30
  - id: solid-web-dist
    url: 'https://unpkg.com/@solidjs/web@2.0.6/dist/web.js'
    fetched: 2026-12-30
  - id: solid-compiler-element
    url: 'https://github.com/solidjs/solid/blob/@solidjs/compiler@2.0.5/packages/compiler/src/dom/element.rs'
    fetched: 2026-12-30
  - id: solid-babel-element
    url: 'https://github.com/solidjs/solid/blob/@solidjs/compiler@2.0.5/packages/babel-plugin/src/dom/element.ts'
    fetched: 2026-12-30
  - id: solid-compiler-package
    url: 'https://unpkg.com/@solidjs/compiler@2.0.5/package.json'
    fetched: 2026-12-30
  - id: solid-compiler-readme
    url: 'https://unpkg.com/@solidjs/compiler@2.0.5/README.md'
    fetched: 2026-12-30
  - id: solid-cheatsheet
    url: 'https://unpkg.com/solid-js@2.0.6/CHEATSHEET.md'
    fetched: 2026-12-30
  - id: solid-vite-plugin-readme
    url: 'https://unpkg.com/@solidjs/vite-plugin@3.0.1/README.md'
    fetched: 2026-12-30
  - id: solid-templates-readme
    url: 'https://github.com/solidjs/templates/blob/main/README.md'
    fetched: 2026-12-30
  - id: solid-template-basic
    url: 'https://github.com/solidjs/templates/tree/main/solid-v2/basic'
    fetched: 2026-12-30
  - id: svelte-regular-element
    url: 'https://github.com/sveltejs/svelte/blob/svelte@5.56.0/packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js'
    fetched: 2026-12-30
  - id: svelte-pr-19561
    url: 'https://github.com/sveltejs/svelte/pull/19561'
    fetched: 2026-12-30
  - id: vite-build-guide
    url: 'https://vite.dev/guide/build'
    fetched: 2026-12-30
  - id: vite-html-fallback
    url: 'https://github.com/vitejs/vite/blob/main/packages/vite/src/node/server/middlewares/htmlFallback.ts'
    fetched: 2026-12-30
  - id: vite-plugin-api
    url: 'https://vite.dev/guide/api-plugin'
    fetched: 2026-12-30
  - id: npm-solid-router
    url: 'https://registry.npmjs.org/@solidjs/router'
    fetched: 2026-12-30
  - id: solid-router-readme
    url: 'https://unpkg.com/@solidjs/router@2.0.1/README.md'
    fetched: 2026-12-30
  - id: solid-router-dist
    url: 'https://unpkg.com/browse/@solidjs/router@2.0.1/dist/'
    fetched: 2026-12-30
  - id: solid-router-issues
    url: 'https://github.com/solidjs/solid-router/issues'
    fetched: 2026-12-30
  - id: solid-router-767
    url: 'https://github.com/solidjs/solid-router/issues/767'
    fetched: 2026-12-30
  - id: npm-solid-start
    url: 'https://registry.npmjs.org/@solidjs/start'
    fetched: 2026-12-30
  - id: solid-start-2281
    url: 'https://github.com/solidjs/solid-start/discussions/2281'
    fetched: 2026-12-30
  - id: infoq-solid-start
    url: 'https://www.infoq.com/news/2026/09/solid-start-v2/'
    fetched: 2026-12-30
  - id: npm-tanstack-start
    url: 'https://registry.npmjs.org/@tanstack/solid-start'
    fetched: 2026-12-30
  - id: paraglide-solid-guide
    url: 'https://paraglidejs.com/solid'
    fetched: 2026-12-30
  - id: paraglide-basics
    url: 'https://paraglidejs.com/basics'
    fetched: 2026-12-30
  - id: paraglide-strategy
    url: 'https://paraglidejs.com/strategy'
    fetched: 2026-12-30
  - id: paraglide-runtime
    url: 'https://unpkg.com/browse/@inlang/paraglide-js@3.5.1/dist/compiler/'
    fetched: 2026-12-30
  - id: paraglide-issue-525
    url: 'https://github.com/generaltranslation/paraglide-js/issues/525'
    fetched: 2026-12-30
  - id: npm-paraglide-solid
    url: 'https://registry.npmjs.org/@inlang/paraglide-js-solid'
    fetched: 2026-12-30
  - id: kit-ambient-types
    url: 'https://unpkg.com/@sveltejs/kit@2.70.4/src/types/ambient.d.ts'
    fetched: 2026-12-30
  - id: npm-vite-plugin-pwa
    url: 'https://registry.npmjs.org/vite-plugin-pwa'
    fetched: 2026-12-30
  - id: vite-pwa-dist
    url: 'https://unpkg.com/browse/vite-plugin-pwa@2.0.0/dist/'
    fetched: 2026-12-30
  - id: vite-pwa-docs
    url: 'https://vite-pwa-org.netlify.app/guide/inject-manifest.html'
    fetched: 2026-12-30
  - id: npm-ionicons
    url: 'https://registry.npmjs.org/ionicons'
    fetched: 2026-12-30
  - id: ionicons-license
    url: 'https://unpkg.com/ionicons@8.1.1/LICENSE'
    fetched: 2026-12-30
  - id: ionicons-svg
    url: 'https://unpkg.com/browse/ionicons@8.1.1/dist/svg/'
    fetched: 2026-12-30
  - id: npm-solid-icons
    url: 'https://registry.npmjs.org/solid-icons'
    fetched: 2026-12-30
  - id: solid-icons-readme
    url: 'https://unpkg.com/solid-icons@2.0.0/README.md'
    fetched: 2026-12-30
  - id: solid-icons-dist
    url: 'https://unpkg.com/browse/solid-icons@2.0.0/'
    fetched: 2026-12-30
  - id: npm-unplugin-icons
    url: 'https://registry.npmjs.org/unplugin-icons'
    fetched: 2026-12-30
  - id: unplugin-icons-solid
    url: 'https://github.com/unplugin/unplugin-icons/blob/main/src/core/compilers/solid.ts'
    fetched: 2026-12-30
  - id: unplugin-icons-442
    url: 'https://github.com/unplugin/unplugin-icons/pull/442'
    fetched: 2026-12-30
  - id: unplugin-icons-399
    url: 'https://github.com/unplugin/unplugin-icons/issues/399'
    fetched: 2026-12-30
  - id: npm-presence
    url: 'https://registry.npmjs.org/@solid-primitives/presence'
    fetched: 2026-12-30
  - id: presence-readme
    url: 'https://unpkg.com/@solid-primitives/presence@1.1.2/README.md'
    fetched: 2026-12-30
  - id: presence-changelog
    url: 'https://github.com/solidjs-community/solid-primitives/blob/main/packages/presence/CHANGELOG.md'
    fetched: 2026-12-30
  - id: npm-transition-group
    url: 'https://registry.npmjs.org/@solid-primitives/transition-group'
    fetched: 2026-12-30
  - id: transition-group-readme
    url: 'https://unpkg.com/@solid-primitives/transition-group@2.0.1/README.md'
    fetched: 2026-12-30
  - id: npm-solid-transition-group
    url: 'https://registry.npmjs.org/solid-transition-group'
    fetched: 2026-12-30
  - id: transition-group-pr-53
    url: 'https://github.com/solidjs-community/solid-transition-group/pull/53'
    fetched: 2026-12-30
  - id: npm-community-transition
    url: 'https://registry.npmjs.org/@solidjs-community/transition'
    fetched: 2026-12-30
  - id: bcd-starting-style
    url: 'https://github.com/mdn/browser-compat-data/blob/main/css/at-rules/starting-style.json'
    fetched: 2026-12-30
  - id: bcd-transition-behavior
    url: 'https://github.com/mdn/browser-compat-data/blob/main/css/properties/transition-behavior.json'
    fetched: 2026-12-30
  - id: npm-vite-plugin-solid
    url: 'https://registry.npmjs.org/vite-plugin-solid'
    fetched: 2026-12-30
  - id: npm-compiler-linux-gnu
    url: 'https://registry.npmjs.org/@solidjs/compiler-linux-x64-gnu/2.0.5'
    fetched: 2026-12-30
  - id: bun-pr-34475
    url: 'https://github.com/oven-sh/bun/pull/34475'
    fetched: 2026-12-30
  - id: bun-wasi-source
    url: 'https://github.com/oven-sh/bun/blob/bun-v1.5.0/src/js/node/wasi.ts'
    fetched: 2026-12-30
  - id: docker-bun-tags
    url: 'https://hub.docker.com/r/oven/bun/tags'
    fetched: 2026-12-30
  - id: npm-typescript-eslint
    url: 'https://registry.npmjs.org/typescript-eslint'
    fetched: 2026-12-30
  - id: ts-eslint-13496
    url: 'https://github.com/typescript-eslint/typescript-eslint/issues/13496'
    fetched: 2026-12-30
  - id: npm-eslint-plugin-solid
    url: 'https://registry.npmjs.org/eslint-plugin-solid'
    fetched: 2026-12-30
  - id: eslint-plugin-solid-readme
    url: 'https://unpkg.com/eslint-plugin-solid@0.20.1/README.md'
    fetched: 2026-12-30
  - id: eslint-plugin-solid-277
    url: 'https://github.com/solidjs/eslint-plugin-solid/issues/277'
    fetched: 2026-12-30
  - id: prettier-docs
    url: 'https://prettier.io/docs/'
    fetched: 2026-12-30
  - id: tailwind-compatibility
    url: 'https://tailwindcss.com/docs/compatibility'
    fetched: 2026-12-30
  - id: tailwind-functions
    url: 'https://tailwindcss.com/docs/functions-and-directives'
    fetched: 2026-12-30
  - id: npm-solid-js
    url: 'https://registry.npmjs.org/solid-js'
    fetched: 2026-12-30
  - id: local-repo
    url: 'https://github.com/janlucaklees/yuzukam/tree/6cdf9ed'
    fetched: 2026-12-30
  - id: solid-2-trial
    url: '../writing-solid-2/raw/2026-12-30-trial.md'
    fetched: 2026-12-30
---

# Libraries and tooling for a client app in Solid 2

## Summary

- **Build blocker first:** `@solidjs/compiler` has no musl binary, and its WASI fallback fails under Bun because Bun 1.5.0 lacks `WASI.initialize()`. An Alpine + Bun build stage will fail. Use a glibc Bun image or run Vite under Node in the build stage.
- **iPhone video:** the WebKit bug hits Solid 2.0.6's compiled `<video>` too. By source tags it is fixed in Safari/iOS 27.3 (14 December 2026), and 27.0 to 27.2 stay affected. Create the element with `document.createElement("video")`. Svelte avoids the bug, so a straight port would introduce it.
- **Recommended stack:** `@solidjs/vite-plugin` 3.0.1 (native compiler, no start mode), three HTML entries without a router, Paraglide with `overwriteGetLocale` reading a signal, a small own Vite plugin for the worker list, copied SVG icons, `@solid-primitives/presence` 1.1.2, and CSS modules.
- **With a server of its own**, which was decided for this app on the day of this research, the advice on pages (b) and start mode (c) is replaced by the entry `solid-2-server-rendering`.
- **SSR later:** `@solidjs/start` 2.2.6 is Solid 1 only. Its successor is `start: true, ssr: true` in `@solidjs/vite-plugin`.
- **TypeScript:** stay on 6.0.x while typescript-eslint is used. ESLint 10 works with `eslint-plugin-solid/configs/v2`.

## Findings

### a) WebKit video bug

**Cause.** WebKit added a viewport observer to every `<video>` at construction. The observer stayed bound to the old document when the element moved to a new one, so the video believed it was off screen. WebKit says this "notably applies to frameworks that parse HTML in an inert document" [@webkit-fix-commit]. Bug 320979 was closed as a duplicate of 323213, which is marked fixed by 320405@main [@webkit-320979; @webkit-323213].

**Fixed in which version.**

- The observer hand-over is missing in source tag WebKit-7625.2.8 [@webkit-tag-7625]. It is present in WebKit-7626.1.17 [@webkit-tag-7626].
- Apple lists Safari 27.2 as build 20625.2.8 [@safari-27-2-notes]. Safari 27.3, released 14 December 2026, is build 20626.1.17 [@safari-27-3-notes].
- Inference, checked twice against the source tags: iOS 27.0 to 27.2 are affected and 27.3 is the first fixed release [@webkit-tag-7625; @webkit-tag-7626; @safari-27-2-notes; @safari-27-3-notes].
- I found neither bug's radar number in Apple's 27.3 notes [@safari-27-3-notes]. The Solid issue is still open [@solid-issue-2969].
- The last device report, on 27.0 on 14 September, still showed black video and asked whether the fix is complete [@webkit-323213].

**Does it hit Solid 2?** Yes, by source [@solid-web-dist].

- The report used Solid 1.9.11 [@solid-issue-2969]. It carries over because `template()` in `@solidjs/web` 2.0.6 still returns `node.cloneNode(true)`, and uses `document.importNode` only when the template flag is 1 [@solid-web-dist].
- The compiler sets that flag for custom elements, elements with an `is` attribute, and `img`/`iframe` with `loading`. There is no exception for `video` [@solid-compiler-element; @solid-babel-element].
- Would `importNode` help? Inference: yes. WebKit's `importNode` clones straight into the target document, so the element never migrates [@webkit-document-cpp; @webkit-fix-commit]. No device test of this was found.

**Does Svelte 5 have it?** By source, no [@svelte-regular-element].

- Svelte 5.56.0 forces `importNode` for `video`, with the comment that WebKit needs it for autoplay to work correctly [@svelte-regular-element]. A later change uses `importNode` everywhere [@svelte-pr-19561].
- My search of Svelte's issue tracker found no report of this bug, which fits [@svelte-regular-element].

**Older occurrence.** Issue 1408 (iOS 14) had the same symptom. It was closed as stale, and creating the video in code was the working fix there too [@solid-issue-1408].

| Workaround                                                 | Avoids cloning?                                               | Evidence                                                                     | Source                              |
| ---------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------- |
| `document.createElement("video")`, inserted as a JSX child | Yes                                                           | Tested on device by the reporter; a second team is applying it in production | [@solid-issue-2969; @webkit-320979] |
| `<Dynamic component="video">`                              | Yes at runtime: a string tag goes to `document.createElement` | Source only, no device test                                                  | [@solid-web-dist]                   |
| Static `is` attribute to force `importNode`                | Yes, by the compiler flag                                     | Source only, a hack                                                          | [@solid-compiler-element]           |

**Recommendation:** a small `Video` component around `document.createElement("video")` [@solid-issue-2969; @webkit-320979].

- With `<Dynamic>`, pass the stream as `prop:srcObject`. A plain `srcObject` prop falls through to `setAttribute` [@solid-web-dist].
- Create a new element per stream. A second Safari 27 bug paints the preview at about 56% size when a second camera stream is assigned to the same `<video>` [@webkit-330932]. Its fix reached Apple's 7626 branch on 8 December; I could not tie it to a release [@webkit-330932].

### b) Three static pages

| Option                        | State                                                          | Fit                                          | Source                 |
| ----------------------------- | -------------------------------------------------------------- | -------------------------------------------- | ---------------------- |
| Several HTML entries in Vite  | Documented Vite feature; output follows the source file's path | Best: real `privacy.html` and `imprint.html` | [@vite-build-guide]    |
| `@solidjs/router` 2.0.1       | Stable since 17 November, last release 20 November             | Works, but adds unused features              | [@npm-solid-router]    |
| Switch on `location.pathname` | No dependency                                                  | Needs a server fallback or copied HTML files | [@solid-router-readme] |

- **Multi-page build:** Vite ignores the entry name and uses the resolved file id for HTML output [@vite-build-guide]. The dev server rewrites `/privacy` to `/privacy.html` when that file exists [@vite-html-fallback]. So today's file names are kept.
- **Trade-off:** inference: moving between pages becomes a full page load [@vite-build-guide].
- **Router and `filesystem-routing`:** it is an optional peer dependency [@npm-solid-router]. Only the file-system route modules (`fs`, `fsServer`) import it [@solid-router-dist].
- **Router bugs:** 11 issues opened since October are still open [@solid-router-issues]. One reports that reading a search param warns with solid-js 2.0.5 and later [@solid-router-767].
- **Router on static hosting:** its README says a client-only deployment must redirect other URLs to the index page [@solid-router-readme].
- **Router size:** the unminified, un-tree-shaken main file is 188 KB, about 60 KB gzipped. Real bundle cost is unmeasured [@solid-router-dist].
- **CSP:** I found no inline-script creation in the router's shipped files [@solid-router-dist]. Inference: HTML entries that reference only external module scripts need no hash.
- **Existing test:** the project's server test requires at least one `sha256-` entry in `script-src`, so it must change if no inline script remains [@local-repo].

**Recommendation:** three HTML entries, no router [@vite-build-guide; @vite-html-fallback].

### c) SolidStart and SSR

- `@solidjs/start` 2.2.6 (28 December 2026) needs `solid-js ^1.9.15` and a router below 2.0, so it does not support Solid 2 [@npm-solid-start]. Its announcement says "SolidStart v2 is built for Solid v1" [@solid-start-2281].
- InfoQ reports that SolidStart moved into maintenance mode and quotes the Solid 2.0 RC: "Start mode replaces SolidStart" [@infoq-solid-start].
- The Vite plugin README calls start mode the application layer "in place of SolidStart". `ssr: true` gives streaming SSR, and the server bundle exports `handleRequest` and a `{ fetch }` object usable by Bun [@solid-vite-plugin-readme].
- The official `fullstack` template uses this path [@solid-templates-readme].
- TanStack Start is an alternative, but its 2.0 line is still a release candidate (2.0.0-rc.12) [@npm-tanstack-start].

**For an app without a server of its own, start mode does not fit.** Client start mode is marked experimental and prerenders one `index.html` for all routes, which conflicts with three real files [@solid-vite-plugin-readme].

### d) Paraglide without reload

- **Official position:** Paraglide has a Solid guide whose template uses Solid 2. Its language switcher reloads the page [@paraglide-solid-guide].
- `setLocale(locale, { reload: false })` is described as a client-only escape hatch. It does not re-render, and does not update `<html lang>` or the title [@paraglide-basics].
- The docs allow it for a fully client-rendered surface that must preserve in-memory work, such as a real-time workspace. They exclude SSG and hydrated documents, the `url` strategy and per-locale builds [@paraglide-basics]. Inference: a live monitor rendered only in the client fits that exception.
- **Mechanism:** every compiled message evaluates `options.locale ?? getLocale()` when called [@paraglide-runtime]. `overwriteGetLocale(fn)` replaces that function [@paraglide-runtime; @paraglide-strategy].
- If `fn` reads a Solid signal, each `m.x()` inside JSX follows the change without a remount, and the elements stay; our trial shows it [@solid-2-trial]. The app already does this with a Svelte store on `overwriteGetLocale` [@local-repo]. No published Solid example was found.

**Traps in Solid 2**

- A message read at the top of a component body does not update, and warns `STRICT_READ_UNTRACKED`. Read it in JSX or a memo [@solid-cheatsheet].
- After a setter, reads return the old value until the next microtask or `flush()` [@solid-cheatsheet]. Inference: set `document.documentElement.lang` and the title in an effect, not right after the setter.
- Module-level constants such as `const title = m.title()` stay in the old language [@paraglide-solid-guide].
- A reader who wanted reactive switching was told to implement reactivity themselves [@paraglide-issue-525].

**Avoid a keyed remount.** Inference: it would recreate the `<video>` elements, which is the interruption the app wants to avoid [@local-repo].

`@inlang/paraglide-js-solid` 1.0.6 accepts Solid 2 [@npm-paraglide-solid]. It is only needed for messages with markup [@paraglide-solid-guide].

### e) Service worker list

**What must be reproduced.** The current worker uses `build`, `files` and `version`, and precaches only `build` plus `files` [@local-repo]. In SvelteKit 2.70.4 these are Vite's output, the static directory and a version for cache names. Prerendered pages are a separate list, `prerendered` [@kit-ambient-types]. So HTML is not precached today; it enters the cache when fetched [@local-repo; @kit-ambient-types].

| Option                                   | For                                    | Against                                 | Source                                 |
| ---------------------------------------- | -------------------------------------- | --------------------------------------- | -------------------------------------- |
| Own small Vite plugin                    | Same three values, no extra dependency | You maintain it                         | [@vite-plugin-api]                     |
| `vite-plugin-pwa` 2.0.0 `injectManifest` | Supports Vite 8, maintained            | Pulls in workbox; different list format | [@npm-vite-plugin-pwa; @vite-pwa-dist] |
| Separate script after the build          | Simplest to understand                 | Not part of `vite build`                | [@vite-plugin-api]                     |

- **vite-plugin-pwa and workbox:** `workbox-build` and `workbox-window` are hard dependencies [@npm-vite-plugin-pwa]. The plugin calls workbox's `injectManifest` on the built worker, with `self.__WB_MANIFEST` as the placeholder [@vite-pwa-dist].
- The docs show that placeholder with `workbox-precaching` [@vite-pwa-docs]. Inference: a hand-written worker can read the array itself, but gets no `version` constant.
- **Its defaults to switch off:** it adds a web manifest and a registration script. The `inline` mode writes an inline script, which a hash-only `script-src` would block unless hashed [@vite-pwa-dist].
- **Third parties:** I saw nothing in the inspected code that makes the app request a CDN; single-sourced and not run [@vite-pwa-dist].

**Recommendation:** the own plugin. Inference on design: after Vite has written the output, walk the output folder. It then holds hashed files, copied static files and HTML. Exclude the worker itself, hash the contents for `version`, and write all three into the worker. Decide explicitly whether to add the three HTML files, since that improves on today's behaviour. Worker registration must also be written by hand [@vite-plugin-api; @kit-ambient-types].

### f) Icons

| Option                                     | State                                        | Notes                                  | Source                                     |
| ------------------------------------------ | -------------------------------------------- | -------------------------------------- | ------------------------------------------ |
| Copy the SVGs in use (ten) into components | Ionicons 8.1.1, MIT                          | No dependency; keep the licence notice | [@npm-ionicons; @ionicons-license]         |
| `unplugin-icons` 24.0.1                    | Active; Solid 2 types added 12 December      | Good if the set grows                  | [@npm-unplugin-icons; @unplugin-icons-442] |
| `solid-icons` 2.0.0                        | Released 18 November; supports Solid 1 and 2 | Contains Ionicons 8.0.13, not 5        | [@npm-solid-icons; @solid-icons-readme]    |

- **solid-icons tree-shaking:** it is marked side-effect free [@npm-solid-icons]. The Ionicons pack is one 809 KB file, and the README recommends an extra Vite plugin to keep the dev server from scanning it [@solid-icons-dist; @solid-icons-readme].
- **solid-icons and CSP:** each icon sets `overflow: visible` through a style object [@solid-icons-dist]. The project's policy already allows `style-src 'unsafe-inline'`, so inline styles are not blocked today [@local-repo].
- **unplugin-icons:** its Solid compiler only wraps the SVG as JSX with spread props [@unplugin-icons-solid]. An open issue reports icons compiled for React instead of Solid with the older `vite-plugin-solid` [@unplugin-icons-399]. I did not find it confirmed for the new plugin.
- The Ionicons SVGs I checked carry a class but no style attribute [@ionicons-svg].

**Recommendation:** copy the ten files [@npm-ionicons; @ionicons-license].

### g) Enter and exit transitions

| Option                                     | Solid 2 state                                  | Exit animation                  | Source                                                 |
| ------------------------------------------ | ---------------------------------------------- | ------------------------------- | ------------------------------------------------------ |
| `@solid-primitives/presence` 1.1.2         | Peer `solid-js ^2.0.0`, released 20 December   | Yes, delayed unmount            | [@npm-presence; @presence-readme]                      |
| `@solid-primitives/transition-group` 2.0.1 | Peer Solid 2, released 18 December             | Yes, through `onExit(el, done)` | [@npm-transition-group; @transition-group-readme]      |
| `solid-transition-group` 0.3.0             | Solid 1 only; the port is an open pull request | Not usable yet                  | [@npm-solid-transition-group; @transition-group-pr-53] |
| `@starting-style` plus `allow-discrete`    | No library                                     | Not in Firefox                  | [@bcd-transition-behavior; @bcd-starting-style]        |

- `@solidjs-community/transition` does not exist on the registry [@npm-community-transition].
- **CSS-only gap:** Safari supports `@starting-style` from 17.5, Chrome from 117, Firefox from 129 [@bcd-starting-style]. Transitioning `display` works from Safari 18 and Chrome 117, but not in Firefox [@bcd-transition-behavior]. Inference: in Firefox the panel fades in but disappears at once.
- `createPresence` exposes mounted, visible and exiting states with a fixed duration [@presence-readme]. Since 1.1.0 it can instead wait for the element's real animations [@presence-changelog].

**Recommendation:** `createPresence` with plain CSS transitions for the 750 ms fade and slide. The project labels it stage 0, its earliest maturity badge [@presence-readme]. If that is a concern, inference: a delayed unmount is small enough to write yourself.

### h) Compiler and tooling

**Plugin.** `vite-plugin-solid` 2.11.17 is for Solid 1 (`solid-js ^1.7.2`) [@npm-vite-plugin-solid]. It "has moved to" `@solidjs/vite-plugin`, which supports Vite 8 and 9 [@solid-vite-plugin-readme].

**Native or Babel.** Native is the default. `compiler: "babel"` switches only the JSX transform; every other pass stays native [@solid-vite-plugin-readme]. So Babel does not solve the Alpine problem [@solid-issue-3195].

**Alpine/musl**

- Optional dependencies of `@solidjs/compiler` 2.0.5 are darwin x64/arm64, linux x64/arm64 **gnu**, win32 x64 and `wasm32-wasi` [@solid-compiler-package]. The linux x64 package declares glibc [@npm-compiler-linux-gnu].
- The README lists the same platforms and describes WASI as the fallback [@solid-compiler-readme].
- An Alpine + Bun user got `o.initialize is not a function`. The maintainer confirmed that Alpine cannot load the glibc addon, that Node implements `WASI.initialize()` and that Bun did not. The supported workaround is to run the build under Node. Musl binaries were declined [@solid-issue-3195].
- Bun's fix was closed unmerged as stale on 17 November [@bun-pr-34475]. The `node:wasi` source at the bun-v1.5.0 tag still has no `initialize` [@bun-wasi-source].
- The project's builder stage uses `oven/bun:1.5.0-alpine` [@local-repo]. A `1.5.0-debian` image exists [@docker-bun-tags]. Our trial confirms it: the build works in `oven/bun:1-slim` with Bun 1.5.0 and in this project's Nix shell, and fails in `oven/bun:1.5.0-alpine` [@solid-2-trial].

**TypeScript**

- The official template uses `"jsx": "preserve"`, `"jsxImportSource": "@solidjs/web"`, `moduleResolution: "bundler"` and TypeScript 7 with oxlint [@solid-template-basic].
- typescript-eslint 8.79.0 requires `typescript <6.1.0` [@npm-typescript-eslint]. With only TypeScript 7 installed it throws on load, and typed linting on 7 is experimental [@ts-eslint-13496]. So keep 6.0.x.

**ESLint.** `eslint-plugin-solid` 0.20.1 accepts ESLint 9 and 10 [@npm-eslint-plugin-solid]. For Solid 2, import `eslint-plugin-solid/configs/v2`, and set the TypeScript parser for `.ts`/`.tsx` yourself [@eslint-plugin-solid-readme]. Known bug: the `no-destructure` autofix breaks shorthand properties [@eslint-plugin-solid-277].

**Prettier.** It lists JSX and TypeScript as built-in languages [@prettier-docs]. Inference: TSX needs no plugin.

### i) Scoped styles

- CSS modules are the direct replacement. The Solid plugin inlines a module class used directly in JSX into the template during builds [@solid-vite-plugin-readme].
- `@apply` inside a CSS module needs `@reference` to the main stylesheet [@tailwind-functions]. Tailwind advises against combining CSS modules with Tailwind, because each module is processed separately and slows the build. It suggests plain CSS variables instead of `@apply` [@tailwind-compatibility].
- Solid's experimental `.tsrx` format has scoped `<style>` blocks [@solid-compiler-readme]. Inference: too early for this app.

**Recommendation:** utilities first; CSS modules with `var(--…)` only for keyframes and complex selectors [@tailwind-compatibility].

## Insights

- **The port itself creates the iPhone risk.** Svelte special-cases `video` and Solid does not, so the same markup changes behaviour on iOS 27.0 to 27.2 [@svelte-regular-element; @solid-compiler-element].
- **The workaround should outlive iOS 27.3.** The same symptom appeared on iOS 14 and again on iOS 27, and Svelte keeps its rule for a separate autoplay reason [@solid-issue-1408; @solid-issue-2969; @svelte-regular-element].
- **The build image is a harder constraint than any library choice.** Both compiler modes need the native package, so no plugin option avoids it [@solid-vite-plugin-readme; @solid-issue-3195].
- **The framework layer moved into the Vite plugin.** Starting with the plain plugin keeps the later SSR path open without `@solidjs/start` [@solid-vite-plugin-readme; @infoq-solid-start].
- **Low-level packages reached Solid 2 before finished components.** `presence` and `transition-group` are ported, while `solid-transition-group` waits in a pull request [@npm-presence; @npm-transition-group; @transition-group-pr-53].
- **Paraglide's direction is away from reactive switching.** Its docs steer users to page reloads, so the no-reload path is self-maintained [@paraglide-basics; @paraglide-strategy].

## Strongest objection

Solid 2.0.0 is only six weeks old (17 November 2026) and already at 2.0.6, and its compiler maintainers declined musl support, so this stack trades a working Svelte app for young tooling and a changed build image [@npm-solid-js; @solid-issue-3195]. Still open: no device test confirms the fix on iOS 27.3, and the workaround was not tried on an iPhone with Solid 2 [@webkit-323213; @solid-issue-2969].

## Discarded approaches

| Approach | Why dropped | Date |
| -------- | ----------- | ---- |

## Open questions

- Does an iPhone show the picture with Solid 2 when the element comes from `document.createElement`? Not tried, on neither 27.2 nor 27.3.
- The same `<video>` given a second camera stream may be drawn too small in Safari 27 (WebKit bug 330932). In which release is that fixed? Switching the camera on an iPhone would show it.
- Icons and a settings animation written by hand were preferred for this app over the packages compared here; see the design of the rewrite in `docs/superpowers/specs/`.

## Timeline

- 2026-12-30 - initial entry
