import "./soundControl.css";
import { createLifecycle } from "../app/lifecycle.ts";
import type { AudioStatus, createDrumAudio } from "../audio/audio.ts";

const messages: Record<AudioStatus["phase"], string> = {
  off: "Sound off",
  loading: "Loading sound…",
  ready: "",
  suspended: "Sound paused by the browser",
  error: "Sound unavailable. Switch on to retry.",
};

export function mountSoundControl(
  container: HTMLElement,
  audio: Pick<
    ReturnType<typeof createDrumAudio>,
    "enable" | "mute" | "subscribe"
  >,
) {
  const lifecycle = createLifecycle();
  const control = document.createElement("label");
  control.className = "settings-row sound-control";
  const title = document.createElement("span");
  title.textContent = "Sound";
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  title.append(status);
  const toggle = document.createElement("input");
  toggle.type = "checkbox";
  toggle.className = "settings-switch";
  toggle.setAttribute("role", "switch");
  toggle.setAttribute("aria-label", "Sound");
  toggle.addEventListener(
    "change",
    () => {
      if (toggle.checked) void audio.enable();
      else audio.mute();
    },
    { signal: lifecycle.signal },
  );

  control.append(title, toggle);
  container.append(control);
  lifecycle.addCleanup(() => control.remove());
  lifecycle.addCleanup(
    audio.subscribe(({ phase, muted }) => {
      status.textContent = messages[phase];
      toggle.checked = !muted;
      toggle.disabled = phase === "loading" && muted;
    }),
  );
  return lifecycle;
}
