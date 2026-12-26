import assert from "node:assert/strict";
import { test } from "node:test";
import { levelRunway, onSand, onWater, sampleGrid, type MapInfo } from "./map-data.ts";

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

test("a lake high up is water, its shore is not, and sand is found where the shore picture is blue", () => {
  const grid = { size: 4000, px: 2, data: new Float32Array(4).fill(34) };
  const px = 4;
  const map = { info: { near: { size: 4000 } } as MapInfo, near: grid, far: { ...grid, size: 8000 }, coast: { px, land: new Uint8Array(16).fill(200), sand: new Uint8Array(16) } };
  map.coast.land.fill(40, 0, 8);
  map.coast.sand.fill(220, 8, 12);
  assert.ok(onWater(map, 0, -1500 + 100));
  assert.ok(!onWater(map, 0, 1000));
  assert.ok(onSand(map, 0, 500));
  assert.ok(!onSand(map, 0, -1000));
  assert.ok(!onWater(map, 3900, 0), "outside the detailed map it goes by height");
});
