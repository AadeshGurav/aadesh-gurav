import assert from "node:assert/strict";
import { test } from "node:test";
import { bearing, distanceText } from "./chart.ts";

test("directions on the map run clockwise from north", () => {
  const here = { x: 100, z: 100 };
  for (const [x, z, degrees] of [[100, 0, 0], [200, 100, 90], [100, 200, 180], [0, 100, 270]]) {
    const way = bearing(here, { x, z });
    assert.equal(Math.round(way.degrees), degrees);
    assert.equal(way.metres, 100);
  }
});

test("distances read naturally", () => {
  assert.equal(distanceText(430), "450 m");
  assert.equal(distanceText(960), "1.0 km");
  assert.equal(distanceText(12_345), "12.3 km");
});
