import assert from "node:assert/strict";
import { test } from "node:test";
import { createDrumAudio } from "../src/audio/audio.ts";
import { SAMPLES } from "../src/audio/samples.ts";

class Parameter {
  value = 1;
  events = [];
  cancelScheduledValues(time) {
    this.events.push(["cancel", time]);
  }
  setValueAtTime(value, time) {
    this.events.push(["set", value, time]);
  }
  linearRampToValueAtTime(value, time) {
    this.events.push(["ramp", value, time]);
  }
}

class Node {
  gain = new Parameter();
  disconnected = false;
  started = false;
  stops = [];
  connect(node) {
    this.destination = node;
  }
  disconnect() {
    this.disconnected = true;
  }
  start() {
    this.started = true;
  }
  stop(time = 0) {
    this.stops.push(time);
  }
}

class Context extends EventTarget {
  state = "suspended";
  currentTime = 4;
  destination = {};
  sources = [];
  gains = [];
  decoded = 0;
  resumes = 0;
  closes = 0;
  failDecode = false;
  createGain() {
    const gain = new Node();
    this.gains.push(gain);
    return gain;
  }
  createBufferSource() {
    const source = new Node();
    this.sources.push(source);
    return source;
  }
  resume() {
    this.resumes++;
    this.state = "running";
    return Promise.resolve();
  }
  close() {
    this.closes++;
    this.state = "closed";
    return Promise.resolve();
  }
  decodeAudioData(data) {
    this.decoded++;
    return this.failDecode
      ? Promise.reject(new Error("Bad recording"))
      : Promise.resolve({ data });
  }
}

function setup(t, overrides = {}) {
  const reports = t.mock.method(console, "error", () => {});
  const context = new Context();
  const requests = [];
  let contexts = 0;
  const audio = createDrumAudio(SAMPLES, {
    createContext() {
      contexts++;
      return context;
    },
    fetchSample(url, options) {
      requests.push({ url, signal: options.signal });
      return Promise.resolve(new Response(new Uint8Array([1, 2, 3])));
    },
    ...overrides,
  });
  t.after(audio.dispose);
  return { audio, context, requests, contexts: () => contexts, reports };
}

test("prefetches silently; enable creates/resumes context synchronously and decodes all samples", async (t) => {
  const { audio, context, requests, contexts } = setup(t);
  assert.equal(requests.length, 11);
  assert.equal(contexts(), 0);
  assert.equal(audio.strike("kick"), false);
  const enabled = audio.enable();
  assert.equal(contexts(), 1);
  assert.equal(context.resumes, 1);
  assert.equal(context.decoded, 0);
  assert.equal(audio.enable(), enabled);
  await enabled;
  assert.equal(context.decoded, 11);
  assert.deepEqual(audio.getStatus(), { phase: "ready", muted: false });
  for (const id of Object.keys(SAMPLES)) assert.equal(audio.strike(id), true);
});

test("requests media playback only while sound is enabled in the foreground", async (t) => {
  const session = { type: "ambient" };
  t.mock.getter(globalThis, "navigator", () => ({ audioSession: session }));
  const { audio, context } = setup(t);
  assert.equal(session.type, "ambient");

  const enabled = audio.enable();
  assert.equal(session.type, "playback");
  await enabled;
  audio.strike("snare");
  audio.setPageVisible(false);
  assert.equal(session.type, "ambient");
  assert.deepEqual(context.sources[0].stops, [0]);

  audio.setPageVisible(true);
  assert.equal(session.type, "playback");
  assert.equal(context.sources.length, 1);
  audio.mute();
  audio.setPageVisible(true);
  assert.equal(session.type, "ambient");

  await audio.enable();
  context.state = "interrupted";
  context.dispatchEvent(new Event("statechange"));
  assert.equal(session.type, "ambient");
  await audio.enable();
  assert.equal(session.type, "playback");
  audio.dispose();
  assert.equal(session.type, "ambient");
});

test("rapid hits overlap; ended sources disconnect; mute stops active and future hits", async (t) => {
  const { audio, context } = setup(t);
  await audio.enable();
  for (let i = 0; i < 20; i++) audio.strike("snare");
  assert.equal(context.sources.length, 20);
  assert.ok(
    context.sources.every((source) => source.started && !source.stops.length),
  );
  const ended = context.sources[0];
  ended.onended();
  assert.equal(ended.disconnected, true);
  assert.equal(ended.destination.disconnected, true);
  audio.mute();
  assert.deepEqual(ended.stops, []);
  assert.ok(
    context.sources
      .slice(1)
      .every((source) => source.stops.length === 1 && source.disconnected),
  );
  assert.equal(context.gains[0].gain.value, 0);
  assert.equal(audio.strike("kick"), false);
  await audio.enable();
  assert.equal(context.decoded, 11);
  assert.equal(audio.strike("kick"), true);
});

test("pedal and closed strike fade every open hi-hat voice without cutting other sounds", async (t) => {
  const { audio, context } = setup(t);
  await audio.enable();
  audio.strike("hi-hat-open");
  audio.strike("hi-hat-open");
  audio.strike("ride");
  audio.chokeHiHat();
  audio.chokeHiHat();
  for (const voice of context.sources.slice(0, 2)) {
    assert.deepEqual(voice.stops, [4.03]);
    assert.deepEqual(voice.destination.gain.events.at(-1), ["ramp", 0, 4.025]);
  }
  assert.deepEqual(context.sources[2].stops, []);
  audio.strike("hi-hat-open");
  audio.strike("hi-hat-closed");
  assert.deepEqual(context.sources[3].stops, [4.03]);
  assert.deepEqual(context.sources[4].stops, []);
});

test("muting during loading persists when decoding finishes", async (t) => {
  const request = Promise.withResolvers();
  const { audio, context } = setup(t, { fetchSample: () => request.promise });
  const pending = audio.enable();
  audio.mute();
  request.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(4) });
  await pending;
  assert.deepEqual(audio.getStatus(), { phase: "ready", muted: true });
  assert.equal(context.gains[0].gain.value, 0);
  assert.equal(audio.strike("kick"), false);
});

test("HTTP and decode failures stay silent and can retry on the same context", async (t) => {
  let fail = true;
  const { audio, context, contexts, reports } = setup(t, {
    fetchSample: async () =>
      new Response(new Uint8Array([1]), { status: fail ? 503 : 200 }),
  });
  await audio.enable();
  assert.deepEqual(audio.getStatus(), { phase: "error", muted: true });
  assert.equal(audio.strike("kick"), false);
  assert.equal(reports.mock.calls.length, 1);
  assert.equal(reports.mock.calls[0].arguments[0], "[audio/audio.ts]");
  assert.match(reports.mock.calls[0].arguments[2].message, /kick.*503/);
  fail = false;
  context.failDecode = true;
  await audio.enable();
  assert.deepEqual(audio.getStatus(), { phase: "error", muted: true });
  const decodingError = reports.mock.calls.at(-1).arguments[2];
  assert.match(decodingError.message, /decoding failed \(kick\)/);
  assert.equal(decodingError.cause.message, "Bad recording");
  context.failDecode = false;
  await audio.enable();
  assert.deepEqual(audio.getStatus(), { phase: "ready", muted: false });
  assert.equal(contexts(), 1);
});

test("context creation or resume failure keeps silent use available", async (t) => {
  const failure = new Error("Unavailable");
  const { audio, reports } = setup(t, {
    createContext() {
      throw failure;
    },
  });
  await audio.enable();
  assert.deepEqual(audio.getStatus(), { phase: "error", muted: true });
  assert.equal(audio.strike("kick"), false);
  assert.equal(reports.mock.calls[0].arguments[2], failure);
  const other = setup(t);
  other.context.resume = () => Promise.reject(new Error("Permission denied"));
  await other.audio.enable();
  assert.deepEqual(other.audio.getStatus(), { phase: "error", muted: true });
});

test("browser suspension stops voices and needs explicit re-enabling", async (t) => {
  const { audio, context } = setup(t);
  await audio.enable();
  audio.strike("ride");
  context.state = "suspended";
  context.dispatchEvent(new Event("statechange"));
  assert.deepEqual(audio.getStatus(), { phase: "suspended", muted: true });
  assert.equal(context.sources[0].disconnected, true);
  context.state = "running";
  context.dispatchEvent(new Event("statechange"));
  assert.equal(audio.strike("ride"), false);
  await audio.enable();
  assert.equal(audio.strike("ride"), true);
});

test("disposal aborts fetches, closes once, and ignores late decode results and listeners", async (t) => {
  const { audio, context, requests } = setup(t);
  const decode = Promise.withResolvers();
  context.decodeAudioData = () => decode.promise;
  let updates = 0;
  const unsubscribe = audio.subscribe(() => updates++);
  const pending = audio.enable();
  await new Promise((resolve) => setImmediate(resolve));
  audio.dispose();
  audio.dispose();
  const before = updates;
  decode.resolve({});
  await pending;
  await audio.enable();
  assert.equal(updates, before);
  assert.equal(requests[0].signal.aborted, true);
  assert.equal(context.closes, 1);
  assert.equal(audio.strike("snare"), false);
  unsubscribe();
});

test("subscriber failures are reported without failing audio or blocking other subscribers", async (t) => {
  const { audio, reports } = setup(t);
  const failure = new Error("UI failed");
  const unsubscribe = audio.subscribe(() => {
    throw failure;
  });
  const updates = [];
  audio.subscribe((state) => {
    state.phase = "error";
  });
  audio.subscribe((state) => updates.push(state));
  await audio.enable();
  assert.deepEqual(audio.getStatus(), { phase: "ready", muted: false });
  assert.deepEqual(updates.at(-1), { phase: "ready", muted: false });
  assert.equal(audio.strike("snare"), true);
  assert.ok(reports.mock.calls.length > 0);
  assert.ok(
    reports.mock.calls.every(({ arguments: args }) => args[2] === failure),
  );
  unsubscribe();
  const count = reports.mock.calls.length;
  audio.mute();
  assert.equal(reports.mock.calls.length, count);
});

test("background sample failures report the original error without enabling sound", async (t) => {
  const failure = new Error("Network unavailable");
  const { audio, contexts, reports } = setup(t, {
    fetchSample: () => Promise.reject(failure),
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(audio.getStatus(), { phase: "error", muted: true });
  assert.equal(contexts(), 0);
  assert.equal(reports.mock.calls.length, 1);
  assert.deepEqual(reports.mock.calls[0].arguments, [
    "[audio/audio.ts]",
    "Audio sample prefetch failed.",
    failure,
  ]);
});

test("request failures after disposal do not log or publish errors", async (t) => {
  const request = Promise.withResolvers();
  const { audio, reports } = setup(t, {
    fetchSample: () => request.promise,
  });
  const updates = [];
  audio.subscribe((state) => updates.push(state));
  const pending = audio.enable();
  audio.dispose();
  request.reject(new Error("Request aborted"));
  await pending;
  assert.equal(reports.mock.calls.length, 0);
  assert.deepEqual(updates, [
    { phase: "off", muted: true },
    { phase: "loading", muted: false },
  ]);
});

test("subscribing during notification gets one current update; unsubscribe takes effect immediately", async (t) => {
  const { audio } = setup(t);
  const added = [];
  const removed = [];
  let unsubscribe = () => {};
  audio.subscribe((state) => {
    if (state.phase !== "loading") return;
    unsubscribe();
    audio.subscribe((update) => added.push(update.phase));
  });
  unsubscribe = audio.subscribe((state) => removed.push(state.phase));
  await audio.enable();
  assert.deepEqual(added, ["loading", "ready"]);
  assert.deepEqual(removed, ["off"]);
});

test("a nested mute never delivers an older unmuted status afterward", async (t) => {
  const { audio } = setup(t);
  const updates = [];
  audio.subscribe((state) => {
    if (state.phase === "ready" && !state.muted) audio.mute();
  });
  audio.subscribe((state) => updates.push(state));
  await audio.enable();
  assert.deepEqual(updates, [
    { phase: "off", muted: true },
    { phase: "loading", muted: false },
    { phase: "ready", muted: true },
  ]);
  assert.equal(audio.strike("kick"), false);
});
