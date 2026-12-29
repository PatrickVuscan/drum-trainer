import { Box3, BufferGeometry, MathUtils, Mesh, Vector3 } from "three";
import type { Object3D, PerspectiveCamera } from "three";

// Fixed throne direction. Resize changes distance only, never orbit or kit layout.
const VIEW_DIRECTION = new Vector3(0, 3.8, 5.6).normalize();

export function frameKit(
  camera: PerspectiveCamera,
  kit: Object3D,
  aspect: number,
) {
  const bounds = new Box3().setFromObject(kit);
  const focus = bounds.getCenter(new Vector3());
  camera.aspect = aspect;
  camera.position.copy(focus).addScaledVector(VIEW_DIRECTION, 10);
  camera.lookAt(focus);

  const rotation = camera.quaternion.clone().invert();
  const verticalSlope = Math.tan(MathUtils.degToRad(camera.fov / 2));
  const horizontalSlope = verticalSlope * aspect;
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
            corner.z + Math.abs(corner.y) / (verticalSlope * 0.9),
          );
        }
      }
    }
  });
  camera.position.copy(focus).addScaledVector(VIEW_DIRECTION, distance);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}
