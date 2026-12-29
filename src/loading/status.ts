import { createLifecycle } from "../app/lifecycle.ts";
import "./status.css";

type LoadingState = "loading" | "ready" | "error" | "guidance";

export function mountLoadingStatus(element: HTMLElement) {
  const lifecycle = createLifecycle();
  const message = element.querySelector<HTMLElement>("[role=status]")!;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Retry practice";
  button.hidden = true;
  element.classList.add("loading-status");
  element.append(button);
  lifecycle.addCleanup(() => button.remove());

  let retry: (() => void) | undefined;
  button.addEventListener("click", () => retry?.(), {
    signal: lifecycle.signal,
  });

  return {
    show(state: LoadingState, text: string, action?: () => void) {
      if (element.dataset.state === state && message.textContent === text)
        return;
      const restoreRetryFocus =
        state === "error" && message === document.activeElement;
      const retryWasFocused = button === document.activeElement && !action;
      retry = action;
      element.dataset.state = state;
      message.textContent = text;
      button.hidden = !action;
      element.hidden = state === "ready";
      if (retryWasFocused && !element.hidden) message.focus();
      if (restoreRetryFocus) button.focus();
    },
    dispose: lifecycle.dispose,
  };
}
