import { BoxGeometry, CylinderGeometry, TorusGeometry } from "three";
import { KIT_COLORS } from "./colors.ts";
import { createPart } from "./part.ts";

export function createDrum(radius: number, depth: number) {
  const part = createPart();
  const shellMaterial = part.material(KIT_COLORS.shell, 0, 0.45);
  const headMaterial = part.material(KIT_COLORS.head);
  const rimMaterial = part.material(KIT_COLORS.hardware, 0.65, 0.3);
  part.mesh(new CylinderGeometry(radius, radius, depth, 48), shellMaterial);

  const headY = depth / 2 + 0.012;
  const headGeometry = part.own(
    new CylinderGeometry(radius, radius, 0.024, 48),
  );
  const rimGeometry = part.own(new TorusGeometry(radius, 0.025, 10, 64));
  for (const direction of [-1, 1]) {
    const head = part.mesh(headGeometry, headMaterial);
    head.position.y = headY * direction;
    const rim = part.mesh(rimGeometry, rimMaterial);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = (headY + 0.016) * direction;
  }

  // Tension rods and lug casings run between the hoops along the shell.
  const rodGeometry = part.own(
    new CylinderGeometry(0.014, 0.014, depth * 0.82, 8),
  );
  const lugGeometry = part.own(new BoxGeometry(0.065, depth * 0.22, 0.065));
  for (let index = 0; index < 8; index++) {
    const angle = (index / 8) * Math.PI * 2;
    const x = Math.sin(angle) * (radius + 0.035);
    const z = Math.cos(angle) * (radius + 0.035);
    const rod = part.mesh(rodGeometry, rimMaterial);
    rod.position.set(x, 0, z);
    for (const direction of [-1, 1]) {
      const lug = part.mesh(lugGeometry, rimMaterial);
      lug.position.set(x, direction * depth * 0.23, z);
      lug.rotation.y = angle;
    }
  }

  const hitTarget = part.target(
    new CylinderGeometry(radius * 0.94, radius * 0.94, 0.045, 48),
  );
  hitTarget.position.y = headY + 0.03;
  return { ...part, hitTarget };
}
