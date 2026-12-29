# Drum Notation Trainer

[**Play in your browser**](https://drum.patrickvuscan.com/)

Learn which drum or cymbal each note represents. Read one note at a time, then play it on a 3D kit from the drummer’s seat. There’s no timer, so you can practise at your own pace.

[![A single note above a teal drum kit with four toms, cymbals and two pedals in a recording studio](docs/drum-notation-trainer.jpg)](https://drum.patrickvuscan.com/)

## How to practise

Click or tap the matching piece. A green flash advances to the next note. A red flash means you can try the same note again. With a keyboard, press **Tab** to move between pieces and **Enter** or **Space** to play.

- **Kick** — Play the bass drum or the right pedal.
- **Hi-hat** — Each note starts with the hi-hat closed. For an open circle, press the left pedal first, then strike the hi-hat. For a plus sign, strike it closed.
- **Need a hint?** Open the gear menu and expand **Notation legend** to see all 11 notes. Turn on **Kit labels** to find each piece.

Your first interaction enables sound. In Settings you can mute the kit, add text and symbols to the feedback, reduce motion and change the drum finish.

## Run locally

Use [Node.js](https://nodejs.org/) with npm. Choose a Node release supported by the `engines` field in [package.json](package.json) and a browser with WebGL 2 enabled.

```sh
git clone https://github.com/PatrickVuscan/drum-trainer.git
cd drum-trainer
npm ci
npm run dev
```

Open the localhost URL printed by Vite. The samples, font and studio artwork are included. You don’t need API keys, a database or a hosting account.

## Development

| Command           | Purpose                                               |
| ----------------- | ----------------------------------------------------- |
| `npm run check`   | Check lint, types and formatting, then run the tests. |
| `npm test`        | Run the behaviour tests alone.                        |
| `npm run lint`    | Format files and apply automatic lint fixes.          |
| `npm run build`   | Type-check and build the static site in `dist/`.      |
| `npm run preview` | Serve the last production build on localhost.         |

To run checks before each commit, enable the optional hook with `git config --local core.hooksPath .githooks`. It checks the whole working tree, including unstaged edits.

The app uses TypeScript and Vite. Three.js renders the kit, VexFlow draws the staff, and Web Audio plays recorded drum hits. The [note definitions](src/domain/practiceNotes.ts) connect the notation to the [practice rules](src/practice/createPractice.ts). The [product spec](docs/PRODUCT_SPEC.md), [technical notes](docs/TECH_NOTES.md) and [activity tracker](docs/ACTIVITY_TRACKER.md) cover design decisions and project history.

Practice runs in your browser. The live site uses Vercel Web Analytics for page views. The trainer doesn’t save your answers or keep a score.

## Credits and licences

The kit uses [Naked Drums recordings](public/audio/CREDITS.txt) by Wilkinson Audio, distributed by kinwie under CC BY 4.0. The [asset credits](docs/ASSETS.md) cover the recordings, Bravura font, studio artwork and development tools. Production builds include [software licence notices](https://drum.patrickvuscan.com/THIRD-PARTY-NOTICES.txt) under Settings.

Third-party licences apply to their respective materials. No general reuse licence has been granted for the original project code or artwork.
