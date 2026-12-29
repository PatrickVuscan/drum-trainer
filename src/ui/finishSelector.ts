import { settingChoices } from "./settingChoices.ts";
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
  const field = settingChoices({
    title: "Drum shell finish",
    name: "shell-finish",
    values: Object.keys(SHELL_FINISHES) as ShellFinish[],
    initial: DEFAULT_FINISH,
    select,
    signal: lifecycle.signal,
    colors: SHELL_FINISHES,
  });
  field.classList.add("finish-selector");
  container.append(field);
  lifecycle.addCleanup(() => field.remove());
  return { dispose: lifecycle.dispose };
}
