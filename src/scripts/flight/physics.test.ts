import assert from "node:assert/strict";
import { test } from "node:test";
import { Quaternion, Vector3 } from "three";
import { gustAt, stillAir, swing, tumble, washFrom, type Body } from "./physics.ts";

const flying = (speed: number, more = {}) => ({ phase: "air" as const, position: new Vector3(0, 20, 0), speed, g: 1, afterburner: 0, throttle: 0.6, ...more });

test("the jet's air blows outwards, fades with distance, and grows in a hard turn", () => {
  const out = { x: 0, z: 0 };
  const w = washFrom(flying(130), 0, -1, stillAir());
  const near = gustAt(w, 10, 10, 0, out);
  assert.ok(near > 6 && near < 40, `${near} m/s`);
  assert.ok(out.x > 0 && out.z < 0, "away from the path and along with the jet");
  assert.ok(gustAt(w, 30, 10, 0, out) < near * 0.5);
  assert.equal(gustAt(w, 200, 10, 0, out), 0);
  assert.ok(gustAt(washFrom(flying(130, { g: 5 }), 0, -1, stillAir()), 10, 10, 0, out) > near * 1.5);
  assert.equal(gustAt(washFrom(flying(130, { phase: "crashed" as const }), 0, -1, stillAir()), 1, 20, 0, out), 0);
});

test("a tree leans away from a gust, swings back past the middle, and settles, at any frame rate", () => {
  const leans = [30, 60, 120].map((fps) => {
    const s = new Float32Array(4);
    let most = 0;
    let least = 0;
    for (let t = 0; t < 12; t += 1 / fps) {
      swing(s, 0, t < 0.35 ? 25 : 0, 0, 0.9, 0.3, 0.12, 0.6, 1 / fps);
      most = Math.max(most, s[0]);
      least = Math.min(least, s[0]);
    }
    assert.ok(least < -0.02, "swings back");
    assert.ok(Math.abs(s[0]) < 0.005, "comes to rest");
    return most;
  });
  assert.ok(leans[0] > 0.08);
  assert.ok(Math.abs(leans[0] - leans[2]) < 0.03, leans.join());
});

test("a thrown block bounces, loses energy, and lies still on the ground", () => {
  const b: Body = { half: new Vector3(2, 0.15, 1), mass: 300, position: new Vector3(0, 12, 0), velocity: new Vector3(25, 6, 4), turn: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.7), spin: new Vector3(3, 1, -4) };
  let highest = 0;
  for (let t = 0; t < 15; t += 1 / 60) {
    tumble(b, 1 / 60, () => 5, () => false);
    highest = Math.max(highest, b.position.y);
    assert.ok(b.position.y > 4.6 && Number.isFinite(b.position.x));
  }
  assert.ok(highest < 14.2, `${highest}`);
  assert.ok(b.velocity.length() < 0.4, `speed ${b.velocity.length()}`);
  assert.ok(b.position.y < 5.5, `height ${b.position.y}`);
  const up = new Vector3(0, 1, 0).applyQuaternion(b.turn);
  assert.ok(Math.abs(up.y) > 0.97, "lies flat");
});

test("a block that falls in the sea sinks slowly", () => {
  const b: Body = { half: new Vector3(1, 1, 1), mass: 300, position: new Vector3(0, 3, 0), velocity: new Vector3(20, 0, 0), turn: new Quaternion(), spin: new Vector3() };
  for (let t = 0; t < 4; t += 1 / 60) tumble(b, 1 / 60, () => 0, () => true);
  assert.ok(b.position.y < -1 && b.velocity.length() < 5);
});
