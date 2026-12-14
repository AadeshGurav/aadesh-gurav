import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MANIFOLD_OPTIONS,
  MAX_PARALLAX_RAD,
  buildBioluminescentMotes,
  buildSignalManifold,
  buildTelemetryRings,
  computeParallaxTilt,
  sampleManifoldSpine,
} from "./hero-math.ts";

test("manifold geometry produces finite positions, unit normals, valid UVs and indices", () => {
  const data = buildSignalManifold();
  const { uSegments, vSegments } = DEFAULT_MANIFOLD_OPTIONS;
  const expectedVertices = (uSegments + 1) * (vSegments + 1);

  assert.equal(data.vertexCount, expectedVertices);
  assert.equal(data.position.length, expectedVertices * 3);
  assert.equal(data.normal.length, expectedVertices * 3);
  assert.equal(data.uv.length, expectedVertices * 2);
  assert.equal(data.ridge.length, expectedVertices);
  assert.equal(data.index.length, uSegments * vSegments * 6);

  assert.ok(data.position.every(Number.isFinite), "non-finite vertex position");
  assert.ok(data.normal.every(Number.isFinite), "non-finite vertex normal");
  assert.ok(data.uv.every((v) => Number.isFinite(v) && v >= 0 && v <= 1), "UV out of [0, 1]");
  assert.ok(data.ridge.every((v) => Number.isFinite(v) && v >= 0 && v <= 1), "ridge out of [0, 1]");

  for (let i = 0; i < data.index.length; i++) {
    const idx = data.index[i];
    assert.ok(idx >= 0 && idx < data.vertexCount, `index ${idx} out of bounds`);
  }

  for (let v = 0; v < data.vertexCount; v++) {
    const nx = data.normal[v * 3];
    const ny = data.normal[v * 3 + 1];
    const nz = data.normal[v * 3 + 2];
    const len = Math.hypot(nx, ny, nz);
    assert.ok(Math.abs(len - 1) < 1e-4, `vertex ${v} normal not unit length (${len})`);
  }
});

test("manifold normals point outward relative to spine center and stay within bounds", () => {
  const data = buildSignalManifold();
  const { uSegments, vSegments } = DEFAULT_MANIFOLD_OPTIONS;
  const vCols = vSegments + 1;

  assert.ok(data.bounds.radius > 0.8 && data.bounds.radius < 2.0, `unexpected radius ${data.bounds.radius}`);
  for (let k = 0; k < 3; k++) {
    assert.ok(data.bounds.min[k] < 0 && data.bounds.max[k] > 0, `axis ${k} not centered`);
    assert.ok(Math.abs(data.bounds.min[k]) < 2.0 && Math.abs(data.bounds.max[k]) < 2.0);
  }

  for (let i = 0; i < uSegments; i++) {
    const center = sampleManifoldSpine(i / uSegments);
    for (let j = 0; j < vSegments; j++) {
      const idx = i * vCols + j;
      const dx = data.position[idx * 3] - center[0];
      const dy = data.position[idx * 3 + 1] - center[1];
      const dz = data.position[idx * 3 + 2] - center[2];
      const dot = dx * data.normal[idx * 3] + dy * data.normal[idx * 3 + 1] + dz * data.normal[idx * 3 + 2];
      assert.ok(dot > 0, `inward-pointing normal at (${i}, ${j}): dot=${dot}`);
    }
  }
});

test("manifold closed-loop u and v seams match identically in position and normal", () => {
  const data = buildSignalManifold();
  const { uSegments, vSegments } = DEFAULT_MANIFOLD_OPTIONS;
  const vCols = vSegments + 1;

  for (let j = 0; j <= vSegments; j++) {
    const start = j;
    const end = uSegments * vCols + j;
    for (let k = 0; k < 3; k++) {
      assert.ok(Math.abs(data.position[start * 3 + k] - data.position[end * 3 + k]) < 1e-5);
      assert.ok(Math.abs(data.normal[start * 3 + k] - data.normal[end * 3 + k]) < 1e-5);
    }
  }

  for (let i = 0; i <= uSegments; i++) {
    const start = i * vCols;
    const end = i * vCols + vSegments;
    for (let k = 0; k < 3; k++) {
      assert.ok(Math.abs(data.position[start * 3 + k] - data.position[end * 3 + k]) < 1e-5);
      assert.ok(Math.abs(data.normal[start * 3 + k] - data.normal[end * 3 + k]) < 1e-5);
    }
  }
});

test("telemetry rings produce finite, bounded loop and segment geometry", () => {
  const rings = buildTelemetryRings();
  assert.equal(rings.length, 3);

  for (const ring of rings) {
    assert.ok(ring.position.every(Number.isFinite));
    assert.ok(ring.progress.every((p) => Number.isFinite(p) && p >= 0 && p <= 1));
    assert.ok(ring.position.every((v) => Math.abs(v) <= ring.radius + 1e-4));

    const vertexCount = ring.position.length / 3;
    if (ring.kind === "loop") {
      const last = (vertexCount - 1) * 3;
      for (let k = 0; k < 3; k++) {
        assert.ok(Math.abs(ring.position[k] - ring.position[last + k]) < 1e-5, "loop not closed");
      }
    } else {
      assert.equal(vertexCount % 2, 0, "segments geometry must have even vertex count");
    }
  }
});

test("bioluminescent motes are deterministic and bounded", () => {
  const a = buildBioluminescentMotes(96, 42);
  const b = buildBioluminescentMotes(96, 42);

  assert.deepEqual(a, b);
  assert.equal(a.position.length, 96 * 3);
  assert.ok(a.position.every((v) => Number.isFinite(v) && Math.abs(v) < 2.6));
  assert.ok(a.seed.every((v) => v >= 0 && v < 1));
  assert.ok(a.scale.every((v) => v > 0 && v <= 1.5));
  assert.ok(a.tone.every((v) => v >= 0 && v < 1));
});

test("computeParallaxTilt clamps smoothly to +/-0.12 rad", () => {
  assert.deepEqual(computeParallaxTilt(0, 0), [0, 0]);
  assert.deepEqual(computeParallaxTilt(NaN, Infinity), [0, 0]);

  const [rxMax, ryMax] = computeParallaxTilt(5, -5);
  assert.equal(rxMax, MAX_PARALLAX_RAD);
  assert.equal(ryMax, MAX_PARALLAX_RAD);

  const [rxMin, ryMin] = computeParallaxTilt(-5, 5);
  assert.equal(rxMin, -MAX_PARALLAX_RAD);
  assert.equal(ryMin, -MAX_PARALLAX_RAD);
});
