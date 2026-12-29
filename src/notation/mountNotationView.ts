import "./notation.css";
import { createLifecycle } from "../app/lifecycle.ts";
import { PRACTICE_NOTES, type PracticeNote } from "../domain/practiceNotes.ts";
import { prepareNotation } from "./fonts.ts";
import { renderPracticeNote } from "./renderPracticeNote.ts";

export function mountNotationView(
  preview: HTMLDivElement,
  container: HTMLElement,
) {
  const lifecycle = createLifecycle();
  lifecycle.addCleanup(() => container.replaceChildren());
  lifecycle.addCleanup(() => preview.replaceChildren());
  const ready = prepareNotation().then(() => {
    if (lifecycle.signal.aborted) return;
    const review = document.createElement("details");
    review.className = "notation-review";
    const summary = document.createElement("summary");
    summary.textContent = "Inspect all 11 practice notes";
    const gallery = document.createElement("div");
    gallery.className = "notation-gallery";
    for (const practiceNote of PRACTICE_NOTES) {
      const card = document.createElement("figure");
      card.dataset.practiceNoteId = practiceNote.id;
      const notation = document.createElement("div");
      renderPracticeNote(notation, practiceNote);
      const caption = document.createElement("figcaption");
      caption.textContent = practiceNote.label;
      card.append(notation, caption);
      gallery.append(card);
    }
    review.append(summary, gallery);
    container.replaceChildren(review);
  });

  return {
    ready,
    showNote(note: PracticeNote) {
      renderPracticeNote(preview, note);
    },
    dispose: lifecycle.dispose,
  };
}
