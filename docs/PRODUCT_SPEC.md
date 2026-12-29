# Drum Notation Trainer: v1 product spec

## Goal

Practice reading drum notation by matching a written note to a piece of the kit. No rhythm or timing practice.

## Screen

- The practice area fills the browser window edge to edge, with notation and controls overlaid on the scene.
- A 3D drum kit seen from the drummer’s throne (right-handed, fixed camera), modeled loosely on an e-kit with four toms.
- A short staff with a percussion clef floating above the kit, showing one note.
- A deep recording studio with light wood and open floor. Angle the keyboard, guitar and bass toward the open center of the jam circle. Connect them and the vocal mic to the amps. Equipment is decorative. No musicians in v1.
- A Settings dialog for sound, shell finish, piece labels and additional correctness feedback. Include the notation legend and sample credits. Close it with the X or Escape.
- Support desktop, laptop and touch in portrait and landscape. On narrow screens, show the drum icon alone beside a larger centered staff. Keep both pedals visible.
- Support the latest major browsers with WebGL 2; show a useful message if unavailable.

## Kit and notation

A **practice note** is the note shown for the user to identify by striking the matching kit piece. Hi-hat notes also specify whether it should be open or closed.

| Practice note         | Staff position               | Notehead    | VexFlow key |
| --------------------- | ---------------------------- | ----------- | ----------- |
| Kick                  | bottom space                 | normal      | `f/4`       |
| Snare                 | third space                  | normal      | `c/5`       |
| Tom 1 (rack, highest) | top space                    | normal      | `e/5`       |
| Tom 2 (rack)          | fourth line                  | normal      | `d/5`       |
| Tom 3 (floor)         | second space                 | normal      | `a/4`       |
| Tom 4 (floor, lowest) | second line                  | normal      | `g/4`       |
| Hi-hat, closed        | space above staff            | X, marked + | `g/5/x2`    |
| Hi-hat, open          | space above staff            | X, marked o | `g/5/x2`    |
| Ride                  | top line                     | X           | `f/5/x2`    |
| Crash 1 (left)        | first ledger line above      | X           | `a/5/x2`    |
| Crash 2 (right)       | space above that ledger line | X           | `b/5/x2`    |

Use [Drumeo's beginner drum key](https://www.drumeo.com/beat/how-to-read-drum-music/), extended with Tom 4 at `g/4` and Crash 2 at `b/5`. Notation varies between books; VexFlow does not prescribe a convention.

- Show isolated quarter notes with upward stems, filled oval heads for drums and X heads for cymbals. Place open-circle/plus marks above hi-hat notes.
- Use a five-line staff and percussion clef, without a time signature, tempo or rests. Note duration is visual only; it does not control sample length.
- Provide an on-demand legend for all 11 practice notes. Review the notation at the end of v1, especially the two extensions.

## Pedals and hi-hat

- Kick: click the right pedal or the visible part of the kick drum.
- Hi-hat: the left pedal opens and closes it. It starts closed, and the gap between the cymbals shows its state. Click the cymbal to strike it.
- For an open hi-hat note: click the pedal to open, then click the cymbal.
- Clicking the hi-hat pedal is never scored.
- Reset the hi-hat to closed when the next practice note appears, not immediately after a correct hit. Until then, the pedal and sound remain active without scoring.
- Wrong answers leave its state unchanged. Score each hi-hat strike using its state at that instant.

## Core loop

1. Show a random practice note, never the same one twice in a row.
2. The user strikes a piece and, when sound is enabled and ready, hears it, right or wrong.
3. Correct: a green highlight for about 1 second, then the next note. Clicks in that second still make sound when enabled but are not scored.
4. Wrong: a red highlight for about 1 second. The same note stays, and the user can retry immediately.
5. Clicks on empty space do nothing.

Feedback overlap rules:

- Wrong hits replace the previous highlight and restart its lifetime; retries remain immediate.
- A correct answer replaces any wrong feedback and schedules exactly one next practice note.
- Hits during correct feedback do not change it or restart its timer. Sound and the hi-hat pedal remain active.
- Old timers must not clear newer feedback or advance a newer practice note.
- The next practice note clears feedback, closes the hi-hat and resumes scoring.

Highlight only the struck drumhead, upper cymbal or kick footboard. Use soft colors, strongest at the edge and clear at the center. Hold briefly, then fade out within the feedback interval. Leave rims, shells and hardware unchanged. Tune the 1-second duration as needed. Additional symbols and text follow the accessibility setting below.

## Accessibility

- Offer **Additional feedback: Auto / On / Off**, defaulting to Auto. When enabled, add a checkmark and “Correct”, or a cross and “Try again”, beside the struck target. Do not reveal the answer after a wrong hit.
- Auto follows increased-contrast or forced-color preferences; otherwise it is off. Browsers do not specifically report color blindness, so keep the manual override easy to find and honor it for the session.
- Support keyboard operation, labelled controls and visible focus. Announce correctness to screen readers regardless of the visible feedback setting. Offer **Reduce motion: Auto / On / Off**. Auto follows the system preference. With reduced motion enabled, skip stick, pedal and cymbal animations and show hi-hat state changes immediately.

## Sound

- A distinct sound for each of the 11 practice notes.
- Closing the hi-hat, or striking it closed, cuts off a ringing open hi-hat.
- Muting in Settings stops active and future sounds. Silent practice remains available if sound is off or fails.

## First load

- Show loading status; enable scoring only when the kit and notation are ready.
- Start silently and enable sound on the first click, tap or keyboard activation. Show audio readiness and retry in Settings. Hits before sound is ready still score immediately.
- Give useful messages and recovery options for WebGL, font or audio failures and layouts too small to use. See TECH_NOTES.md for startup guidance.

## Done when

- All 11 practice notes can be shown and answered.
- Each piece and pedal is visible and clickable without selecting a neighbor.
- Resizing the window keeps the kit framed and clicks accurate.
- Check latest browsers, portrait and landscape touch, and smaller windows, including pedal visibility.
- Verify rapid retries and hits/pedal changes during feedback follow the overlap rules.
- Verify sound enabling, mute, overlapping hits, hi-hat choke/reset and silent fallback.
- Verify accessibility settings, keyboard operation, screen-reader feedback and reduced motion.
- Review all practice notes and the legend against the linked lesson, including the two extensions, noteheads, stems, ledger lines and hi-hat marks.

## Optional, only after the above works

- Floating drumsticks that animate a hit on a correct answer (a pedal movement for kick).

## Not in v1

Rhythm or timing, several notes at once, hi-hat pedal notes, ride bell, rimshot, cross-stick, e-kit (MIDI) input, scores, accounts, saved progress, left-handed layout.
