import assert from "node:assert/strict";
import { test } from "node:test";
import { unpackPoints } from "./grove.ts";
import { cutWays, furnish, gapToWay } from "./roadside.ts";
import { measureWays } from "./roads.ts";
import { CELLS, ROAD_HALF, gapTo, type Town } from "./town-data.ts";
import shapes from "./tree-shapes.json" with { type: "json" };

/** A straight main road with a lane crossing it, and a row of houses along one side. */
function village(): Town {
  const size = CELLS * 100;
  const houses = Array.from({ length: 30 }, (_, i) => [i * 20 + 10, 18, 12, 9, 0]);
  const start = new Uint32Array(CELLS * CELLS + 1);
  const cell = (x: number, z: number) => Math.floor(z / 100 + CELLS / 2) * CELLS + Math.floor(x / 100 + CELLS / 2);
  for (const [x, z] of houses) start[cell(x, z) + 1]++;
  for (let i = 1; i < start.length; i++) start[i] += start[i - 1];
  return {
    size,
    count: houses.length,
    start,
    boxes: Float32Array.from(houses.flat()),
    height: new Float32Array(houses.length).fill(4),
    kind: new Uint8Array(houses.length),
    roads: [
      { kind: 2, bridge: false, points: Float32Array.from([0, 0, 600, 0]) },
      { kind: 3, bridge: false, points: Float32Array.from([300, -80, 300, 80]) },
    ],
  };
}

test("nothing beside a road stands on another road or in a house", () => {
  const town = village();
  const ways = measureWays(town, () => 50);
  const kits = cutWays(ways).map((stretch) => furnish(stretch, ways, town, () => 50));
  const spots = kits.flatMap((kit) => [
    ...Array.from({ length: kit.posts.length / 7 }, (_, i) => [kit.posts[i * 7 + 1], kit.posts[i * 7 + 3]]),
    ...Array.from({ length: kit.walls.length / 7 }, (_, i) => [kit.walls[i * 7], kit.walls[i * 7 + 2]]),
    ...Array.from({ length: kit.parked.length / 6 }, (_, i) => [kit.parked[i * 6], kit.parked[i * 6 + 1]]),
  ]);
  assert.ok(kits.some((k) => k.posts.length) && kits.some((k) => k.walls.length) && kits.some((k) => k.wires.length));
  for (const [x, z] of spots) {
    for (const way of ways) assert.ok(gapToWay(way, x, z) > ROAD_HALF[way.kind], `on a road at ${x}, ${z}`);
    for (let i = 0; i < town.count; i++) assert.ok(gapTo(town, i, x, z) > 0, `in house ${i}`);
  }
});

test("no poles in the sea", () => {
  const town = village();
  const ways = measureWays(town, () => 0);
  assert.deepEqual(furnish(cutWays(ways)[0], ways, town, () => 0), { posts: [], walls: [], wires: [], parked: [] });
});

test("twigs of both broad trees sit inside a tree one metre tall", () => {
  for (const tree of [shapes[0], shapes[1]] as { twigs: string }[]) {
    const points = unpackPoints(tree.twigs);
    assert.ok(points.length > 200);
    for (const [x, y, z] of points) assert.ok(Math.abs(x) < 0.7 && Math.abs(z) < 0.7 && y > 0.1 && y <= 1);
  }
});
