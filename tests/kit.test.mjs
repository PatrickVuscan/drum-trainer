import assert from "node:assert/strict";
import { test } from "node:test";
import { Mesh, Raycaster, Vector3 } from "three";
import { mountPointerPicking } from "../src/input/pointerPicking.ts";
import { CYMBAL_LAYOUT } from "../src/scene/kit/layout.ts";
import { PRACTICE_NOTES } from "../src/domain/practiceNotes.ts";
import { createThroneCamera, frameKit } from "../src/scene/framing.ts";
import { createKit } from "../src/scene/kit/createKit.ts";

// Contract for the next input module: decoration never enters this registry.
test("every answer has a dedicated target; pedals share kick or change hi-hat state", () => {
  const kit = createKit();
  try {
    const strikes = kit.hitTargets.filter(
      ({ action }) => action.type === "strike",
    );
    assert.deepEqual(
      new Set(strikes.map(({ action }) => action.pieceId)),
      new Set(PRACTICE_NOTES.map(({ piece }) => piece)),
    );
    assert.equal(kit.hitTargets.length, 12);
    assert.equal(new Set(kit.hitTargets.map(({ mesh }) => mesh)).size, 12);
    assert.deepEqual(
      kit.hitTargets.find(({ id }) => id === "kick-pedal").action,
      {
        type: "strike",
        pieceId: "kick",
      },
    );
    assert.deepEqual(
      kit.hitTargets.find(({ id }) => id === "hi-hat-pedal").action,
      {
        type: "toggle-hi-hat",
      },
    );
    for (const { mesh } of kit.hitTargets) {
      assert.equal(mesh.material.visible, false);
      assert.equal(mesh.visible, true);
      assert.ok(mesh.parent);
    }
  } finally {
    kit.dispose();
  }
});

test("opening and resetting hi-hat moves its target with the top cymbal, without moving other pieces", () => {
  const kit = createKit();
  try {
    const target = kit.hitTargets.find(({ id }) => id === "hi-hat").mesh;
    const before = target.position.y;
    const otherTargets = kit.hitTargets.filter(({ mesh }) => mesh !== target);
    const positions = otherTargets.map(({ mesh }) => mesh.position.clone());
    kit.setHiHatState("open");
    assert.ok(target.position.y > before + 0.1);
    const open = target.position.y;
    kit.setHiHatState("open");
    assert.equal(target.position.y, open);
    otherTargets.forEach(({ mesh }, i) =>
      assert.deepEqual(mesh.position, positions[i]),
    );
    kit.setHiHatState("closed");
    assert.equal(target.position.y, before);
  } finally {
    kit.dispose();
  }
});

test("fixed throne framing keeps every mesh and both pedals inside landscape and narrower views", () => {
  const kit = createKit();
  try {
    const camera = createThroneCamera();
    for (const state of ["closed", "open"]) {
      kit.setHiHatState(state);
      for (const aspect of [2.8, 16 / 9, 4 / 3, 1, 0.8]) {
        frameKit(camera, kit.group, aspect);
        assert.ok(Math.abs(camera.position.x) < 0.3);
        kit.group.traverse((object) => {
          if (!(object instanceof Mesh)) return;
          const box = object.geometry.boundingBox;
          for (const x of [box.min.x, box.max.x]) {
            for (const y of [box.min.y, box.max.y]) {
              for (const z of [box.min.z, box.max.z]) {
                const point = new Vector3(x, y, z)
                  .applyMatrix4(object.matrixWorld)
                  .project(camera);
                assert.ok(Math.abs(point.x) <= 0.901, "horizontal clipping");
                assert.ok(Math.abs(point.y) <= 0.901, "vertical clipping");
                assert.ok(Math.abs(point.z) < 1, "depth clipping");
              }
            }
          }
        });
      }
    }
  } finally {
    kit.dispose();
  }
});

test("the center of every piece and pedal picks the intended target after reframing", () => {
  const kit = createKit();
  try {
    const camera = createThroneCamera();
    const ray = new Raycaster();
    const targets = kit.hitTargets.map(({ mesh }) => mesh);
    for (const aspect of [2.8, 16 / 9, 4 / 3, 1, 0.8]) {
      frameKit(camera, kit.group, aspect);
      for (const state of ["open", "closed"]) {
        kit.setHiHatState(state);
        kit.group.updateMatrixWorld();
        for (const { id, mesh } of kit.hitTargets) {
          const center = mesh.getWorldPosition(new Vector3()).project(camera);
          ray.setFromCamera(center, camera);
          const [hit] = ray.intersectObjects(targets, false);
          assert.ok(
            hit?.object === mesh,
            `${id} at aspect ${aspect} with hi-hat ${state}`,
          );
        }
      }
    }
  } finally {
    kit.dispose();
  }
});

test("pointer hits both cymbal rims and misses above the far rim after resize", () => {
  const kit = createKit();
  const camera = createThroneCamera();
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    width: 2,
    height: 2,
  });
  const hits = [];
  const picking = mountPointerPicking(
    canvas,
    camera,
    kit.hitTargets,
    ({ id }) => hits.push(id),
  );

  function click(disc, z) {
    const point = disc.localToWorld(new Vector3(0, 0, z)).project(camera);
    canvas.dispatchEvent(
      Object.assign(new Event("pointerdown"), {
        isPrimary: true,
        button: 0,
        clientX: 1 + point.x,
        clientY: 1 - point.y,
      }),
    );
    return hits.splice(0);
  }

  try {
    for (const aspect of [2.8, 16 / 9, 1]) {
      frameKit(camera, kit.group, aspect);
      for (const state of ["closed", "open"]) {
        kit.setHiHatState(state);
        kit.group.updateMatrixWorld();
        for (const { id, radius } of CYMBAL_LAYOUT) {
          const discs = kit.group
            .getObjectByName(id)
            .getObjectsByProperty("isMesh", true)
            .filter(
              (mesh) =>
                mesh.material.visible && mesh.geometry.type === "LatheGeometry",
            );
          const context = `${id} at aspect ${aspect} with hi-hat ${state}`;
          const upper = discs.find((disc) => disc.rotation.x === 0);
          assert.deepEqual(click(upper, -radius * 1.02), [], context);
          for (const disc of discs) {
            for (const side of [-1, 1]) {
              assert.deepEqual(
                click(disc, side * radius * 0.99),
                [id],
                context,
              );
            }
          }
        }
      }
    }
  } finally {
    picking.dispose();
    kit.dispose();
  }
});

test("kit disposal releases each shared resource once and ignores later state updates", () => {
  const kit = createKit();
  const resources = new Set();
  kit.group.traverse((object) => {
    if (object instanceof Mesh) {
      resources.add(object.geometry);
      resources.add(object.material);
      for (const texture of [object.material.map, object.material.bumpMap]) {
        if (texture) resources.add(texture);
      }
    }
  });
  const counts = new Map([...resources].map((resource) => [resource, 0]));
  for (const resource of resources) {
    resource.addEventListener("dispose", () =>
      counts.set(resource, counts.get(resource) + 1),
    );
  }
  const target = kit.hitTargets.find(({ id }) => id === "hi-hat").mesh;
  const before = target.position.clone();
  kit.dispose();
  kit.dispose();
  kit.setHiHatState("open");
  assert.deepEqual(target.position, before);
  for (const count of counts.values()) assert.equal(count, 1);
});
