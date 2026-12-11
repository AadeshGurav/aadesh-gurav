import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMATION_IDS, POINTS, GROUPS, buildFormation, groupCentres, partLabels } from "./formations.ts";

test("every formation fills exactly POINTS points with finite, in-range data", () => {
  for (const id of FORMATION_IDS) {
    const f = buildFormation(id);
    assert.equal(f.position.length, POINTS * 3, id);
    assert.ok(f.position.every(Number.isFinite), `${id}: non-finite position`);
    assert.ok(f.position.every((v) => Math.abs(v) < 2.5), `${id}: point outside the stage`);
    assert.ok(f.order.every((v) => v >= 0 && v <= 1), `${id}: order outside 0..1`);
    assert.ok(f.role.every((v) => v === 0 || v === 1 || v === 2), `${id}: unknown role`);
  }
});

test("formations are deterministic, so every build draws the same picture", () => {
  for (const id of FORMATION_IDS) assert.deepEqual(buildFormation(id).position, buildFormation(id).position, id);
});

test("senderrr draws every one of the 150 groups, and the send reaches the last one", () => {
  const f = buildFormation("senderrr");
  const groupOrders = new Set(Array.from(f.order).filter((_, i) => f.role[i] === 1));
  assert.equal(groupOrders.size, GROUPS);
  assert.equal(Math.max(...groupOrders), 1);
  assert.equal(groupCentres().length, GROUPS);
});

test("every formation fits the point budget (the builder throws past it)", () => {
  for (const id of FORMATION_IDS) assert.doesNotThrow(() => buildFormation(id), id);
});

test("every formation names its parts, each pinned inside the stage", () => {
  for (const id of FORMATION_IDS) {
    const labels = partLabels(id);
    assert.ok(labels.length >= 2 && labels.length <= 5, `${id}: ${labels.length} labels`);
    for (const { at, text } of labels) {
      assert.ok(text.trim().length > 0, `${id}: empty label`);
      assert.ok(at.every((v) => Number.isFinite(v) && Math.abs(v) < 2.5), `${id}: "${text}" outside the stage`);
    }
  }
});
