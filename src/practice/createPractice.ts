import { createLifecycle } from "../app/lifecycle.ts";
import {
  matchesStrike,
  PRACTICE_NOTES,
  type HiHatState,
  type PieceId,
  type PracticeNote,
} from "../domain/practiceNotes.ts";

export type PracticeFeedback<Target> = {
  result: "correct" | "wrong";
  target: Target;
};

type PracticeState<Target> = {
  note: PracticeNote;
  hiHatState: HiHatState;
  feedback: PracticeFeedback<Target> | null;
};

export function createPractice<Target>(
  onChange: (state: Readonly<PracticeState<Target>>) => void,
  random = Math.random,
) {
  const lifecycle = createLifecycle();
  let noteIndex = Math.floor(random() * PRACTICE_NOTES.length);
  let hiHatState: HiHatState = "closed";
  let feedback: PracticeFeedback<Target> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  lifecycle.addCleanup(() => clearTimeout(timer));

  function publish() {
    onChange({ note: PRACTICE_NOTES[noteIndex]!, hiHatState, feedback });
  }

  publish();
  return {
    strike(piece: PieceId, target: Target) {
      if (lifecycle.signal.aborted || feedback?.result === "correct") return;

      const correct = matchesStrike(
        PRACTICE_NOTES[noteIndex]!,
        piece,
        hiHatState,
      );
      const nextFeedback: PracticeFeedback<Target> = {
        result: correct ? "correct" : "wrong",
        target,
      };
      clearTimeout(timer);
      feedback = nextFeedback;
      timer = setTimeout(() => {
        if (lifecycle.signal.aborted || feedback !== nextFeedback) return;
        feedback = null;
        if (correct) {
          const index = Math.floor(random() * (PRACTICE_NOTES.length - 1));
          noteIndex = index >= noteIndex ? index + 1 : index;
          hiHatState = "closed";
        }
        publish();
      }, 1000);
      publish();
    },
    toggleHiHat() {
      if (lifecycle.signal.aborted) return;
      hiHatState = hiHatState === "closed" ? "open" : "closed";
      publish();
    },
    dispose: lifecycle.dispose,
  };
}
