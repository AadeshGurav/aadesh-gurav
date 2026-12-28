import assert from "node:assert/strict";
import test from "node:test";
import { outline } from "./outline.ts";

const box = { left: 200, top: 100, right: 1400, bottom: 700 };
const numbers = (path: string) => path.match(/-?\d+(\.\d+)?/g)!.map(Number);

test("the window starts on the link and ends on the whole screen", () => {
  const start = numbers(outline(box, 1600, 900, 0));
  assert.deepEqual([start[0], start[1]], [234, 100]);
  assert.equal(Math.max(...start.filter((_, i) => i % 2 === 0)), 1400);
  const end = numbers(outline(box, 1600, 900, 1));
  assert.deepEqual([Math.min(...end), Math.max(...end)], [0, 1600]);
});

test("half way, the middle of the top edge is ahead of its corners", () => {
  const [, corner, , handle] = numbers(outline(box, 1600, 900, 0.5));
  assert.ok(handle < corner);
});
