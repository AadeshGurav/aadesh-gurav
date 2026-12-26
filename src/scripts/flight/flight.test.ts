import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { WHEEL_HEIGHT, createFlight, stepFlight, type FlightState } from "./flight.ts";
import { NO_INPUT, STALL_SPEED, type FlightInput } from "./input.ts";
import { groundHeight, unpackHeights } from "./map-data.ts";

const flat = () => 0;
const strip = (x: number, z: number) => Math.abs(x) < 25 && Math.abs(z) < 1200;
const run = (s: FlightState, input: Partial<FlightInput>, seconds: number, assist = true) => {
  for (let i = 0; i < seconds * 60; i++) stepFlight(s, { ...NO_INPUT, ...input }, 1 / 60, assist, flat, strip);
};
const nose = (s: FlightState) => new Vector3(0, 0, -1).applyQuaternion(s.attitude);
const wing = (s: FlightState) => new Vector3(1, 0, 0).applyQuaternion(s.attitude);

test("takes off from the runway inside its length", () => {
  const s = createFlight(new Vector3(0, WHEEL_HEIGHT, 900), 0, 0);
  run(s, { boost: true }, 5);
  run(s, { boost: true, pitch: 1 }, 5);
  assert.equal(s.phase, "air");
  assert.ok(s.position.y > 20, `height ${s.position.y}`);
  assert.ok(s.position.z > -900, `used ${900 - s.position.z} m`);
});

test("easy steering turns right, then levels itself", () => {
  const s = createFlight(new Vector3(0, 800, 0), 0, 180);
  run(s, { roll: 1 }, 4);
  assert.ok(nose(s).x > 0.5, "turned towards the east");
  assert.ok(wing(s).y < -0.5, "right wing low");
  run(s, {}, 4);
  assert.ok(Math.abs(wing(s).y) < 0.03 && Math.abs(nose(s).y) < 0.05, "level again");
  assert.ok(s.position.y > 650);
});

test("expert steering can loop without locking up", () => {
  const s = createFlight(new Vector3(0, 3000, 0), 0, 240);
  let inverted = false;
  for (let i = 0; i < 60 * 14; i++) {
    stepFlight(s, { ...NO_INPUT, pitch: 1, boost: true }, 1 / 60, false, flat, strip);
    if (new Vector3(0, 1, 0).applyQuaternion(s.attitude).y < -0.9) inverted = true;
    assert.ok(Number.isFinite(s.position.x + s.position.y + s.speed));
  }
  assert.ok(inverted);
});

test("a gentle touch on the strip lands, anywhere else crashes", () => {
  const land = createFlight(new Vector3(0, 12, 1100), 0, 78);
  land.gear = 1;
  land.throttle = 0.3;
  run(land, { pitch: -0.06 }, 6);
  assert.equal(land.phase, "ground");
  const sea = createFlight(new Vector3(5000, 200, 0), 0, 200);
  run(sea, { pitch: -1 }, 3);
  assert.equal(sea.phase, "crashed");
});

test("a sandy beach can be landed on and left again, and a bad landing says why", () => {
  const s = createFlight(new Vector3(0, 90, 1100), 0, 100);
  // Stick held well down all the way, as a player would: easy steering rounds out by itself.
  run(s, { pitch: -0.35, throttleDown: true }, 14);
  assert.equal(s.phase, "ground", s.why);
  run(s, { throttleDown: true }, 12);
  assert.ok(s.speed < 1, `still rolling at ${s.speed} m/s`);
  run(s, { boost: true }, 6);
  run(s, { boost: true, pitch: 1 }, 3);
  assert.equal(s.phase, "air", "takes off again");

  const rough = createFlight(new Vector3(4000, 12, 0), 0, 78);
  run(rough, { pitch: -0.15, throttleDown: true }, 5);
  assert.equal(rough.phase, "crashed");
  assert.match(rough.why, /sandy beach/);
});

test("warns before hitting the ground, not in level flight", () => {
  const s = createFlight(new Vector3(0, 500, 0), 0, 200);
  run(s, {}, 1);
  assert.equal(s.pullUp, false);
  let warned = false;
  for (let i = 0; i < 600 && s.phase === "air"; i++) {
    stepFlight(s, { ...NO_INPUT, pitch: -1 }, 1 / 60, true, flat, strip);
    warned ||= s.pullUp;
  }
  assert.ok(warned);
});

test("packed heights come back exactly, and the two maps blend at the edge", () => {
  const px = 4;
  const q = Array.from({ length: 16 }, (_, i) => (i * 37) % 23);
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 16; i++) {
    const x = i % px;
    const z = (i / px) | 0;
    const d = q[i] - (x ? q[i - 1] : 0) - (z ? q[i - px] : 0) + (x && z ? q[i - px - 1] : 0);
    const stored = d >= 0 ? d * 2 : -d * 2 - 1;
    bytes[i] = stored & 255;
    bytes[16 + i] = stored >> 8;
  }
  assert.deepEqual([...unpackHeights(bytes, px, 1)], q);
  assert.throws(() => unpackHeights(new Uint8Array(3), px, 1));

  const map = { near: { px: 2, size: 4000, data: new Float32Array(4).fill(10) }, far: { px: 2, size: 9000, data: new Float32Array(4).fill(20) } };
  assert.equal(groundHeight(map, 0, 0), 10);
  assert.equal(groundHeight(map, 3000, 0), 20);
  const mid = groundHeight(map, 1620, 0);
  assert.ok(mid > 14 && mid < 16);
});

test("boost shoves, brakes bite, and easy steering never slows into a stall", () => {
  const s = createFlight(new Vector3(0, 900, 0), 0, 150);
  run(s, { boost: true }, 3);
  assert.ok(s.speed > 270, `only ${s.speed} m/s after 3 s of boost`);
  run(s, { throttleDown: true }, 3);
  assert.ok(s.speed < 170, `still ${s.speed} m/s after 3 s of braking`);
  run(s, { throttleDown: true }, 20);
  assert.ok(s.speed > STALL_SPEED && s.position.y > 700, `${s.speed} m/s at ${s.position.y} m`);
});

test("flying into a building crashes, flying over it does not", () => {
  const roof = (x: number, z: number) => (Math.abs(x) < 10 && Math.abs(z + 300) < 10 ? 20 : -Infinity);
  for (const [height, end] of [[12, "crashed"], [40, "air"]] as const) {
    const s = createFlight(new Vector3(0, height, 0), 0, 200);
    for (let i = 0; i < 120; i++) stepFlight(s, NO_INPUT, 1 / 60, true, flat, strip, roof);
    assert.equal(s.phase, end, `at ${height} m`);
  }
});
