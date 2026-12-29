export const SHELL_FINISHES = {
  Teal: { color: "#126974", metalness: 0.35, roughness: 0.2 },
  Maple: { color: "#d6b078", metalness: 0, roughness: 0.45 },
} as const;

export type ShellFinish = keyof typeof SHELL_FINISHES;
export const DEFAULT_FINISH: ShellFinish = "Teal";

export const KIT_COLORS = {
  head: 0xd5d2c8,
  hardware: 0xc5cbd0,
  darkHardware: 0x303a40,
  cymbal: 0xe2ae56,
} as const;
