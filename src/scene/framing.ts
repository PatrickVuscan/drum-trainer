import {
  Box3,
  BufferGeometry,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  Vector3,
} from "three";
import type { Object3D } from "three";

// Fixed throne direction. Resize changes distance only, never orbit or kit layout.
const VIEW_DIRECTION = new Vector3(0, 2.75, 5.6).normalize();

export function createThroneCamera() {
  return new PerspectiveCamera(37, 1, 0.1, 100);
}

export function frameKit(
  camera: PerspectiveCamera,
  kit: Object3D,
  aspect: number,
) {
  const bounds = new Box3().setFromObject(kit);
  const focus = bounds.getCenter(new Vector3());
  // Shift the framing down to leave space for the musicians' stations.
  const shift = 0.07;
  camera.setViewOffset(aspect, 1, 0, -shift, aspect, 1);
  camera.position.copy(focus).addScaledVector(VIEW_DIRECTION, 10);
  camera.lookAt(focus);

  const rotation = camera.quaternion.clone().invert();
  const verticalSlope = Math.tan(MathUtils.degToRad(camera.fov / 2));
  const horizontalSlope = verticalSlope * aspect;
  // The shift is a fraction of the full height. Slopes use the half-height.
  const topSlope = verticalSlope * (0.9 + 2 * shift);
  const bottomSlope = verticalSlope * (0.9 - 2 * shift);
  let distance = 0;
  const corner = new Vector3();
  // Fit each mesh rather than the kit's large enclosing box, whose empty
  // upper/front corners would waste space in short landscape windows.
  kit.traverse((object) => {
    if (
      !(object instanceof Mesh) ||
      !(object.geometry instanceof BufferGeometry)
    )
      return;
    // setFromObject already computed the local geometry bounds.
    const box = object.geometry.boundingBox;
    if (!box) return;
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          corner
            .set(x, y, z)
            .applyMatrix4(object.matrixWorld)
            .sub(focus)
            .applyQuaternion(rotation);
          distance = Math.max(
            distance,
            corner.z + Math.abs(corner.x) / (horizontalSlope * 0.9),
            corner.z +
              Math.abs(corner.y) / (corner.y > 0 ? topSlope : bottomSlope),
          );
        }
      }
    }
  });
  camera.position.copy(focus).addScaledVector(VIEW_DIRECTION, distance);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}
