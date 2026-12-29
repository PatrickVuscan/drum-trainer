import {
  Raycaster,
  Vector2,
  type Camera,
  type Object3D,
  type Vector3,
} from "three";
import { createLifecycle } from "../app/lifecycle.ts";
import type { HitTarget } from "../scene/kit/createKit.ts";

export function mountPointerPicking(
  canvas: HTMLCanvasElement,
  camera: Camera,
  targets: readonly HitTarget[],
  onTarget: (target: HitTarget, point: Vector3) => void,
) {
  const lifecycle = createLifecycle();
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const byMesh = new Map<Object3D, HitTarget>();
  for (const target of targets) {
    byMesh.set(target.mesh, target);
    for (const mesh of target.extraMeshes ?? []) byMesh.set(mesh, target);
  }
  const meshes = [...byMesh.keys()];

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (!event.isPrimary || event.button !== 0) return;

      const bounds = canvas.getBoundingClientRect();
      if (bounds.width === 0 || bounds.height === 0) return;

      pointer.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        1 - ((event.clientY - bounds.top) / bounds.height) * 2,
      );
      raycaster.setFromCamera(pointer, camera);
      const [hit] = raycaster.intersectObjects(meshes, false);
      if (!hit) return;

      const target = byMesh.get(hit.object);
      if (target) onTarget(target, hit.point);
    },
    { signal: lifecycle.signal },
  );

  return lifecycle;
}
