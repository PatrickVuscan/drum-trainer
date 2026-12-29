import {
  Articulation,
  BarlineType,
  Formatter,
  Modifier,
  Renderer,
  Stave,
  StaveNote,
  Stem,
  VexFlow,
} from "vexflow/core";
import type { PracticeNote } from "../domain/practiceNotes.ts";

// Call only after prepareNotation() resolves. The caller owns the container.
export function renderPracticeNote(
  container: HTMLDivElement,
  practiceNote: PracticeNote,
): void {
  container.replaceChildren();
  const renderer = new Renderer(container, Renderer.Backends.SVG);
  renderer.resize(220, 180);
  // VexFlow sets inline dimensions on the container and SVG during resize.
  container.style.removeProperty("width");
  container.style.removeProperty("height");
  const context = renderer.getContext();
  const stave = new Stave(10, 65, 200)
    .addClef("percussion")
    .setBegBarType(BarlineType.NONE)
    .setEndBarType(BarlineType.NONE);
  stave.setContext(context).draw();

  // Positions use treble-style keys even though the displayed clef is percussion.
  const note = new StaveNote({
    keys: [practiceNote.key],
    duration: "q",
    alignCenter: true,
    clef: "treble",
    stemDirection: Stem.UP,
  });
  if ("hiHatState" in practiceNote) {
    const glyph =
      practiceNote.hiHatState === "open"
        ? VexFlow.Glyphs.brassMuteOpen
        : VexFlow.Glyphs.brassMuteClosed;
    note.addModifier(
      new Articulation(glyph).setPosition(Modifier.Position.ABOVE),
      0,
    );
  }
  Formatter.FormatAndDraw(context, stave, [note]);

  const svg = container.querySelector("svg");
  if (!svg) throw new Error("Notation SVG was not created.");
  svg.style.removeProperty("width");
  svg.style.removeProperty("height");
  // Keep the full staff and hi-hat marks with less vertical whitespace.
  const viewHeight = 119;
  svg.setAttribute("viewBox", `0 38 220 ${viewHeight}`);
  svg.setAttribute("height", String(viewHeight));
  svg.setAttribute("role", "img");
  // Keep the answer out of the practice note's accessible name.
  svg.setAttribute("aria-label", "Percussion staff with one quarter note");
}
