# Drum Notation Trainer: technical notes

## Stack
- **Vite and TypeScript:** development and build tooling. No UI framework needed.
- **Three.js:** the drum kit and clicking on it.
- **VexFlow 5:** an open-source JavaScript library that draws music notation in the browser. It draws the staff, clef and note, layered over the 3D view. Its API differs from older versions, so check that examples are for version 5.
- **Browser audio:** short recorded drum samples that you have the right to publish.
- **Static hosting:** no backend or database.

## Approach
- Build the kit from simple shapes with one fixed camera.
- Use a single still image for the studio, with only the kit rendered in 3D. Settle the camera first, then make the image to match its perspective. Contact shadows under the stands and pedals keep the kit from looking like it floats.
- Keep one shared list of pieces so notation, sound, labels and clicking stay consistent.

## Suggested order
1. Kit and camera, including pedal visibility.
2. Clicking and rings.
3. Notation and game loop.
4. Hi-hat open and closed.
5. Audio and labels.
6. Backdrop.
7. Deploy. Drumsticks later.

## Hosting and security
- Deploy only the built output. No secrets in the code, the build or public files.
- Keep the dev server on localhost (no `--host`) and use a current, patched Vite.
- Serve scripts, fonts, images and audio from the trainer’s own origin where practical, and set restrictive security headers, including a content security policy.
- Never insert URL or other outside input into the page as HTML.
- Keep dependencies few, commit the lockfile and apply security updates.
- Use a separate hosting project and a specific DNS record. Remove the record if the project is retired.
- Protect the DNS, hosting and code accounts with two-factor authentication.
- Before adding a backend, do a new security review.
