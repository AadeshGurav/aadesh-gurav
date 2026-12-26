import { test } from "node:test";
import assert from "node:assert/strict";
import { projects } from "../../content/projects.ts";
import { buildFormation, drawings } from "./formations.ts";
import { GROUPS } from "./formations/client-work.ts";
import { POINTS, standAt } from "./formations/primitives.ts";

const ids = Object.keys(drawings);
const inside = (v: number) => Number.isFinite(v) && Math.abs(v) < 2.5;

test("every featured project has a drawing on the home stage", () => {
  const featured = projects.filter((p) => p.show && p.category !== "earlier-ssk");
  assert.deepEqual(featured.filter((p) => !(p.id in drawings)).map((p) => p.id), []);
});

test("every drawing fits the point budget and stays on the stage", () => {
  for (const id of ids) {
    const f = buildFormation(id); // throws past the budget
    assert.equal(f.position.length, POINTS * 3, id);
    assert.ok(f.drawn > 5000 && f.drawn <= POINTS, `${id}: ${f.drawn} points drawn`);
    assert.ok(f.position.every(inside), `${id}: point off the stage`);
    assert.ok(f.order.every((v) => v >= 0 && v <= 1), `${id}: order outside 0..1`);
    assert.ok(f.tone.every((v) => v >= 0 && v <= 1), `${id}: tone outside 0..1`);
    assert.deepEqual(new Set(f.role), new Set([0, 1, 2]), `${id}: a role is missing or unknown`);
  }
});

test("a drawing is the same on every load", () => {
  for (const id of ids) assert.deepEqual(buildFormation(id).position, buildFormation(id).position, id);
});

test("every drawing names two to five parts, in the order the light reaches them", () => {
  for (const id of ids) {
    const { parts } = drawings[id];
    assert.ok(parts.length >= 2 && parts.length <= 5, `${id}: ${parts.length} parts`);
    assert.ok(parts.every(({ at, text }) => at.every(inside) && text.trim()), `${id}: a part is off the stage or unnamed`);
    assert.deepEqual(parts.map((p) => p.order), parts.map((p) => p.order).sort((a, b) => a - b), id);
  }
});

test("senderrr draws all 175 groups, and the send reaches the last one", () => {
  const f = buildFormation("senderrr");
  const sends = new Set(Array.from(f.order).filter((_, i) => f.role[i] === 1));
  assert.equal(sends.size, GROUPS);
  assert.equal(Math.max(...sends), 1);
});

test("the camera stands where nothing it draws is cut off", () => {
  const [tilt, yaws, tanX, tanY] = [0.3, [0.2, 0.5], 0.3, 0.25];
  for (const id of ids) {
    const f = buildFormation(id);
    const [cx, cy, cz] = standAt(f, tilt, yaws, tanX, tanY);
    for (const yaw of yaws) for (let i = 0; i < f.drawn; i++) {
      if (f.tone[i] < 0.2) continue;
      const [x, y, z] = f.position.subarray(i * 3, i * 3 + 3);
      const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
      const away = cz - (y * Math.sin(tilt) + depth * Math.cos(tilt));
      const across = Math.abs(x * Math.cos(yaw) + z * Math.sin(yaw) - cx) / away;
      const up = Math.abs(y * Math.cos(tilt) - depth * Math.sin(tilt) - cy) / away;
      assert.ok(away > 0 && across <= tanX + 1e-6 && up <= tanY + 1e-6, `${id}: a point leaves the frame`);
    }
  }
});
