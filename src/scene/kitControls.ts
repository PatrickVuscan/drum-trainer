import { Vector3, type Camera } from "three";
import { createLifecycle } from "../app/lifecycle.ts";
import type { HiHatState } from "../domain/practiceNotes.ts";
import type { HitTarget } from "./kit/createKit.ts";

const labels: Record<HitTarget["id"], string> = {
  kick: "Kick",
  snare: "Snare",
  "tom-1": "Tom 1",
  "tom-2": "Tom 2",
  "tom-3": "Tom 3",
  "tom-4": "Tom 4",
  "hi-hat": "Hi-hat",
  ride: "Ride",
  "crash-1": "Crash 1",
  "crash-2": "Crash 2",
  "kick-pedal": "Kick pedal",
  "hi-hat-pedal": "Hi-hat pedal",
};

export function mountKitControls(
  container: HTMLElement,
  camera: Camera,
  targets: readonly HitTarget[],
) {
  const lifecycle = createLifecycle();
  const group = document.createElement("div");
  group.className = "scene-kit-controls";
  group.setAttribute("role", "group");
  group.setAttribute(
    "aria-label",
    "Kit controls. Tab to a kit piece or pedal. Press Enter or Space.",
  );
  container.append(group);
  lifecycle.addCleanup(() => group.remove());

  let activate: ((target: HitTarget) => void) | undefined;
  const center = new Vector3();
  const controls = targets.map((target) => {
    const button = document.createElement("button");
    button.type = "button";
    button.disabled = true;
    button.className = "scene-kit-control";
    button.dataset.target = target.id;
    button.textContent = labels[target.id];
    button.addEventListener("click", () => activate?.(target), {
      signal: lifecycle.signal,
    });
    group.append(button);
    return { target, button };
  });
  const pedal = controls.find(
    ({ target }) => target.id === "hi-hat-pedal",
  )?.button;

  function setHiHatState(state: HiHatState) {
    pedal?.setAttribute("aria-pressed", String(state === "open"));
    if (pedal) pedal.textContent = `Hi-hat pedal (${state})`;
    pedal?.setAttribute("aria-label", "Open hi-hat pedal");
  }

  setHiHatState("closed");

  return {
    connect(this: void, command: (target: HitTarget) => void) {
      activate = command;
      for (const { button } of controls) button.disabled = false;
    },
    setLabels(this: void, visible: boolean) {
      group.classList.toggle("scene-kit-controls-labelled", visible);
    },
    setFeedbackTarget(target: HitTarget | undefined) {
      for (const control of controls) {
        control.button.classList.toggle(
          "scene-kit-struck",
          control.target === target,
        );
      }
    },
    setHiHatState,
    position() {
      for (const { target, button } of controls) {
        target.mesh.getWorldPosition(center).project(camera);
        button.style.left = `${(center.x + 1) * 50}%`;
        button.style.top = `${(1 - center.y) * 50}%`;
      }
    },
    dispose: lifecycle.dispose,
  };
}
