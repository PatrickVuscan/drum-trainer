import "./scene.css";
import { mountKitMotion } from "./kitMotion.ts";
import { mountStudio } from "./studio.ts";
import {
  NeutralToneMapping,
  PCFShadowMap,
  Vector3,
  WebGLRenderer,
} from "three";
import { createLifecycle } from "../app/lifecycle.ts";
import type { ShellFinish } from "./kit/colors.ts";
import type { HiHatState } from "../domain/practiceNotes.ts";
import { createStudioEnvironment } from "./createStudioEnvironment.ts";
import { createScene } from "./createScene.ts";

import type { PracticeFeedback } from "../practice/createPractice.ts";
import { mountKitControls } from "./kitControls.ts";
import type { HitTarget } from "./kit/createKit.ts";

export function mountScene(
  container: HTMLElement,
  onFailure: (error: unknown) => void,
) {
  const lifecycle = createLifecycle();

  try {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    lifecycle.addCleanup(() => {
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    });
    renderer.toneMapping = NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;

    const world = createScene();
    lifecycle.addCleanup(world.dispose);
    const { scene, camera, kit } = world;
    const environment = createStudioEnvironment(renderer);
    lifecycle.addCleanup(environment.dispose);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.45;
    // Bring a softbox below the horizon so it reflects in the vertical shells.
    scene.environmentRotation.x = 0.85;

    // Camera-only resizes can reuse the last shadow map.
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    const canvas = renderer.domElement;
    canvas.addEventListener(
      "webglcontextlost",
      () => {
        onFailure(new Error("WebGL context lost."));
      },
      { signal: lifecycle.signal },
    );
    canvas.className = "scene-canvas";
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      "Right-handed drum kit from the drummer's throne: snare, four toms, kick, hi-hat, ride, two crashes and two pedals",
    );
    container.append(canvas);
    lifecycle.addCleanup(() => canvas.remove());

    const controls = mountKitControls(container, camera, kit.hitTargets);
    lifecycle.addCleanup(controls.dispose);

    const announcement = document.createElement("div");
    announcement.className = "scene-announcement";
    announcement.setAttribute("role", "status");
    announcement.setAttribute("aria-atomic", "true");
    container.append(announcement);
    lifecycle.addCleanup(() => announcement.remove());

    const ring = document.createElement("div");
    ring.className = "scene-feedback-ring";
    ring.hidden = true;
    const message = document.createElement("span");
    message.className = "scene-feedback-message";
    ring.append(message);
    ring.setAttribute("aria-hidden", "true");
    container.append(ring);
    lifecycle.addCleanup(() => ring.remove());

    const center = new Vector3();
    let feedback: PracticeFeedback<HitTarget> | null = null;
    function positionFeedback() {
      if (!feedback) return;
      feedback.target.mesh.getWorldPosition(center).project(camera);
      ring.style.left = `${(center.x + 1) * 50}%`;
      // Prefer the outer edge, flipping inward when the message would clip.
      const x = ((center.x + 1) * container.clientWidth) / 2;
      const clearance = message.offsetWidth + ring.offsetWidth / 2 + 6;
      ring.classList.toggle(
        "scene-feedback-left",
        center.x < 0 ? x >= clearance : container.clientWidth - x < clearance,
      );
      ring.style.top = `${(1 - center.y) * 50}%`;
    }

    let sized = false;
    function render() {
      if (lifecycle.signal.aborted || !sized) return;
      try {
        motion.positionSticks(camera);
        renderer.render(scene, camera);
        controls.position();
        positionFeedback();
      } catch (error) {
        queueMicrotask(() => {
          if (!lifecycle.signal.aborted) onFailure(error);
        });
      }
    }

    lifecycle.addCleanup(
      mountStudio(scene, () => {
        renderer.shadowMap.needsUpdate = true;
        render();
      }).dispose,
    );

    const motion = mountKitMotion(scene, kit, (shadowsChanged) => {
      if (shadowsChanged) renderer.shadowMap.needsUpdate = true;
      render();
    });
    lifecycle.addCleanup(motion.dispose);

    // ResizeObserver also delivers the initial size before paint.
    const firstRender = Promise.withResolvers<void>();
    lifecycle.addCleanup(() => firstRender.resolve());
    const observer = new ResizeObserver(([entry]) => {
      if (!entry || lifecycle.signal.aborted) return;
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) return;
      try {
        renderer.setDrawingBufferSize(
          width,
          height,
          Math.min(
            window.devicePixelRatio,
            2,
            Math.sqrt(4_000_000 / (width * height)),
          ),
        );
        world.frame(width / height);
        sized = true;
        render();
        firstRender.resolve();
      } catch (error) {
        onFailure(error);
      }
    });
    lifecycle.addCleanup(() => observer.disconnect());
    observer.observe(container);

    return {
      ready: firstRender.promise,
      canvas,
      camera,
      hitTargets: kit.hitTargets,
      connectKitControls: controls.connect,
      setLabels: controls.setLabels,
      setAdditionalFeedback(this: void, visible: boolean) {
        ring.classList.toggle("scene-feedback-additional", visible);
        positionFeedback();
      },
      setShellFinish(this: void, finish: ShellFinish) {
        if (lifecycle.signal.aborted) return;
        kit.setShellFinish(finish);
        render();
      },
      setReducedMotion: motion.setReducedMotion,
      strike: motion.strike,
      setHiHatState(state: HiHatState) {
        if (lifecycle.signal.aborted) return;
        motion.setHiHatState(state);
        controls.setHiHatState(state);
      },
      setFeedback(next: PracticeFeedback<HitTarget> | null) {
        if (lifecycle.signal.aborted || feedback === next) return;
        feedback = next;
        controls.setFeedbackTarget(next?.target);
        ring.hidden = !feedback;
        if (feedback) {
          ring.dataset.result = feedback.result;
          const correct = feedback.result === "correct";
          if (correct) motion.correct(feedback.target);
          const text = correct ? "Correct" : "Try again";
          message.textContent = `${correct ? "✓" : "✕"} ${text}`;
          announcement.replaceChildren(document.createTextNode(text));
          positionFeedback();
        } else {
          announcement.replaceChildren();
        }
      },
      dispose: lifecycle.dispose,
    };
  } catch (error) {
    try {
      lifecycle.dispose();
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Scene startup and cleanup failed.",
      );
    }
    throw error;
  }
}
