import assert from "node:assert/strict";
import { test } from "node:test";
import { Scene, Vector3 } from "three";
import { createKit } from "../src/scene/kit/createKit.ts";
import { mountKitMotion } from "../src/scene/kitMotion.ts";

function setup(t) {
  const frames = new Map();
  let id = 0;
  globalThis.requestAnimationFrame = (fn) => {
    frames.set(++id, fn);
    return id;
  };
  globalThis.cancelAnimationFrame = (key) => frames.delete(key);
  let now = 0;
  t.mock.method(performance, "now", () => now);
  const kit = createKit();
  const scene = new Scene();
  const motion = mountKitMotion(scene, kit, () => {});
  t.after(() => {
    motion.dispose();
    kit.dispose();
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });
  function advance(ms) {
    now += ms;
    const callbacks = [...frames.values()];
    frames.clear();
    for (const callback of callbacks) callback(now);
  }
  const target = (id) => kit.hitTargets.find((entry) => entry.id === id);
  return { motion, kit, advance, target, frames, scene };
}

test("the struck edge dips, rebounds and settles even after overlapping strikes", (t) => {
  const { motion, target, advance, frames } = setup(t);
  const crash = target("crash-1");
  const edge = () => crash.mesh.localToWorld(new Vector3(0.6, 0, 0));
  const rest = edge();
  motion.strike(crash, rest);
  advance(70);
  assert.ok(edge().y < rest.y - 0.05);
  advance(150);
  assert.ok(edge().y > rest.y);
  motion.strike(crash, edge());
  motion.strike(target("ride"));
  advance(75);
  assert.ok(edge().y < rest.y);
  assert.ok(target("ride").mesh.rotation.x > 0);
  assert.equal(frames.size, 1);
  advance(2000);
  assert.ok(edge().distanceTo(rest) < 1e-8);
  assert.equal(frames.size, 0);
});

test("both kick inputs move the beater and board together, then return to rest", (t) => {
  const { motion, target, kit, advance } = setup(t);
  const beater = kit.group.getObjectByName("kick-beater");
  const head = () => beater.getWorldPosition(new Vector3());
  const toe = () =>
    target("kick-pedal").mesh.localToWorld(new Vector3(0, 0, -0.6));
  const start = head();
  const raised = toe();
  for (const id of ["kick", "kick-pedal"]) {
    motion.strike(target(id));
    advance(65);
    assert.ok(head().z < start.z - 0.1);
    assert.ok(toe().y < raised.y - 0.1);
    advance(300);
    assert.deepEqual(head(), start);
    assert.deepEqual(toe(), raised);
  }
});

test("reduced motion finishes a pedal change immediately and cancels decorative motion", (t) => {
  const { motion, target, advance, frames, scene } = setup(t);
  const hat = target("hi-hat").mesh;
  const toe = () =>
    target("hi-hat-pedal").mesh.localToWorld(new Vector3(0, 0, -0.6)).y;
  const down = toe();
  motion.setHiHatState("open");
  motion.strike(target("ride"));
  motion.correct(target("snare"));
  advance(45);
  const partial = hat.position.y;
  assert.ok(partial > 0 && toe() > down);
  motion.setReducedMotion(true);
  assert.ok(hat.position.y > partial);
  assert.equal(Math.abs(target("ride").mesh.rotation.x), 0);
  motion.setHiHatState("closed");
  assert.equal(hat.position.y, 0);
  assert.equal(toe(), down);
  motion.strike(target("kick"));
  motion.correct(target("snare"));
  assert.equal(frames.size, 0);
  motion.setReducedMotion(false);
  motion.strike(target("kick"));
  assert.equal(frames.size, 1);
  motion.dispose();
  assert.equal(frames.size, 0);
  assert.equal(scene.children.length, 0);
});

test("highlights fade, reset on retry and cannot return after clearing", (t) => {
  const { motion, target, advance, frames } = setup(t);
  const snare = target("snare");
  let strength;
  snare.setHighlight = (result, value = 1) => {
    strength = result ? value : 0;
  };
  motion.setHighlight({ target: snare, result: "wrong" });
  assert.equal(strength, 1);
  advance(700);
  assert.ok(strength > 0 && strength < 1);
  motion.setHighlight({ target: snare, result: "correct" });
  assert.equal(strength, 1);
  motion.setReducedMotion(true);
  advance(700);
  assert.ok(strength > 0 && strength < 1);
  motion.setHighlight(null);
  advance(100);
  assert.equal(strength, 0);
  assert.equal(frames.size, 0);
});
