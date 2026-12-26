import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { forBuildingsNear, gapTo, unpackTown } from "./town-data.ts";

const file = new URL("../../../public/flight/", import.meta.url);
const info = JSON.parse(readFileSync(new URL("map.json", file), "utf8"));
const town = unpackTown(new Uint8Array(gunzipSync(readFileSync(new URL("town.bin", file)))), info.near.size);

test("the packed town holds real, sensible buildings and roads", () => {
  assert.ok(town.count > 80_000, `${town.count} buildings`);
  assert.equal(town.start[town.start.length - 1], town.count);
  for (let i = 0; i < town.count; i++) {
    const [x, z, long, deep, turn] = town.boxes.subarray(i * 5, i * 5 + 5);
    assert.ok(Math.abs(x) <= town.size / 2 && Math.abs(z) <= town.size / 2);
    assert.ok(long >= 2 && deep >= 2 && turn >= 0 && turn < Math.PI && town.height[i] >= 2 && town.kind[i] < 3);
  }
  assert.ok(town.roads.length > 1000);
  for (const road of town.roads) for (const v of road.points) assert.ok(Math.abs(v) <= town.size / 2);
});

test("the town centre is packed with buildings, and none stand on the runway", () => {
  const palace = info.places.find((p: { id: string }) => p.id === "palace");
  let found = 0;
  forBuildingsNear(town, palace.x, palace.z, 400, () => found++);
  assert.ok(found > 100, `${found} near Thibaw Palace`);
  const { a, b } = info.runway;
  for (let t = 0; t <= 1; t += 0.02) {
    const x = a[0] + (b[0] - a[0]) * t;
    const z = a[1] + (b[1] - a[1]) * t;
    forBuildingsNear(town, x, z, 60, (i) => assert.ok(gapTo(town, i, x, z) > 40, "building on the runway"));
  }
});

test("distance to a turned building's walls", () => {
  const one = { ...town, boxes: Float32Array.from([0, 0, 20, 10, Math.PI / 4]) };
  assert.ok(Math.abs(gapTo(one, 0, 0, 0) + 5) < 1e-4);
  const far = 15 / Math.SQRT2;
  assert.ok(Math.abs(gapTo(one, 0, far, far) - 5) < 1e-4); // 15 m out along the long side
  assert.ok(Math.abs(gapTo(one, 0, -far, far) - 10) < 1e-4); // 15 m out across it
});
