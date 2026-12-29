import type { PracticeNoteId } from "../domain/practiceNotes.ts";

export type SampleDefinition = {
  url: string;
  /** Amplitude multiplier: 1 keeps the recording's level; 0 silences it. */
  gain: number;
};

// Unmodified Naked Drums recordings; provenance and licence: docs/ASSETS.md.
export const SAMPLES: Record<PracticeNoteId, SampleDefinition> = {
  kick: { url: "audio/kick.flac", gain: 1 },
  snare: { url: "audio/snare.flac", gain: 0.8 },
  "tom-1": { url: "audio/tom-1.flac", gain: 1 },
  "tom-2": { url: "audio/tom-2.flac", gain: 1 },
  "tom-3": { url: "audio/tom-3.flac", gain: 1 },
  "tom-4": { url: "audio/tom-4.flac", gain: 1 },
  "hi-hat-closed": { url: "audio/hi-hat-closed.flac", gain: 0.7 },
  "hi-hat-open": { url: "audio/hi-hat-open.flac", gain: 0.7 },
  ride: { url: "audio/ride.flac", gain: 0.8 },
  "crash-1": { url: "audio/crash-1.flac", gain: 0.7 },
  "crash-2": { url: "audio/crash-2.flac", gain: 0.7 },
};

export function resolveSamples(baseUrl: string): typeof SAMPLES {
  return Object.fromEntries(
    Object.entries(SAMPLES).map(([id, sample]) => [
      id,
      { ...sample, url: `${baseUrl}${sample.url}` },
    ]),
  ) as typeof SAMPLES;
}
