# Activity tracker

Build the v1 described in the [product spec](PRODUCT_SPEC.md), using the [technical notes](TECH_NOTES.md). Those documents define behavior and constraints; this document tracks execution and handoffs.

## Using this tracker

- Work in the order below. Each task assumes earlier required tasks are complete. Keep prototypes small and carry useful code forward into the appropriate module.
- Status: **Todo**, **Active**, **Blocked** or **Done**. All implementation tasks start Todo; existing tooling is noted below.
- To start an agent session: “Read AGENTS.md and docs/ACTIVITY_TRACKER.md. Work on Txx only, following its session mode. Update its status and brief summary.”
- Before implementation, mark the task Active. Mark it Done only after its completion checks pass. If blocked, record the reason and next action.
- Keep this tracker compact. At handoff, update the task's existing activity-log summary, folding in follow-ups. Omit routine validation results and “no blockers” notes. Record actual blockers with the affected task and durable discoveries in Findings; do not duplicate the spec.
- Run the repository checks for changes, plus focused behavior checks where needed. Once available, verify the production build for application changes. Test logic and failure paths; avoid tests that merely repeat implementation details.

## Session modes

**DIRECT** is the default: implement good, modular code and report the outcome briefly.

**GUIDED** applies only to T04, T05 and T07. These are deliberately small learning sessions:

1. Explain the concept and intended visible result in plain language.
2. Give a small hint or exercise before showing the solution, then wait for the user's attempt or request for code. They may describe an approach instead of writing code.
3. Introduce code in small chunks. For the first Three.js code, explain almost every line: what it creates, which coordinate space it uses and why it is needed.
4. Let the user change a value or predict the result, then inspect it together. Discuss the relevant gotcha before moving on.
5. Finish with working code, brief validation and a learning handoff. Continue into later work only when requested.

Do not generate an entire guided task up front. The user can explicitly switch a guided session to direct implementation. Keep teaching focused on these tasks; other work stays direct.

## Module boundaries

Use these as logical responsibilities, creating files as they become necessary. Names can change; avoid empty scaffolding or an elaborate framework.

| Area               | Owns                                                                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.ts` / `app/` | Small entry point and startup composition; connects modules and owns app teardown.                                                             |
| `loading/`         | Required-resource readiness, loading status, retry and recovery. Audio readiness stays independent.                                            |
| `domain/`          | Shared piece/practice note IDs and the canonical notation mapping; no browser or renderer dependencies.                                        |
| `practice/`        | Practice note selection, hi-hat state, scoring and feedback transitions; testable without Three.js or audio.                                   |
| `scene/`           | Renderer, camera, lights, resize, kit factories, hit-target registration and visual feedback. Keep kit construction separate from scene setup. |
| `input/`           | Pointer picking and keyboard actions, translated into shared strike/pedal commands.                                                            |
| `notation/`        | VexFlow rendering, fonts, practice note display and legend.                                                                                    |
| `audio/`           | AudioContext, samples, playback, gains, mute and hi-hat choke.                                                                                 |
| `ui/`              | Options/menu controls, labels, accessible status and preference handling.                                                                      |

Prefer small explicit APIs and data passed between modules. Practice logic emits outcomes that scene, audio and UI can present; it must not manipulate meshes or audio nodes. Share IDs instead of duplicating mappings. Keep options and loading UI separate from startup orchestration. Do not add a start screen unless it serves the specified flow.

## Ordered tasks

| ID  | Task                                              | Mode       | Status |
| --- | ------------------------------------------------- | ---------- | ------ |
| T01 | Runnable application shell                        | DIRECT     | Done   |
| T02 | Shared practice note model and notation prototype | DIRECT     | Done   |
| T03 | Audio feasibility prototype and sample sourcing   | DIRECT     | Done   |
| T04 | First Three.js scene and camera                   | **GUIDED** | Done   |
| T05 | First drum as a reusable kit part                 | **GUIDED** | Done   |
| T06 | Complete kit and settle camera framing            | DIRECT     | Done   |
| T07 | First pointer raycast and hit target              | **GUIDED** | Done   |
| T08 | Practice state, feedback and hi-hat rules         | DIRECT     | Done   |
| T09 | Integrate audio with practice                     | DIRECT     | Done   |
| T10 | Options, legend and accessible interaction        | DIRECT     | Done   |
| T11 | Complete startup, recovery and lifecycle handling | DIRECT     | Done   |
| T12 | Studio backdrop and scene polish                  | DIRECT     | Done   |
| T13 | Browser/device validation and notation review     | DIRECT     | Done   |
| T14 | Static deployment and deployed checks             | DIRECT     | Done   |
| T15 | Optional drumstick/pedal animation                | DIRECT     | Done   |
| T16 | Optional React Three Fiber migration              | DIRECT     | Todo   |

### T01 — Runnable application shell

Use the existing tooling; add the Vite HTML/TypeScript entry, minimal page layout, dev/preview scripts and a production build that type-checks first. Establish startup, options and loading boundaries as they gain behavior. Show initial loading status and a WebGL 2 failure message from the outset.

**Done when:** the page runs locally, required checks pass and a production build succeeds. A full kit or game is not required yet.

### T02 — Shared practice note model and notation prototype

Define the 11 practice note identities and their piece/state relationships once. Prototype every notation symbol, including percussion clef, upward stems, ledger lines and hi-hat marks. Self-host required fonts and expose notation readiness for startup. Keep a way to inspect all practice notes for the final review.

**Done when:** all 11 render correctly against the product table with the installed VexFlow API. Record font setup and any notation workarounds. Introduce behavior testing alongside the first application logic and include it in `npm run check`.

### T03 — Audio feasibility prototype and sample sourcing

Source redistributable samples for all 11 practice notes and record source links, licences and credits in `docs/ASSETS.md`. Prove gesture-based context creation/resume, early fetching, decoding, overlapping hits, mute and open-hi-hat choke with simple temporary controls. Keep the implementation behind an audio API suitable for later integration.

**Done when:** rapid hits overlap, mute stops active sounds, hi-hat choke fades cleanly and load failure leaves the page usable silently. Record any sample gaps as blockers before marking Done.

### T04 — First Three.js scene and camera — GUIDED

Build a minimal scene with a renderer, perspective camera, one temporary mesh and light. Explain scene graph, world axes, camera position/look direction, material/light interaction and the render lifecycle. Introduce resize/aspect handling and resource ownership in small steps.

**Done when:** the user can explain how the mesh reaches the screen, predict a basic camera/position change, and resize without distortion. Keep the code in scene setup rather than the entry point.

### T05 — First drum as a reusable kit part — GUIDED

Replace the temporary mesh with a simple snare made from grouped primitives. Explain geometry versus material versus mesh, local/world coordinates, rotation and parenting. Guide the user through changing its proportions or placement. Return a group and useful metadata from a focused factory; keep it separate from camera setup.

**Done when:** the snare is recognizable, movable as one object and reusable without copying its construction code. Explain how its shared piece ID will connect to input later.

### T06 — Complete kit and settle camera framing

Build the remaining pieces, stands and both pedals from simple shapes, reusing factories and layout data. Add the open/closed hi-hat gap and a visual state API. Settle the fixed right-handed throne view and shadow-receiving floor before selecting a backdrop. Register dedicated hit targets separately from decoration.

**Done when:** all pieces and both pedals remain visible and distinguishable in desktop and smaller landscape layouts. Required kit readiness is exposed to startup. Record framing constraints that affect the backdrop.

### T07 — First pointer raycast and hit target — GUIDED

Start with the snare. Explain displayed canvas bounds, normalized device coordinates, camera rays and intersection results. Walk through one strike handler and show why dedicated targets exclude decoration. Then extend the same approach to the rest of the kit and pedals without repeating the full lesson.

**Done when:** empty space does nothing, each target resolves to the intended shared ID, kick drum and right pedal share the kick action, and the left pedal has a separate state action. Picking stays accurate after resize; a touch produces one action. Scoring comes next.

### T08 — Practice state, feedback and hi-hat rules

Implement random practice notes without immediate repeats, immediate retries, correct-answer lockout and exactly one transition to the next note. Handle pedal changes, strike-time hi-hat state and reset for the next note. Drive the highlight on the struck target from explicit feedback state, with obsolete timers unable to alter newer state. Connect practice note rendering and scene feedback through startup composition.

**Done when:** focused state/timer tests cover rapid wrong hits, wrong-to-correct replacement, hits/pedal changes during correct feedback and stale callbacks. Verify all 11 answers and the reset behavior in the app, with scoring gated on kit and notation readiness.

### T09 — Integrate audio with practice

Connect the proven audio module to every strike, regardless of correctness or scoring lockout. Choke open hi-hat on pedal close, closed strike and reset for the next note. Apply per-sound gains and master mute, clean up finished sources and keep readiness/error reporting independent of practice.

Move sample URL resolution from `audio/prototype.ts` into reusable sample configuration when replacing the prototype. Preserve Vite base-path support and reuse one audio instance.

**Done when:** sound starts only after enabling it; wrong hits and feedback-period hits sound correctly; mute stops active and future playback. Verify overlap, all choke paths and silent fallback.

### T10 — Options, legend and accessible interaction

Add labels off by default, sound controls/readiness, the on-demand legend of all 11 practice notes and Additional feedback Auto/On/Off. Route keyboard and pointer input through the same commands, with a discoverable keyboard scheme and labelled DOM controls. Add visible focus, correctness announcements, optional text/symbol feedback and reduced-motion handling. Keep DOM overlays from blocking kit input.

**Done when:** practice and controls work by keyboard, wrong feedback never reveals the answer, and screen readers receive correctness regardless of the visible feedback setting. Verify contrast preference changes, manual override and forced colors.

### T11 — Complete startup, recovery and lifecycle handling

Finish initial loading and readiness gates, required-resource retry, renderer/context-loss recovery, independent audio retry and unusable-layout guidance. Backdrop failure must remain nonblocking. Prevent duplicate initialization/listeners across retries; give modules explicit cleanup. Reconcile feedback timers and audio suspension on returning from the background without surprise playback.

**Done when:** deliberately failing fonts, audio and WebGL gives useful recovery behavior. Repeated retry, resize/orientation changes and background/foreground transitions do not duplicate events, playback or practice note advancement.

### T12 — Studio backdrop and scene polish

Choose a licensed recording-studio image matching the settled camera, with light wood and open floor ahead of the kit. Record rights/credits in the asset ledger. Tune cropping, floor alignment, lighting, labels and feedback placement across supported layouts; cap rendering resolution where useful.

**Done when:** the kit fits the room, shadows land on the 3D floor, controls stay readable and a failed backdrop still permits practice. Defer drumsticks until after release checks.

### T13 — Browser/device validation and notation review

Run the product's full Done when checklist in current major WebGL 2 browsers, portrait and landscape touch, and smaller windows. Review all practice notes and the legend against the linked drum lesson, explicitly including the two project extensions. Check target separation/pedals, rapid input, accessibility, audio, failure recovery and rendering performance.

**Done when:** the activity log records environments checked, results and any remaining limitations. Fix v1 blockers before deployment; run repository checks and the production build.

### T14 — Static deployment and deployed checks

Prepare built-output hosting, same-origin assets and suitable security headers/CSP. Check that public output contains no secrets, asset credits are included and dependencies have been reviewed. Use a separate hosting project and specific DNS record if a custom domain is needed. Confirm the hosting destination with the user if it is not already known.

Configure `Cache-Control: public, max-age=31536000, immutable` for content-hashed assets and `Cache-Control: no-cache` for HTML. Keep unversioned files out of the immutable rule.

**Done when:** deployed response headers confirm both cache policies, the HTTPS site loads its fonts, audio and backdrop, passes a core-loop/device smoke check and has its URL and hosting details recorded. Keep the dev server on localhost.

### T15 — Optional drumstick/pedal animation

Only after T01–T14 are Done, animate a correct hit with floating drumsticks or kick-pedal motion. Respect reduced motion and preserve target selection, feedback and sound behavior.

**Done when:** animation adds no scoring/timing dependency, works with reduced motion and leaves v1 checks passing. This task is not required for v1.

### T16 — Optional React Three Fiber migration

After T01–T14 are Done and the user has learned Three.js directly, optionally migrate the scene to React Three Fiber and the DOM UI to React. T15 is independent and may be skipped. Keep domain, practice and audio logic independent of React; preserve input, accessibility, readiness and cleanup behavior.

**Done when:** the migrated app passes existing checks and the core-loop, resize, audio and recovery checks from T13. This task is not required for v1.

## Findings and gotchas

- **Existing foundation:** Three.js, VexFlow and Vite are installed. Strict TypeScript, ESLint, Prettier and a pre-commit hook already exist. T01 adds the application entry and type-checked production build; T02 should add the behavior test runner.
- **Shell boundaries —** `src/main.ts` delegates startup to `app/startApp.ts`. Renderer creation checks WebGL 2 availability. Loading messages live in `loading/status.ts`.
- **Lifecycle ownership —** `startApp()` returns a `dispose()` handle, wired to Vite hot reload, and registers scene cleanup. Use `createLifecycle()` for each owned lifetime: it aborts its signal before releasing resources once in reverse order, attempting every cleanup even if one fails. Guard async results with that signal; see [ownership guidance](TECH_NOTES.md#lifecycle-ownership).
- **Scene rendering —** the kit preview fills the first viewport and renders on resize or hi-hat visual updates. Fixed throne direction, distance-based fitting and a transparent shadow-receiving floor establish the backdrop constraints; see [kit and camera](TECH_NOTES.md#kit-and-camera). The current note sits above the kit. Settings contains the legend and credits.
- **Layout checks —** the complete kit fits desktop and smaller landscape browser viewports with both pedals visible. Recheck framing as notation and controls become overlays; browser viewport checks do not replace T13 device validation.
- **Notation prototype —** `prepareNotation()` exposes local Bravura readiness; the collapsible gallery renders every canonical practice note with the shared SVG renderer. Use glyph characters for hi-hat articulations, not glyph-name strings; font setup and API details are in [technical notes](TECH_NOTES.md#notation).
- **Shared identities differ:** 11 practice notes do not mean 11 distinct meshes. Open/closed hi-hat share a cymbal, kick has two strike targets, and the hi-hat pedal is never an answer.
- **Independent readiness:** kit and notation gate scoring; audio and backdrop must not block silent practice. Audio context creation belongs in the enable gesture, not a later load callback.
- **Audio prototype —** all 11 unmodified Naked Drums FLAC samples decode in Chromium; source mapping, CC BY attribution and public licence are in [ASSETS.md](ASSETS.md#drum-samples). Production browser checks confirmed 20 overlapping sources, mute/choke cleanup and recovery from a failed sample request. Offline rendering confirmed the hi-hat fade reaches silence. Listening and other browser/device checks remain part of T13.
- **Feedback ownership:** retries remain immediate after a wrong hit. A correct hit locks scoring only; sound and pedal actions remain active. Reset/choke the hi-hat at the next practice note.
- **Learning boundary:** T04, T05 and T07 are interactive. An agent reaching one should start the lesson and wait for participation rather than treating it as an ordinary coding task.

Add new entries as **topic — finding; consequence or decision**, including a source/file link when useful. Record unresolved questions with the task that will resolve them.

## Activity log

Keep one short summary per task, updating it for follow-ups. Describe what changed; omit validation success, “no blockers” and next-task boilerplate. Status belongs in the task table; detailed behavior belongs in the spec.

- **Planning:** organized the project docs and established task order and guided sessions.
- **T01:** added the Vite HTML/TypeScript shell, edge-to-edge responsive layout, initial loading status, WebGL 2 failure guidance and localhost dev/preview scripts. Centralized provisional CSS values and added an app cleanup registry connected to hot reload; renderer cleanup will join it in T04. Startup validates required containers before mounting modules and disposes mounted modules on initialization failure; loading error styles are scoped to their component.
- **T02:** added the canonical mapping of all 11 practice notes, strike matching, local Bravura readiness and a collapsible notation review gallery with upward stems, ledger lines and hi-hat marks. Added domain behavior tests to the check command and recorded the font licence. Split shell, loading and notation CSS into their owning modules; documented that convention for future work. Standardized “practice note” across documentation, UI, code and tests. Replaced disposal flags with lifecycle-owned abort signals and documented cancellation and cleanup ownership.
- **T03:** sourced and credited all 11 recordings; added a reusable audio API with early fetching, gesture activation, cached decoding, overlapping voices, mute, hi-hat choke, independent retry and lifecycle cleanup. Added temporary sample/pedal controls and focused audio behavior tests. Isolated subscriber failures and guarded notifications against stale state; made audio imports and the prototype return type explicit. Added shared console logging with source labels, native caller locations and original error stacks; sample decode errors include the note ID and underlying cause. Cancellation stays quiet.
- **T04:** added a lit cube preview with a perspective camera, container-driven resizing, projection updates, lifecycle cleanup and a renderer startup error message. The guided session covered world/local coordinates, geometry/material/mesh, lighting and rendering; user changed the camera viewpoint and confirmed resizing preserves proportions. The wide preview fills the content column so resizing is observable within normal browser window limits.
- **T05:** replaced the cube with a reusable grouped snare: shell, head and two metal rims sharing geometry/material. Extracted provisional shell, head and hardware colors to `scene/kit/colors.ts`; the finish remains undecided. The factory owns GPU cleanup and returns the group and shared piece ID for later input. User explained inherited movement, calculated head placement, increased shell depth while keeping the head attached and identified the rim's rotation axis.

- **T06:** completed the kit with reusable factories, layout data, stands, separate action-bearing hit targets, a hi-hat gap API, startup readiness, shadow-receiving floor and fixed throne framing. Added rounded pedals rising toward the kit, an inward-facing hi-hat pedal, a round kick beater, cymbal wing nuts/grooves and shell tension rods. Connected the hi-hat pedal/post as one assembly and raised the tilted rack toms above the bass drum on a shared holder. Brought cymbals closer and angled them inward, raised the hi-hat, and added telescoping stand tubes with procedural metal reflections. Added brushed brass, recessed heads and profiled hoops. A header selector switches the shells between Teal (default) and the original Maple finish in place. Corrected cymbal normals and reused shadows on resize. Removed duplicate snare dimensions, WebGL probing and initial sizing. The first viewport holds the kit, with temporary notation/audio inspection below. Backdrop constraints are in the technical notes. AGENTS.md requires original, public-domain or suitably open-licensed assets with source/licence records and attribution. Learning follow-up: user understands plane orientation, right-handed axes and the screw rule; conventions are documented for future sessions. User understands shadow casting versus illumination, resolution and orthographic coverage. User understands light/view directions and coverage versus resolution. Shadow bias and PCF filtering are covered: normalBias offsets receiver lookups; filtering smooths edges without restoring missing detail. Covered part.ts helpers, closure-owned groups, shared resource identity, explicit GPU disposal versus garbage collection, and span midpoint/orientation without resizing. Completed the framing.ts lesson: local/world/camera-aligned measurements, inverse rotation, FOV/aspect, depth-aware fitting and matrix updates. User understands narrower views crop rather than squeeze; distance fitting preserves visibility, while mismatched aspect distorts the image.
- **T07:** Completed guided snare picking and extended it to the full kit. The pointer handler uses current canvas bounds and dispatches the nearest dedicated target’s action. Both kick targets dispatch the same strike, and the left pedal toggles the visible hi-hat gap. Actions are logged for inspection until practice integration. The user confirmed the snare prototype and explained how empty intersections and oversized targets affect picking.
- **T08:** connected the practice staff, pointer targets, hi-hat state and surface highlights once the kit and notation are ready. Soft red and green highlights fade inward from the edge and ease out before feedback ends. Practice draws without immediate repeats, permits rapid retries, locks scoring after a correct hit and closes the hi-hat on advancement. Feedback timers are scoped to the current result.
- **T09:** replaced the audio prototype with a header sound control and one shared audio instance. Kit strikes play through scoring lockout, and pedal close, closed strikes and note advancement choke open hi-hat voices. Silent practice remains available through audio load errors and retries.
- **T10:** added optional kit labels, a collapsible 11-note legend, and Auto/On/Off text and symbol feedback. Tab and Enter/Space activate the same kit commands as pointer picking. The live region reports correctness in every feedback mode. Screen reader testing remains for T13.
- **T11:** added in-page recovery for renderer and notation failures. Retry rebuilds practice while preserving settings and audio. Tight layouts pause kit input and keep resize guidance visible when the app is taller than the viewport. Returning to the tab reconciles elapsed feedback, and audio retries refetch samples that failed to decode.
- **T12:** lowered and tightened the throne view in a deeper studio with an original wall and [CC0 wood floor](ASSETS.md#studio). Angled the keyboard, sunburst guitar and teal bass toward the jam circle with a stool behind the keys. Routed the instruments and shock-mounted condenser mic to the amps. Scenery stays outside picking and camera fitting. Strike targets follow the cymbal profiles, including both hi-hat plates. Tuned shadows, lighting, staff, labels and feedback, capped resolution and kept the gradient fallback for failed images.
- **T13:** reviewed the production staff and all 11 legend entries against [Drumeo’s drum key and hi-hat examples](https://www.drumeo.com/beat/how-to-read-drum-music/). Verified the percussion clef, upward stems, filled drum heads, X cymbal heads and closed `+` / open `o` hi-hat marks. Both extensions render as specified: Tom 4 on the second line and Crash 2 in the space above the first ledger line.
  - **Chromium on macOS:** answered all 11 notes with the mouse at desktop size. Hit all 12 targets with emulated landscape touch, including both pedals and both kick targets. Checked a smaller landscape window and picking after resize. Rapid retries, correct-answer lockout, hi-hat reset and expired feedback reconciliation passed.
  - **Native WebKit on macOS:** answered all 11 notes with dispatched pointer events in a small landscape WKWebView and decoded all 11 FLAC samples with offline Web Audio.
  - **Safari device checks:** desktop Safari looked good in manual review. A physical iPhone registered landscape taps and showed feedback. The snare played with Silent Mode on after enabled sound began requesting the `playback` audio session.
  - **Portrait phones:** narrow screens use an icon-only header with a larger centered staff above the full-width kit. Emulated touch reached every piece and both pedals in narrow portrait layouts and after rotating to landscape. The hi-hat pedal label stays within the viewport.
  - **Settings and audio activation:** the gear opens a scrollable dialog with switches, grouped choices, the legend and credits. Keyboard instructions stay on the kit’s accessible label. The first trusted click enables sound, and Settings handles mute and retry. Verified touch and keyboard activation, both ways to close the dialog and focus return in Chromium.
  - **Audio, accessibility and recovery:** Chromium decoded all 11 samples and passed overlap, mute, choke/reset and silent fallback/retry checks. Keyboard focus, live-region text, Auto/On/Off, increased contrast, forced colors and reduced motion passed. Simulated missing WebGL 2, font and backdrop failures, plus repeated WebGL context losses. Recovery kept one kit and one set of controls. On the Apple M4 Pro, the scene drew only when needed and stayed within its four-million-pixel buffer cap at high device pixel ratio.
  - **Release review:** Patrick confirmed portrait and landscape iPhone touch, first-tap sound, and listening checks for all samples and hi-hat transitions. Firefox and spoken screen-reader feedback remain unverified and were accepted as release limitations.
- **T14:** deployed [drum.patrickvuscan.com](https://drum.patrickvuscan.com/). Pushes to `main` deploy automatically. The static build sets security and cache headers. Bot protection challenges flagged traffic, and analytics records page views on deployed builds. The indexing follow-up adds a canonical URL, sharing metadata, a screenshot, a one-page sitemap, and the Search Console ownership tag. The portfolio already links to the trainer. Ownership confirmation and sitemap submission are pending in Search Console.
- **Standalone bundle review (done):** split Three.js and VexFlow for cache reuse across app changes. Both remain required at startup. Accept the size advisory while each library exceeds the limit on its own.
- **T15:** added a floating stick that rebounds and fades over most of the correct-answer interval on non-kick strikes. Both kick inputs drive the pedal and beater, and the hi-hat pedal follows opening, closing and reset. Cymbals rock toward the impact and settle, with less travel on the ride and closed hi-hat. Reduce motion in Settings follows the system by default. On skips animations and keeps hi-hat changes immediate. Off enables animations. Vercel Analytics loads separately in production so blockers cannot stall startup.
