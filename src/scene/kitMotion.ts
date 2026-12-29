import { MathUtils, Vector2, Vector3, type Scene } from "three";
import { createLifecycle } from "../app/lifecycle.ts";
import type { HiHatState } from "../domain/practiceNotes.ts";
import type { createKit, HitTarget } from "./kit/createKit.ts";
import { createDrumsticks } from "./createDrumsticks.ts";

export function mountKitMotion(
  scene: Scene,
  kit: ReturnType<typeof createKit>,
  render: (shadowsChanged: boolean) => void,
) {
  const lifecycle = createLifecycle();
  const sticks = createDrumsticks();
  scene.add(sticks.group);
  lifecycle.addCleanup(sticks.dispose);
  let reduced = false;
  const motions = new Map<
    HitTarget["id"] | "stick",
    (now: number) => boolean
  >();
  let frame: number | undefined;
  let lift = 0;
  let press = 0;
  let open = false;

  function tick(now: number) {
    frame = undefined;
    if (lifecycle.signal.aborted) return;
    let shadowsChanged = false;
    for (const [id, update] of motions) {
      if (id !== "stick") shadowsChanged = true;
      if (!update(now)) motions.delete(id);
    }
    render(shadowsChanged);
    if (motions.size) frame = requestAnimationFrame(tick);
  }

  function play(
    id: HitTarget["id"] | "stick",
    duration: number,
    pose: (progress: number) => void,
  ) {
    const start = performance.now();
    motions.set(id, (now) => {
      const progress = MathUtils.clamp((now - start) / duration, 0, 1);
      pose(progress);
      return progress < 1;
    });
    frame ??= requestAnimationFrame(tick);
  }

  function cancel() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    motions.clear();
  }
  lifecycle.addCleanup(cancel);

  function setReducedMotion(enabled: boolean) {
    if (lifecycle.signal.aborted || reduced === enabled) return;
    reduced = enabled;
    sticks.group.visible = !enabled;
    if (enabled) {
      for (const finish of motions.values()) finish(Infinity);
      cancel();
    }
    render(true);
  }

  function setHiHatState(state: HiHatState) {
    if (lifecycle.signal.aborted) return;
    open = state === "open";
    const end = open ? 1 : 0;
    motions.delete("hi-hat");
    kit.cymbals.get("hi-hat")?.(0, 0);
    if (reduced) {
      lift = end;
      kit.setHiHatState(state);
      render(true);
      return;
    }
    const start = lift;
    play("hi-hat-pedal", open ? 120 : 85, (t) => {
      lift = MathUtils.lerp(start, end, MathUtils.smoothstep(t, 0, 1));
      kit.setHiHatLift(lift);
    });
  }

  function strike(target: HitTarget, point?: Vector3) {
    if (lifecycle.signal.aborted || reduced || target.action.type !== "strike")
      return;
    const id = target.action.pieceId;
    if (id === "kick") {
      const start = press;
      play(id, 260, (t) => {
        press =
          t < 0.25
            ? MathUtils.lerp(start, 1, MathUtils.smoothstep(t, 0, 0.25))
            : 1 - MathUtils.smoothstep(t, 0.25, 1);
        kit.setKickPress(press);
      });
      return;
    }
    const tilt = kit.cymbals.get(id);
    if (!tilt) return;
    const hat = id === "hi-hat";
    const ride = id === "ride";
    const amplitude = hat ? (open ? 0.085 : 0.022) : ride ? 0.115 : 0.23;
    const cycles = hat ? 3 : ride ? 4 : 5;
    const duration = hat ? (open ? 550 : 200) : ride ? 1250 : 1500;
    const local = point
      ? target.mesh.worldToLocal(point.clone())
      : new Vector3();
    // Downward force at the rim produces torque about the perpendicular axis.
    const axis = new Vector2(local.z, -local.x);
    if (axis.length() < 0.1) axis.set(1, id === "crash-1" ? -0.4 : 0.4);
    axis.setLength(amplitude);
    const { x, z } = target.mesh.rotation;
    play(id, duration, (t) => {
      const phase = t * cycles * Math.PI * 2;
      const decay = Math.exp(-4 * t) * (1 - t * t);
      const swing = Math.sin(phase) * decay;
      const carry = Math.cos(phase) * decay;
      tilt(x * carry + axis.x * swing, z * carry + axis.y * swing);
    });
  }

  function correct(target: HitTarget) {
    if (lifecycle.signal.aborted || reduced || target.action.type !== "strike")
      return;
    const id = target.action.pieceId;
    if (id === "kick") return;
    const cymbal = kit.cymbals.has(id);
    play("stick", 900, (t) => sticks.pose(target, cymbal, t));
  }

  return {
    positionSticks: sticks.position,
    setReducedMotion,
    setHiHatState,
    strike,
    correct,
    dispose: lifecycle.dispose,
  };
}
