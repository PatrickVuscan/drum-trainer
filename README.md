# Drum Notation Trainer

A drum notation practice app using Vite, TypeScript, Three.js and VexFlow. The application shell is runnable; the kit and practice features are still to come.

- [Product spec](docs/PRODUCT_SPEC.md): behavior and v1 scope.
- [Technical notes](docs/TECH_NOTES.md): implementation approach and constraints.
- [Activity tracker](docs/ACTIVITY_TRACKER.md): ordered tasks, guided learning sessions and project findings.

## Local development

Use a Node version supported by `package.json`, then run `npm ci`.

- `npm run dev` starts the local development server.
- `npm run build` type-checks the application and builds static output in `dist/`.
- `npm run preview` serves the production build locally after building.

Development and preview servers bind to localhost. Open the URL printed by Vite. The page checks WebGL 2 support and shows a message if it is unavailable.

## Code quality

Enable the local pre-commit hook once per clone with `git config --local core.hooksPath .githooks`. It runs `npm run check` and blocks the commit if checks fail. Node and npm must be available to the process running Git, including when committing from an editor.

- `npm run check` runs linting, type checking and formatting checks without changing files.
- `npm run lint` formats supported files with Prettier and automatically fixes lint issues where possible.

The hook checks the current working tree. Stage fixes before retrying a commit; with partially staged changes, checks also include unstaged edits.

ESLint uses recommended JavaScript and type-aware TypeScript rules. TypeScript checks `src/` with strict settings, including unchecked array/index access. Keep browser code in `src/`; JavaScript tooling files use Node globals. Prettier owns formatting, using its defaults. EditorConfig provides basic editor settings.

Add behavior tests alongside the first application logic, and include them in `npm run check`. When the Vite entry point is added, make the production build run type checking before `vite build`.

Cursor/VS Code uses the local tsconfig schema in `.vscode/schemas/`, with automatic schema downloads disabled in workspace settings. Refresh the schema manually from [SchemaStore](https://www.schemastore.org/tsconfig) when needed and review the diff before committing.
