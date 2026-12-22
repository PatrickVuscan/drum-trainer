import { showLoadingStatus } from "../loading/status";
import { supportsWebGL2 } from "../scene/support";
import { createLifecycle } from "./lifecycle";

type App = { dispose(): void };

export function startApp(): App {
  const status = document.querySelector<HTMLElement>("#loading-status");

  if (!status) {
    throw new Error("The application loading status is missing.");
  }

  // Register each module's cleanup here when it starts owning resources.
  const lifecycle = createLifecycle();

  if (!supportsWebGL2()) {
    showLoadingStatus(
      status,
      "error",
      "WebGL 2 is unavailable. Try a current browser with hardware acceleration enabled, then reload this page.",
    );
    return lifecycle;
  }

  showLoadingStatus(
    status,
    "ready",
    "Application shell ready. The drum kit and notation are coming next.",
  );

  return lifecycle;
}
