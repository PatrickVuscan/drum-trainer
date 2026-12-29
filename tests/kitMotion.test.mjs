import assert from "node:assert/strict";
import { test } from "node:test";
import { Raycaster, Scene, Vector2, Vector3 } from "three";
import { createKit } from "../src/scene/kit/createKit.ts";
import { mountKitMotion } from "../src/scene/kitMotion.ts";

import { createThroneCamera, frameKit } from "../src/scene/framing.ts";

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
  motion.strike(target("snare"));
  advance(45);
  const partial = hat.position.y;
  assert.ok(partial > 0 && toe() > down);
  motion.setReducedMotion(true);
  assert.equal(scene.getObjectByName("drumsticks").visible, false);
  assert.ok(hat.position.y > partial);
  assert.equal(Math.abs(target("ride").mesh.rotation.x), 0);
  motion.setHiHatState("closed");
  assert.equal(hat.position.y, 0);
  assert.equal(toe(), down);
  motion.strike(target("kick"));
  motion.strike(target("snare"));
  assert.equal(frames.size, 0);
  motion.setReducedMotion(false);
  assert.equal(scene.getObjectByName("drumsticks").visible, true);
  motion.strike(target("kick"));
  assert.equal(frames.size, 1);
  motion.dispose();
  assert.equal(frames.size, 0);
  assert.equal(scene.children.length, 0);
});

test("first-person sticks reach the intended surface across layouts and return to rest", (t) => {
  const { motion, kit, advance, target, scene, frames } = setup(t);
  const camera = createThroneCamera();
  const ray = new Raycaster();
  const left = scene.getObjectByName("left-stick");
  const right = scene.getObjectByName("right-stick");
  const meshes = kit.hitTargets.map(({ mesh }) => mesh);
  for (const aspect of [0.55, 1, 1.4, 2, 3]) {
    frameKit(camera, kit.group, aspect);
    motion.positionSticks(camera);
    for (const stick of [left, right]) {
      const tip = stick.position.clone().project(camera);
      assert.ok(Math.abs(tip.x) < 1 && tip.y > -1 && tip.y < 0);
      ray.setFromCamera(new Vector2(tip.x, tip.y), camera);
      assert.equal(ray.intersectObjects(meshes, false).length, 0);
    }
    for (const id of [
      "snare",
      "tom-1",
      "tom-2",
      "tom-3",
      "tom-4",
      "hi-hat",
      "ride",
      "crash-1",
      "crash-2",
    ]) {
      const piece = target(id);
      const [active, idle] =
        piece.mesh.getWorldPosition(new Vector3()).x < 0
          ? [left, right]
          : [right, left];
      const rest = active.position.clone();
      const other = idle.position.clone();
      motion.strike(piece);
      advance(117);
      motion.positionSticks(camera);
      const tip = active.position.clone().project(camera);
      ray.setFromCamera(new Vector2(tip.x, tip.y), camera);
      assert.equal(
        ray.intersectObjects(meshes, false)[0]?.object === piece.mesh,
        true,
        id + " at " + aspect,
      );
      assert.deepEqual(idle.position, other);
      advance(1500);
      motion.positionSticks(camera);
      assert.deepEqual(active.position, rest);
      assert.equal(frames.size, 0);
    }
  }
});

test("rapid strikes overlap across sticks and redirect a moving stick without snapping back", (t) => {
  const { motion, kit, advance, target, scene } = setup(t);
  const camera = createThroneCamera();
  frameKit(camera, kit.group, 2);
  const left = scene.getObjectByName("left-stick");
  const right = scene.getObjectByName("right-stick");
  motion.positionSticks(camera);
  const rest = right.position.clone();
  motion.strike(target("snare"));
  advance(117);
  motion.positionSticks(camera);
  const impact = left.position.clone();
  motion.strike(target("tom-1"));
  motion.strike(target("tom-2"));
  advance(0);
  motion.positionSticks(camera);
  assert.deepEqual(left.position, impact);
  advance(117);
  motion.positionSticks(camera);
  assert.notDeepEqual(left.position, impact);
  assert.notDeepEqual(right.position, rest);
});
