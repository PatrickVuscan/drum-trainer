import assert from "node:assert/strict";
import { test } from "node:test";
import { PRACTICE_NOTES } from "../src/domain/practiceNotes.ts";
import { createPractice } from "../src/practice/createPractice.ts";

test("rapid retries replace wrong feedback and advance exactly once after a correct hit", (t) => {
  const callbacks = [];
  const cancel = t.mock.method(globalThis, "clearTimeout", () => {});
  t.mock.method(globalThis, "setTimeout", (callback, delay) => {
    assert.equal(delay, 1000);
    return callbacks.push(callback);
  });
  const states = [];
  const practice = createPractice(
    (state) => states.push(state),
    () => 0,
  );
  const state = () => states.at(-1);

  practice.strike("snare", "snare");
  practice.strike("tom-1", "tom-1");
  callbacks[0]();
  assert.equal(state().note.id, "kick");
  assert.deepEqual(state().feedback, { result: "wrong", target: "tom-1" });

  practice.strike("kick", "kick-pedal");
  callbacks[1]();
  assert.deepEqual(state().feedback, {
    result: "correct",
    target: "kick-pedal",
  });
  practice.toggleHiHat();
  practice.strike("kick", "kick");
  practice.strike("snare", "snare");
  assert.equal(state().hiHatState, "open");
  assert.equal(state().feedback.target, "kick-pedal");
  assert.equal(callbacks.length, 3);

  callbacks[2]();
  assert.equal(state().note.id, "snare");
  assert.equal(state().hiHatState, "closed");
  assert.equal(state().feedback, null);
  practice.strike("kick", "kick");
  callbacks[2]();
  assert.equal(state().note.id, "snare");
  assert.deepEqual(state().feedback, { result: "wrong", target: "kick" });
  callbacks[3]();
  assert.equal(state().feedback, null);
  practice.strike("snare", "snare");
  practice.dispose();
  const last = state();
  callbacks[4]();
  assert.equal(state(), last);
  assert.ok(cancel.mock.calls.some(({ arguments: args }) => args[0] === 5));
});

test("each note accepts its canonical strike, including the hi-hat state at impact", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  for (const [index, note] of PRACTICE_NOTES.entries()) {
    let state;
    const practice = createPractice(
      (next) => (state = next),
      () => (index + 0.5) / PRACTICE_NOTES.length,
    );
    assert.equal(state.note, note);
    if ("hiHatState" in note) {
      if (note.hiHatState === "closed") practice.toggleHiHat();
      practice.strike(note.piece, note.piece);
      assert.equal(state.feedback.result, "wrong");
      assert.notEqual(state.hiHatState, note.hiHatState);
      practice.toggleHiHat();
      assert.equal(state.feedback.result, "wrong");
    }
    practice.strike(note.piece, note.piece);
    assert.equal(state.feedback.result, "correct");
    t.mock.timers.tick(1000);
    assert.notEqual(state.note, note);
    assert.equal(state.hiHatState, "closed");
    assert.equal(state.feedback, null);
    practice.dispose();
  }
});

test("returning after feedback expires advances once before the delayed timer", (t) => {
  let now = 0;
  let timeout;
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "setTimeout", (callback) => {
    timeout = callback;
  });

  const states = [];
  const practice = createPractice(
    (state) => states.push(state),
    () => 0,
  );
  practice.strike("kick", "kick-pedal");

  now = 500;
  practice.reconcileFeedback();
  assert.equal(states.at(-1).feedback.result, "correct");

  now = 1500;
  practice.reconcileFeedback();
  assert.equal(states.at(-1).note.id, "snare");
  assert.equal(states.at(-1).feedback, null);
  const count = states.length;
  timeout();
  practice.reconcileFeedback();
  assert.equal(states.length, count);
  practice.dispose();
});
