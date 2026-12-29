import "./soundControl.css";
import { createLifecycle } from "../app/lifecycle.ts";
import type { AudioStatus, createDrumAudio } from "../audio/audio.ts";

const messages: Record<AudioStatus["phase"], string> = {
  off: "Sound off",
  loading: "Loading sound…",
  ready: "Sound ready",
  suspended: "Sound paused by the browser",
  error: "Sound unavailable. You can continue silently.",
};

export function mountSoundControl(
  container: HTMLElement,
  audio: Pick<
    ReturnType<typeof createDrumAudio>,
    "enable" | "mute" | "getStatus" | "subscribe"
  >,
) {
  const lifecycle = createLifecycle();
  const control = document.createElement("div");
  control.className = "sound-control";
  const button = document.createElement("button");
  button.type = "button";
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  button.addEventListener(
    "click",
    () => {
      if (audio.getStatus().muted) void audio.enable();
      else audio.mute();
    },
    { signal: lifecycle.signal },
  );

  control.append(button, status);
  container.append(control);
  lifecycle.addCleanup(() => control.remove());
  lifecycle.addCleanup(
    audio.subscribe(({ phase, muted }) => {
      status.textContent =
        phase === "ready" && muted ? "Sound muted" : messages[phase];
      button.disabled = phase === "loading";
      button.textContent = !muted
        ? "Mute sound"
        : phase === "error"
          ? "Retry sound"
          : "Enable sound";
    }),
  );
  return lifecycle;
}
