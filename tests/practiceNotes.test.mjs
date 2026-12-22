import assert from "node:assert/strict";
import { test } from "node:test";
import { PRACTICE_NOTES, matchesStrike } from "../src/domain/practiceNotes.ts";

test("the review contains exactly the product's eleven symbols", () => {
  assert.deepEqual(
    PRACTICE_NOTES.map(({ id, key }) => [id, key]),
    [
      ["kick", "f/4"],
      ["snare", "c/5"],
      ["tom-1", "e/5"],
      ["tom-2", "d/5"],
      ["tom-3", "a/4"],
      ["tom-4", "g/4"],
      ["hi-hat-closed", "g/5/x2"],
      ["hi-hat-open", "g/5/x2"],
      ["ride", "f/5/x2"],
      ["crash-1", "a/5/x2"],
      ["crash-2", "b/5/x2"],
    ],
  );
  assert.equal(new Set(PRACTICE_NOTES.map(({ id }) => id)).size, 11);
});

test("each strike matches exactly one practice note, using strike-time hi-hat state", () => {
  const pieces = new Set(PRACTICE_NOTES.map(({ piece }) => piece));
  assert.equal(pieces.size, 10);
  for (const piece of pieces) {
    for (const state of ["open", "closed"]) {
      const matches = PRACTICE_NOTES.filter((practiceNote) =>
        matchesStrike(practiceNote, piece, state),
      );
      assert.equal(matches.length, 1);
      assert.equal(
        matches[0].id,
        piece === "hi-hat" ? `hi-hat-${state}` : piece,
      );
    }
  }
});
