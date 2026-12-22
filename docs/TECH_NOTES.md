# Drum Notation Trainer: technical notes

## Stack

- **Vite and TypeScript:** tooling, with explicit type checking before production builds. Use plain TypeScript while learning Three.js; an optional React/React Three Fiber migration follows v1 (T16).
- **Three.js:** kit, lighting and hit detection.
- **VexFlow:** notation as an SVG overlay. Use examples matching the installed API.
- **Web Audio API:** recorded drum samples licensed for public redistribution.
- **Static hosting:** no backend or database.

Use supported Node LTS and current, patched packages when building. Package files record installed versions; keep the lockfile and reassess compatibility and advisories when upgrading.

## Approach

- Build the kit from simple shapes with a fixed camera.
- Settle the camera before choosing the studio image. Match its perspective and cropping across window sizes. Add a shadow-receiving floor beneath the kit; the image cannot receive 3D shadows.
- Link pieces, hit targets and practice notes by shared IDs. Open/closed hi-hat are two practice notes for one cymbal; the kick drum and right pedal both answer the same kick practice note. The hi-hat pedal only changes state.
- Keep scoring and feedback state explicit. Cancel obsolete timers so earlier feedback cannot affect later feedback or practice notes.
- Follow the notation choices and final review checklist in PRODUCT_SPEC.md. Prototype every symbol before polishing the scene.

## UI, state and lifecycle

- Share CSS variables from `src/style.css`. Their initial values are generated placeholders, not approved design decisions; refine them as the UI develops.
- Keep component CSS with its owning module and import it there. Global CSS contains only shared tokens, resets and base typography; prefix component selectors by module.
- Keep state with the module that owns its behavior: practice owns practice notes/feedback/hi-hat state, loading owns required-resource readiness, audio owns playback readiness, and UI owns preferences. The shell's `data-state` attribute is only a presentation marker, not a shared state store.
- Connect module commands and outcomes in startup composition. Render DOM and scene feedback from the same authoritative outcomes; do not infer practice state from attributes or meshes. Introduce a small subscription API only when multiple consumers need it, rather than a global context/store upfront. Keep per-frame scene updates local to the scene.
- `startApp()` returns `dispose()`; register module teardown with its lifecycle when resources are created. Vite hot reload calls disposal. Scene teardown disconnects its resize observer, removes the canvas and releases owned GPU resources; retain this contract for retries in T11.

### Lifecycle ownership

- `createLifecycle()` exposes `signal`, `addCleanup()` and `dispose()`. Disposal aborts first, then attempts every registered cleanup in reverse order, once. Cleanup registered after disposal runs immediately; failures are collected in an `AggregateError`.
- Startup owns module instances and registers their `dispose()` functions. A module with its own teardown, such as the notation view, owns its own lifecycle. Pass an `AbortSignal` explicitly to work sharing the caller's lifetime; only the owner can abort it. Avoid global cancellation state and separate disposal flags.
- Pass `{ signal }` to event listeners and cancellable requests. For promises that cannot be cancelled, check the owning signal's `aborted` property before applying async results, including errors. Aborting does not stop arbitrary promises or release GPU/audio resources; register explicit cleanup for those resources and timers.
- Connect module dependencies in startup through explicit APIs. Subscriptions return unsubscribe functions that consumers register for cleanup. Keep dependencies alive until their consumers are disposed; introduce additional scopes only when independent retry or teardown requires them.

### Diagnostics

Use `createLogger("area/file.ts")` from `lib/logger.ts` for module-prefixed console output. Its bound console methods preserve native caller file/line links in DevTools; pass caught errors as separate arguments to retain their original stacks and causes. These locations follow the browser's source maps, rather than a hardcoded line prefix. Ignore expected cancellation after owner disposal.

## Notation

- `domain/practiceNotes.ts` is the canonical practice note/piece/state/key mapping. Pedals are input targets, not additional practice notes; both kick targets resolve to `kick`.
- Await `prepareNotation()` before drawing. It shares a readiness promise, clears failures for retry, and loads only local Bravura WOFF2 through Vite. Use `vexflow/core` to avoid bundled-font defaults; no text font is needed for these symbols. Font credit and licence are in [ASSETS.md](ASSETS.md).
- The displayed clef is percussion, but note construction uses treble-style keys for the product's positions. Force upward quarter-note stems; VexFlow supplies X heads and ledger lines. Hi-hat marks use `VexFlow.Glyphs.brassMuteOpen` / `brassMuteClosed`: pass glyph characters to `Articulation`, not glyph-name strings. `ao` is snap pizzicato, not an open circle.
- The temporary “Inspect all 11 practice notes” gallery uses the same renderer as the preview. Keep this inspection path available for T13; the options legend comes in T10.
- `npm test` uses Node's built-in runner and TypeScript stripping for behavior tests; it runs as part of `npm run check`.
- Use explicit `.ts` extensions for local TypeScript imports, so Vite and Node's direct TypeScript execution resolve the same paths.

## Audio

- `audio/audio.ts` exposes `createDrumAudio(samples)`: `enable()` (call directly from a gesture), `strike(practiceNoteId)`, `chokeHiHat()`, `mute()`, status/subscription and `dispose()`. Construction prefetches without creating a context; enable handles decoding and retry. Errors resolve into audio status, independently of required resources. No failed or muted hit is queued for later playback.
- Status subscribers receive copies; callback failures are logged without changing audio readiness. Subscription changes take effect during notification; a nested state change supersedes the older notification.
- `audio/samples.ts` maps the canonical IDs to local FLAC recordings and per-sound gains. FLAC keeps the unmodified recordings compact; credits and licence ship beside them. A closed hi-hat strike chokes automatically; pedal close and next-note reset should call `chokeHiHat()` in T09. Choke fades all ringing open voices before stopping them, without affecting fresh open hits or other pieces.
- The temporary collapsible `audio/prototype.ts` owns only its controls and audio instance. Replace that composition when integrating practice; avoid creating a second context. Browser suspension mutes and stops voices; resuming requires an explicit enable gesture and never replays old hits.
- Use one shared AudioContext and reusable decoded sample buffers, with a fresh playback source for each strike so hits can overlap.
- Create/resume audio directly from the sound-enable gesture. Handle suspension when returning from the background.
- Track ringing open-hi-hat sounds together. Closing the pedal, striking it closed or resetting for the next practice note chokes them with a short fade to avoid clicks.
- Use per-sound gain and a master mute; leave headroom for overlapping hits and release finished sources. Muting stops active and future sounds.

See [MDN's Web Audio best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices) for short-sample playback and user-gesture activation, and [AudioBufferSourceNode](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode) for its single-use playback model.

## Input and accessibility

- Use Pointer Events for mouse, touch and pen; avoid duplicate strikes from synthesized clicks. Preserve browser zoom and normal control behavior.
- Pick using the canvas's displayed bounds and update the camera, renderer and overlays on resize. Limit rendering resolution where needed for performance.
- Use dedicated hit targets for pieces/pedals, excluding decoration. Keep them easy to select without stealing neighboring pieces' clicks.
- Keep notation overlays from intercepting input. Use labelled DOM controls, keyboard equivalents, visible focus and a polite status region for correctness.
- Implement the product's Auto/On/Off feedback setting. Auto follows [`prefers-contrast`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast) (`more` or `custom`) or [`forced-colors`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors). Follow preference changes unless manually overridden. Draw text/symbol feedback in the DOM; forced colors does not recolor WebGL content.
- Respect reduced motion for decorative animation.

## First page load and recovery

- Show loading status immediately. Check WebGL 2 support and handle renderer failure or context loss with a useful recovery message. See [Three.js renderer requirements](https://threejs.org/docs/pages/WebGLRenderer.html).
- Wait for the kit and notation fonts before enabling scoring. Self-host fonts and use UTF-8 HTML; see [VexFlow setup](https://github.com/vexflow/vexflow#quick-start). Offer retry for required resources; a failed backdrop should not block practice.
- Fetch samples early and decode after the sound-enable gesture creates the audio context. Show audio readiness separately; offer retry or silent practice on failure. Do not rely on a later load callback retaining user activation.
- Prevent duplicate initialization during retries. On resize/orientation changes, reframe the kit and update picking; show guidance if the layout is unusable. On returning from the background, reconcile audio and feedback timers without surprise playback or duplicate transitions.

## Suggested order

1. Scaffold tooling with type checking; prototype notation, audio activation, overlapping hits and hi-hat choke.
2. Kit and camera, including visible pedals in smaller windows.
3. Picking, keyboard controls and feedback.
4. Game loop, hi-hat state and reset for the next note.
5. Audio integration, labels, accessibility and startup/recovery.
6. Backdrop.
7. Browser/touch checks and final notation review, then deploy. Drumsticks later.

## Hosting and security

- Deploy only built output. Keep secrets out of client code, `VITE_*` variables and `public/`; these are shipped to browsers. See [Vite environment guidance](https://vite.dev/guide/env-and-mode).
- Keep the dev server on localhost and use deployed HTTPS previews for device testing. Use static hosting for production.
- Serve assets from our own origin where practical, with restrictive security headers including a content security policy. Verify headers and asset loading on the deployed site.
- Never insert outside input as HTML. Keep dependencies few; audit and review advisories when installing/upgrading, then verify fixes.
- Record asset sources, licences, redistribution rights and required credits.
- Use a separate hosting project and specific DNS record; remove the record when retiring it. Protect code, hosting and DNS accounts with two-factor authentication.
- Review security again before adding a backend.
