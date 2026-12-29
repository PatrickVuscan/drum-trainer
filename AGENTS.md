# Working on this project

- Read [the activity tracker](docs/ACTIVITY_TRACKER.md), [product spec](docs/PRODUCT_SPEC.md) and [technical notes](docs/TECH_NOTES.md) before implementation. Follow the tracker order unless the user changes priorities.
- Work on one task at a time. Update its status, brief summary and useful findings before handing off; do not silently start the next task. Fold follow-ups into the existing task summary; omit routine validation results and “no blockers” notes.
- Tasks marked **GUIDED** require an interactive learning session: explain the idea, give a small hint or exercise, and wait for the user's attempt or request for code. Explain the first Three.js code almost line by line in small steps. Do not complete these tasks autonomously unless the user explicitly waives guided handling.
- For other tasks, implement directly, with focused validation and concise explanations.
- Use the agreed [coordinate and rotation conventions](docs/TECH_NOTES.md#coordinates-and-rotation) in code and teaching. Specify the viewing direction when describing clockwise rotation; use the right-handed screw rule as the teaching reference.
- Keep startup, loading, scene construction, input, practice logic, notation, audio and UI in focused modules. Follow the boundaries in the tracker; keep entry points small and avoid an all-purpose app module.
- Keep CSS beside its owning module and import it from that module. Reserve `src/style.css` for shared tokens, resets and base typography; use module-prefixed selectors for component styles.
- Use `createLifecycle()` for resource ownership and cancellation. Startup owns module instances; each module releases its own resources. Guard async side effects with the owner's `signal.aborted`, pass its `AbortSignal` to cancellable work, and register cleanup/unsubscribe functions with `addCleanup()`. Avoid global disposal state and duplicate disposal flags; see [lifecycle guidance](docs/TECH_NOTES.md#lifecycle-ownership).
- Keep documentation concise and durable. Record decisions and gotchas that will help the next session, including unresolved issues and asset licences.
- Use original work, public-domain assets or openly licensed materials compatible with this project. Record sources, licences and required attribution for third-party assets in `docs/ASSETS.md`.
- Use Playwright MCP for browser validation when available. Chrome DevTools MCP is deferred; if performance profiling, memory investigation or rendering diagnostics would materially benefit from it, raise the idea with the user at that point.
