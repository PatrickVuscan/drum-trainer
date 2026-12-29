import { Raycaster, Vector2, type Camera, type Object3D } from "three";
import { createLifecycle } from "../app/lifecycle.ts";
import type { HitTarget } from "../scene/kit/createKit.ts";

export function mountPointerPicking(
  canvas: HTMLCanvasElement,
  camera: Camera,
  targets: readonly HitTarget[],
  onAction: (action: HitTarget["action"]) => void,
) {
  const lifecycle = createLifecycle();
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const actions = new Map<Object3D, HitTarget["action"]>(
    targets.map(({ mesh, action }) => [mesh, action]),
  );
  const meshes = [...actions.keys()];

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

      const action = actions.get(hit.object);
      if (action) onAction(action);
    },
    { signal: lifecycle.signal },
  );

  return lifecycle;
}
