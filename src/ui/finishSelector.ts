import "./finishSelector.css";
import { createLifecycle } from "../app/lifecycle.ts";
import {
  DEFAULT_FINISH,
  SHELL_FINISHES,
  type ShellFinish,
} from "../scene/kit/colors.ts";

export function mountFinishSelector(
  container: HTMLElement,
  select: (finish: ShellFinish) => void,
) {
  const lifecycle = createLifecycle();
  const group = document.createElement("div");
  group.className = "finish-selector";
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", "Drum shell finish");

  for (const finish of Object.keys(SHELL_FINISHES) as ShellFinish[]) {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "shell-finish";
    radio.value = finish;
    radio.checked = finish === DEFAULT_FINISH;
    radio.style.backgroundColor = SHELL_FINISHES[finish].color;
    radio.addEventListener("change", () => select(finish), {
      signal: lifecycle.signal,
    });
    label.append(radio, finish);
    group.append(label);
  }

  container.append(group);
  lifecycle.addCleanup(() => group.remove());
  return { dispose: lifecycle.dispose };
}
