import { addHighlight } from "./highlight.ts";
import {
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalMaterial,
  RGBAFormat,
  Shape,
  Vector2,
} from "three";

import { KIT_COLORS } from "./colors.ts";
import { createPart } from "./part.ts";

export function createCymbal(radius: number, hiHat = false) {
  const part = createPart();
  const material = part.own(
    new MeshPhysicalMaterial({
      color: KIT_COLORS.cymbal,
      metalness: 0.9,
      roughness: 0.36,
      anisotropy: 0.68,
      side: DoubleSide,
    }),
  );

  // Lathe UVs run from the edge to the bell. A tiny generated strip creates
  // concentric lathed grooves without adding a separate mesh for each ring.
  const pixels = new Uint8Array(512 * 4);
  for (let row = 0; row < 512; row++) {
    const groove = Math.pow(
      0.5 + 0.5 * Math.cos((row / 511) * Math.PI * 48),
      6,
    );
    const shade = Math.round(255 - groove * 48);
    pixels.set([shade, shade, shade, 255], row * 4);
  }
  const grooves = part.own(new DataTexture(pixels, 1, 512, RGBAFormat));
  grooves.magFilter = LinearFilter;
  grooves.generateMipmaps = true;
  grooves.minFilter = LinearMipmapLinearFilter;
  grooves.needsUpdate = true;
  material.map = grooves;

  const profile: Vector2[] = [];
  for (let step = 0; step <= 40; step++) {
    const t = step / 40;
    const r = 0.028 + t * (radius - 0.028);
    const bell = 0.105 * Math.exp(-Math.pow(r / (radius * 0.2), 3));
    const bow = 0.045 * (1 - t) ** 2;
    profile.push(new Vector2(r, bell + bow));
  }
  // Trace inward so the top normals point up for shadow bias.
  const discGeometry = part.own(new LatheGeometry(profile.reverse(), 64));
  // Interpolate the brushing direction smoothly across lathe segments.
  discGeometry.computeTangents();
  const top = new Group();
  part.group.add(top);
  const disc = part.mesh(discGeometry, material);

  const setHighlight = addHighlight(part, disc, radius);
  const felt = part.material(KIT_COLORS.darkHardware);
  const metal = part.material(KIT_COLORS.hardware, 0.7, 0.3);
  const washer = part.mesh(new CylinderGeometry(0.065, 0.065, 0.035, 24), felt);
  washer.position.y = 0.162;
  top.add(washer);
  // The pull rod slides inside the stand as the top hi-hat rises.
  const lift = hiHat ? 0.18 : 0;
  const stem = part.mesh(
    new CylinderGeometry(0.018, 0.018, 0.26 + lift, 12),
    metal,
  );
  stem.position.y = 0.12 - lift / 2;
  top.add(stem);
  const hub = part.mesh(new CylinderGeometry(0.037, 0.037, 0.04, 16), metal);
  hub.position.y = 0.21;
  top.add(hub);

  const wingShape = new Shape();
  wingShape.moveTo(0.015, 0);
  wingShape.lineTo(0.055, 0.065);
  wingShape.bezierCurveTo(0.085, 0.105, 0.135, 0.07, 0.1, 0.035);
  wingShape.lineTo(0.03, -0.012);
  wingShape.closePath();
  const wingGeometry = part.own(
    new ExtrudeGeometry(wingShape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      curveSegments: 8,
    }),
  );
  wingGeometry.translate(0, 0, -0.0125);
  for (const direction of [-1, 1]) {
    const wing = part.mesh(wingGeometry, metal);
    wing.position.y = 0.21;
    wing.rotation.y = direction === 1 ? 0 : Math.PI;
    top.add(wing);
  }

  // Match the visible bow and rim, filling the mounting hole under the washer.
  const strikeGeometry = new LatheGeometry(
    [...profile, new Vector2(0, profile.at(-1)!.y)],
    discGeometry.parameters.segments,
  );
  const hitTarget = part.target(strikeGeometry);
  hitTarget.material.side = DoubleSide;
  const extraTargets = [];
  if (hiHat) {
    const lower = part.mesh(discGeometry, material);
    lower.rotation.x = Math.PI;
    lower.position.y = -0.025;
    const lowerTarget = part.target(strikeGeometry);
    lowerTarget.material.side = DoubleSide;
    lowerTarget.position.copy(lower.position);
    lowerTarget.rotation.copy(lower.rotation);
    extraTargets.push(lowerTarget);
  }

  // Rock about the felt under the bell while the rod stays upright.
  function setTilt(x: number, z: number) {
    disc.rotation.set(x, 0, z);
    disc.position.set(0, -0.145, 0).applyQuaternion(disc.quaternion);
    disc.position.y += 0.145 + top.position.y;
    hitTarget.position.copy(disc.position);
    hitTarget.quaternion.copy(disc.quaternion);
  }
  function setLift(amount: number) {
    top.position.y = amount * lift;
    setTilt(disc.rotation.x, disc.rotation.z);
  }
  return { ...part, hitTarget, setHighlight, extraTargets, setLift, setTilt };
}
