import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import initJolt from "jolt-physics/wasm";
import { createWorldState, stepAircraftAerodynamics, applyWorldBounds } from "./physics.ts";
import { buildTerrainHeightfield, TERRAIN_WORLD_SIZE, sampleTerrainHeight } from "./terrain.ts";
import { START_SPAWN } from "./track.ts";

test("Jolt BodyID cloning keeps aircraftBodyId distinct from buoy BodyIDs during flight", async () => {
  const wasmBinary = fs.readFileSync(
    new URL("../../../node_modules/jolt-physics/dist/jolt-physics.wasm.wasm", import.meta.url),
  );
  const Jolt = await initJolt({ wasmBinary });

  const bpInterface = new Jolt.BroadPhaseLayerInterfaceTable(3, 2);
  const bpStatic = new Jolt.BroadPhaseLayer(0);
  const bpDynamic = new Jolt.BroadPhaseLayer(1);
  bpInterface.MapObjectToBroadPhaseLayer(0, bpStatic);
  bpInterface.MapObjectToBroadPhaseLayer(1, bpDynamic);
  bpInterface.MapObjectToBroadPhaseLayer(2, bpDynamic);

  const pairFilter = new Jolt.ObjectLayerPairFilterTable(3);
  pairFilter.EnableCollision(0, 1);
  pairFilter.EnableCollision(1, 2);
  const bpFilter = new Jolt.ObjectVsBroadPhaseLayerFilterTable(bpInterface, 2, pairFilter, 3);
  const settings = new Jolt.JoltSettings();
  settings.mBroadPhaseLayerInterface = bpInterface;
  settings.mObjectVsBroadPhaseLayerFilter = bpFilter;
  settings.mObjectLayerPairFilter = pairFilter;
  const jolt = new Jolt.JoltInterface(settings);
  const bi = jolt.GetPhysicsSystem().GetBodyInterface();

  const cloneBodyId = (raw: InstanceType<typeof Jolt.BodyID>) =>
    new Jolt.BodyID(raw.GetIndexAndSequenceNumber());

  const hfData = buildTerrainHeightfield(65, TERRAIN_WORLD_SIZE);
  const hf = new Jolt.HeightFieldShapeSettings();
  hf.mSampleCount = 65;
  hf.mBlockSize = 2;
  hf.mOffset = new Jolt.Vec3(-TERRAIN_WORLD_SIZE * 0.5, 0, -TERRAIN_WORLD_SIZE * 0.5);
  hf.mScale = new Jolt.Vec3(TERRAIN_WORLD_SIZE / 64, 1, TERRAIN_WORLD_SIZE / 64);
  hf.mHeightSamples.resize(65 * 65);
  new Float32Array(Jolt.HEAPF32.buffer, Jolt.getPointer(hf.mHeightSamples.data()), 65 * 65).set(hfData);

  const idQ = Jolt.Quat.prototype.sIdentity();
  const terrainId = cloneBodyId(
    bi.CreateAndAddBody(
      new Jolt.BodyCreationSettings(hf.Create().Get(), new Jolt.RVec3(0, 0, 0), idQ, Jolt.EMotionType_Static, 0),
      Jolt.EActivation_DontActivate,
    ),
  );
  const aircraftId = cloneBodyId(
    bi.CreateAndAddBody(
      new Jolt.BodyCreationSettings(
        new Jolt.CapsuleShape(0.65, 1.05),
        new Jolt.RVec3(START_SPAWN.x, START_SPAWN.y, START_SPAWN.z),
        idQ,
        Jolt.EMotionType_Dynamic,
        1,
      ),
      Jolt.EActivation_Activate,
    ),
  );
  bi.SetGravityFactor(aircraftId, 0.16);

  const ws = createWorldState();
  const buoyIds = ws.buoys.map((b) =>
    cloneBodyId(
      bi.CreateAndAddBody(
        new Jolt.BodyCreationSettings(new Jolt.SphereShape(b.radius), new Jolt.RVec3(b.x, b.y, b.z), idQ, Jolt.EMotionType_Dynamic, 2),
        Jolt.EActivation_Activate,
      ),
    ),
  );

  // Aircraft BodyID must not share an ID with terrain or the final buoy
  assert.notEqual(aircraftId.GetIndexAndSequenceNumber(), terrainId.GetIndexAndSequenceNumber());
  for (const bId of buoyIds) {
    assert.notEqual(aircraftId.GetIndexAndSequenceNumber(), bId.GetIndexAndSequenceNumber());
  }

  const input = {
    pitchUp: false, pitchDown: false, turnLeft: false, turnRight: false,
    boost: true, brake: false, rollLeft: false, rollRight: false, stickX: 0, stickY: 0,
  };
  const tv = new Jolt.Vec3(0, 0, 0);
  for (let i = 0; i < 120; i++) {
    const dt = 0.016;
    stepAircraftAerodynamics(ws.aircraft, input, dt);
    tv.Set(ws.aircraft.vx, ws.aircraft.vy, ws.aircraft.vz);
    bi.SetLinearVelocity(aircraftId, tv);
    jolt.Step(dt, 1);
    const pos = bi.GetPosition(aircraftId);
    ws.aircraft.x = pos.GetX();
    ws.aircraft.y = pos.GetY();
    ws.aircraft.z = pos.GetZ();
    applyWorldBounds(ws.aircraft, dt, sampleTerrainHeight);
  }

  // Must fly smoothly forward past z < 100 without snapping back to buoy-18 (-110, 24, 255)
  assert.ok(Math.abs(ws.aircraft.x) < 5, `expected aircraft near x=0, got ${ws.aircraft.x}`);
  assert.ok(ws.aircraft.z < 100, `expected aircraft to fly forward past z=100, got ${ws.aircraft.z}`);
});
