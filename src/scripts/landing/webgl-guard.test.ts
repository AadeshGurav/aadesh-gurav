import assert from "node:assert/strict";
import { test } from "node:test";
import { gpuFinished } from "./webgl-guard.ts";

const [UNSIGNALED, SIGNALED] = [0x9118, 0x9119];

/** A stand-in GPU that gives these answers, in order, when asked whether it has finished. */
function fakeGpu(fence: object | null, answers: (number | null)[]) {
  const seen = { asked: 0, deleted: 0 };
  const gl = {
    UNSIGNALED, flush() {}, fenceSync: () => fence, deleteSync: () => seen.deleted++,
    getSyncParameter: () => answers[seen.asked++],
  };
  return { gl: gl as unknown as WebGL2RenderingContext, seen };
}

test("waits until the GPU has finished, and lets the page run meanwhile", async () => {
  const { gl, seen } = fakeGpu({}, [UNSIGNALED, UNSIGNALED, SIGNALED]);
  let pageRan = false;
  setTimeout(() => (pageRan = true), 0);
  await gpuFinished(gl);
  assert.deepEqual({ pageRan, ...seen }, { pageRan: true, asked: 3, deleted: 1 });
});

test("stops waiting when the graphics context is lost", async () => {
  const lostLater = fakeGpu({}, [UNSIGNALED, null]);
  await gpuFinished(lostLater.gl);
  assert.equal(lostLater.seen.asked, 2);

  const lostBefore = fakeGpu(null, []);
  await gpuFinished(lostBefore.gl);
  assert.equal(lostBefore.seen.asked, 0);
});
