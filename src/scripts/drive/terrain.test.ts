import { test } from "node:test";
import assert from "node:assert/strict";
import { MeshoptSimplifier } from "meshoptimizer/simplifier";
import { Color, DataTexture, Mesh, RepeatWrapping } from "three";
import { FALLBACK_DRIVE_PALETTE, toThreeColors } from "./palette.ts";
import {
  createAircraftPbrMaps,
  createOceanNormalMap,
  createTerrainPbrMaps,
  disposePbrTextureSet,
} from "./pbr-textures.ts";
import {
  TERRAIN_CHUNK_DIVISIONS,
  TERRAIN_GRID_RES,
  TERRAIN_WORLD_SIZE,
  WATER_LEVEL,
  buildTerrainHeightfield,
  buildTerrainMeshBundle,
  sampleTerrainBiome,
  sampleTerrainHeight,
} from "./terrain.ts";

test("sampleTerrainHeight is deterministic, finite, and spans seabed to mountain peaks", () => {
  const half = TERRAIN_WORLD_SIZE * 0.5;
  let minH = Infinity;
  let maxH = -Infinity;

  for (let z = -half; z <= half; z += 35) {
    for (let x = -half; x <= half; x += 35) {
      const h1 = sampleTerrainHeight(x, z);
      const h2 = sampleTerrainHeight(x, z);
      assert.ok(Number.isFinite(h1), `non-finite height at (${x}, ${z})`);
      assert.equal(h1, h2, "terrain sampling must be strictly deterministic");
      if (h1 < minH) minH = h1;
      if (h1 > maxH) maxH = h1;
    }
  }

  assert.ok(minH < -5, `expected deep seabed < -5, got ${minH}`);
  assert.ok(maxH > 50, `expected tall mountain peaks > 50, got ${maxH}`);
  assert.ok(maxH <= 135, `expected peaks capped <= 135, got ${maxH}`);

  // Spawn sea-channel & central bay remain open navigable water below WATER_LEVEL
  const spawnChannel = sampleTerrainHeight(0, 260);
  const innerChannel = sampleTerrainHeight(0, 142);
  assert.ok(spawnChannel < WATER_LEVEL - 2, `spawn channel (${spawnChannel}) must sit underwater`);
  assert.ok(innerChannel < WATER_LEVEL - 1, `inner channel (${innerChannel}) must sit underwater`);
});

test("sampleTerrainBiome transitions smoothly across Konkan elevation and slope bands", () => {
  const deep = sampleTerrainBiome(0, 0, -10, 0.05, new Color());
  const cliff = sampleTerrainBiome(220, 40, 24, 0.85, new Color());
  const scrub = sampleTerrainBiome(220, 40, 24, 0.05, new Color());
  const peak = sampleTerrainBiome(-480, -480, 118, 0.6, new Color());

  assert.ok(deep.b > deep.r, "deep seabed should lean cool oceanic slate-blue");
  assert.ok(cliff.r > cliff.b, "steep cliff strata should lean warm Ratnagiri laterite");
  assert.ok(scrub.g > scrub.r, "gentle coastal ridge should favor monsoon olive-moss");
  assert.ok(peak.r > 0.25 && peak.g > 0.25 && peak.b > 0.25, "high peak should lighten to basalt-mist");
});

test("buildTerrainHeightfield returns row-major N*N finite Float32Array", () => {
  const samples = 65;
  const hf = buildTerrainHeightfield(samples, TERRAIN_WORLD_SIZE);
  assert.ok(hf instanceof Float32Array);
  assert.equal(hf.length, samples * samples);

  for (let i = 0; i < hf.length; i++) {
    assert.ok(Number.isFinite(hf[i]), `heightfield[${i}] must be finite`);
  }

  // Row-major corner checks: (z=-half, x=+half) sits at index samples - 1
  const half = TERRAIN_WORLD_SIZE * 0.5;
  assert.ok(Math.abs(hf[0] - sampleTerrainHeight(-half, -half)) < 1e-4);
  assert.ok(Math.abs(hf[samples - 1] - sampleTerrainHeight(half, -half)) < 1e-4);
  assert.ok(Math.abs(hf[(samples - 1) * samples] - sampleTerrainHeight(-half, half)) < 1e-4);
});

test("procedural PBR texture generators produce valid tileable DataTextures and dispose cleanly", () => {
  const terrainMaps = createTerrainPbrMaps(8);
  const oceanNormal = createOceanNormalMap(8);
  const aircraftMaps = createAircraftPbrMaps(8);

  const all: DataTexture[] = [
    terrainMaps.rockNormalMap,
    terrainMaps.rockRoughnessMap,
    terrainMaps.detailAlbedoMap,
    oceanNormal,
    aircraftMaps.map,
    aircraftMaps.normalMap,
    aircraftMaps.roughnessMap,
    aircraftMaps.metalnessMap,
    aircraftMaps.aoMap,
  ];

  for (const tex of all) {
    assert.ok(tex instanceof DataTexture);
    assert.equal(tex.wrapS, RepeatWrapping);
    assert.equal(tex.wrapT, RepeatWrapping);
    assert.equal(tex.generateMipmaps, true);
    assert.equal(tex.image.width, 256);
    assert.equal(tex.image.height, 256);
  }

  disposePbrTextureSet(terrainMaps);
  disposePbrTextureSet(aircraftMaps);
  oceanNormal.dispose();
});

test("MeshoptSimplifier.ready resolves and buildTerrainMeshBundle simplifies LODs preserving bounds", async () => {
  await MeshoptSimplifier.ready;
  assert.equal(MeshoptSimplifier.supported, true);

  const colors = toThreeColors(FALLBACK_DRIVE_PALETTE);
  const bundle = await buildTerrainMeshBundle(colors, 4);

  assert.equal(bundle.chunks.length, TERRAIN_CHUNK_DIVISIONS * TERRAIN_CHUNK_DIVISIONS);
  assert.equal(bundle.stats.highTriangles, TERRAIN_GRID_RES * TERRAIN_GRID_RES * 2);
  assert.ok(
    bundle.stats.collisionTriangles < bundle.stats.highTriangles * 0.5,
    `expected collision triangles (${bundle.stats.collisionTriangles}) < 50% of ${bundle.stats.highTriangles}`,
  );

  // Verify MeshoptSimplifier preserved world X/Z bounds
  const hiBox = bundle.highDetailGeometry.boundingBox;
  const loBox = bundle.collisionGeometry.boundingBox;
  assert.ok(hiBox && loBox);
  assert.ok(Math.abs(hiBox.min.x - loBox.min.x) < 1e-3);
  assert.ok(Math.abs(hiBox.max.x - loBox.max.x) < 1e-3);
  assert.ok(Math.abs(hiBox.min.z - loBox.min.z) < 1e-3);
  assert.ok(Math.abs(hiBox.max.z - loBox.max.z) < 1e-3);

  // Verify each chunk LOD has 3 levels with strictly decreasing triangle counts
  for (const lod of bundle.chunks) {
    assert.equal(lod.levels.length, 3);
    const t0 = (lod.levels[0].object as Mesh).geometry.getIndex()?.count ?? 0;
    const t1 = (lod.levels[1].object as Mesh).geometry.getIndex()?.count ?? 0;
    const t2 = (lod.levels[2].object as Mesh).geometry.getIndex()?.count ?? 0;
    assert.ok(t0 > t1 && t1 > t2, `expected decreasing LOD indices: ${t0} > ${t1} > ${t2}`);
  }

  bundle.dispose();
});
