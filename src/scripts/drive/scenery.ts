/**
 * Konkan coastal track plain, pit-lane kerbs, jump ramps, and knockable prop meshes.
 */

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  GridHelper,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
} from "three";
import type { ThreeDriveColors } from "./palette.ts";
import {
  ARENA_HALF_X,
  ARENA_HALF_Z,
  INITIAL_PROPS,
  TRACK_LOOP_RADII,
  TRACK_RAMPS,
  type TrackRamp,
} from "./track.ts";
import type { PropState } from "./types.ts";

export interface SceneryRig {
  group: Group;
  syncProps(props: readonly PropState[]): void;
}

function createRampMesh(ramp: TrackRamp, bodyMat: MeshStandardMaterial, stripeMat: MeshStandardMaterial): Group {
  const g = new Group();
  const alongX = ramp.direction === "+x" || ramp.direction === "-x";
  const hx = (alongX ? ramp.length : ramp.width) * 0.5;
  const hz = (alongX ? ramp.width : ramp.length) * 0.5;
  const h = ramp.height;

  // Build wedge matching exact physics elevation direction.
  const lowX = ramp.direction === "+x" ? -hx : hx;
  const highX = ramp.direction === "+x" ? hx : -hx;

  let verts: Float32Array;
  if (alongX) {
    verts = new Float32Array([
      // Sloped top deck (2 triangles)
      lowX, 0, -hz, highX, h, -hz, highX, h, hz,
      lowX, 0, -hz, highX, h, hz, lowX, 0, hz,
      // High vertical back face
      highX, 0, -hz, highX, h, -hz, highX, h, hz,
      highX, 0, -hz, highX, h, hz, highX, 0, hz,
      // Side walls
      lowX, 0, -hz, highX, 0, -hz, highX, h, -hz,
      lowX, 0, hz, highX, h, hz, highX, 0, hz,
    ]);
  } else {
    const lowZ = ramp.direction === "+z" ? -hz : hz;
    const highZ = ramp.direction === "+z" ? hz : -hz;
    verts = new Float32Array([
      -hx, 0, lowZ, -hx, h, highZ, hx, h, highZ,
      -hx, 0, lowZ, hx, h, highZ, hx, 0, lowZ,
      -hx, 0, highZ, -hx, h, highZ, hx, h, highZ,
      -hx, 0, highZ, hx, h, highZ, hx, 0, highZ,
      -hx, 0, lowZ, -hx, 0, highZ, -hx, h, highZ,
      hx, 0, lowZ, hx, h, highZ, hx, 0, highZ,
    ]);
  }

  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(verts, 3));
  geo.computeVertexNormals();

  const mesh = new Mesh(geo, bodyMat);
  g.add(mesh);

  const lip = new Mesh(new BoxGeometry(alongX ? 0.35 : ramp.width, 0.08, alongX ? ramp.width : 0.35), stripeMat);
  lip.position.set(alongX ? (ramp.direction === "+x" ? hx - 0.18 : -hx + 0.18) : 0, h + 0.02, 0);
  g.add(lip);

  g.position.set(ramp.x, 0, ramp.z);
  return g;
}

function buildPitKerbs(colors: ThreeDriveColors): InstancedMesh {
  const kerbCount = 48;
  const kerbGeo = new BoxGeometry(1.4, 0.12, 0.55);
  const kerbMat = new MeshStandardMaterial({ roughness: 0.7, metalness: 0.1 });
  const kerbs = new InstancedMesh(kerbGeo, kerbMat, kerbCount);
  const matrix = new Matrix4();

  for (let i = 0; i < kerbCount; i++) {
    const angle = (i / kerbCount) * Math.PI * 2;
    const inner = i % 2 === 0;
    const scale = inner ? 0.77 : 1.18;
    const x = Math.cos(angle) * TRACK_LOOP_RADII.rx * scale;
    const z = Math.sin(angle) * TRACK_LOOP_RADII.rz * scale;
    const tangent = Math.atan2(
      Math.cos(angle) * TRACK_LOOP_RADII.rz,
      -Math.sin(angle) * TRACK_LOOP_RADII.rx,
    );
    matrix.makeRotationY(-tangent);
    matrix.setPosition(x, 0.06, z);
    kerbs.setMatrixAt(i, matrix);
    kerbs.setColorAt(i, i % 2 === 0 ? colors.accent : colors.ink);
  }
  kerbs.instanceMatrix.needsUpdate = true;
  if (kerbs.instanceColor) kerbs.instanceColor.needsUpdate = true;
  return kerbs;
}

export function buildCoastalScenery(colors: ThreeDriveColors): SceneryRig {
  const group = new Group();

  // Coastal night-ink plain
  const groundMat = new MeshStandardMaterial({
    color: colors.paper,
    roughness: 0.92,
    metalness: 0.05,
  });
  const ground = new Mesh(new PlaneGeometry(ARENA_HALF_X * 2.5, ARENA_HALF_Z * 2.5), groundMat);
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);

  // Architectural coordinate grid
  const grid = new GridHelper(ARENA_HALF_X * 2, 28, colors.muted, colors.paper2);
  grid.position.y = 0.012;
  const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
  for (const m of gridMats) {
    m.transparent = true;
    m.opacity = 0.34;
  }
  group.add(grid);

  // Track oval surface guide & Konkan coastal elevation rings
  const trackOuter = new Mesh(
    new RingGeometry(0.84, 1.14, 72),
    new MeshBasicMaterial({ color: colors.paper2, transparent: true, opacity: 0.62, depthWrite: false }),
  );
  trackOuter.rotation.x = -Math.PI / 2;
  trackOuter.scale.set(TRACK_LOOP_RADII.rx, TRACK_LOOP_RADII.rz, 1);
  trackOuter.position.y = 0.015;
  group.add(trackOuter);

  for (const r of [8, 16, 36]) {
    const contour = new Mesh(
      new RingGeometry(r - 0.06, r, 64),
      new MeshBasicMaterial({ color: colors.muted, transparent: true, opacity: 0.14, depthWrite: false }),
    );
    contour.rotation.x = -Math.PI / 2;
    contour.position.y = 0.014;
    group.add(contour);
  }

  // Arena boundary rails
  const railMat = new MeshBasicMaterial({ color: colors.accent, transparent: true, opacity: 0.35 });
  const railH = 0.24;
  const rails: readonly [number, number, number, number][] = [
    [0, -ARENA_HALF_Z, ARENA_HALF_X * 2, 0.14],
    [0, ARENA_HALF_Z, ARENA_HALF_X * 2, 0.14],
    [-ARENA_HALF_X, 0, 0.14, ARENA_HALF_Z * 2],
    [ARENA_HALF_X, 0, 0.14, ARENA_HALF_Z * 2],
  ];
  for (const [x, z, w, d] of rails) {
    const rail = new Mesh(new BoxGeometry(w, railH, d), railMat);
    rail.position.set(x, railH * 0.5, z);
    group.add(rail);
  }

  group.add(buildPitKerbs(colors));

  // Ramps
  const rampMat = new MeshStandardMaterial({ color: colors.paper2, roughness: 0.6, metalness: 0.2 });
  const lipMat = new MeshStandardMaterial({ color: colors.accent, roughness: 0.4, metalness: 0.2 });
  for (const ramp of TRACK_RAMPS) {
    group.add(createRampMesh(ramp, rampMat, lipMat));
  }

  // Knockable cones & server-rack crates
  const propMap = new Map<string, Group>();
  const coneGeo = new ConeGeometry(0.32, 0.82, 10);
  const coneBaseGeo = new CylinderGeometry(0.4, 0.42, 0.1, 10);
  const coneBandGeo = new CylinderGeometry(0.21, 0.26, 0.16, 10);
  const crateGeo = new BoxGeometry(0.92, 0.92, 0.92);
  const ledGeo = new BoxGeometry(0.54, 0.12, 0.96);

  const coneMat = new MeshStandardMaterial({ color: colors.accent, roughness: 0.45 });
  const creamMat = new MeshStandardMaterial({ color: colors.ink, roughness: 0.4 });
  const crateMat = new MeshStandardMaterial({ color: colors.paper2, roughness: 0.5, metalness: 0.3 });
  const ledMat = new MeshBasicMaterial({ color: colors.accent });

  for (const seed of INITIAL_PROPS) {
    const propGroup = new Group();
    if (seed.kind === "cone") {
      const base = new Mesh(coneBaseGeo, crateMat);
      base.position.y = 0.05;
      const body = new Mesh(coneGeo, coneMat);
      body.position.y = 0.44;
      const band = new Mesh(coneBandGeo, creamMat);
      band.position.y = 0.48;
      propGroup.add(base, body, band);
    } else {
      const box = new Mesh(crateGeo, crateMat);
      box.position.y = 0.46;
      const led = new Mesh(ledGeo, ledMat);
      led.position.y = 0.62;
      propGroup.add(box, led);
    }
    propGroup.position.set(seed.x, 0, seed.z);
    group.add(propGroup);
    propMap.set(seed.id, propGroup);
  }

  return {
    group,
    syncProps(props: readonly PropState[]) {
      for (const prop of props) {
        const mesh = propMap.get(prop.id);
        if (!mesh) continue;
        mesh.position.set(prop.x, prop.y, prop.z);
        mesh.rotation.set(prop.tiltX, prop.yaw, prop.tiltZ, "YXZ");
      }
    },
  };
}
