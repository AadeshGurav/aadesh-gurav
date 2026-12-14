import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MAX_PITCH,
  DEFAULT_SENSITIVITY,
  PERIMETER_RING_RATIO,
  clampPitch,
  computeAxisDragRotation,
  createAxisDragController,
  isPerimeterRollZone,
  lockOriginPosition,
  normalizePointerToCircle,
  shortestAngleDelta,
  wrapAngle,
  type AxisRotatable,
} from "./axis-drag.ts";

function makeTarget(): AxisRotatable {
  const pos = { x: 4, y: -2, z: 9 };
  return {
    rotation: { x: 0, y: 0, z: 0 },
    position: {
      set(x: number, y: number, z: number) {
        pos.x = x;
        pos.y = y;
        pos.z = z;
        return this;
      },
      get x() { return pos.x; },
      get y() { return pos.y; },
      get z() { return pos.z; },
    } as AxisRotatable["position"] & { x: number; y: number; z: number },
  };
}

test("wrapAngle and shortestAngleDelta handle boundaries and non-finite inputs", () => {
  assert.equal(wrapAngle(0), 0);
  assert.equal(wrapAngle(NaN), 0);
  assert.equal(wrapAngle(Infinity), 0);
  assert.ok(Math.abs(wrapAngle(Math.PI * 2)) < 1e-9);
  assert.ok(Math.abs(wrapAngle(Math.PI * 3) - Math.PI) < 1e-9);
  assert.ok(Math.abs(wrapAngle(-Math.PI * 1.5) - Math.PI * 0.5) < 1e-9);

  const seamDelta = shortestAngleDelta(Math.PI - 0.1, -Math.PI + 0.1);
  assert.ok(Math.abs(seamDelta - 0.2) < 1e-9);
  assert.equal(shortestAngleDelta(NaN, 1), 0);
});

test("clampPitch limits pitch symmetrically and guards invalid inputs", () => {
  assert.equal(clampPitch(0), 0);
  assert.equal(clampPitch(NaN), 0);
  assert.equal(clampPitch(10), DEFAULT_MAX_PITCH);
  assert.equal(clampPitch(-10), -DEFAULT_MAX_PITCH);
  assert.equal(clampPitch(0.5, 1.2), 0.5);
});

test("isPerimeterRollZone detects outer ring beyond 0.72 radius", () => {
  assert.equal(isPerimeterRollZone(0, 0), false);
  assert.equal(isPerimeterRollZone(0.5, 0.5), false); // hypot ~0.7071 <= 0.72
  assert.equal(isPerimeterRollZone(0.73, 0), true);
  assert.equal(isPerimeterRollZone(0.6, 0.6), true); // hypot ~0.8485 > 0.72
  assert.equal(isPerimeterRollZone(NaN, 1), false);
  assert.equal(PERIMETER_RING_RATIO, 0.72);
});

test("normalizePointerToCircle centers and scales by half min dimension", () => {
  const rect = { left: 100, top: 50, width: 400, height: 200 }; // halfMin = 100, center = (300, 150)
  const center = normalizePointerToCircle(300, 150, rect);
  assert.equal(center.nx, 0);
  assert.equal(center.ny, 0);
  assert.equal(center.radius, 0);

  const rim = normalizePointerToCircle(380, 150, rect);
  assert.equal(rim.nx, 0.8);
  assert.equal(rim.ny, 0);
  assert.equal(rim.radius, 0.8);
  assert.equal(isPerimeterRollZone(rim.nx, rim.ny), true);
});

test("computeAxisDragRotation routes free, x, y, z, shift, and perimeter inputs cleanly", () => {
  const s = 0.01;
  assert.deepEqual(computeAxisDragRotation({ mode: "free", dx: 20, dy: -10, sensitivity: s }), [-0.1, 0.2, 0]);
  assert.deepEqual(computeAxisDragRotation({ mode: "x", dx: 50, dy: 15, sensitivity: s }), [0.15, 0, 0]);
  assert.deepEqual(computeAxisDragRotation({ mode: "y", dx: 25, dy: 40, sensitivity: s }), [0, 0.25, 0]);
  assert.deepEqual(computeAxisDragRotation({ mode: "z", dx: 30, dy: 40, sensitivity: s }), [0, 0, -0.3]);
  assert.deepEqual(computeAxisDragRotation({ mode: "z", dx: 30, dy: 40, angleDelta: 0.25, sensitivity: s }), [0, 0, -0.25]);
  assert.deepEqual(computeAxisDragRotation({ mode: "free", dx: 10, dy: 20, shiftKey: true, sensitivity: s }), [0, 0, -0.1]);
  assert.deepEqual(computeAxisDragRotation({ mode: "free", dx: 10, dy: 20, inPerimeter: true, angleDelta: -0.4, sensitivity: s }), [0, 0, 0.4]);
  assert.deepEqual(computeAxisDragRotation({ mode: "free", dx: NaN, dy: Infinity }), [0, 0, 0]);
  assert.equal(DEFAULT_SENSITIVITY > 0, true);
});

test("controller applies 3-axis damping, reset, and strictly locks position to (0, 0, 0)", () => {
  const target = makeTarget() as AxisRotatable & { position: { x: number; y: number; z: number } };
  const controller = createAxisDragController({ maxPitch: 1.4 });

  controller.beginDrag();
  controller.applyDelta([0.4, 0.8, -0.3], 0.016);
  controller.endDrag();

  for (let i = 0; i < 30; i++) controller.step(0.016);
  controller.applyTo(target, [0.1, -0.2, 0.05]);

  assert.equal(target.position.x, 0);
  assert.equal(target.position.y, 0);
  assert.equal(target.position.z, 0);
  assert.ok(target.rotation.x > 0.1);
  assert.ok(target.rotation.y > -0.2);
  assert.ok(target.rotation.z < 0.05);

  controller.reset();
  for (let i = 0; i < 60; i++) controller.step(0.016);
  controller.applyTo(target, [0.1, -0.2, 0.05]);
  assert.ok(Math.abs(target.rotation.x - 0.1) < 0.01);
  assert.ok(Math.abs(target.rotation.y - -0.2) < 0.01);
  assert.ok(Math.abs(target.rotation.z - 0.05) < 0.01);
  assert.equal(target.position.x, 0);
  assert.equal(target.position.y, 0);
  assert.equal(target.position.z, 0);
});

test("controller respects reducedMotion with immediate snapping and zero coasting", () => {
  const target = makeTarget() as AxisRotatable & { position: { x: number; y: number; z: number } };
  const controller = createAxisDragController({ reducedMotion: true });

  controller.beginDrag();
  controller.applyDelta([0.2, 0.5, -0.1], 0.016);
  controller.endDrag();

  assert.deepEqual(controller.getVelocity(), [0, 0, 0]);
  assert.equal(controller.step(0.016), false);
  assert.equal(controller.isSettled(), true);

  controller.applyTo(target);
  assert.deepEqual([target.rotation.x, target.rotation.y, target.rotation.z], [0.2, 0.5, -0.1]);

  lockOriginPosition(target);
  assert.equal(target.position.x, 0);
  assert.equal(target.position.y, 0);
  assert.equal(target.position.z, 0);
});
