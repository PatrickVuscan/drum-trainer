import { CylinderGeometry, SphereGeometry, Vector3 } from "three";
import { KIT_COLORS } from "./colors.ts";
import { createPart, span } from "./part.ts";

export function createStand(height: number, spread = 0.43) {
  const part = createPart();
  const material = part.material(KIT_COLORS.hardware, 0.65, 0.3);
  const lowerHeight = height * 0.55;
  part.mesh(
    new CylinderGeometry(0.045, 0.045, lowerHeight, 24),
    material,
  ).position.y = lowerHeight / 2;
  part.mesh(
    new CylinderGeometry(0.029, 0.029, height - lowerHeight, 24),
    material,
  ).position.y = lowerHeight + (height - lowerHeight) / 2;
  const collar = part.mesh(
    new CylinderGeometry(0.065, 0.065, 0.075, 24),
    material,
  );
  collar.position.y = lowerHeight;
  const screw = part.mesh(
    new CylinderGeometry(0.014, 0.014, 0.1, 12),
    material,
  );
  screw.rotation.z = Math.PI / 2;
  screw.position.set(0.075, lowerHeight, 0);
  for (let leg = 0; leg < 3; leg++) {
    const angle = (leg * Math.PI * 2) / 3;
    const from = new Vector3(0, 0.4, 0);
    const to = new Vector3(
      Math.sin(angle) * spread,
      0.045,
      Math.cos(angle) * spread,
    );
    const foot = part.mesh(
      new CylinderGeometry(0.025, 0.025, from.distanceTo(to), 10),
      material,
    );
    span(foot, from, to);
  }
  return part;
}

// A bass-drum-mounted double tom holder; no floor posts through the kick shell.
export function createTomMount(base: Vector3, attachments: readonly Vector3[]) {
  const part = createPart();
  const material = part.material(KIT_COLORS.hardware, 0.65, 0.3);
  const hub = base.clone().add(new Vector3(0, 0.35, 0));
  const post = part.mesh(
    new CylinderGeometry(0.035, 0.035, base.distanceTo(hub), 20),
    material,
  );
  span(post, base, hub);
  const collarGeometry = part.own(
    new CylinderGeometry(0.075, 0.075, 0.065, 20),
  );
  for (const point of [base, hub]) {
    const collar = part.mesh(collarGeometry, material);
    collar.position.copy(point);
  }
  const jointGeometry = part.own(new SphereGeometry(0.06, 16, 12));
  for (const attachment of attachments) {
    const arm = part.mesh(
      new CylinderGeometry(0.027, 0.027, hub.distanceTo(attachment), 16),
      material,
    );
    span(arm, hub, attachment);
    const joint = part.mesh(jointGeometry, material);
    joint.position.copy(attachment);
  }
  return part;
}
