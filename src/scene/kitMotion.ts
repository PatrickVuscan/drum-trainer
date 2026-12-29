import { LatheGeometry, MathUtils, Vector2, Vector3, type Scene } from "three";
import {
  FEEDBACK_DURATION_MS,
  type PracticeFeedback,
} from "../practice/createPractice.ts";
import { createLifecycle } from "../app/lifecycle.ts";
import type { HiHatState } from "../domain/practiceNotes.ts";
import type { createKit, HitTarget } from "./kit/createKit.ts";
import { createPart } from "./kit/part.ts";

function createStick() {
  const part = createPart();
  // Distance along the stick from the bead to the rounded butt.
  const profile = [
    new Vector2(0, 0),
    new Vector2(0.022, 0.012),
    new Vector2(0.024, 0.04),
    new Vector2(0.014, 0.065),
    new Vector2(0.029, 0.36),
    new Vector2(0.029, 1.22),
    new Vector2(0.022, 1.24),
    new Vector2(0, 1.245),
  ];
  const wood = part.material(0xe9ac69);
  wood.transparent = true;
  const stick = part.mesh(new LatheGeometry(profile, 16), wood);
  stick.castShadow = false;
  stick.visible = false;
  return { ...part, stick, wood };
}

export function mountKitMotion(
  scene: Scene,
  kit: ReturnType<typeof createKit>,
  render: (shadowsChanged: boolean) => void,
) {
  const lifecycle = createLifecycle();
  const { group, stick, wood, dispose } = createStick();
  scene.add(group);
  lifecycle.addCleanup(dispose);
  let reduced = false;
  const motions = new Map<
    HitTarget["id"] | "stick" | "highlight",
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
      if (id !== "highlight") shadowsChanged = true;
      if (!update(now)) motions.delete(id);
    }
    render(shadowsChanged);
    if (motions.size) frame = requestAnimationFrame(tick);
  }

  function play(
    id: HitTarget["id"] | "stick" | "highlight",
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
    if (lifecycle.signal.aborted) return;
    reduced = enabled;
    if (!reduced || !motions.size) return;
    for (const [id, finish] of motions) {
      if (id === "highlight") continue;
      finish(Infinity);
      motions.delete(id);
    }
    if (!motions.size) cancel();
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

  let highlighted: HitTarget | undefined;
  function setHighlight(feedback: PracticeFeedback<HitTarget> | null) {
    if (lifecycle.signal.aborted) return;
    motions.delete("highlight");
    highlighted?.setHighlight?.(null);
    highlighted = feedback?.target;
    if (!feedback) return;
    const { target, result } = feedback;
    target.setHighlight?.(result);
    play("highlight", FEEDBACK_DURATION_MS, (t) => {
      target.setHighlight?.(result, 1 - MathUtils.smoothstep(t, 0.35, 1));
    });
  }

  function correct(target: HitTarget) {
    if (lifecycle.signal.aborted || reduced || target.action.type !== "strike")
      return;
    const id = target.action.pieceId;
    if (id === "kick") return;
    const tip = new Vector3();
    const direction = new Vector3();
    const up = new Vector3(0, 1, 0);
    const cymbal = kit.cymbals.has(id);
    const side = target.mesh.getWorldPosition(tip).x < 0 ? 1 : -1;
    // Keep contact close to the sound, then let the rebound fill the feedback interval.
    const duration = 900;
    const contact = 54 / duration;
    play("stick", duration, (t) => {
      stick.visible = t < 1;
      wood.opacity = 1 - MathUtils.smoothstep(t, 0.7, 1);
      const bounce =
        t < contact
          ? 1 - t / contact
          : Math.sin((((t - contact) / (1 - contact)) * Math.PI) / 2);
      tip.set(0, cymbal ? 0.025 : 0, cymbal ? 0.4 : 0.06);
      stick.position.copy(target.mesh.localToWorld(tip));
      stick.position.y += 0.45 * bounce;
      direction.set(side * 0.95, 0.44 - bounce * 0.38, 0.8).normalize();
      stick.quaternion.setFromUnitVectors(up, direction);
    });
  }

  return {
    setReducedMotion,
    setHiHatState,
    strike,
    setHighlight,
    correct,
    dispose: lifecycle.dispose,
  };
}
