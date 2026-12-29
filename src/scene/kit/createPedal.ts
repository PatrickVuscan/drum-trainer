import { addHighlight } from "./highlight.ts";
import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Shape,
  SphereGeometry,
  Vector3,
} from "three";
import { KIT_COLORS } from "./colors.ts";
import { createPart, span } from "./part.ts";

export function createPedal(kick: boolean) {
  const part = createPart();
  const dark = part.material(KIT_COLORS.darkHardware, 0.25);
  const metal = part.material(KIT_COLORS.hardware, 0.7, 0.3);

  // The heel is nearest the drummer (+Z); the rounded toe rises toward -Z.
  const outline = new Shape();
  outline.moveTo(-0.075, 0);
  outline.lineTo(-0.135, 0.44);
  outline.bezierCurveTo(-0.2, 0.8, 0.2, 0.8, 0.135, 0.44);
  outline.lineTo(0.075, 0);
  outline.quadraticCurveTo(0, -0.035, -0.075, 0);
  const geometry = part.own(
    new ExtrudeGeometry(outline, {
      depth: 0.028,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.012,
      bevelThickness: 0.008,
      curveSegments: 12,
    }),
  );
  geometry.rotateX(-Math.PI / 2);

  const base = part.mesh(geometry, dark);
  base.position.set(0, 0.035, 0.34);
  base.scale.set(1.15, 1, 1.08);
  const heel = part.mesh(new BoxGeometry(0.19, 0.065, 0.18), metal);
  heel.position.set(0, 0.08, 0.35);
  const hinge = part.mesh(new CylinderGeometry(0.035, 0.035, 0.24, 16), dark);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.12, 0.28);

  const footboard = new Group();
  footboard.name = "footboard";
  footboard.position.set(0, 0.115, 0.28);

  part.group.add(footboard);
  const board = part.mesh(geometry, metal);
  footboard.add(board);
  const setHighlight = kick ? addHighlight(part, board, "pedal") : undefined;
  const gripGeometry = part.own(new BoxGeometry(0.18, 0.012, 0.022));
  for (let i = 0; i < 6; i++) {
    const grip = part.mesh(gripGeometry, dark);
    grip.position.set(0, 0.04, -0.18 - i * 0.07);
    footboard.add(grip);
  }

  // The hi-hat post sits at this local point; assembly aligns it to the stand.
  const standAnchor = new Vector3(0, 0, -0.68);
  const linkage = new Group();
  const linkLength = 0.3;
  part.group.add(linkage);
  const anchor = new Vector3(0, 0.45, -0.49);
  const hammer = new Group();
  if (kick) {
    // Uprights, axle and drive at the toe end of the board.
    const uprightGeometry = part.own(new BoxGeometry(0.045, 0.39, 0.075));
    for (const x of [-0.17, 0.17]) {
      const upright = part.mesh(uprightGeometry, metal);
      upright.position.set(x, 0.22, -0.43);
    }
    const axle = part.mesh(new CylinderGeometry(0.038, 0.038, 0.4, 16), dark);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 0.42, -0.43);
    const cam = part.mesh(new CylinderGeometry(0.08, 0.08, 0.08, 20), metal);
    cam.rotation.z = Math.PI / 2;
    cam.position.set(0, 0.42, -0.43);

    const drive = part.mesh(new BoxGeometry(0.055, linkLength, 0.028), dark);
    linkage.add(drive);

    // A small exposed return spring on the outside of the frame.
    const spring = part.mesh(
      new CylinderGeometry(0.024, 0.024, 0.24, 12),
      dark,
    );
    spring.position.set(0.205, 0.25, -0.43);
    const coilGeometry = part.own(
      new CylinderGeometry(0.034, 0.034, 0.009, 12),
    );
    for (let index = 0; index < 9; index++) {
      const coil = part.mesh(coilGeometry, metal);
      coil.position.set(0.205, 0.15 + index * 0.022, -0.43);
    }

    const from = new Vector3(0, 0.42, -0.43);
    const to = new Vector3(0, 0.9, -0.62);
    const shaft = part.mesh(
      new CylinderGeometry(0.016, 0.016, from.distanceTo(to), 12),
      metal,
    );
    span(shaft, from, to);
    const beater = part.mesh(
      new SphereGeometry(0.105, 24, 16),
      part.material(KIT_COLORS.head),
    );
    beater.name = "kick-beater";
    beater.position.copy(to);
    beater.scale.z = 0.65;
    hammer.position.copy(from);
    part.group.add(hammer);
    shaft.position.sub(from);
    beater.position.sub(from);
    hammer.add(shaft, beater);
  } else {
    // A shared base and toe linkage connect the pedal to the stand post.
    // Two floor rails connect the heel hinge directly to the stand's foot.
    const railGeometry = part.own(new CylinderGeometry(0.018, 0.018, 0.96, 12));
    for (const x of [-0.13, 0.13]) {
      const rail = part.mesh(railGeometry, metal);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(x, 0.05, -0.2);
    }
    const crossbar = part.mesh(new BoxGeometry(0.31, 0.055, 0.11), metal);
    crossbar.position.set(0, 0.05, standAnchor.z);
    const housing = part.mesh(
      new CylinderGeometry(0.065, 0.075, 0.4, 20),
      metal,
    );
    housing.position.set(0, 0.24, standAnchor.z);
    const collar = part.mesh(
      new CylinderGeometry(0.085, 0.085, 0.055, 20),
      dark,
    );
    collar.position.set(0, 0.46, standAnchor.z);

    anchor.set(0, 0.44, standAnchor.z + 0.07);
    const chain = part.mesh(new BoxGeometry(0.05, linkLength, 0.025), dark);
    linkage.add(chain);
    const linkGeometry = part.own(
      new CylinderGeometry(0.015, 0.015, 0.065, 10),
    );
    for (let index = 0; index < 6; index++) {
      const link = part.mesh(linkGeometry, metal);
      linkage.add(link);
      link.position.y = (index / 5 - 0.5) * linkLength;
      link.rotation.z = Math.PI / 2;
    }
    // Toe guard joins the pedal frame to the lower post assembly.
    for (const x of [-0.13, 0.13]) {
      const from = new Vector3(x, 0.05, standAnchor.z);
      const to = new Vector3(x, 0.35, standAnchor.z + 0.04);
      const guard = part.mesh(
        new CylinderGeometry(0.018, 0.018, from.distanceTo(to), 12),
        metal,
      );
      span(guard, from, to);
    }
  }

  const hitTarget = part.target(geometry);
  footboard.add(hitTarget);
  hitTarget.position.y = 0.045;
  const toe = new Vector3();
  const up = new Vector3(0, 1, 0);
  const direction = new Vector3();
  function setPress(amount: number) {
    footboard.rotation.x = 0.28 - amount * 0.25;
    hammer.rotation.x = -0.415 * amount;
    toe
      .set(0, 0.025, -0.67)
      .applyQuaternion(footboard.quaternion)
      .add(footboard.position);
    direction.subVectors(anchor, toe);
    linkage.position.lerpVectors(toe, anchor, 0.5);
    linkage.scale.y = direction.length() / linkLength;
    linkage.quaternion.setFromUnitVectors(up, direction.normalize());
  }
  setPress(kick ? 0 : 1);
  return { ...part, hitTarget, setHighlight, standAnchor, setPress };
}
