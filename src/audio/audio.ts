import { createLifecycle } from "../app/lifecycle.ts";
import type { PracticeNoteId } from "../domain/practiceNotes.ts";
import type { SampleDefinition } from "./samples.ts";
import { createLogger } from "../lib/logger.ts";

const logger = createLogger("audio/audio.ts");

type Phase = "off" | "loading" | "ready" | "suspended" | "error";
export type AudioStatus = { phase: Phase; muted: boolean };
type Voice = {
  source: AudioBufferSourceNode;
  gain: GainNode;
  openHiHat: boolean;
  choking: boolean;
};
type Dependencies = {
  createContext?: () => AudioContext;
  fetchSample?: typeof fetch;
};
type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

async function finishBatch(jobs: Promise<unknown>[]) {
  const results = await Promise.allSettled(jobs);
  const failure = results.find((result) => result.status === "rejected");
  if (failure) throw failure.reason;
}

export function createDrumAudio(
  samples: Record<PracticeNoteId, SampleDefinition>,
  {
    createContext = () => new AudioContext(),
    fetchSample = (input, init) => globalThis.fetch(input, init),
  }: Dependencies = {},
) {
  const lifecycle = createLifecycle();
  const listeners = new Set<(status: AudioStatus) => void>();
  const voices = new Set<Voice>();
  const buffers = new Map<PracticeNoteId, AudioBuffer>();
  const bytes = new Map<PracticeNoteId, ArrayBuffer>();
  const ids = Object.keys(samples) as PracticeNoteId[];
  let context: AudioContext | undefined;
  let master: GainNode | undefined;
  let retryDownloads = false;
  let downloads: Promise<void> | undefined;
  let enabling: Promise<void> | undefined;
  let restoreAudioSession: (() => void) | undefined;
  let status: AudioStatus = { phase: "off", muted: true };

  function notify(
    listener: (status: AudioStatus) => void,
    update: AudioStatus,
  ) {
    try {
      listener({ ...update });
    } catch (error) {
      // UI failures must remain visible without becoming audio load failures.
      logger.error("Audio status listener failed.", error);
    }
  }

  function publish(patch: Partial<AudioStatus>) {
    if (lifecycle.signal.aborted) return;
    status = { ...status, ...patch };
    const update = status;
    for (const listener of [...listeners]) {
      // A subscriber may dispose or change audio state. Don't deliver stale state.
      if (lifecycle.signal.aborted || status !== update) break;
      if (listeners.has(listener)) notify(listener, update);
    }
  }

  function prefetch(): Promise<void> {
    if (lifecycle.signal.aborted) return Promise.resolve();
    downloads ??= finishBatch(
      ids.map(async (id) => {
        if (bytes.has(id) || buffers.has(id)) return;
        const response = await fetchSample(samples[id].url, {
          signal: lifecycle.signal,
          cache: retryDownloads ? "reload" : "default",
        });
        if (!response.ok)
          throw new Error(`Sample request failed (${id}): ${response.status}`);
        const data = await response.arrayBuffer();
        if (!lifecycle.signal.aborted) bytes.set(id, data);
      }),
    ).catch((error: unknown) => {
      downloads = undefined;
      retryDownloads = true;
      throw error;
    });
    return downloads;
  }

  function release(voice: Voice) {
    voices.delete(voice);
    voice.source.onended = null;
    voice.source.disconnect();
    voice.gain.disconnect();
  }

  function stopAll() {
    for (const voice of voices) {
      voice.source.stop();
      release(voice);
    }
  }

  function useMediaPlayback() {
    if (restoreAudioSession) return;
    const session = (globalThis.navigator as AudioSessionNavigator | undefined)
      ?.audioSession;
    if (!session || session.type === "playback") return;
    const previousType = session.type;
    session.type = "playback";
    restoreAudioSession = () => {
      if (session.type === "playback") session.type = previousType;
    };
  }

  function releaseMediaPlayback() {
    restoreAudioSession?.();
    restoreAudioSession = undefined;
  }

  function mute() {
    if (master) master.gain.value = 0;
    stopAll();
    releaseMediaPlayback();
    publish({ muted: true });
  }

  function reconcileSuspension() {
    if (context?.state !== "running" && status.phase === "ready") {
      mute();
      publish({ phase: "suspended" });
    }
  }

  // Call directly from the gesture: context creation and resume precede any await.
  function enable(): Promise<void> {
    if (lifecycle.signal.aborted) return Promise.resolve();
    if (enabling) return enabling;
    try {
      useMediaPlayback();
      if (!context) {
        context = createContext();
        master = context.createGain();
        master.gain.value = 0;
        master.connect(context.destination);
        context.addEventListener("statechange", reconcileSuspension, {
          signal: lifecycle.signal,
        });
      }
      const activeContext = context;
      const resumed = activeContext.resume();
      publish({ phase: "loading", muted: false });
      enabling = Promise.all([resumed, prefetch()])
        .then(async () => {
          await finishBatch(
            ids.map(async (id) => {
              if (buffers.has(id) || lifecycle.signal.aborted) return;
              const data = bytes.get(id);
              if (!data) throw new Error(`Sample data is missing (${id}).`);
              // decodeAudioData may detach its input; retain bytes for retry.
              let buffer: AudioBuffer;
              try {
                buffer = await activeContext.decodeAudioData(data.slice(0));
              } catch (cause) {
                bytes.delete(id);
                downloads = undefined;
                retryDownloads = true;
                throw new Error(`Sample decoding failed (${id}).`, { cause });
              }
              if (!lifecycle.signal.aborted) buffers.set(id, buffer);
            }),
          );
          if (lifecycle.signal.aborted) return;
          if (activeContext.state !== "running")
            throw new Error("Audio is suspended.");
          if (master) master.gain.value = status.muted ? 0 : 0.35;
          publish({ phase: "ready" });
        })
        .catch((error: unknown) => {
          if (lifecycle.signal.aborted) return;
          logger.error("Audio could not be enabled.", error);
          mute();
          publish({ phase: "error" });
        })
        .finally(() => {
          enabling = undefined;
        });
      return enabling;
    } catch (error) {
      if (lifecycle.signal.aborted) return Promise.resolve();
      logger.error("Audio could not be enabled.", error);
      mute();
      publish({ phase: "error" });
      return Promise.resolve();
    }
  }

  function chokeHiHat() {
    if (!context || lifecycle.signal.aborted) return;
    const now = context.currentTime;
    for (const voice of voices) {
      if (!voice.openHiHat || voice.choking) continue;
      voice.choking = true;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(voice.gain.gain.value, now);
      voice.gain.gain.linearRampToValueAtTime(0, now + 0.025);
      voice.source.stop(now + 0.03);
    }
  }

  function strike(id: PracticeNoteId): boolean {
    if (id === "hi-hat-closed") chokeHiHat();
    const buffer = buffers.get(id);
    if (
      lifecycle.signal.aborted ||
      status.muted ||
      status.phase !== "ready" ||
      context?.state !== "running" ||
      !master ||
      !buffer
    )
      return false;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = samples[id].gain;
    source.connect(gain);
    gain.connect(master);
    const voice: Voice = {
      source,
      gain,
      openHiHat: id === "hi-hat-open",
      choking: false,
    };
    voices.add(voice);
    source.onended = () => release(voice);
    source.start();
    return true;
  }

  lifecycle.addCleanup(() => {
    stopAll();
    releaseMediaPlayback();
    master?.disconnect();
    if (context && context.state !== "closed")
      void context.close().catch((error: unknown) => {
        logger.error("Audio context could not close.", error);
      });
    buffers.clear();
    bytes.clear();
    listeners.clear();
  });

  // Early network work is independent of audio permission and practice readiness.
  void prefetch().catch((error: unknown) => {
    // An in-flight enable reports this same failure through its own handler.
    if (lifecycle.signal.aborted || enabling) return;
    logger.error("Audio sample prefetch failed.", error);
    publish({ phase: "error" });
  });

  return {
    enable,
    mute,
    strike,
    chokeHiHat,
    setPageVisible(visible: boolean) {
      if (lifecycle.signal.aborted) return;
      if (visible) {
        reconcileSuspension();
        if (!status.muted) useMediaPlayback();
      } else {
        stopAll();
        releaseMediaPlayback();
      }
    },
    getStatus: (): AudioStatus => ({ ...status }),
    subscribe(listener: (status: AudioStatus) => void) {
      if (lifecycle.signal.aborted) return () => undefined;
      listeners.add(listener);
      notify(listener, status);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose: lifecycle.dispose,
  };
}
