import "./scene.css";
import { PCFShadowMap, WebGLRenderer } from "three";
import { createLifecycle } from "../app/lifecycle.ts";
import type { HiHatState } from "../domain/practiceNotes.ts";
import { createStudioEnvironment } from "./createStudioEnvironment.ts";
import { createScene } from "./createScene.ts";

export function mountScene(container: HTMLElement) {
  const lifecycle = createLifecycle();

  try {
    const renderer = new WebGLRenderer({ antialias: true });
    lifecycle.addCleanup(() => renderer.dispose());
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;

    const world = createScene();
    lifecycle.addCleanup(world.dispose);
    const { scene, camera, kit } = world;
    const environment = createStudioEnvironment(renderer);
    lifecycle.addCleanup(environment.dispose);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.18;

    const canvas = renderer.domElement;
    canvas.className = "scene-canvas";
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      "Right-handed drum kit from the drummer's throne: snare, four toms, kick, hi-hat, ride, two crashes and two pedals",
    );
    container.append(canvas);
    lifecycle.addCleanup(() => canvas.remove());
    renderer.setClearColor(0x454947);

    function render() {
      if (!lifecycle.signal.aborted) renderer.render(scene, camera);
    }
    function resize(width: number, height: number) {
      if (lifecycle.signal.aborted || width <= 0 || height <= 0) return false;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      world.frame(width / height);
      render();
      return true;
    }

    // Readiness means construction and the first sized render both succeeded.
    const firstRender = Promise.withResolvers<void>();
    // Startup may still be mounting its other modules when rendering fails.
    void firstRender.promise.catch(() => {});
    lifecycle.addCleanup(() => firstRender.resolve());
    const initialBounds = container.getBoundingClientRect();
    if (resize(initialBounds.width, initialBounds.height))
      firstRender.resolve();

    const observer = new ResizeObserver((entries) => {
      if (lifecycle.signal.aborted) return;
      try {
        for (const { contentRect } of entries) {
          if (resize(contentRect.width, contentRect.height))
            firstRender.resolve();
        }
      } catch (error) {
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
      setHiHatState(state: HiHatState) {
        if (lifecycle.signal.aborted) return;
        kit.setHiHatState(state);
        render();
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
