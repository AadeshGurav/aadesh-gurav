import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import marks from "./landmarks.json" with { type: "json" };
import { PLACES } from "./places.ts";
import { LANDMARK, ROAD_HALF, forBuildingsNear, gapTo, unpackTown } from "./town-data.ts";

const file = new URL("../../../public/flight/", import.meta.url);
const info = JSON.parse(readFileSync(new URL("map.json", file), "utf8"));
const town = unpackTown(new Uint8Array(gunzipSync(readFileSync(new URL("town.bin", file)))), info.near.size);

test("the packed town holds real, sensible buildings and roads", () => {
  assert.ok(town.count > 80_000, `${town.count} buildings`);
  assert.equal(town.start[town.start.length - 1], town.count);
  for (let i = 0; i < town.count; i++) {
    const [x, z, long, deep, turn] = town.boxes.subarray(i * 5, i * 5 + 5);
    assert.ok(Math.abs(x) <= town.size / 2 && Math.abs(z) <= town.size / 2);
    assert.ok(long >= 2 && deep >= 2 && turn >= 0 && turn < Math.PI && town.height[i] >= 2 && town.kind[i] <= LANDMARK);
  }
  assert.ok(town.roads.length > 1000);
  for (const road of town.roads) for (const v of road.points) assert.ok(Math.abs(v) <= town.size / 2);
});

test("the town centre is packed with buildings, and none stand on the runway", () => {
  const palace = PLACES.find((p) => p.name === "Thibaw Palace")!;
  let found = 0;
  forBuildingsNear(town, palace.x, palace.z, 400, () => found++);
  assert.ok(found > 100, `${found} near Thibaw Palace`);
  const { a, b } = info.runway;
  const beside = new Set<number>();
  for (let t = 0; t <= 1; t += 0.02) {
    const x = a[0] + (b[0] - a[0]) * t;
    const z = a[1] + (b[1] - a[1]) * t;
    forBuildingsNear(town, x, z, 280, (i) => {
      const gap = gapTo(town, i, x, z);
      assert.ok(gap > 40, "building on the runway");
      if (gap < 280) beside.add(i);
    });
  }
  assert.ok(beside.size > 0 && beside.size < 6, `${beside.size} buildings by the runway; only the hangar and terminal belong there`);
});

test("every landmark is solid where it is drawn, with no ordinary house inside it", () => {
  for (const [x, z] of marks.solids) {
    const here: number[] = [];
    forBuildingsNear(town, x, z, 70, (i) => gapTo(town, i, x, z) <= 0 && here.push(town.kind[i]));
    assert.ok(here.includes(LANDMARK), `nothing solid at ${x}, ${z}`);
    assert.ok(here.every((kind) => kind === LANDMARK), `a house stands in the landmark at ${x}, ${z}`);
  }
});

test("no building stands on a road, so traffic never drives through one", () => {
  for (const { kind, points } of town.roads) {
    for (let k = 2; k < points.length; k += 2) {
      const [x0, z0, x1, z1] = points.subarray(k - 2, k + 2);
      const steps = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 4);
      for (let s = 0; s <= steps; s++) {
        const x = x0 + ((x1 - x0) * s) / steps;
        const z = z0 + ((z1 - z0) * s) / steps;
        forBuildingsNear(town, x, z, 70, (i) => {
          const gap = gapTo(town, i, x, z);
          assert.ok(gap > ROAD_HALF[kind], `building ${i} is ${gap.toFixed(1)} m from the middle of a road at ${x.toFixed(0)}, ${z.toFixed(0)}`);
        });
      }
    }
  }
});

test("distance to a turned building's walls", () => {
  const one = { ...town, boxes: Float32Array.from([0, 0, 20, 10, Math.PI / 4]) };
  assert.ok(Math.abs(gapTo(one, 0, 0, 0) + 5) < 1e-4);
  const far = 15 / Math.SQRT2;
  assert.ok(Math.abs(gapTo(one, 0, far, far) - 5) < 1e-4); // 15 m out along the long side
  assert.ok(Math.abs(gapTo(one, 0, -far, far) - 10) < 1e-4); // 15 m out across it
});
