import "./app.css";
import { showLoadingStatus } from "../loading/status.ts";
import { supportsWebGL2 } from "../scene/support.ts";
import { mountNotationPrototype } from "../notation/prototype.ts";
import { createLifecycle } from "./lifecycle.ts";
import { mountAudioPrototype } from "../audio/prototype.ts";
import { mountScene } from "../scene/mountScene.ts";
import { createLogger } from "../lib/logger.ts";

const logger = createLogger("app/startApp.ts");

type App = { dispose(): void };

export function startApp(): App {
  const status = document.querySelector<HTMLElement>("#loading-status");

  if (!status) {
    throw new Error("The application loading status is missing.");
  }
  const audioContainer =
    document.querySelector<HTMLElement>("#audio-prototype");
  if (!audioContainer) throw new Error("The audio container is missing.");
  const notationContainer = document.querySelector<HTMLElement>("#notation");
  if (!notationContainer) throw new Error("The notation container is missing.");
  const sceneContainer = document.querySelector<HTMLElement>("#scene-preview");
  if (!sceneContainer) throw new Error("The scene container is missing.");

  // Register each module's cleanup here when it starts owning resources.
  const lifecycle = createLifecycle();
  try {
    const audio = mountAudioPrototype(audioContainer);
    lifecycle.addCleanup(() => audio.dispose());

    if (!supportsWebGL2()) {
      showLoadingStatus(
        status,
        "error",
        "WebGL 2 is unavailable. Try a current browser with hardware acceleration enabled, then reload this page.",
      );
      return lifecycle;
    }

    let kitReady: Promise<void>;
    try {
      const scene = mountScene(sceneContainer);
      lifecycle.addCleanup(scene.dispose);
      kitReady = scene.ready;
    } catch (error) {
      logger.error("Scene initialization failed.", error);
      showLoadingStatus(
        status,
        "error",
        "The 3D preview could not start. Try reloading this page or enabling hardware acceleration in your browser.",
      );
      return lifecycle;
    }

    startNotationPreview(notationContainer, status, lifecycle, kitReady);
    return lifecycle;
  } catch (error) {
    try {
      lifecycle.dispose();
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "Application startup and cleanup failed.",
      );
    }
    throw error;
  }
}

function startNotationPreview(
  notationContainer: HTMLElement,
  status: HTMLElement,
  lifecycle: ReturnType<typeof createLifecycle>,
  kitReady: Promise<void>,
): void {
  const notation = mountNotationPrototype(notationContainer);
  lifecycle.addCleanup(() => notation.dispose());
  showLoadingStatus(status, "loading", "Loading kit and notation…");
  void Promise.all([kitReady, notation.ready]).then(
    () => {
      if (lifecycle.signal.aborted) return;
      showLoadingStatus(
        status,
        "ready",
        "Kit and notation ready. Pointer interaction comes next.",
      );
    },
    () => {
      if (lifecycle.signal.aborted) return;
      showLoadingStatus(
        status,
        "error",
        "The kit or notation could not load. Check your connection and WebGL support, then reload to retry.",
      );
    },
  );
}
