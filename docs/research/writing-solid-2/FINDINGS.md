---
topic: writing-solid-2
created: 2026-12-30
last_verified: 2026-12-30
status: active
depth: deep
anchors: required
related: [solid-2-libraries, solid-2-server-rendering]
sources:
  - id: solid-cheatsheet
    url: 'https://unpkg.com/solid-js@2.0.6/CHEATSHEET.md'
    fetched: 2026-12-30
  - id: solid-agent-skill
    url: 'https://unpkg.com/solid-js@2.0.6/skills/solid-2.0/SKILL.md'
    fetched: 2026-12-30
  - id: diagnostics-skill
    url: 'https://unpkg.com/solid-js@2.0.6/skills/reactivity-diagnostics/SKILL.md'
    fetched: 2026-12-30
  - id: diagnostics-json
    url: 'https://unpkg.com/solid-js@2.0.6/diagnostics.json'
    fetched: 2026-12-30
  - id: signals-dev-source
    url: 'https://unpkg.com/@solidjs/signals@2.0.6/dist/dev.js'
    fetched: 2026-12-30
  - id: signals-shared-source
    url: 'https://unpkg.com/@solidjs/signals@2.0.6/dist/dev-shared.js'
    fetched: 2026-12-30
  - id: signals-prod-source
    url: 'https://unpkg.com/@solidjs/signals@2.0.6/dist/prod/core/scheduler.js'
    fetched: 2026-12-30
  - id: signals-prod-core
    url: 'https://unpkg.com/@solidjs/signals@2.0.6/dist/prod/core/core.js'
    fetched: 2026-12-30
  - id: web-dev-source
    url: 'https://unpkg.com/@solidjs/web@2.0.6/dist/web.dev.js'
    fetched: 2026-12-30
  - id: web-jsx-types
    url: 'https://unpkg.com/@solidjs/web@2.0.6/types/jsx-properties.d.ts'
    fetched: 2026-12-30
  - id: web-changelog
    url: 'https://unpkg.com/@solidjs/web@2.0.6/CHANGELOG.md'
    fetched: 2026-12-30
  - id: migration-guide
    url: 'https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/MIGRATION.md'
    fetched: 2026-12-30
  - id: rfc-reactivity
    url: 'https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/01-reactivity-batching-effects.md'
    fetched: 2026-12-30
  - id: rfc-ownership
    url: 'https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/02-signals-derived-ownership.md'
    fetched: 2026-12-30
  - id: rfc-control-flow
    url: 'https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/03-control-flow.md'
    fetched: 2026-12-30
  - id: rfc-stores
    url: 'https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/04-stores.md'
    fetched: 2026-12-30
  - id: rfc-dom
    url: 'https://github.com/solidjs/solid/blob/main/documentation/solid-2.0/07-dom.md'
    fetched: 2026-12-30
  - id: docs-reactivity
    url: 'https://docs.solidjs.com/concepts/reactivity'
    fetched: 2026-12-30
  - id: docs-components
    url: 'https://docs.solidjs.com/concepts/components-and-jsx'
    fetched: 2026-12-30
  - id: docs-async
    url: 'https://docs.solidjs.com/concepts/async-reactivity'
    fetched: 2026-12-30
  - id: docs-boundaries
    url: 'https://docs.solidjs.com/concepts/boundaries'
    fetched: 2026-12-30
  - id: docs-on-settled
    url: 'https://docs.solidjs.com/reference/solid-js/lifecycle-actions/on-settled'
    fetched: 2026-12-30
  - id: docs-create-effect
    url: 'https://docs.solidjs.com/reference/solid-js/reactivity/create-effect'
    fetched: 2026-12-30
  - id: docs-on-cleanup
    url: 'https://docs.solidjs.com/reference/solid-js/advanced/specialized-reactivity/on-cleanup'
    fetched: 2026-12-30
  - id: docs-show
    url: 'https://docs.solidjs.com/reference/solid-js/components-jsx/show'
    fetched: 2026-12-30
  - id: docs-for
    url: 'https://docs.solidjs.com/reference/solid-js/components-jsx/for'
    fetched: 2026-12-30
  - id: docs-children
    url: 'https://docs.solidjs.com/reference/solid-js/components-context/children'
    fetched: 2026-12-30
  - id: docs-create-store
    url: 'https://docs.solidjs.com/reference/solid-js/stores/create-store'
    fetched: 2026-12-30
  - id: docs-is-wrappable
    url: 'https://docs.solidjs.com/reference/solid-js/advanced/store-advanced/is-wrappable'
    fetched: 2026-12-30
  - id: docs-mark-raw
    url: 'https://docs.solidjs.com/reference/solid-js/advanced/store-advanced/mark-raw'
    fetched: 2026-12-30
  - id: docs-halted
    url: 'https://docs.solidjs.com/reference/solid-js/diagnostics/reactivity-halted'
    fetched: 2026-12-30
  - id: docs-integrate
    url: 'https://docs.solidjs.com/guides/integrate-non-solid-code'
    fetched: 2026-12-30
  - id: docs-testing
    url: 'https://docs.solidjs.com/guides/testing'
    fetched: 2026-12-30
  - id: docs-ai-tools
    url: 'https://docs.solidjs.com/guides/ai-tools'
    fetched: 2026-12-30
  - id: docs-debugging
    url: 'https://docs.solidjs.com/guides/debugging-reactivity'
    fetched: 2026-12-30
  - id: docs-avoid-effects
    url: 'https://docs.solidjs.com/guides/avoid-unnecessary-effects'
    fetched: 2026-12-30
  - id: docs-state
    url: 'https://docs.solidjs.com/guides/state-management'
    fetched: 2026-12-30
  - id: eslint-plugin-readme
    url: 'https://unpkg.com/eslint-plugin-solid@0.20.1/README.md'
    fetched: 2026-12-30
  - id: vite-plugin-readme
    url: 'https://unpkg.com/@solidjs/vite-plugin@3.0.1/README.md'
    fetched: 2026-12-30
  - id: compiler-readme
    url: 'https://unpkg.com/@solidjs/compiler@2.0.5/README.md'
    fetched: 2026-12-30
  - id: diagnostics-readme
    url: 'https://unpkg.com/@solidjs/diagnostics@2.0.6/README.md'
    fetched: 2026-12-30
  - id: npm-testing-library
    url: 'https://registry.npmjs.org/@solidjs/testing-library'
    fetched: 2026-12-30
  - id: npm-solid-js
    url: 'https://registry.npmjs.org/solid-js'
    fetched: 2026-12-30
  - id: npm-primitives-map
    url: 'https://registry.npmjs.org/@solid-primitives/map'
    fetched: 2026-12-30
  - id: primitives-map
    url: 'https://unpkg.com/@solid-primitives/map@1.0.2/README.md'
    fetched: 2026-12-30
  - id: primitives-storage
    url: 'https://registry.npmjs.org/@solid-primitives/storage'
    fetched: 2026-12-30
  - id: primitives-media
    url: 'https://registry.npmjs.org/@solid-primitives/media'
    fetched: 2026-12-30
  - id: primitives-timer
    url: 'https://registry.npmjs.org/@solid-primitives/timer'
    fetched: 2026-12-30
  - id: primitives-websocket
    url: 'https://registry.npmjs.org/@solid-primitives/websocket'
    fetched: 2026-12-30
  - id: primitives-event-listener
    url: 'https://registry.npmjs.org/@solid-primitives/event-listener'
    fetched: 2026-12-30
  - id: long-hold-post
    url: 'https://www.solidjs.com/blog/solid-2-0-the-long-hold/'
    fetched: 2026-12-30
  - id: hn-solid-two
    url: 'https://news.ycombinator.com/item?id=50536387'
    fetched: 2026-12-30
  - id: devto-catch-up
    url: 'https://dev.to/kirill_novgorodtsev_f9433/still-playing-catch-up-a-look-at-solid-2-125o'
    fetched: 2026-12-30
  - id: flamewolf-gist
    url: 'https://gist.github.com/FlameWolf/7b3be7acb06775f02ea4a57297a43bc8'
    fetched: 2026-12-30
  - id: kolu-solid-two-pr
    url: 'https://github.com/juspay/kolu/pull/2438'
    fetched: 2026-12-30
  - id: kolu-206-pr
    url: 'https://github.com/juspay/kolu/pull/2489'
    fetched: 2026-12-30
  - id: openclaw-lessons
    url: 'https://github.com/openclaw/openclaw/blob/main/.agents/skills/solid/references/lessons.md'
    fetched: 2026-12-30
  - id: khmm-skills
    url: 'https://github.com/khmm12/solidjs-v2-skills'
    fetched: 2026-12-30
  - id: ai-driven-discussion
    url: 'https://github.com/solidjs/solid/discussions/4091'
    fetched: 2026-12-30
  - id: input-reset-discussion
    url: 'https://github.com/solidjs/solid/discussions/4496'
    fetched: 2026-12-30
  - id: untracked-read-discussion
    url: 'https://github.com/solidjs/solid/discussions/5309'
    fetched: 2026-12-30
  - id: solid-issues
    url: 'https://github.com/solidjs/solid/issues'
    fetched: 2026-12-30
  - id: issue-2969
    url: 'https://github.com/solidjs/solid/issues/2969'
    fetched: 2026-12-30
  - id: issue-3167
    url: 'https://github.com/solidjs/solid/issues/3167'
    fetched: 2026-12-30
  - id: issue-3928
    url: 'https://github.com/solidjs/solid/issues/3928'
    fetched: 2026-12-30
  - id: issue-4184
    url: 'https://github.com/solidjs/solid/issues/4184'
    fetched: 2026-12-30
  - id: issue-5208
    url: 'https://github.com/solidjs/solid/issues/5208'
    fetched: 2026-12-30
  - id: issue-5376
    url: 'https://github.com/solidjs/solid/issues/5376'
    fetched: 2026-12-30
  - id: issue-5559
    url: 'https://github.com/solidjs/solid/issues/5559'
    fetched: 2026-12-30
  - id: issue-5608
    url: 'https://github.com/solidjs/solid/issues/5608'
    fetched: 2026-12-30
  - id: issue-5649
    url: 'https://github.com/solidjs/solid/issues/5649'
    fetched: 2026-12-30
  - id: issue-5669
    url: 'https://github.com/solidjs/solid/issues/5669'
    fetched: 2026-12-30
  - id: issue-5683
    url: 'https://github.com/solidjs/solid/issues/5683'
    fetched: 2026-12-30
  - id: issue-5688
    url: 'https://github.com/solidjs/solid/issues/5688'
    fetched: 2026-12-30
  - id: issue-5691
    url: 'https://github.com/solidjs/solid/issues/5691'
    fetched: 2026-12-30
  - id: webkit-323213
    url: 'https://bugs.webkit.org/show_bug.cgi?id=323213'
    fetched: 2026-12-30
  - id: webkit-27-3
    url: 'https://github.com/WebKit/WebKit/blob/WebKit-7626.1.17/Source/WebCore/html/HTMLVideoElement.cpp'
    fetched: 2026-12-30
  - id: webkit-fix-commit
    url: 'https://github.com/WebKit/WebKit/commit/61b11e2e9afe'
    fetched: 2026-12-30
  - id: svelte-state
    url: 'https://svelte.dev/docs/svelte/$state'
    fetched: 2026-12-30
  - id: svelte-effect
    url: 'https://svelte.dev/docs/svelte/$effect'
    fetched: 2026-12-30
  - id: svelte-reactivity
    url: 'https://svelte.dev/docs/svelte/svelte-reactivity'
    fetched: 2026-12-30
  - id: svelte-lifecycle
    url: 'https://svelte.dev/docs/svelte/lifecycle-hooks'
    fetched: 2026-12-30
  - id: solid-2-trial
    url: 'raw/2026-12-30-trial.md'
    fetched: 2026-12-30
raw:
  - path: raw/2026-12-30-trial.md
    note: own trial of Solid 2.0.6 in Chromium, development and production build
    added: 2026-12-30
---

# Writing Solid 2 well

## Summary

- Solid 2 components run once, and writes land later: `setX(1); x()` still returns the old value until the microtask or `flush()`. Effects are two functions: a tracked compute, and an untracked apply that returns a cleanup or nothing.
- The most dangerous trap for a monitor app: an uncaught throw in an effect's apply half, with no `<Errored>` above it, stops all reactivity until reload, in production too. Second: an effect re-runs its cleanup and apply even when the computed value is equal, so put a `createMemo` in front of sockets, streams and timers.
- Most mistakes throw or warn only in development; production silently keeps stale reads and lets misplaced writes through. Run tests against the dev build and treat diagnostics as failures.
- Test on a real iPhone first: iOS 27.0 to 27.2 show a black picture for `<video>` elements made from Solid JSX with a MediaStream. It was reported on Solid 1; 2.0.6 creates elements the same way, and no test on 2.x was found.
- 2.0.6 has a known hang (#5649), and fixes for it and others were completed only after its release. Six patch releases came in about five weeks: pin exact versions.
- Coding agents need help: feed them the cheatsheet and skills shipped in `solid-js`, the v2 lint config, and the dev diagnostics.

## Findings

### a) Signals, batching, flush, writes in effects and memos

`setCount(1)` stages the value; a plain read returns the old one until the microtask flush or an explicit `flush()` [@solid-cheatsheet; @rfc-reactivity]. The updater form `setCount(c => c + 1)` sees the staged value, so several updates in one handler add up [@solid-cheatsheet; @docs-reactivity]. `batch` is gone because everything is batched [@migration-guide; @solid-cheatsheet]. A real migration hit this: a handler closed an edit mode, then navigated, and the guard still saw "editing" [@flamewolf-gist]. Another project had to rebuild its local patches so that quick successive ones build on each other [@kolu-206-pr].

```tsx
setOpen(true);
flush(); // needed only because the next line reads the DOM
inputEl.focus();
```

Use `flush()` for DOM work right after a write and in tests, not as a habit [@solid-cheatsheet; @docs-testing]. Inside an effect's apply it does nothing and warns; inside `onSettled` it throws in development [@diagnostics-json; @signals-dev-source].

| Where you write a signal                                | Allowed?                                                                              | Anchor                                      |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------- |
| Event handler, timer, websocket or WebRTC callback      | Yes, there is no owner                                                                | [@solid-cheatsheet; @docs-integrate]        |
| Effect apply half, `onSettled`, cleanup                 | Yes; an apply write costs a second pass, so derive instead where possible             | [@solid-cheatsheet; @docs-avoid-effects]    |
| Component body, memo, effect compute                    | Throws in development (`REACTIVE_WRITE_IN_OWNED_SCOPE`); `untrack` does not exempt it | [@solid-cheatsheet; @diagnostics-json]      |
| Same places, signal created with `{ ownedWrite: true }` | Yes, an opt-in for internal signals                                                   | [@solid-cheatsheet; @signals-shared-source] |

The docs disagree on where `ownedWrite` goes: the diagnostics skill says on the setter call, while the source reads it from the options given when the signal is created [@diagnostics-skill; @signals-shared-source]. inference: production does not check at all; the production core stores the flag, but no code there tests it [@signals-prod-core].

- `createSignal(fn)` creates a writable derived signal, not a signal holding a function [@solid-cheatsheet; @migration-guide].
- Memos skip equal results with `===`; effects do not compare, so cleanup and apply re-run whenever the compute re-runs [@issue-4184; @openclaw-lessons].
- If a write feeds an async memo, all writes of that frame are held until it resolves; `onFlush` keeps one out [@solid-cheatsheet; @docs-async].

```tsx
// Wrong: any settings change restarts the socket
createEffect(
	() => settings().room,
	(room) => {
		const s = connect(room);
		return () => s.close();
	},
);
// Right: only a changed room does
const room = createMemo(() => settings().room);
createEffect(room, (r) => {
	const s = connect(r);
	return () => s.close();
});
```

### b) Effects, cleanup, lifecycle and order

`createEffect(compute, apply)`: only the compute tracks, and apply receives its result [@docs-create-effect; @solid-cheatsheet]. A missing second function throws `MISSING_EFFECT_FN` [@diagnostics-json]. `{ defer: true }` skips the first run [@docs-create-effect].

**Arrow return trap.** Apply may return only a cleanup function or `undefined` [@docs-create-effect]. `v => setDraft(v)` returns a value, so development throws [@signals-dev-source; @issue-5208]. In 2.0.4 production this froze the page one update later; since then production drops the value [@issue-5208; @kolu-solid-two-pr]. inference: `() => video.play()` and an `async` apply or `onSettled` callback fail the same check, because they return a Promise [@issue-5208; @flamewolf-gist]. Use braces.

**Halt trap.** Compute errors go to the `error` handler of an `{ effect, error }` bundle [@docs-create-effect; @signals-dev-source]. Apply errors do not: they go to the nearest `<Errored>`, and without one the whole reactive system halts until reload, also in production [@docs-halted; @signals-prod-source]. The effect page's own introduction claims the bundle covers both halves, which its details and the source contradict [@docs-create-effect; @signals-dev-source]. Our trial confirms it in both builds: an error in apply, in a cleanup, in `onSettled` or in a memo that is shown freezes the page, an error in the compute half or in an event handler does not, and an `<Errored>` around the component limits it to that component [@solid-2-trial]. inference: so put `try/catch` around browser API calls in apply, an `<Errored>` around each part that may fail on its own, and one at the outside of the app [@docs-halted; @solid-2-trial].

| Tool                  | Use                                                                                                          | Anchor                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------- |
| `createEffect`        | Side effects after the DOM is updated                                                                        | [@docs-create-effect]                 |
| `createRenderEffect`  | Same split, runs while rendering, before the DOM is attached; for library plumbing                           | [@solid-cheatsheet; @rfc-reactivity]  |
| `createTrackedEffect` | One tracked callback, may run repeatedly; marked deprecated in 2.0.6 source                                  | [@signals-dev-source]                 |
| `onSettled`           | Replaces `onMount`: runs once, untracked, after pending async in its owner has settled; may return a cleanup | [@docs-on-settled; @migration-guide]  |
| `onCleanup`           | For computations and reusable helpers; throws inside `onSettled`                                             | [@docs-on-cleanup; @diagnostics-json] |

```tsx
onSettled(() => {
	const id = setInterval(tick, 1000);
	return () => clearInterval(id);
});
```

A cleanup returned from `onSettled` works only when it was called from a component or other owner, not from an event handler [@docs-on-settled; @diagnostics-json]. Creating memos or effects inside apply, `onSettled` or ref callbacks throws [@diagnostics-json; @openclaw-lessons]. After an `await` the owner is gone: capture `getOwner()` first and use `runWithOwner` [@solid-cheatsheet; @docs-integrate].

**Order.** No page was found that documents mount order between parent and child; only cleanup order is described [@docs-on-cleanup; @rfc-ownership]. The two mount rows come from the source and were confirmed in our own trial, in development and production [@signals-dev-source; @solid-2-trial]. Svelte 5.56 starts the child first, with effects and `onMount` alike, so the order is the other way round [@solid-2-trial].

| Moment                                             | Order                                                                                                    | Anchor                                |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| First mount, `createEffect`                        | All computes first, then applies in creation order, so a parent's body effects run before its children's | [@signals-dev-source; @solid-2-trial] |
| First mount, `onSettled`                           | After the first effect applies, outer before inner                                                       | [@signals-dev-source; @solid-2-trial] |
| Re-run                                             | The old cleanup runs just before the next apply                                                          | [@docs-create-effect]                 |
| Unmount                                            | Children first, then the owner's own cleanups, last registered first                                     | [@rfc-ownership; @docs-on-cleanup]    |
| `onCleanup` registered after children were created | Order differs between development and production, so register it before creating children                | [@rfc-ownership; @docs-on-cleanup]    |

inference: do not let a child's first effect depend on something a parent creates in `onSettled`; create it in the parent's body or gate the child with `<Show>` [@signals-dev-source; @docs-show].

### c) Props, children, context, refs, attributes, inputs

**Props** are getters: destructuring or reading them at the top of the body freezes the value and warns `STRICT_READ_UNTRACKED` [@docs-components; @diagnostics-json]. Pass values (`level={level()}`), not accessors [@solid-cheatsheet]. `mergeProps` and `splitProps` became `merge` and `omit`; in `merge` an explicit `undefined` now overrides a default [@migration-guide; @solid-cheatsheet].

**No early return.** The body runs once, so `if (!ready()) return …` never switches later; use `<Show>` or `<Switch>` [@docs-components; @eslint-plugin-readme]. One user complains that this turns a four-line guard into twenty nested lines [@hn-solid-two].

**Children are lazy.** `props.children` creates its content when read, and each read creates it again [@docs-children; @solid-cheatsheet]. inference: guards therefore nest safely, and nothing inside is created until the guard opens [@docs-children; @docs-show]:

```tsx
function CameraGuard(props: ParentProps) {
	const cam = createCamera();
	return (
		<Show when={cam.stream()} fallback={<AskForCamera />}>
			<CameraContext value={cam}>{props.children}</CameraContext>
		</Show>
	);
}
```

Use `children(() => props.children)` when you must inspect them or place them twice [@docs-children].

**Context:** the context object is the provider, `<Ctx value={…}>` [@migration-guide; @solid-cheatsheet]. Without a default, `useContext` throws when no provider exists [@solid-cheatsheet; @migration-guide]. `undefined` counts as "not provided", so use `null` for optional ones [@solid-cheatsheet; @openclaw-lessons]. The value is read once, so pass accessors or a store, and call `useContext` during setup [@solid-cheatsheet].

**Refs** run before the element is attached; do layout work in `onSettled` [@solid-cheatsheet]. `onCleanup` in a ref callback never runs [@openclaw-lessons]. `use:` directives became ref factories, `ref={[a, b]}` [@migration-guide; @rfc-dom].

| Topic             | Solid 2                                                                                             | Anchor                                 |
| ----------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Classes           | `class` takes string, object or array; `classList` is a compile error                               | [@solid-cheatsheet; @openclaw-lessons] |
| Events            | Only camelCase binds; `onclick={fn}` becomes an attribute, unlike Svelte 5 where `onclick` is right | [@diagnostics-json; @svelte-lifecycle] |
| Changing handlers | `onClick={cond() ? a : b}` is bound once; branch inside the handler                                 | [@solid-cheatsheet]                    |
| Attributes        | Lowercase names; `true` renders an empty attribute, `aria-*` need strings                           | [@solid-cheatsheet; @flamewolf-gist]   |
| Media stream      | `prop:srcObject={stream()}` is typed for `MediaStream` and assigns the property                     | [@web-jsx-types; @web-dev-source]      |
| `muted` on video  | Written as a live DOM property                                                                      | [@web-dev-source]                      |

**Inputs are not controlled as in React.** `value={x()}` writes only when its binding re-runs, and does not undo typing if the signal stays equal [@solid-cheatsheet]. The compiler groups bindings, so a changed `disabled={…}` on the same input can overwrite typed text [@input-reset-discussion; @openclaw-lessons]. Commit each edit in `onInput`; to reject one, set `e.currentTarget.value` yourself [@solid-cheatsheet; @web-dev-source].

**`<select value={x()}>`** sets the selection, and is applied again when options arrive late; that was fixed before the stable release [@issue-3928; @issue-3167].

### d) Control flow and promises

| Component                                 | Behaviour                                                                        | Anchor                                 |
| ----------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------- |
| `<Show when={x()}>` with a function child | Passes an accessor, `u()`; the DOM stays while the value remains truthy          | [@docs-show; @rfc-control-flow]        |
| `<Show … keyed>`                          | Passes the raw value; content is rebuilt when identity changes                   | [@docs-show; @rfc-control-flow]        |
| `<For each={xs()}>`                       | Keyed by reference: `(item, i())`                                                | [@docs-for; @solid-cheatsheet]         |
| `<For keyed={false}>`                     | By position, replaces `Index`: `(item(), i)`                                     | [@docs-for; @migration-guide]          |
| `<For keyed={x => x.id}>`                 | By key; both arguments are accessors                                             | [@docs-for; @solid-cheatsheet]         |
| `<Switch>/<Match>`                        | Same rules as `Show`, first match wins                                           | [@rfc-control-flow; @solid-cheatsheet] |
| `<Loading>`                               | Replaces `Suspense`; `on={id()}` shows the fallback again when the value changes | [@docs-boundaries; @migration-guide]   |
| `<Errored>`                               | Replaces `ErrorBoundary`; the fallback gets `err()` and `reset`                  | [@docs-boundaries; @migration-guide]   |

`when={x}` without the call is always true, because a function is truthy [@docs-show]. `0` and `""` count as false [@docs-show]. inference: for a peer connection or stream that is replaced, `keyed` gives a fresh subtree, while the default form keeps the old element [@docs-show].

To show a promise, make a memo that returns it, and read it under boundaries [@docs-async; @solid-cheatsheet]:

```tsx
const devices = createMemo(() => loadDevices(room()));
<Errored fallback={(err, reset) => <Retry error={err()} onRetry={reset} />}>
	<Loading fallback={<Spinner />}>
		<DeviceList items={devices()} />
	</Loading>
</Errored>;
```

Read signals before the first `await`; later reads are not tracked [@diagnostics-json; @docs-async]. A pending read outside any `<Loading>` delays the whole first mount [@diagnostics-json]. Do not wrap reactive reads in `try/catch`, because "not ready" is itself thrown [@diagnostics-json; @solid-cheatsheet]. inference: for camera permission prompts and connection states, use a plain status signal written from `.then` or events; a promise that may never settle would hold related writes back [@docs-async; @solid-cheatsheet].

### e) Stores, reactive Map, reconcile

`createStore` is changed through a draft: `setStore(s => { s.volume = 3 })` [@docs-create-store; @rfc-stores]. Path setters, `produce`, `createMutable` and `unwrap` are gone; use `snapshot` for plain data [@migration-guide; @rfc-stores]. The setter must not be async [@diagnostics-json; @flamewolf-gist]. For localStorage, track deeply in the compute [@solid-cheatsheet; @rfc-stores]:

```tsx
createEffect(
	() => deep(settings),
	(s) => {
		localStorage.setItem(KEY, JSON.stringify(s));
	},
);
```

inference: wrap that write in `try/catch`, since a storage error would trigger the halt from section b [@docs-halted].

**Map.** A `Map` or `Set` in a store is kept raw: only replacing it is noticed [@docs-create-store; @docs-is-wrappable].

| Option                                                | When                                                          | Anchor                                  |
| ----------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------- |
| Store as record, `{ [id]: peer }` with `delete s[id]` | Plain data per id; no dependency                              | [@docs-create-store; @solid-cheatsheet] |
| `ReactiveMap` from `@solid-primitives/map` 1.0.2      | Closest to `SvelteMap`; made for Solid 2, released 2026-12-28 | [@primitives-map; @npm-primitives-map]  |
| inference: signal with a new `Map` per change         | Small maps that change rarely                                 | [@docs-create-store]                    |

**Browser objects.** Instances of your own classes are wrapped, and their methods then write outside the setter, which is ignored [@docs-create-store; @docs-is-wrappable]. inference: `MediaStream` and `RTCPeerConnection` stay raw, because the check only accepts objects whose type tag is `[object Object]` [@signals-dev-source]. Keep them in signals or plain variables, and use `markRaw` for your own client classes [@docs-mark-raw]. The debugging guide says a write outside the setter gives no warning, but the diagnostics list has `STORE_WRITE_OUTSIDE_SETTER` for it [@docs-debugging; @diagnostics-json].

`reconcile(data, "id")` merges fresh server data and keeps unchanged rows; call it inside the setter [@solid-cheatsheet; @rfc-stores]. 2.0.5 had a `reconcile` bug that 2.0.6 fixes [@kolu-206-pr].

### f) Diagnostics worth knowing

`solid-js` ships about 75 codes with trigger and repair [@diagnostics-json].

| Code                                                           | Means                                                                                                                          | Anchor                                  |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| `STRICT_READ_UNTRACKED`                                        | A signal, prop or store was read where nothing tracks it. Move it into JSX, a memo or a handler; do not hide it with `untrack` | [@diagnostics-json; @diagnostics-skill] |
| `REACTIVE_WRITE_IN_OWNED_SCOPE`                                | Write in a body, memo or compute                                                                                               | [@diagnostics-json]                     |
| `REACTIVITY_HALTED`                                            | An uncaught error stopped everything                                                                                           | [@docs-halted]                          |
| `MISSING_EFFECT_FN`                                            | Effect written the Solid 1 or Svelte way                                                                                       | [@diagnostics-json]                     |
| `PRIMITIVE_IN_EFFECT_CALLBACK`, `PRIMITIVE_IN_FORBIDDEN_SCOPE` | Memo or effect created in apply, ref or `onSettled`                                                                            | [@diagnostics-json]                     |
| `NO_OWNER_EFFECT`, `NO_OWNER_CLEANUP`                          | Created after `await` or in a handler; never cleaned up                                                                        | [@diagnostics-json]                     |
| `SETTLED_CLEANUP_UNOWNED`                                      | The cleanup from this `onSettled` will never run                                                                               | [@diagnostics-json]                     |
| `STORE_WRITE_OUTSIDE_SETTER`                                   | The write was ignored                                                                                                          | [@diagnostics-json]                     |
| `UNTRACKED_READ_AFTER_AWAIT`                                   | Dependency missed after `await`                                                                                                | [@diagnostics-json]                     |
| `ASYNC_OUTSIDE_LOADING_BOUNDARY`                               | The first mount waits for async                                                                                                | [@diagnostics-json]                     |
| `UNCOMMITTED_INPUT_OVERWRITTEN`                                | Typed text was lost                                                                                                            | [@diagnostics-json; @web-dev-source]    |
| `LOWERCASE_EVENT_ATTRIBUTE`                                    | `onclick` instead of `onClick`                                                                                                 | [@diagnostics-json]                     |

inference: in production these checks are missing, so stale reads stay stale, misplaced writes run, and a returned non-function is dropped [@signals-prod-core; @issue-5208]. The halt remains [@signals-prod-source; @docs-halted].

### g) Known problems in 2.0.6 for a client-only app

Most open issues concern optimistic updates, actions or server rendering, going by their titles on 2026-12-30 [@solid-issues].

| Issue                                                                         | State                                        | Effect here                                           | Anchor                                    |
| ----------------------------------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------- | ----------------------------------------- |
| #2969 video from JSX stays black on iOS 27                                    | Open; reported on 1.9.11                     | Possibly critical, see below                          | [@issue-2969]                             |
| #5649 disposing the previous run's child root in an effect hangs `flush()`    | New in 2.0.6, closed as completed 2026-12-25 | Avoid `createRoot` inside effects                     | [@issue-5649]                             |
| #5608 a write waits for an unrelated refresh when one memo reads both         | Closed as completed 2026-12-25               | Only with async memos and `refresh`                   | [@issue-5608]                             |
| #5688 effect never runs if a refresh during first load gives the same value   | Closed as completed 2026-12-27               | Only with `refresh`                                   | [@issue-5688]                             |
| #5669 `createProjection` keeps removed items                                  | Closed as completed 2026-12-26               | Slow leak if used for lists                           | [@issue-5669]                             |
| #5376 untracked read of a memo two or more steps away returns the old value   | Open                                         | Read it tracked in the compute, or untracked in apply | [@issue-5376; @untracked-read-discussion] |
| #5683 forwarding a component ref can throw `CLEANUP_IN_FORBIDDEN_SCOPE`       | Open                                         | Put the ref in a local variable first                 | [@issue-5683]                             |
| #5691 endless recreation after an `<Errored>` reset with a write in the child | Open                                         | Avoid `ownedWrite` in retry paths                     | [@issue-5691]                             |
| #5559 `merge` loses object prototype methods after many reads                 | Open                                         | Unlikely                                              | [@issue-5559]                             |

inference: the four completed ones are still in 2.0.6, since it was released on 2026-12-20 and is the newest version [@npm-solid-js; @issue-5649; @issue-5608; @issue-5688; @issue-5669].

**The iOS video problem.** WebKit bound a visibility observer to the document in which a `<video>` was created; an element created in an inert document and then moved counted as invisible and was not drawn [@webkit-fix-commit]. The fix landed in WebKit on 2026-09-03, but on 2026-09-14 the reporter still saw the problem on an iOS 27.0 public beta [@webkit-323213]. By source tags the fix is in Safari and iOS 27.3 of 2026-12-14, and 27.0 to 27.2 stay affected; no test on a device is known, see the entry `solid-2-libraries` [@webkit-27-3]. inference: Solid 2.0.6 is exposed too: it clones templates, and its cheatsheet says `ownerDocument.defaultView` is still `null` when a ref runs [@web-dev-source; @solid-cheatsheet]. In the report, a video made with `document.createElement("video")` renders correctly [@issue-2969; @webkit-323213]. An untested sketch of that workaround:

```tsx
function StreamVideo(props: { stream: MediaStream }) {
	const el = document.createElement('video');
	el.playsInline = true;
	el.muted = true;
	createEffect(
		() => props.stream,
		(s) => {
			el.srcObject = s;
		},
	);
	return <div class="video">{el}</div>;
}
```

### h) Testing and tooling

| Part              | Recommendation                                                                                                                  | Anchor                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Bundler           | `@solidjs/vite-plugin` 3.0.1 with Vite 8 or 9 and Node 22.12 or newer; replaces `vite-plugin-solid`                             | [@vite-plugin-readme]                                                                                          |
| TypeScript        | `jsx: "preserve"`, `jsxImportSource: "@solidjs/web"`                                                                            | [@solid-cheatsheet; @migration-guide]                                                                          |
| Compiler          | Native (Oxc) by default, Babel as alternative. Linux binaries are glibc only, so check Alpine images; a WASI fallback exists    | [@compiler-readme; @vite-plugin-readme]                                                                        |
| Unit tests        | Vitest with jsdom set explicitly, and `@solidjs/testing-library@next`                                                           | [@docs-testing; @openclaw-lessons]                                                                             |
| Testing library   | Solid 2 support is only `1.0.0-rc.2`; `latest` 0.8.10 is for Solid 1                                                            | [@npm-testing-library]                                                                                         |
| Real browser APIs | Vitest browser mode or Playwright                                                                                               | [@docs-testing]                                                                                                |
| Diagnostics       | `@solidjs/diagnostics` 2.0.6: matchers such as `expectNoDiagnostics`                                                            | [@diagnostics-readme]                                                                                          |
| Lint              | `eslint-plugin-solid` 0.20.1, config `configs/v2`; `v2-strict` also bans module-level state, which is fine in a client-only app | [@eslint-plugin-readme; @docs-state]                                                                           |
| Helpers           | `@solid-primitives` storage, media, timer, websocket and event-listener list Solid 2 as peer; all updated in December           | [@primitives-storage; @primitives-media; @primitives-timer; @primitives-websocket; @primitives-event-listener] |

In tests, call `flush()` after an event before asserting [@docs-testing]. One large migration runs end-to-end tests on the dev build and fails scenarios that raise a diagnostic, apart from a short named list of exceptions [@kolu-solid-two-pr].

### i) Criticism, stability, coding agents

**Stability.** 2.0.0 came on 2026-11-17 and 2.0.6 on 2026-12-20, six patches in about five weeks [@npm-solid-js]. The team's bar for stable was a week without a regression in ordinary app code [@long-hold-post]. Still, 2.0.4 could freeze production pages and 2.0.6 brought a new hang [@issue-5208; @issue-5649]. On the positive side, one sizeable app moved within days and reports that almost everything looks and works as before [@kolu-solid-two-pr].

| Criticism           | Detail                                                                                    | Anchor                                 |
| ------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------- |
| Size                | A counter grew from 4.8 to 20.3 KiB (brotli), one user's measurement                      | [@hn-solid-two]                        |
| Size, other method  | 49.7 KB against 8.6 KB gzipped for the package; the author promotes a competing framework | [@devto-catch-up]                      |
| Hidden async        | "less idea what is async and what isn't"                                                  | [@hn-solid-two]                        |
| Docs and code style | Several users call the docs or the signals code AI-written or hard to follow              | [@hn-solid-two; @ai-driven-discussion] |
| Pace                | One follower says the source doubled between rc.0 and rc.15                               | [@ai-driven-discussion]                |

**Agents.** The official docs say assistants destructure props, write one-function effects and use removed APIs, and that some of this runs without an error [@docs-ai-tools; @solid-agent-skill]. The only measurement found is a skill author's own, on rc.8: a model at low reasoning failed to compile all three tasks without the skills and passed all three with them [@khmm-skills]. No independent benchmark was found.

What helps: `node_modules/solid-js/CHEATSHEET.md`, the skills next to it, a rules block in the agent file, the v2 lint config, and diagnostics as test failures [@docs-ai-tools; @solid-agent-skill; @eslint-plugin-readme].

The sources cover these versions, as the table shows [@npm-solid-js]:

| Group                                                      | Version                                                                            | Anchor                                                                                             |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Package files, npm data                                    | 2.0.5 or 2.0.6 and matching tools                                                  | [@solid-cheatsheet; @npm-solid-js]                                                                 |
| Docs site, migration guide, design records                 | 2.0 stable; the design records are frozen at 2.0.0                                 | [@docs-reactivity; @migration-guide; @rfc-reactivity]                                              |
| Issues and post-release reports                            | 2.0.0 to 2.0.6, except #2969 (1.9.11) and #3167, #3928, #4184 (release candidates) | [@solid-issues; @kolu-solid-two-pr]                                                                |
| User lessons, skill evaluation, input and pace discussions | Written for release candidates; used as support                                    | [@flamewolf-gist; @openclaw-lessons; @khmm-skills; @input-reset-discussion; @ai-driven-discussion] |

## Insights

- **One cause explains most differences:** Solid 2 wants every update to be able to wait for async work, so reads lag writes, effects are split, and writes in computations are banned [@long-hold-post; @rfc-reactivity]. inference: a client-only app without async memos pays for these rules and uses little of the gain [@docs-async].
- **Coming from Svelte 5 runes**, the main switch is from tracked variables to getter calls and split effects [@svelte-effect; @docs-create-effect].

| Topic                    | Svelte 5                                        | Solid 2                                 | Anchor                                 |
| ------------------------ | ----------------------------------------------- | --------------------------------------- | -------------------------------------- |
| Reading state            | Plain variable                                  | Function call `x()`, props without call | [@svelte-state; @solid-cheatsheet]     |
| Effect                   | One function, tracks what it reads              | Compute tracks, apply acts              | [@svelte-effect; @docs-create-effect]  |
| Teardown                 | Returned function, before re-run and on destroy | Same idea, returned from apply          | [@svelte-effect; @docs-create-effect]  |
| Class instances in state | Not proxied                                     | Wrapped in stores                       | [@svelte-state; @docs-is-wrappable]    |
| Reactive Map             | `SvelteMap` built in                            | Extra package or a record store         | [@svelte-reactivity; @primitives-map]  |
| Waiting for the DOM      | `await tick()`                                  | `flush()`, synchronous                  | [@svelte-lifecycle; @solid-cheatsheet] |

- **Solid 1 knowledge misleads:** `onMount`, `batch`, `Suspense`, `createResource`, `classList`, `use:` and one-function effects are all gone or renamed [@migration-guide; @solid-cheatsheet]. inference: distrust any search result without a date after 2026-11-17 [@migration-guide; @npm-solid-js].
- **inference: the biggest risk is quiet production behaviour, not syntax.** Development catches most mistakes, production hides them, except the one that freezes the page [@diagnostics-json; @signals-prod-source]. inference: for a monitor that people rely on, add an outer `<Errored>`, report through `configureClientErrors({ onError })`, and keep a watchdog outside Solid that notices a stalled page [@docs-halted; @web-changelog].
- **inference: keep media and connections outside the reactive graph.** Plain TypeScript objects that write a few signals from their callbacks avoid the owner, wrapping and hold rules [@docs-integrate; @docs-is-wrappable].
- **Trajectory:** the 2.0.6 hang was closed within five days of the release, and the helper packages checked already list Solid 2 [@issue-5649; @primitives-storage; @primitives-map]. inference: 2.0.7 should be worth taking soon because of that hang, but each bump needs the end-to-end tests [@issue-5649; @npm-solid-js].

## Strongest objection

For a client-only app of about 40 components without async data, Solid 2 offers little of its main benefit and brings a larger bundle, a six-week-old stable line with a known hang in the newest release, and a possibly black video on iPhones for which no test on 2.x was found [@hn-solid-two; @issue-5649; @issue-2969]. Our own trial covers mount order, writes, lists, inputs and errors in Chromium only; nothing here was tried in Safari [@solid-2-trial].

## Discarded approaches

| Approach | Why dropped | Date |
| -------- | ----------- | ---- |

## Open questions

- Does the black video still happen on iOS 27.3, and does an element made with `document.createElement` avoid it in Solid 2? Needs an iPhone.
- Is there an independent measurement of how well coding agents write Solid 2? None was found.

## Timeline

- 2026-12-30 - initial entry
