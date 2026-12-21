# Drum Notation Trainer: v1 product spec

## Goal
Practice reading drum notation by matching a written note to a piece of the kit. No rhythm or timing practice.

## Screen
- A 3D drum kit seen from the drummer’s throne (right-handed, fixed camera), modeled loosely on an e-kit with four toms.
- A short staff with a percussion clef floating above the kit, showing one note.
- A recording-studio backdrop: light wood, tasteful, with open floor in front of the kit for a keyboardist, bassist or guitarist, and singer. No musicians in v1.
- Toggles for piece labels (off by default) and sound.
- Desktop and laptop first. Touch in landscape should work; portrait phones are out of scope.

## Kit and notation
| Prompt | Staff position | Notehead | VexFlow key |
|---|---|---|---|
| Kick | bottom space | normal | `f/4` |
| Snare | third space | normal | `c/5` |
| Tom 1 (rack, highest) | top space | normal | `e/5` |
| Tom 2 (rack) | fourth line | normal | `d/5` |
| Tom 3 (floor) | second space | normal | `a/4` |
| Tom 4 (floor, lowest) | second line | normal | `g/4` |
| Hi-hat, closed | space above staff | X, marked + | `g/5/x2` |
| Hi-hat, open | space above staff | X, marked o | `g/5/x2` |
| Ride | top line | X | `f/5/x2` |
| Crash 1 (left) | first ledger line above | X | `a/5/x2` |
| Crash 2 (right) | space above that ledger line | X | `b/5/x2` |

This assumes two rack toms and two floor toms. Notation varies between books, especially for toms and crashes, so check this table against the convention you want to learn.

## Pedals and hi-hat
- Kick: click the right pedal or the visible part of the kick drum.
- Hi-hat: the left pedal opens and closes it. It starts closed, and the gap between the cymbals shows its state. Click the cymbal to strike it.
- For an open hi-hat note: click the pedal to open, then click the cymbal.
- Clicking the hi-hat pedal is never scored.
- The hi-hat returns to closed after each correct answer.

## Core loop
1. Show a random prompt, never the same one twice in a row.
2. The user strikes a piece and hears it, right or wrong.
3. Correct: a green ring for about 1 second, then the next note. Clicks in that second still make sound but are not scored.
4. Wrong: a red ring for about 1 second. The same note stays, and the user can retry immediately.
5. Clicks on empty space do nothing.

The ring is the only color feedback. Pieces are not recolored. The 1 second is a starting value to tune.

## Sound
- A distinct sound for each of the 11 prompts.
- Closing the hi-hat, or striking it closed, cuts off a ringing open hi-hat.

## Done when
- All 11 prompts can be shown and answered.
- Each piece and pedal is visible and clickable without selecting a neighbor.
- Resizing the window keeps the kit framed and clicks accurate.

## Optional, only after the above works
- Floating drumsticks that animate a hit on a correct answer (a pedal movement for kick).

## Not in v1
Rhythm or timing, several notes at once, hi-hat pedal notes, ride bell, rimshot, cross-stick, e-kit (MIDI) input, scores, accounts, saved progress, left-handed layout.
