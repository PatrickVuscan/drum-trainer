# Drum Notation Trainer: technical notes

## Stack

- **Vite and TypeScript:** tooling, with explicit type checking before production builds. Use plain TypeScript while learning Three.js; an optional React/React Three Fiber migration follows v1 (T16).
- **Three.js:** kit, lighting and hit detection.
- **VexFlow:** notation as SVG. Use examples matching the installed API.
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
- `startApp()` returns `dispose()`; register module teardown with its lifecycle when resources are created. Vite hot reload calls disposal. Scene teardown disconnects its resize observer, removes the canvas and releases owned GPU resources; Each practice retry disposes its scene, notation, input and practice state before rebuilding them. Audio and preferences live across retries.

### Lifecycle ownership

- `createLifecycle()` exposes `signal`, `addCleanup()` and `dispose()`. Disposal aborts first, then attempts every registered cleanup in reverse order, once. Cleanup registered after disposal runs immediately; failures are collected in an `AggregateError`.
- Startup owns module instances and registers their `dispose()` functions. A module with its own teardown, such as the notation view, owns its own lifecycle. Pass an `AbortSignal` explicitly to work sharing the caller's lifetime; only the owner can abort it. Avoid global cancellation state and separate disposal flags.
- Pass `{ signal }` to event listeners and cancellable requests. For promises that cannot be cancelled, check the owning signal's `aborted` property before applying async results, including errors. Aborting does not stop arbitrary promises or release GPU/audio resources; register explicit cleanup for those resources and timers.
- Connect module dependencies in startup through explicit APIs. Subscriptions return unsubscribe functions that consumers register for cleanup. Keep dependencies alive until their consumers are disposed; introduce additional scopes only when independent retry or teardown requires them.

### Diagnostics

Use `createLogger("area/file.ts")` from `lib/logger.ts` for module-prefixed console output. Its bound console methods preserve native caller file/line links in DevTools; pass caught errors as separate arguments to retain their original stacks and causes. These locations follow the browser's source maps, rather than a hardcoded line prefix. Ignore expected cancellation after owner disposal.

## Kit and camera

- `scene/kit/createKit.ts` composes reusable drums, cymbals, stands and pedals from `layout.ts`. Coordinates are approximately metres: +Y up, -Z ahead of the drummer, +X right. The hi-hat starts closed; `mountScene().setHiHatState()` updates its upper cymbal and target, then renders on demand.
- `createHiHat.ts` anchors the angled pedal to the stand post as one assembly, with shared base rails and a toe linkage. The rack toms sit above the bass drum on a shared holder, with tilted heads and clearance between shells/hardware.
- Drum/cymbal tilt and inward roll live in `layout.ts`. A procedural Three.js room supplies metal reflections. The cymbal profile runs inward so shadow bias points up. Computed tangents keep brushed highlights smooth across segments.
- Pedal toes rise toward the kit (-Z), with heels nearest the drummer (+Z). Cymbal grooves use a generated texture owned and disposed by the part factory; they need no image assets or DOM canvas.
- `mountScene()` exposes `ready` after the first sized render, plus `canvas`, `camera` and a dedicated `hitTargets` registry for T07. Targets use invisible materials on visible meshes so they remain raycastable; pass only these meshes to picking. Kick and its pedal share a strike action; the hi-hat pedal only toggles state.
- The throne view looks slightly down. A vertical view offset keeps the kit low in frame, leaving space for the band. Resize fits the kit alone, accounting for the different margins above and below the focus. Narrow windows may crop the outer equipment. [The studio](../src/scene/studio.ts) places the wall and wood floor in world space so their perspective follows the camera. The transparent shadow receiver sits just above the wood and remains over the CSS gradient if either image fails. The [band equipment](../src/scene/createBackline.ts) loads with the studio, outside the kit target registry. Its arrival refreshes shadows. Camera-only resizes reuse shadows. Invalidate the shadow map when moving a caster or light, as for the hi-hat.
- `kitMotion.ts` shares one on-demand animation loop across strikes. Picking follows the moving surfaces. Strike motion runs independently of scoring, while the stick appears only on new correct feedback. Keep the stick outside the kit so it cannot affect camera fitting.
- The kit fills the first viewport below the practice staff and header controls. Strike highlights share the playing surface’s geometry and follow its motion. Only the optional feedback text uses the projected target center. The legend and sample credits scroll inside Settings so the practice page fits the viewport.

### Coordinates and rotation

- Use Three.js's right-handed world coordinates: +X to the drummer's right, +Y up, +Z toward the throne; -Z goes ahead into the room. Camera movement does not redefine these axes. With +X drawn right and +Y up, +Z points out of the screen toward the viewer.
- The three-finger mnemonic is right thumb = +X, index = +Y, middle = +Z, all perpendicular. The point where they meet represents the origin; a point along the middle finger could be `(0, 0, 5)`.
- Positive rotation follows curled right fingers with the thumb along the positive axis. The preferred mnemonic is a normal right-handed screw: positive rotation advances it along the thumb. It appears clockwise from the head looking toward the tip, counterclockwise from the tip looking back. Always specify the viewpoint; avoid saying positive rotation is simply clockwise.
- When teaching rotations, connect an explicit viewpoint to a right-hand gesture. Useful example: viewed from +Z toward the origin, rotating +Y toward +X is clockwise, or −π/2 around Z.
- A camera's local viewing direction is -Z. At `(0, 0, 5)` with its default orientation, it looks toward the origin; a new camera starts at the origin. After `lookAt()`, its local -Z points toward the chosen target, which need not be world -Z.
- `PlaneGeometry` starts in XY, front normal +Z. Rotating by `-Math.PI / 2` around X turns that normal to +Y for the floor; a positive quarter turn would point it down. Materials draw front faces by default. `DoubleSide` draws both sides without changing the geometry's orientation.

### Camera fitting

- `framing.ts` transforms each mesh-box corner from local space to world space, subtracts the kit focus, then applies the inverse camera orientation. These temporary measurements use camera-aligned axes with the focus as origin; they do not move the kit or reset the camera.
- Fit distance accounts for each corner's depth and the horizontal/vertical FOV limits, with a margin. Measuring individual mesh boxes avoids fitting empty corners of the whole kit's enclosing box.
- Resize explicitly matches camera aspect to the canvas and updates the projection matrix. With fixed vertical FOV, a narrower viewport sees less horizontally; moving the camera back keeps the kit visible. A mismatched camera/viewport aspect stretches the image.

## Notation

- `domain/practiceNotes.ts` is the canonical practice note/piece/state/key mapping. Pedals are input targets, not additional practice notes; both kick targets resolve to `kick`.
- Await `prepareNotation()` before drawing. It shares a readiness promise, clears failures for retry, and loads only local Bravura WOFF2 through Vite. Use `vexflow/core` to avoid bundled-font defaults; no text font is needed for these symbols. Font credit and licence are in [ASSETS.md](ASSETS.md).
- The displayed clef is percussion, but note construction uses treble-style keys for the product's positions. Force upward quarter-note stems; VexFlow supplies X heads and ledger lines. Hi-hat marks use `VexFlow.Glyphs.brassMuteOpen` / `brassMuteClosed`: pass glyph characters to `Articulation`, not glyph-name strings. `ao` is snap pizzicato, not an open circle.
- The collapsible notation legend uses the same renderer as the practice staff and doubles as the T13 inspection gallery.
- `npm test` uses Node's built-in runner and TypeScript stripping for behavior tests; it runs as part of `npm run check`.
- Use explicit `.ts` extensions for local TypeScript imports, so Vite and Node's direct TypeScript execution resolve the same paths.

## Audio

- `audio/audio.ts` exposes `createDrumAudio(samples)`: `enable()` (call directly from a gesture), `strike(practiceNoteId)`, `chokeHiHat()`, `mute()`, status/subscription and `dispose()`. Construction prefetches without creating a context; enable handles decoding and retry. Errors resolve into audio status, independently of required resources. No failed or muted hit is queued for later playback.
- Status subscribers receive copies; callback failures are logged without changing audio readiness. Subscription changes take effect during notification; a nested state change supersedes the older notification.
- `audio/samples.ts` maps the canonical IDs to local FLAC recordings and per-sound gains. FLAC keeps the unmodified recordings compact; credits and licence ship beside them. A closed hi-hat strike chokes automatically; startup calls `chokeHiHat()` on pedal close and next-note reset. Choke fades all ringing open voices before stopping them, without affecting fresh open hits or other pieces.
- Startup owns one audio instance shared by kit strikes and the Settings sound control. Strikes play independently of scoring and use the hi-hat state at impact. Browser suspension mutes and stops voices; resuming requires an explicit enable gesture and never replays old hits.
- Use one shared AudioContext and reusable decoded sample buffers, with a fresh playback source for each strike so hits can overlap.
- The first trusted `click` enables audio. It covers touch and keyboard activation while leaving pointer picking on `pointerdown`. Settings handles later enable, mute and retry.
- Where available, request an [Audio Session](https://developer.mozilla.org/en-US/docs/Web/API/AudioSession/type) of type `playback` for enabled sound so iPhone Safari treats drum hits as media audio in Silent Mode. This can pause other media. Restore the previous type on mute, suspension, backgrounding and teardown.
- Track ringing open-hi-hat sounds together. Closing the pedal, striking it closed or resetting for the next practice note chokes them with a short fade to avoid clicks.
- Use per-sound gain and a master mute; leave headroom for overlapping hits and release finished sources. Muting stops active and future sounds.

See [MDN's Web Audio best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices) for short-sample playback and user-gesture activation, and [AudioBufferSourceNode](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode) for its single-use playback model.

## Input and accessibility

- Use Pointer Events for mouse, touch and pen; avoid duplicate strikes from synthesized clicks. Preserve browser zoom and normal control behavior.
- Pick using the canvas's displayed bounds and update the camera, renderer and overlays on resize. Limit rendering resolution where needed for performance.
- Use dedicated hit targets for pieces/pedals, excluding decoration. Keep them easy to select without stealing neighboring pieces' clicks.
- Keep notation overlays from intercepting input. Use labelled DOM controls, keyboard equivalents, visible focus and a polite status region for correctness.
- Implement the product's Auto/On/Off feedback setting. Auto follows [`prefers-contrast`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast) (`more` or `custom`) or [`forced-colors`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors). Follow preference changes unless manually overridden. Draw text/symbol feedback in the DOM; forced colors does not recolor WebGL content.
- Reduce motion defaults to Auto and follows `prefers-reduced-motion` live. Settings resolves both accessibility preferences and startup reapplies them after scene recovery.

## First page load and recovery

- Show loading status immediately. Check WebGL 2 support and handle renderer failure or context loss with a useful recovery message. See [Three.js renderer requirements](https://threejs.org/docs/pages/WebGLRenderer.html).
- Wait for the kit and notation fonts before enabling scoring. Self-host fonts and use UTF-8 HTML; see [VexFlow setup](https://github.com/vexflow/vexflow#quick-start). Offer retry for required resources; a failed backdrop should not block practice.
- Fetch samples early and decode after the sound-enable gesture creates the audio context. Show audio readiness separately; offer retry or silent practice on failure. Do not rely on a later load callback retaining user activation.
- Prevent duplicate initialization during retries. On resize/orientation changes, reframe the kit and update picking; show guidance if the layout is unusable. Hide-time cleanup stops active voices. On return, reconcile audio suspension and finish expired feedback once, even if its timer was throttled.

## Suggested order

1. Scaffold tooling with type checking; prototype notation, audio activation, overlapping hits and hi-hat choke.
2. Kit and camera, including visible pedals in smaller windows.
3. Picking, keyboard controls and feedback.
4. Game loop, hi-hat state and reset for the next note.
5. Audio integration, labels, accessibility and startup/recovery.
6. Backdrop.
7. Browser/touch checks and final notation review, then deploy. Drumsticks later.

## Hosting and security

Vite preloads separate Three.js and VexFlow chunks. Both are needed for readiness, so lazy imports would delay discovery. Serve hashed assets with long-lived immutable caching and revalidate HTML so app updates can reuse unchanged libraries.

- Deploy only built output. Keep secrets out of client code, `VITE_*` variables and `public/`; these are shipped to browsers. See [Vite environment guidance](https://vite.dev/guide/env-and-mode).
- Keep the dev server on localhost and use deployed HTTPS previews for device testing. Use static hosting for production.
- Serve assets from our own origin where practical, with restrictive security headers including a content security policy. Verify headers and asset loading on the deployed site.
- Never insert outside input as HTML. Keep dependencies few; audit and review advisories when installing/upgrading, then verify fixes.
- Record asset sources, licences, redistribution rights and required credits.
- Use a separate hosting project and specific DNS record; remove the record when retiring it. Protect code, hosting and DNS accounts with two-factor authentication.
- Review security again before adding a backend.

## Search and link previews

The canonical URL and Open Graph metadata live in `index.html`. Vite copies `public/robots.txt`, `public/sitemap.xml` and the kit screenshot at `public/og.png` into the build. Keep their production URLs consistent. To refresh the screenshot, capture the app at 1200 × 630 with the staff and full kit visible.

After deploying, run URL Inspection’s live test for the homepage and submit `sitemap.xml` in [Google Search Console](https://search.google.com/search-console). Vercel can challenge plain HTTP clients while allowing verified Googlebot traffic. Use the live test to check Google’s access. [Vercel Bot Management](https://vercel.com/docs/bot-management)
