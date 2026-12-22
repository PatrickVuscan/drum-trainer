export type HiHatState = "closed" | "open";
export type PieceId =
  | "kick"
  | "snare"
  | "tom-1"
  | "tom-2"
  | "tom-3"
  | "tom-4"
  | "hi-hat"
  | "ride"
  | "crash-1"
  | "crash-2";

type PracticeNoteDefinition = {
  id: string;
  label: string;
  piece: PieceId;
  key: string;
  hiHatState?: HiHatState;
};

// The canonical mapping: input, practice, notation and audio share these IDs.
export const PRACTICE_NOTES = [
  { id: "kick", label: "Kick", piece: "kick", key: "f/4" },
  { id: "snare", label: "Snare", piece: "snare", key: "c/5" },
  { id: "tom-1", label: "Tom 1 (rack, highest)", piece: "tom-1", key: "e/5" },
  { id: "tom-2", label: "Tom 2 (rack)", piece: "tom-2", key: "d/5" },
  { id: "tom-3", label: "Tom 3 (floor)", piece: "tom-3", key: "a/4" },
  { id: "tom-4", label: "Tom 4 (floor, lowest)", piece: "tom-4", key: "g/4" },
  {
    id: "hi-hat-closed",
    label: "Hi-hat, closed",
    piece: "hi-hat",
    key: "g/5/x2",
    hiHatState: "closed",
  },
  {
    id: "hi-hat-open",
    label: "Hi-hat, open",
    piece: "hi-hat",
    key: "g/5/x2",
    hiHatState: "open",
  },
  { id: "ride", label: "Ride", piece: "ride", key: "f/5/x2" },
  { id: "crash-1", label: "Crash 1 (left)", piece: "crash-1", key: "a/5/x2" },
  { id: "crash-2", label: "Crash 2 (right)", piece: "crash-2", key: "b/5/x2" },
] as const satisfies readonly PracticeNoteDefinition[];

export type PracticeNote = (typeof PRACTICE_NOTES)[number];
export type PracticeNoteId = PracticeNote["id"];

export function matchesStrike(
  practiceNote: PracticeNote,
  piece: PieceId,
  hiHatState: HiHatState,
): boolean {
  return (
    practiceNote.piece === piece &&
    (!("hiHatState" in practiceNote) || practiceNote.hiHatState === hiHatState)
  );
}
