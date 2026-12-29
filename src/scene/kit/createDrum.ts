import { addHighlight } from "./highlight.ts";
import {
  BoxGeometry,
  CylinderGeometry,
  LatheGeometry,
  MeshStandardMaterial,
  Vector2,
  Float32BufferAttribute,
} from "three";
import { DEFAULT_FINISH, KIT_COLORS, SHELL_FINISHES } from "./colors.ts";
import { createPart } from "./part.ts";

export function createDrum(radius: number, depth: number) {
  const part = createPart();
  const shellMaterial = part.own(
    new MeshStandardMaterial(SHELL_FINISHES[DEFAULT_FINISH]),
  );
  const headMaterial = part.material(KIT_COLORS.head, 0, 0.85);
  const rimMaterial = part.material(KIT_COLORS.hardware, 0.92, 0.19);
  part.mesh(new CylinderGeometry(radius, radius, depth, 48), shellMaterial);

  const headY = depth / 2 + 0.012;
  const headGeometry = createHeadGeometry(radius);
  headMaterial.vertexColors = true;
  const playingRadius = radius - 0.02;
  const rimGeometry = new LatheGeometry(
    [
      new Vector2(radius + 0.018, -0.048),
      new Vector2(radius + 0.025, -0.04),
      new Vector2(radius + 0.025, 0.027),
      new Vector2(radius + 0.016, 0.04),
      new Vector2(radius - 0.012, 0.04),
      new Vector2(playingRadius, 0.03),
      new Vector2(playingRadius, -0.014),
    ],
    64,
  );
  const head = part.mesh(headGeometry, headMaterial);
  const setHighlight = addHighlight(part, head, playingRadius);
  for (const direction of [-1, 1]) {
    for (const mesh of [
      direction === 1 ? head : part.mesh(headGeometry, headMaterial),
      part.mesh(rimGeometry, rimMaterial),
    ]) {
      mesh.position.y = headY * direction;
      if (direction < 0) mesh.rotation.x = Math.PI;
    }
  }

  // Tension rods and lug casings run between the hoops along the shell.
  const rodGeometry = part.own(
    new CylinderGeometry(0.014, 0.014, depth + 0.07, 8),
  );
  const lugGeometry = part.own(new BoxGeometry(0.065, depth * 0.22, 0.065));
  for (let index = 0; index < 8; index++) {
    const angle = (index / 8) * Math.PI * 2;
    const x = Math.sin(angle) * (radius + 0.03);
    const z = Math.cos(angle) * (radius + 0.03);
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
  return { ...part, hitTarget, setHighlight, shellMaterial };
}

function createHeadGeometry(radius: number) {
  // Shade the recess beneath the hoop with rings of vertex colour.
  const rings = [
    [1, 0.22],
    [0.93, 0.66],
    [0.84, 0.85],
    [0, 1],
  ] as const;
  const headGeometry = new LatheGeometry(
    rings.map(([r]) => new Vector2(radius * r, 0)),
    64,
  );
  const colors = [];
  // The last segment repeats the first profile to close the seam.
  for (let i = 0; i <= headGeometry.parameters.segments; i++) {
    for (const [, shade] of rings) colors.push(shade, shade, shade);
  }
  headGeometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return headGeometry;
}
