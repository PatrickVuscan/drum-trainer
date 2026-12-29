import { settingChoices } from "./settingChoices.ts";
import { createLifecycle } from "../app/lifecycle.ts";
import "./practiceOptions.css";

export function mountPracticeOptions(
  container: HTMLElement,
  setLabels: (visible: boolean) => void,
  setAdditionalFeedback: (visible: boolean) => void,
  setReducedMotion: (enabled: boolean) => void,
) {
  const lifecycle = createLifecycle();
  const { signal } = lifecycle;
  const options = document.createElement("div");
  options.className = "practice-options";

  const labels = document.createElement("label");
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "settings-switch";
  checkbox.setAttribute("role", "switch");
  labels.className = "settings-row";
  labels.append("Kit labels", checkbox);
  checkbox.addEventListener("change", () => setLabels(checkbox.checked), {
    signal,
  });

  function preferenceChoices(
    title: string,
    name: string,
    query: string,
    apply: (enabled: boolean) => void,
  ) {
    const preference = matchMedia(query);
    let mode = "Auto";
    function update() {
      apply(mode === "On" || (mode === "Auto" && preference.matches));
    }
    preference.addEventListener("change", update, { signal });
    update();
    return settingChoices({
      title,
      name,
      values: ["Auto", "On", "Off"],
      initial: mode,
      select(value) {
        mode = value;
        update();
      },
      signal,
    });
  }

  options.append(
    labels,
    preferenceChoices(
      "Additional feedback",
      "feedback",
      "(prefers-contrast: more), (prefers-contrast: custom), (forced-colors: active)",
      setAdditionalFeedback,
    ),
    preferenceChoices(
      "Reduce motion",
      "reduce-motion",
      "(prefers-reduced-motion: reduce)",
      setReducedMotion,
    ),
  );
  container.append(options);
  lifecycle.addCleanup(() => options.remove());
  return lifecycle;
}
