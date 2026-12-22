import "./scene.css";
import { WebGLRenderer } from "three";
import { createLifecycle } from "../app/lifecycle.ts";
import { createScene } from "./createScene.ts";

export function mountScene(container: HTMLElement) {
  const lifecycle = createLifecycle();

  try {
    const renderer = new WebGLRenderer({ antialias: true });
    lifecycle.addCleanup(() => renderer.dispose());

    const { scene, camera, dispose } = createScene();
    lifecycle.addCleanup(dispose);

    const canvas = renderer.domElement;
    canvas.className = "scene-canvas";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Three.js preview of a lit teal cube");
    container.append(canvas);
    lifecycle.addCleanup(() => canvas.remove());

    renderer.setClearColor(0x171d20);

    // Observe the container because layout changes can resize it too.
    const observer = new ResizeObserver((entries) => {
      if (lifecycle.signal.aborted) return;

      for (const { contentRect } of entries) {
        const { width, height } = contentRect;
        if (width <= 0 || height <= 0) continue;

        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      }
    });
    lifecycle.addCleanup(() => observer.disconnect());
    observer.observe(container);

    return { dispose: lifecycle.dispose };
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
