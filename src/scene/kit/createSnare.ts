import type { PieceId } from "../../domain/practiceNotes.ts";
import { createDrum } from "./createDrum.ts";

export function createSnare() {
  return {
    ...createDrum(0.57, 0.36),
    pieceId: "snare" satisfies PieceId,
  };
}
