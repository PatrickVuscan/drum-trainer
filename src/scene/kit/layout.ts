import type { PieceId } from "../../domain/practiceNotes.ts";

type Placement = {
  id: PieceId;
  position: [number, number, number];
  radius: number;
  depth: number;
  tilt: number;
  roll: number;
  mount: "rack" | "stand";
};

// Metres, approximately. +Y is up, -Z is ahead of the drummer, +X is right.
// Drum positions refer to shell centres; cymbal positions to the upper disc.
export const DRUM_LAYOUT: readonly Placement[] = [
  {
    id: "snare",
    position: [-0.75, 0.95, 0.7],
    radius: 0.57,
    depth: 0.36,
    tilt: 0.12,
    roll: -0.08,
    mount: "stand",
  },
  {
    id: "tom-1",
    position: [-0.66, 2.02, -0.3],
    radius: 0.43,
    depth: 0.38,
    tilt: 0.34,
    roll: -0.12,
    mount: "rack",
  },
  {
    id: "tom-2",
    position: [0.52, 2.06, -0.3],
    radius: 0.48,
    depth: 0.42,
    tilt: 0.32,
    roll: 0.12,
    mount: "rack",
  },
  {
    id: "tom-3",
    position: [1.32, 1.02, 0.05],
    radius: 0.57,
    depth: 0.52,
    tilt: 0.09,
    roll: 0.06,
    mount: "stand",
  },
  {
    id: "tom-4",
    position: [1.85, 0.89, 1.4],
    radius: 0.64,
    depth: 0.59,
    tilt: 0.06,
    roll: 0.08,
    mount: "stand",
  },
];

export const CYMBAL_LAYOUT = [
  {
    id: "hi-hat",
    position: [-1.89, 1.63, 0.65],
    radius: 0.57,
    tilt: 0.04,
    pedalYaw: Math.PI / 6,
  },
  {
    id: "crash-1",
    position: [-1.72, 2.52, -1.05],
    radius: 0.73,
    tilt: 0.25,
    roll: -0.17,
  },
  {
    id: "ride",
    position: [1.87, 2.02, -0.48],
    radius: 0.81,
    tilt: 0.18,
    roll: 0.23,
  },
  {
    id: "crash-2",
    position: [0.88, 2.68, -1.42],
    radius: 0.75,
    tilt: 0.27,
    roll: 0.16,
  },
] as const;

export const PEDAL_LAYOUT = [
  { id: "kick-pedal", position: [0.12, 0, 1.05], yaw: 0 },
] as const;

export const KICK_LAYOUT = {
  position: [0.05, 0.75, -0.16],
  radius: 0.69,
  depth: 0.68,
} as const;
