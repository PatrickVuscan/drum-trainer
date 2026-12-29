import {
  Color,
  Float32BufferAttribute,
  LatheGeometry,
  MathUtils,
  Ray,
  Sphere,
  Vector2,
  Vector3,
  type PerspectiveCamera,
} from "three";
import type { HitTarget } from "./kit/createKit.ts";
import { createPart } from "./kit/part.ts";

export function createDrumsticks() {
  const part = createPart();
  part.group.name = "drumsticks";
  const wood = new Color(0xffd497);
  const ink = new Color(0x29262b);
  const teal = new Color(0x137775);
  const length = 1.1;
  const radius = 0.0095;
  // Distances run from the bead to the butt. The bands are flush with the shaft.
  const profile: [number, number, Color?][] = [
    [0, 0],
    [0.008, 0.005],
    [0.009, 0.017],
    [0.005, 0.032],
    [0.006, 0.08],
    [radius, 0.31],
    [radius, 0.64],
    [radius, 0.642, ink],
    [radius, 0.655, ink],
    [radius, 0.657],
    [radius, 0.669],
    [radius, 0.671, teal],
    [radius, 0.704, teal],
    [radius, 0.706],
    [radius, 0.718],
    [radius, 0.72, ink],
    [radius, 0.733, ink],
    [radius, 0.735],
    [radius, length],
    [0, length],
  ];
  const geometry = new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    24,
  );
  const colors = [];
  for (let segment = 0; segment <= geometry.parameters.segments; segment++) {
    for (const [, , color = wood] of profile) {
      colors.push(color.r, color.g, color.b);
    }
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const finish = part.material(0xffffff);
  finish.vertexColors = true;
  type Pose = { x: number; y: number; gripX: number };
  type Stroke = {
    target: HitTarget;
    cymbal: boolean;
    progress: number;
    start?: Pose;
  };
  function createStick(side: number) {
    const mesh = part.mesh(geometry, finish);
    const id = side < 0 ? "left-stick" : "right-stick";
    mesh.name = id;
    mesh.castShadow = mesh.receiveShadow = false;
    const stick: {
      id: typeof id;
      mesh: typeof mesh;
      side: number;
      stroke?: Stroke;
      current?: Pose;
    } = { id, mesh, side };
    return stick;
  }
  const sticks = [createStick(-1), createStick(1)] as const;

  const tip = new Vector3();
  const up = new Vector3(0, 1, 0);
  const ray = new Ray();
  const reach = new Sphere(new Vector3(), length);
  const direction = new Vector3();
  function position(camera: PerspectiveCamera) {
    if (!part.group.visible) return;
    const { aspect } = camera;
    const narrow = 1 - MathUtils.smoothstep(aspect, 0.55, 1);
    const restX = Math.min(0.78 - 0.16 * narrow, 1.04 / aspect);
    const restY =
      -0.67 + 0.08 * narrow + 0.3 * MathUtils.smoothstep(aspect, 1.1, 1.8);
    const restGrip = Math.min(1.1 - 0.1 * narrow, 1.94 / aspect);
    ray.origin.copy(camera.position);
    for (const stick of sticks) {
      const { side, mesh, stroke } = stick;
      let x = side * restX;
      let y = restY;
      let gripX = side * restGrip;
      if (stroke) {
        const { target, cymbal, progress, start } = stroke;
        const contact = 0.13;
        if (start && progress < contact) {
          ({ x, y, gripX } = start);
        }
        tip.set(0, cymbal ? 0.025 : 0, cymbal ? 0.4 : 0.06);
        target.mesh.localToWorld(tip).project(camera);
        // Swing down through a short arc, rebound, then ease back to rest.
        const swing = Math.min(1, progress / contact);
        const back = MathUtils.clamp(
          (progress - contact) / (1 - contact),
          0,
          1,
        );
        const extension =
          MathUtils.smoothstep(swing, 0, 1) *
          (1 - MathUtils.smoothstep(back, 0.12, 1));
        x = MathUtils.lerp(x, tip.x, extension);
        y =
          MathUtils.lerp(y, tip.y, extension) +
          0.18 * Math.sin(Math.PI * swing) +
          0.22 * Math.sin(Math.PI * Math.min(1, back * 2));
        const gripAtContact = MathUtils.lerp(side * restGrip, tip.x, 0.32);
        gripX = MathUtils.lerp(gripX, gripAtContact, extension);
      }
      stick.current = { x, y, gripX };
      // Keep a rigid stick in the foreground. Its bead lies on the sightline
      // to the playing surface, at a fixed distance from the offscreen grip.
      reach.center
        .set(gripX, -1.1, 0)
        .unproject(camera)
        .sub(camera.position)
        .setLength(0.95)
        .add(camera.position);
      ray.direction
        .set(x, y, 0)
        .unproject(camera)
        .sub(camera.position)
        .normalize();
      ray.intersectSphere(reach, mesh.position);
      direction.subVectors(reach.center, mesh.position).normalize();
      mesh.quaternion.setFromUnitVectors(up, direction);
    }
  }

  function strike(target: HitTarget, cymbal: boolean) {
    const left = target.mesh.getWorldPosition(tip).x < 0;
    const stick = sticks[left ? 0 : 1];
    const stroke: Stroke = {
      target,
      cymbal,
      progress: 0,
      start: stick.stroke ? stick.current : undefined,
    };
    stick.stroke = stroke;
    return {
      id: stick.id,
      pose(this: void, progress: number) {
        stroke.progress = progress;
        if (progress === 1) stick.stroke = undefined;
      },
    };
  }
  return { group: part.group, position, strike, dispose: part.dispose };
}
