import {
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector3,
} from "three";
import type { BufferGeometry, Material, Texture } from "three";
import { createLifecycle } from "../../app/lifecycle.ts";

// A factory owns its GPU resources; meshes may share them within that factory.
export function createPart() {
  const lifecycle = createLifecycle();
  const group = new Group();
  const resources = new Set<BufferGeometry | Material | Texture>();
  lifecycle.addCleanup(() => {
    group.removeFromParent();
    for (const resource of resources) resource.dispose();
    resources.clear();
  });

  function own<T extends BufferGeometry | Material | Texture>(resource: T): T {
    resources.add(resource);
    return resource;
  }

  function material(color: number, metalness = 0, roughness = 0.6) {
    return own(new MeshStandardMaterial({ color, metalness, roughness }));
  }

  function mesh(geometry: BufferGeometry, material: Material) {
    const result = new Mesh(own(geometry), own(material));
    result.castShadow = true;
    result.receiveShadow = true;
    group.add(result);
    return result;
  }

  function target(geometry: BufferGeometry) {
    // Invisible material keeps the dedicated mesh raycastable without drawing it.
    return mesh(geometry, own(new MeshBasicMaterial({ visible: false })));
  }

  return { group, own, mesh, material, target, dispose: lifecycle.dispose };
}

export type Part = ReturnType<typeof createPart>;

export function span(mesh: Mesh, from: Vector3, to: Vector3) {
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new Vector3(0, 1, 0),
    to.clone().sub(from).normalize(),
  );
}
