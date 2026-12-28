import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { slowest, stepAdvanced } from "./advanced.ts";
import { WHEEL_HEIGHT, createFlight, type FlightState, type Surface, type World } from "./flight.ts";
import { NO_INPUT, type FlightInput } from "./input.ts";

const land = (kind: Surface, ground: World["ground"] = () => 0): World => ({ ground, surface: () => kind, roof: () => -Infinity });
const run = (s: FlightState, input: Partial<FlightInput>, seconds: number, world = land("rough")) => {
  for (let i = 0; i < seconds * 60; i++) stepAdvanced(s, { ...NO_INPUT, gearDown: false, ...input }, 1 / 60, world);
};
/** Flies an approach the way a pilot would: power for the speed, stick for the sink, less of it close to the ground. */
const approach = (s: FlightState, world: World, change: Partial<FlightInput> = {}, sinkTo = 1.2) => {
  for (let i = 0; i < 60 * 90 && s.phase === "air"; i++) {
    const high = s.position.y - WHEEL_HEIGHT - world.ground(s.position.x, s.position.z);
    const sink = Math.max(sinkTo, Math.min(5, high * 0.12));
    const pitch = Math.max(-0.5, Math.min(0.6, (-sink - s.climb) * 0.12));
    const lever = Math.max(0, Math.min(1, 0.35 + (72 - s.speed) * 0.08));
    stepAdvanced(s, { ...NO_INPUT, gearDown: true, flaps: 1, pitch, lever, ...change }, 1 / 60, world);
  }
};

test("hands off, it holds its height, and full power levels out at a sensible top speed", () => {
  const s = createFlight(new Vector3(0, 1000, 0), 0, 160);
  run(s, { lever: 0.45 }, 15);
  assert.ok(Math.abs(s.position.y - 1000) < 60, `drifted to ${s.position.y} m`);
  run(s, { lever: 1 }, 60);
  assert.ok(s.speed > 260 && s.speed < 330, `${s.speed} m/s at full power`);
  run(s, { lever: 1.2 }, 40);
  assert.ok(s.speed > 345, `only ${s.speed} m/s with the burner lit`);
});

test("flaps let it fly slower, and below that it sinks however hard you pull", () => {
  assert.ok(slowest(1) < slowest(0) - 5 && slowest(0) > 50 && slowest(0) < 65, `${slowest(0)} and ${slowest(1)} m/s`);
  const s = createFlight(new Vector3(0, 2000, 0), 0, 62);
  run(s, { pitch: 1, lever: 0 }, 6);
  assert.ok(s.climb < -5, `climbing at ${s.climb} m/s`);
  assert.ok(Number.isFinite(s.attitude.x + s.speed));
});

test("it loops and rolls without locking up", () => {
  const s = createFlight(new Vector3(0, 3000, 0), 0, 260);
  let inverted = false;
  for (let i = 0; i < 60 * 14; i++) {
    stepAdvanced(s, { ...NO_INPUT, gearDown: false, pitch: 1, lever: 1.2 }, 1 / 60, land("water"));
    if (new Vector3(0, 1, 0).applyQuaternion(s.attitude).y < -0.9) inverted = true;
    assert.ok(Number.isFinite(s.position.x + s.position.y + s.speed));
  }
  assert.ok(inverted);
  assert.ok(s.g > 2 && s.g < 9, `${s.g} g`);
});

test("a careful pilot can land in a flat field, stop, and take off again", () => {
  const field = land("rough");
  const s = createFlight(new Vector3(0, 150, 0), 0, 95);
  approach(s, field);
  assert.equal(s.phase, "ground", s.why);
  const from = s.position.clone();
  run(s, { brake: true, gearDown: true, flaps: 1 }, 20, field);
  assert.ok(s.speed < 0.5, `still rolling at ${s.speed} m/s`);
  assert.ok(from.distanceTo(s.position) < 900, `rolled ${from.distanceTo(s.position)} m`);
  run(s, { lever: 1.2, gearDown: true, flaps: 0.5 }, 7, field);
  run(s, { lever: 1.2, gearDown: true, flaps: 0.5, pitch: 0.6 }, 5, field);
  assert.equal(s.phase, "air", `${s.speed} m/s ${s.why}`);
  assert.ok(s.position.y > 15);
});

test("the wrong landings crash, and say what was wrong", () => {
  const tries: [string, RegExp, World, Partial<FlightInput>, number][] = [
    ["wheels up", /wheels were up/, land("paved"), { gearDown: false }, 1.2],
    ["hard", /too hard/, land("rough"), {}, 5.5],
    ["in the sea", /water/, land("water"), {}, 1.2],
    ["on a hillside", /steep/, land("rough", (x) => x * 0.3), {}, 1.2],
  ];
  for (const [name, why, world, change, sink] of tries) {
    const s = createFlight(new Vector3(0, 120, 0), 0, 90);
    approach(s, name === "hard" ? { ...world, ground: () => 0 } : world, change, sink);
    assert.equal(s.phase, "crashed", name);
    assert.match(s.why, why, name);
  }
});

test("the gear stays up when too fast, and rolling off a cliff means flying", () => {
  const fast = createFlight(new Vector3(0, 900, 0), 0, 220);
  run(fast, { gearDown: true, lever: 1 }, 5);
  assert.ok(fast.gear < 0.1, `gear ${fast.gear} at ${fast.speed} m/s`);
  const s = createFlight(new Vector3(0, 80 + WHEEL_HEIGHT, 0), 0, 0);
  const cliff = land("paved", (_x, z) => (z > -60 ? 80 : 0));
  run(s, { lever: 1.2, gearDown: true }, 5, cliff);
  assert.equal(s.phase, "air");
});
