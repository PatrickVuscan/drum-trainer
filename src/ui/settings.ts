import { createLifecycle } from "../app/lifecycle.ts";
import type { ShellFinish } from "../scene/kit/colors.ts";
import { mountFinishSelector } from "./finishSelector.ts";
import { mountPracticeOptions } from "./practiceOptions.ts";
import { mountSoundControl } from "./soundControl.ts";
import "./settings.css";

type Settings = {
  audio: Parameters<typeof mountSoundControl>[1];
  setFinish: (finish: ShellFinish) => void;
  setLabels: (visible: boolean) => void;
  setReducedMotion: (enabled: boolean) => void;
  setAdditionalFeedback: (visible: boolean) => void;
};

export function mountSettings(
  trigger: HTMLButtonElement,
  dialog: HTMLDialogElement,
  {
    audio,
    setFinish,
    setLabels,
    setAdditionalFeedback,
    setReducedMotion,
  }: Settings,
) {
  const lifecycle = createLifecycle();
  const { signal } = lifecycle;

  const body = dialog.querySelector<HTMLElement>(".settings-body");
  const controls = dialog.querySelector<HTMLElement>(".settings-controls");
  const close = dialog.querySelector<HTMLButtonElement>(".settings-close");
  if (!body || !controls || !close)
    throw new Error("Missing settings controls.");

  lifecycle.addCleanup(() => dialog.close());
  lifecycle.addCleanup(mountSoundControl(controls, audio).dispose);
  lifecycle.addCleanup(
    mountPracticeOptions(
      controls,
      setLabels,
      setAdditionalFeedback,
      setReducedMotion,
    ).dispose,
  );
  lifecycle.addCleanup(mountFinishSelector(controls, setFinish).dispose);

  // Vite generates the notices file only for production builds.
  if (import.meta.env.PROD) {
    const notices = document.createElement("a");
    notices.href = `${import.meta.env.BASE_URL}THIRD-PARTY-NOTICES.txt`;
    notices.textContent = "Software licences";
    body.querySelector(".settings-resources")?.append(notices);
    lifecycle.addCleanup(() => notices.remove());
  }

  trigger.addEventListener(
    "click",
    () => {
      dialog.showModal();
      body.scrollTop = 0;
    },
    { signal },
  );
  close.addEventListener("click", () => dialog.close(), { signal });
  dialog.addEventListener("close", () => trigger.focus(), { signal });
  return lifecycle;
}
