import test from "node:test";
import assert from "node:assert/strict";
import { buildBioluminescentMotes, buildSignalManifold, buildTelemetryRings } from "./hero-math.ts";
import {
  ABOUT_MANIFOLD_OPTIONS,
  ABOUT_MOTE_COUNT,
  ABOUT_MOTE_SEED,
  ABOUT_RING_SPECS,
} from "./about-math.ts";

test("about harmonic core produces finite positions, welded seams, and bounded telemetry", () => {
  const geo = buildSignalManifold(ABOUT_MANIFOLD_OPTIONS);
  assert.ok(geo.vertexCount > 0);
  assert.ok(geo.bounds.radius > 0.5 && geo.bounds.radius < 2.0);

  for (let i = 0; i < geo.position.length; i++) {
    assert.ok(Number.isFinite(geo.position[i]), "about manifold position must be finite");
  }

  const vCols = ABOUT_MANIFOLD_OPTIONS.vSegments + 1;
  for (let j = 0; j <= ABOUT_MANIFOLD_OPTIONS.vSegments; j++) {
    const start = j * 3;
    const end = (ABOUT_MANIFOLD_OPTIONS.uSegments * vCols + j) * 3;
    for (let k = 0; k < 3; k++) {
      assert.ok(Math.abs(geo.position[start + k] - geo.position[end + k]) < 1e-6);
      assert.ok(Math.abs(geo.normal[start + k] - geo.normal[end + k]) < 1e-5);
    }
  }

  const rings = buildTelemetryRings(ABOUT_RING_SPECS);
  assert.equal(rings.length, ABOUT_RING_SPECS.length);

  const motes = buildBioluminescentMotes(ABOUT_MOTE_COUNT, ABOUT_MOTE_SEED);
  assert.equal(motes.count, ABOUT_MOTE_COUNT);
});
