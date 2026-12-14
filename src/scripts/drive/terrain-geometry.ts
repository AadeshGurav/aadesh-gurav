/**
 * BufferGeometry builder and MeshoptSimplifier LOD reducer for Konkan terrain grids.
 */

import { MeshoptSimplifier } from "meshoptimizer/simplifier";
import { BufferAttribute, BufferGeometry, Color, Vector3 } from "three";
import { lerp } from "./terrain-noise.ts";

export interface GridSampleCallbacks {
  sampleHeight: (x: number, z: number) => number;
  sampleNormal: (x: number, z: number, target?: Vector3) => Vector3;
  sampleBiome: (
    x: number,
    z: number,
    height: number,
    slope: number,
    target?: Color,
  ) => Color;
}

export function buildTerrainGridGeometry(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  segsX: number,
  segsZ: number,
  originX: number,
  originZ: number,
  seaTint: Color,
  samplers: GridSampleCallbacks,
): BufferGeometry {
  const cols = segsX + 1;
  const rows = segsZ + 1;
  const vertCount = cols * rows;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const nTmp = new Vector3();
  const cTmp = new Color();

  for (let rz = 0; rz < rows; rz++) {
    const wz = lerp(minZ, maxZ, rz / segsZ);
    for (let cx = 0; cx < cols; cx++) {
      const wx = lerp(minX, maxX, cx / segsX);
      const vi = rz * cols + cx;
      const wy = samplers.sampleHeight(wx, wz);

      positions[vi * 3] = wx - originX;
      positions[vi * 3 + 1] = wy;
      positions[vi * 3 + 2] = wz - originZ;

      samplers.sampleNormal(wx, wz, nTmp);
      normals[vi * 3] = nTmp.x;
      normals[vi * 3 + 1] = nTmp.y;
      normals[vi * 3 + 2] = nTmp.z;

      uvs[vi * 2] = wx / 44;
      uvs[vi * 2 + 1] = wz / 44;

      const slope = Math.hypot(nTmp.x, nTmp.z) / Math.max(0.08, nTmp.y);
      samplers.sampleBiome(wx, wz, wy, slope, cTmp);
      if (wy < -2) cTmp.lerp(seaTint, 0.35);

      colors[vi * 3] = cTmp.r;
      colors[vi * 3 + 1] = cTmp.g;
      colors[vi * 3 + 2] = cTmp.b;
    }
  }

  const indices = new Uint32Array(segsX * segsZ * 6);
  let ptr = 0;
  for (let rz = 0; rz < segsZ; rz++) {
    for (let cx = 0; cx < segsX; cx++) {
      const a = rz * cols + cx;
      const b = a + 1;
      const c = (rz + 1) * cols + cx;
      const d = c + 1;
      indices[ptr++] = a;
      indices[ptr++] = c;
      indices[ptr++] = b;
      indices[ptr++] = b;
      indices[ptr++] = c;
      indices[ptr++] = d;
    }
  }

  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(positions, 3));
  geo.setAttribute("normal", new BufferAttribute(normals, 3));
  geo.setAttribute("uv", new BufferAttribute(uvs, 2));
  geo.setAttribute("color", new BufferAttribute(colors, 3));
  geo.setIndex(new BufferAttribute(indices, 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

export function simplifyTerrainGeometry(
  source: BufferGeometry,
  targetRatio: number,
  targetError: number,
): BufferGeometry {
  const indexAttr = source.getIndex();
  const posAttr = source.getAttribute("position");
  if (!indexAttr || !posAttr) return source.clone();

  const srcIndices =
    indexAttr.array instanceof Uint32Array
      ? indexAttr.array
      : new Uint32Array(indexAttr.array);
  const targetCount = Math.max(
    12,
    Math.floor((srcIndices.length * targetRatio) / 3) * 3,
  );
  const [simplified] = MeshoptSimplifier.simplify(
    srcIndices,
    posAttr.array as Float32Array,
    3,
    targetCount,
    targetError,
    ["LockBorder"],
  );

  const out = source.clone();
  out.setIndex(new BufferAttribute(simplified, 1));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}
