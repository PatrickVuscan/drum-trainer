import assert from "node:assert/strict";
import { test } from "node:test";
import { createLifecycle } from "../src/app/lifecycle.ts";

test("disposal aborts before releasing resources in reverse order, only once", () => {
  const lifecycle = createLifecycle();
  const calls = [];
  lifecycle.signal.addEventListener("abort", () => calls.push("abort"));
  lifecycle.addCleanup(() => calls.push("first resource"));
  lifecycle.addCleanup(() => {
    assert.equal(lifecycle.signal.aborted, true);
    calls.push("dependent resource");
    lifecycle.dispose();
  });

  assert.equal(lifecycle.signal.aborted, false);
  lifecycle.dispose();
  lifecycle.dispose();
  assert.deepEqual(calls, ["abort", "dependent resource", "first resource"]);
});

test("cleanup failures do not skip other resources or repeat on later disposal", () => {
  const lifecycle = createLifecycle();
  const failure = new Error("Resource cleanup failed");
  const calls = [];
  lifecycle.addCleanup(() => calls.push("remaining resource"));
  lifecycle.addCleanup(() => {
    calls.push("failed resource");
    throw failure;
  });

  assert.throws(
    () => lifecycle.dispose(),
    (error) => {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(error.errors, [failure]);
      return true;
    },
  );
  assert.equal(lifecycle.signal.aborted, true);
  lifecycle.dispose();
  assert.deepEqual(calls, ["failed resource", "remaining resource"]);
});

test("resources registered after disposal are released immediately", () => {
  const lifecycle = createLifecycle();
  lifecycle.dispose();
  let released = false;
  lifecycle.addCleanup(() => {
    released = true;
  });
  assert.equal(released, true);
});

test("disposal removes listeners registered with its signal", () => {
  const lifecycle = createLifecycle();
  const target = new EventTarget();
  let calls = 0;
  target.addEventListener("strike", () => calls++, {
    signal: lifecycle.signal,
  });
  target.dispatchEvent(new Event("strike"));
  lifecycle.dispose();
  target.dispatchEvent(new Event("strike"));
  assert.equal(calls, 1);
});

test("old async work stays cancelled when a new instance starts", async () => {
  const oldInstance = createLifecycle();
  const completion = Promise.withResolvers();
  let updates = 0;
  const pending = completion.promise.then(() => {
    if (oldInstance.signal.aborted) return;
    updates++;
  });
  oldInstance.dispose();
  const newInstance = createLifecycle();
  completion.resolve();
  await pending;
  assert.equal(updates, 0);
  assert.equal(newInstance.signal.aborted, false);
  newInstance.dispose();
});
