import "./scene.css";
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
import { createLogger } from "../lib/logger.ts";

import type { PracticeFeedback } from "../practice/createPractice.ts";
import type { HitTarget } from "./kit/createKit.ts";

const logger = createLogger("scene/mountScene.ts");

export function mountScene(container: HTMLElement) {
  const lifecycle = createLifecycle();

  try {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    lifecycle.addCleanup(() => renderer.dispose());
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
    canvas.className = "scene-canvas";
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      "Right-handed drum kit from the drummer's throne: snare, four toms, kick, hi-hat, ride, two crashes and two pedals",
    );
    container.append(canvas);
    lifecycle.addCleanup(() => canvas.remove());

    const ring = document.createElement("div");
    ring.className = "scene-feedback-ring";
    ring.hidden = true;
    ring.setAttribute("aria-hidden", "true");
    container.append(ring);
    lifecycle.addCleanup(() => ring.remove());

    const center = new Vector3();
    let feedback: PracticeFeedback<HitTarget> | null = null;
    function positionFeedback() {
      if (!feedback) return;
      feedback.target.mesh.getWorldPosition(center).project(camera);
      ring.style.left = `${(center.x + 1) * 50}%`;
      ring.style.top = `${(1 - center.y) * 50}%`;
    }

    function render() {
      if (lifecycle.signal.aborted) return;
      renderer.render(scene, camera);
      positionFeedback();
    }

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
          Math.min(window.devicePixelRatio, 2),
        );
        world.frame(width / height);
        render();
        firstRender.resolve();
      } catch (error) {
        logger.error("Scene resize failed.", error);
        firstRender.reject(error);
      }
    });
    lifecycle.addCleanup(() => observer.disconnect());
    observer.observe(container);

    return {
      ready: firstRender.promise,
      canvas,
      camera,
      hitTargets: kit.hitTargets,
      setShellFinish(this: void, finish: ShellFinish) {
        if (lifecycle.signal.aborted) return;
        kit.setShellFinish(finish);
        render();
      },
      setHiHatState(state: HiHatState) {
        if (lifecycle.signal.aborted) return;
        kit.setHiHatState(state);
        renderer.shadowMap.needsUpdate = true;
        render();
      },
      setFeedback(next: PracticeFeedback<HitTarget> | null) {
        if (lifecycle.signal.aborted || feedback === next) return;
        feedback = next;
        ring.hidden = !feedback;
        if (feedback) {
          ring.dataset.result = feedback.result;
          positionFeedback();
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
