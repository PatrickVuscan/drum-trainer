type Choices<T extends string> = {
  title: string;
  name: string;
  values: readonly T[];
  initial: T;
  select: (value: T) => void;
  signal: AbortSignal;
  colors?: Record<T, { color: string }>;
};

export function settingChoices<T extends string>({
  title,
  name,
  values,
  initial,
  select,
  signal,
  colors,
}: Choices<T>) {
  const field = document.createElement("fieldset");
  field.className = "settings-group";
  const legend = document.createElement("legend");
  legend.textContent = title;
  const group = document.createElement("div");
  group.className = "settings-choices";

  for (const value of values) {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = name;
    radio.value = value;
    radio.checked = value === initial;
    if (colors) radio.style.backgroundColor = colors[value].color;
    radio.addEventListener("change", () => select(value), { signal });
    label.append(radio, value);
    group.append(label);
  }

  field.append(legend, group);
  return field;
}
