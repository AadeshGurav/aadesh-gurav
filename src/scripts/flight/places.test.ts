import assert from "node:assert/strict";
import { test } from "node:test";
import { PLACES, createFinder } from "./places.ts";

const fort = PLACES.find((p) => p.name === "Ratnadurg Fort")!;

test("a place is found once, when it is close and ahead", () => {
  const finder = createFinder();
  const west = fort.x - 700;
  assert.equal(finder.look(fort.x - 5000, fort.z, 90, 100), null, "too far");
  assert.equal(finder.look(west, fort.z, 270, 100), null, "behind the jet");
  assert.equal(finder.look(west, fort.z, 90, 3000), null, "too high");
  assert.equal(finder.look(west, fort.z, 90, 100), fort);
  assert.equal(finder.look(west, fort.z, 90, 100), null, "already shown");
});

test("coming back later brings the name up again", () => {
  const finder = createFinder();
  assert.equal(finder.look(fort.x - 700, fort.z, 90, 100), fort);
  finder.look(fort.x - 20_000, fort.z, 90, 100);
  assert.equal(finder.look(fort.x - 700, fort.z, 90, 100), fort);
});
