/**
 * Recast Navigation WASM coastal sea-channel navmesh & autonomous Konkan patrol vessels.
 * Builds a walkable sea plane at y=0 with island obstacle cutouts and runs
 * NavMeshQuery.computePath(...) to steer 4 sea-drones cleanly between islands.
 */

import { init as initRecast, NavMesh, NavMeshQuery } from "@recast-navigation/core";
import { threeToSoloNavMesh } from "@recast-navigation/three";
import { BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial } from "three";
import { sampleFallbackTerrainHeight, stepPatrolBoatsFallback } from "./surfaces.ts";
import { PATROL_ROUTES, WORLD_HALF, WORLD_SIZE } from "./track.ts";
import type { PatrolBoatState, TerrainSampler } from "./types.ts";

const GRID_DIVISIONS = 96;
const WATER_CLEARANCE_Y = 0.45;
const QUERY_HALF_EXTENTS = { x: 48, y: 12, z: 48 };

export interface CoastalPatrolController {
  readonly recastReady: boolean;
  readonly readyPromise: Promise<boolean>;
  step(boats: PatrolBoatState[], dt: number): void;
  recomputeBoatPath(boat: PatrolBoatState, targetX: number, targetZ: number): boolean;
  dispose(): void;
}

function buildSeaChannelMesh(sampleTerrainHeight: TerrainSampler): Mesh {
  const step = WORLD_SIZE / GRID_DIVISIONS;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let gz = 0; gz < GRID_DIVISIONS; gz++) {
    const z0 = -WORLD_HALF + gz * step;
    const z1 = z0 + step;
    for (let gx = 0; gx < GRID_DIVISIONS; gx++) {
      const x0 = -WORLD_HALF + gx * step;
      const x1 = x0 + step;

      // Cut out island / mountain cells so Recast treats landmasses as unwalkable
      const h00 = sampleTerrainHeight(x0, z0);
      const h10 = sampleTerrainHeight(x1, z0);
      const h01 = sampleTerrainHeight(x0, z1);
      const h11 = sampleTerrainHeight(x1, z1);
      if (
        h00 > WATER_CLEARANCE_Y ||
        h10 > WATER_CLEARANCE_Y ||
        h01 > WATER_CLEARANCE_Y ||
        h11 > WATER_CLEARANCE_Y
      ) {
        continue;
      }

      const base = positions.length / 3;
      positions.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1);
      indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshBasicMaterial());
}

function computeLoopPath(
  query: NavMeshQuery,
  anchors: readonly [number, number][],
): Array<{ x: number; z: number }> {
  const loop: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < anchors.length; i++) {
    const [sx, sz] = anchors[i];
    const [ex, ez] = anchors[(i + 1) % anchors.length];
    const res = query.computePath(
      { x: sx, y: 0, z: sz },
      { x: ex, y: 0, z: ez },
      { halfExtents: QUERY_HALF_EXTENTS },
    );
    if (res.success && res.path.length >= 2) {
      for (let p = 0; p < res.path.length - 1; p++) {
        loop.push({ x: res.path[p].x, z: res.path[p].z });
      }
    } else {
      loop.push({ x: sx, z: sz });
    }
  }
  return loop;
}

export function createCoastalPatrolController(
  sampleTerrainHeight: TerrainSampler = sampleFallbackTerrainHeight,
): CoastalPatrolController {
  let navMesh: NavMesh | null = null;
  let query: NavMeshQuery | null = null;
  let seaMesh: Mesh | null = null;
  let disposed = false;
  let recastReady = false;
  const cachedLoops = new Map<string, Array<{ x: number; z: number }>>();
  let appliedToBoats = false;

  const readyPromise = (async () => {
    try {
      await initRecast();
      if (disposed) return false;

      seaMesh = buildSeaChannelMesh(sampleTerrainHeight);
      const result = threeToSoloNavMesh([seaMesh], {
        cs: 6.5,
        ch: 1.0,
        walkableSlopeAngle: 25,
        walkableHeight: 2,
        walkableClimb: 1,
        walkableRadius: 1,
      });

      if (disposed || !result.success || !result.navMesh) {
        return false;
      }

      navMesh = result.navMesh;
      query = new NavMeshQuery(navMesh);

      for (const route of PATROL_ROUTES) {
        const path = computeLoopPath(query, route.waypoints);
        if (path.length >= 2) cachedLoops.set(route.id, path);
      }

      recastReady = true;
      return true;
    } catch {
      return false;
    }
  })();

  return {
    get recastReady() {
      return recastReady;
    },
    readyPromise,

    step(boats: PatrolBoatState[], dt: number) {
      if (disposed || dt <= 0) return;
      if (recastReady && !appliedToBoats) {
        for (const boat of boats) {
          const computed = cachedLoops.get(boat.id);
          if (computed && computed.length >= 2) {
            boat.path = computed;
            boat.waypointIndex = boat.waypointIndex % computed.length;
          }
        }
        appliedToBoats = true;
      }
      stepPatrolBoatsFallback(boats, dt);
    },

    recomputeBoatPath(boat: PatrolBoatState, targetX: number, targetZ: number): boolean {
      if (!query || disposed) return false;
      const res = query.computePath(
        { x: boat.x, y: 0, z: boat.z },
        { x: targetX, y: 0, z: targetZ },
        { halfExtents: QUERY_HALF_EXTENTS },
      );
      if (!res.success || res.path.length < 2) return false;
      boat.path = res.path.map((pt) => ({ x: pt.x, z: pt.z }));
      boat.waypointIndex = 1;
      return true;
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      recastReady = false;
      query?.destroy();
      navMesh?.destroy();
      seaMesh?.geometry.dispose();
      if (seaMesh?.material instanceof MeshBasicMaterial) {
        seaMesh.material.dispose();
      }
      query = null;
      navMesh = null;
      seaMesh = null;
      cachedLoops.clear();
    },
  };
}
