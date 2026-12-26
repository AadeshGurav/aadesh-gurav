import assert from "node:assert/strict";
import { test } from "node:test";
import { levelRunway, sampleGrid } from "./map-data.ts";

test("the runway becomes an even slope and the land away from it is left alone", () => {
  const px = 256;
  const size = px * 15;
  // Lumpy ground in half-metre steps, like the survey.
  const data = Float32Array.from({ length: px * px }, (_, i) => 91 + (((i * 7) % 5) - 2) * 0.5);
  const before = data.slice();
  const runway = { a: [-400, 500] as [number, number], b: [600, -500] as [number, number], ya: 90, yb: 93, width: 45 };
  levelRunway({ size, px, data }, runway);
  for (let t = 0; t <= 1; t += 0.01) {
    for (const side of [-20, 0, 20]) {
      const x = -400 + 1000 * t + side * Math.SQRT1_2;
      const z = 500 - 1000 * t + side * Math.SQRT1_2;
      assert.ok(Math.abs(sampleGrid({ size, px, data }, x, z) - (90 + 3 * t)) < 0.02, `at ${t}`);
    }
  }
  assert.equal(data[0], before[0]);
  assert.equal(data[px * 20 + 230], before[px * 20 + 230]);
});
