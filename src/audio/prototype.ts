import "./prototype.css";
import { createLifecycle } from "../app/lifecycle.ts";
import { PRACTICE_NOTES } from "../domain/practiceNotes.ts";
import { createDrumAudio, type AudioStatus } from "./audio.ts";
import { SAMPLES } from "./samples.ts";

export function mountAudioPrototype(container: HTMLElement): {
  dispose(): void;
} {
  const lifecycle = createLifecycle();
  const audio = createDrumAudio(
    Object.fromEntries(
      Object.entries(SAMPLES).map(([id, sample]) => [
        id,
        { ...sample, url: `${import.meta.env.BASE_URL}${sample.url}` },
      ]),
    ) as typeof SAMPLES,
  );
  lifecycle.addCleanup(audio.dispose);
  const panel = document.createElement("details");
  panel.className = "audio-prototype";
  const summary = document.createElement("summary");
  summary.textContent = "Try the audio prototype";
  const description = document.createElement("p");
  description.textContent =
    "Enable sound, then try rapid hits. Ring the open hi-hat and close the pedal or strike it closed to cut it off.";
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  const enable = document.createElement("button");
  enable.type = "button";
  enable.addEventListener(
    "click",
    () => {
      void audio.enable();
    },
    { signal: lifecycle.signal },
  );
  const mute = document.createElement("button");
  mute.type = "button";
  mute.textContent = "Mute";
  mute.addEventListener("click", audio.mute, { signal: lifecycle.signal });
  const controls = document.createElement("div");
  controls.className = "audio-prototype-controls";
  controls.append(enable, mute);
  const hits = document.createElement("div");
  hits.className = "audio-prototype-hits";
  for (const note of PRACTICE_NOTES) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = note.label;
    button.addEventListener(
      "click",
      () => {
        audio.strike(note.id);
      },
      { signal: lifecycle.signal },
    );
    hits.append(button);
  }
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Close hi-hat pedal (choke)";
  close.addEventListener("click", audio.chokeHiHat, {
    signal: lifecycle.signal,
  });
  hits.append(close);
  const credit = document.createElement("p");
  const link = document.createElement("a");
  link.href = `${import.meta.env.BASE_URL}audio/CREDITS.txt`;
  link.textContent = "Drum samples: Wilkinson Audio / kinwie · CC BY 4.0";
  credit.append(link);
  panel.append(summary, description, status, controls, hits, credit);
  container.append(panel);
  lifecycle.addCleanup(() => panel.remove());

  const messages: Record<AudioStatus["phase"], string> = {
    off: "Sound is off. Samples fetch in the background; enable sound when ready.",
    loading: "Loading sound… Silent practice remains available.",
    ready: "Sound ready. Hits can overlap.",
    suspended: "Sound paused by the browser. Enable sound to resume.",
    error: "Sound is unavailable. Continue silently or retry sound.",
  };
  lifecycle.addCleanup(
    audio.subscribe((state) => {
      status.textContent =
        state.phase === "ready" && state.muted
          ? "Sound muted. Active sounds stopped."
          : messages[state.phase];
      enable.textContent =
        state.phase === "error" ? "Retry sound" : "Enable sound";
      enable.disabled =
        state.phase === "loading" || (state.phase === "ready" && !state.muted);
      mute.disabled = state.muted;
      for (const button of hits.querySelectorAll("button")) {
        button.disabled = state.phase !== "ready" || state.muted;
      }
    }),
  );
  return { dispose: lifecycle.dispose };
}
