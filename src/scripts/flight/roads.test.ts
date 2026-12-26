import assert from "node:assert/strict";
import { test } from "node:test";
import { deckAt, measureWays, placeOn } from "./roads.ts";

const bend = { kind: 1, bridge: true, points: Float32Array.from([0, 0, 100, 0, 100, 60]) };

test("a point part way along a road, and the way it runs there", () => {
  const [way] = measureWays({ roads: [bend] }, () => 2);
  assert.equal(way.length, 160);
  const out = new Float32Array(4);
  placeOn(way, 130, out);
  assert.deepEqual([...out], [100, 30, 0, 1]);
  placeOn(way, 160, out);
  assert.deepEqual([...out], [100, 60, 0, 1]);
});

test("a bridge meets the road at both ends and clears the water in the middle", () => {
  const [way] = measureWays({ roads: [bend] }, (x) => (x ? 3 : 1));
  assert.equal(deckAt(way, 0), 1.25);
  assert.equal(deckAt(way, way.length), 3.25);
  assert.ok(deckAt(way, way.length / 2) > 6);
});
