import { createLifecycle } from "../app/lifecycle.ts";
import {
  matchesStrike,
  PRACTICE_NOTES,
  type HiHatState,
  type PieceId,
  type PracticeNote,
} from "../domain/practiceNotes.ts";

export const FEEDBACK_DURATION_MS = 1000;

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
  let feedbackDeadline = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  lifecycle.addCleanup(() => clearTimeout(timer));

  function publish() {
    onChange({ note: PRACTICE_NOTES[noteIndex]!, hiHatState, feedback });
  }

  function finishFeedback(expected: PracticeFeedback<Target>) {
    if (lifecycle.signal.aborted || feedback !== expected) return;
    clearTimeout(timer);
    feedback = null;
    if (expected.result === "correct") {
      const index = Math.floor(random() * (PRACTICE_NOTES.length - 1));
      noteIndex = index >= noteIndex ? index + 1 : index;
      hiHatState = "closed";
    }
    publish();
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
      feedbackDeadline = Date.now() + FEEDBACK_DURATION_MS;
      timer = setTimeout(
        () => finishFeedback(nextFeedback),
        FEEDBACK_DURATION_MS,
      );
      publish();
    },
    reconcileFeedback() {
      if (feedback && Date.now() >= feedbackDeadline) finishFeedback(feedback);
    },
    toggleHiHat() {
      if (lifecycle.signal.aborted) return;
      hiHatState = hiHatState === "closed" ? "open" : "closed";
      publish();
    },
    dispose: lifecycle.dispose,
  };
}
