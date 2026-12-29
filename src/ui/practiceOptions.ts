import { createLifecycle } from "../app/lifecycle.ts";
import "./practiceOptions.css";

export function mountPracticeOptions(
  container: HTMLElement,
  setLabels: (visible: boolean) => void,
  setAdditionalFeedback: (visible: boolean) => void,
) {
  const lifecycle = createLifecycle();
  const { signal } = lifecycle;
  const options = document.createElement("div");
  options.className = "practice-options";

  const labels = document.createElement("label");
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  labels.append(checkbox, " Kit labels");
  checkbox.addEventListener("change", () => setLabels(checkbox.checked), {
    signal,
  });

  const additional = document.createElement("label");
  const select = document.createElement("select");
  for (const mode of ["Auto", "On", "Off"]) {
    select.add(new Option(mode));
  }
  additional.append("Additional feedback ", select);
  const preference = matchMedia(
    "(prefers-contrast: more), (prefers-contrast: custom), (forced-colors: active)",
  );
  function updateFeedback() {
    setAdditionalFeedback(
      select.value === "On" || (select.value === "Auto" && preference.matches),
    );
  }
  preference.addEventListener("change", updateFeedback, { signal });
  select.addEventListener("change", updateFeedback, { signal });
  updateFeedback();

  options.append(labels, additional);
  container.append(options);
  lifecycle.addCleanup(() => options.remove());
  return lifecycle;
}
