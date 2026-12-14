/**
 * Real Jolt Physics WASM rigid-body flight engine: static HeightField terrain,
 * dynamic Capsule aircraft with aerodynamic lift/thrust impulses, and 18 dynamic
 * Sphere sky-buoys that bounce in 3D when clipped.
 */

import initJolt from "jolt-physics/wasm";
import joltWasmUrl from "jolt-physics/jolt-physics.wasm.wasm?url";
import { Euler, Quaternion } from "three";
import {
  BUOY_RESPAWN_TIME,
  COMBO_WINDOW,
  applyWorldBounds,
  clamp,
  createInitialBuoys,
  sampleFallbackTerrainHeight,
  stepAircraftAerodynamics,
  stepSkyRings,
} from "./physics.ts";
import { SEA_SKIM_HEIGHT, WORLD_SIZE } from "./track.ts";
import type { BuoyState, FlightInput, FlightStepEvents, TerrainSampler, WorldState } from "./types.ts";

const LAYER_TERRAIN = 0;
const LAYER_AIRCRAFT = 1;
const LAYER_BUOY = 2;
const MAX_DT = 0.05;

export interface JoltFlightEngine {
  readonly ready: boolean;
  step(
    state: WorldState,
    input: FlightInput,
    rawDt: number,
    sampleTerrainHeight?: TerrainSampler,
  ): FlightStepEvents;
  resetAircraft(state: WorldState): void;
  dispose(): void;
}

export async function createJoltFlightEngine(
  heightfield: Float32Array,
  samplesPerSide: number,
  worldSize = WORLD_SIZE,
  initialBuoys: readonly BuoyState[] = createInitialBuoys(),
): Promise<JoltFlightEngine> {
  const Jolt = await initJolt({ locateFile: () => joltWasmUrl });

  const bpInterface = new Jolt.BroadPhaseLayerInterfaceTable(3, 2);
  const bpStatic = new Jolt.BroadPhaseLayer(0);
  const bpDynamic = new Jolt.BroadPhaseLayer(1);
  bpInterface.MapObjectToBroadPhaseLayer(LAYER_TERRAIN, bpStatic);
  bpInterface.MapObjectToBroadPhaseLayer(LAYER_AIRCRAFT, bpDynamic);
  bpInterface.MapObjectToBroadPhaseLayer(LAYER_BUOY, bpDynamic);

  const pairFilter = new Jolt.ObjectLayerPairFilterTable(3);
  pairFilter.EnableCollision(LAYER_TERRAIN, LAYER_AIRCRAFT);
  pairFilter.EnableCollision(LAYER_TERRAIN, LAYER_BUOY);
  pairFilter.EnableCollision(LAYER_AIRCRAFT, LAYER_BUOY);
  pairFilter.EnableCollision(LAYER_BUOY, LAYER_BUOY);

  const bpFilter = new Jolt.ObjectVsBroadPhaseLayerFilterTable(bpInterface, 2, pairFilter, 3);
  const joltSettings = new Jolt.JoltSettings();
  joltSettings.mMaxBodies = 512;
  joltSettings.mMaxBodyPairs = 1024;
  joltSettings.mMaxContactConstraints = 512;
  joltSettings.mBroadPhaseLayerInterface = bpInterface;
  joltSettings.mObjectVsBroadPhaseLayerFilter = bpFilter;
  joltSettings.mObjectLayerPairFilter = pairFilter;

  const jolt = new Jolt.JoltInterface(joltSettings);
  const physicsSystem = jolt.GetPhysicsSystem();
  const bodyInterface = physicsSystem.GetBodyInterface();
  const gravityVec = new Jolt.Vec3(0, -4.5, 0);
  physicsSystem.SetGravity(gravityVec);

  const hfSettings = new Jolt.HeightFieldShapeSettings();
  hfSettings.mSampleCount = samplesPerSide;
  hfSettings.mBlockSize = 2;
  hfSettings.mOffset = new Jolt.Vec3(-worldSize * 0.5, 0, -worldSize * 0.5);
  const cellStep = worldSize / Math.max(1, samplesPerSide - 1);
  hfSettings.mScale = new Jolt.Vec3(cellStep, 1, cellStep);
  hfSettings.mHeightSamples.resize(samplesPerSide * samplesPerSide);
  const hfPtr = Jolt.getPointer(hfSettings.mHeightSamples.data());
  new Float32Array(Jolt.HEAPF32.buffer, hfPtr, samplesPerSide * samplesPerSide).set(
    heightfield.subarray(0, samplesPerSide * samplesPerSide),
  );

  const hfResult = hfSettings.Create();
  const identityQuat = Jolt.Quat.prototype.sIdentity();
  const zeroRVec = new Jolt.RVec3(0, 0, 0);
  const terrainCreation = new Jolt.BodyCreationSettings(
    hfResult.Get(),
    zeroRVec,
    identityQuat,
    Jolt.EMotionType_Static,
    LAYER_TERRAIN,
  );
  const cloneBodyId = (raw: InstanceType<typeof Jolt.BodyID>) =>
    new Jolt.BodyID(raw.GetIndexAndSequenceNumber());

  const terrainBodyId = cloneBodyId(
    bodyInterface.CreateAndAddBody(terrainCreation, Jolt.EActivation_DontActivate),
  );
  bodyInterface.SetRestitution(terrainBodyId, 0.45);
  bodyInterface.SetFriction(terrainBodyId, 0.12);

  const aircraftShape = new Jolt.CapsuleShape(0.65, 1.05);
  const aircraftCreation = new Jolt.BodyCreationSettings(
    aircraftShape,
    new Jolt.RVec3(0, 28, 240),
    identityQuat,
    Jolt.EMotionType_Dynamic,
    LAYER_AIRCRAFT,
  );
  const aircraftBodyId = cloneBodyId(
    bodyInterface.CreateAndAddBody(aircraftCreation, Jolt.EActivation_Activate),
  );
  bodyInterface.SetGravityFactor(aircraftBodyId, 0.16);
  bodyInterface.SetRestitution(aircraftBodyId, 0.45);
  bodyInterface.SetFriction(aircraftBodyId, 0.08);

  const buoyBodyIds: InstanceType<typeof Jolt.BodyID>[] = [];
  const buoyAllocations: Array<InstanceType<typeof Jolt.SphereShape> | InstanceType<typeof Jolt.BodyCreationSettings>> = [];
  for (const buoy of initialBuoys) {
    const shape = new Jolt.SphereShape(buoy.radius);
    const creation = new Jolt.BodyCreationSettings(
      shape,
      new Jolt.RVec3(buoy.x, buoy.y, buoy.z),
      identityQuat,
      Jolt.EMotionType_Dynamic,
      LAYER_BUOY,
    );
    const id = cloneBodyId(bodyInterface.CreateAndAddBody(creation, Jolt.EActivation_Activate));
    bodyInterface.SetGravityFactor(id, 0);
    bodyInterface.SetRestitution(id, 0.68);
    bodyInterface.SetFriction(id, 0.18);
    buoyAllocations.push(shape, creation);
    buoyBodyIds.push(id);
  }

  const tmpVec = new Jolt.Vec3(0, 0, 0);
  const tmpImpulse = new Jolt.Vec3(0, 0, 0);
  const tmpRVec = new Jolt.RVec3(0, 0, 0);
  const tmpQuat = new Jolt.Quat(0, 0, 0, 1);
  const tmpZero = new Jolt.Vec3(0, 0, 0);
  const euler = new Euler();
  const threeQuat = new Quaternion();
  let disposed = false;

  const setAircraftRotation = (pitch: number, yaw: number, roll: number) => {
    euler.set(pitch, yaw, roll, "YXZ");
    threeQuat.setFromEuler(euler);
    tmpQuat.Set(threeQuat.x, threeQuat.y, threeQuat.z, threeQuat.w);
  };

  const syncAircraftBody = (s: WorldState["aircraft"]) => {
    tmpRVec.Set(s.x, s.y, s.z);
    tmpVec.Set(s.vx, s.vy, s.vz);
    setAircraftRotation(s.pitch, s.yaw, s.roll + s.barrelRoll);
    bodyInterface.SetPositionRotationAndVelocity(aircraftBodyId, tmpRVec, tmpQuat, tmpVec, tmpZero);
  };

  return {
    get ready() {
      return !disposed;
    },
    resetAircraft(state: WorldState) {
      if (!disposed) syncAircraftBody(state.aircraft);
    },
    step(state, input, rawDt, sampleTerrainHeight = sampleFallbackTerrainHeight) {
      const dt = clamp(rawDt, 0, MAX_DT);
      if (disposed || dt <= 0) {
        return { ringClearedId: null, buoyClippedId: null, combo: state.aircraft.combo, seaSkimming: state.aircraft.seaSkimming, barrelRollStarted: false, boostIgnited: false };
      }

      state.elapsed += dt;
      const a = state.aircraft;
      const { barrelRollStarted, boostIgnited } = stepAircraftAerodynamics(a, input, dt);

      const curVel = bodyInterface.GetLinearVelocity(aircraftBodyId);
      const blend = 1 - Math.exp(-14 * dt);
      tmpVec.Set(
        curVel.GetX() + (a.vx - curVel.GetX()) * blend,
        curVel.GetY() + (a.vy - curVel.GetY()) * blend,
        curVel.GetZ() + (a.vz - curVel.GetZ()) * blend,
      );
      bodyInterface.SetLinearVelocity(aircraftBodyId, tmpVec);
      setAircraftRotation(a.pitch, a.yaw, a.roll + a.barrelRoll);
      bodyInterface.SetRotation(aircraftBodyId, tmpQuat, Jolt.EActivation_Activate);
      bodyInterface.SetAngularVelocity(aircraftBodyId, tmpZero);

      let buoyClippedId: string | null = null;
      for (let i = 0; i < state.buoys.length && i < buoyBodyIds.length; i++) {
        const buoy = state.buoys[i];
        const bId = buoyBodyIds[i];
        if (buoy.popped) {
          buoy.respawnTimer = Math.max(0, buoy.respawnTimer - dt);
          if (buoy.respawnTimer === 0) {
            buoy.popped = false;
            bodyInterface.SetGravityFactor(bId, 0);
            tmpRVec.Set(buoy.homeX, buoy.homeY, buoy.homeZ);
            bodyInterface.SetPositionRotationAndVelocity(bId, tmpRVec, identityQuat, tmpZero, tmpZero);
          }
          continue;
        }

        const bobY = buoy.homeY + Math.sin(state.elapsed * 1.4 + buoy.tone * 5) * 0.7;
        const bPos = bodyInterface.GetPosition(bId);
        tmpVec.Set((buoy.homeX - bPos.GetX()) * 3, (bobY - bPos.GetY()) * 3, (buoy.homeZ - bPos.GetZ()) * 3);
        bodyInterface.SetLinearVelocity(bId, tmpVec);

        const dx = bPos.GetX() - a.x;
        const dy = bPos.GetY() - a.y;
        const dz = bPos.GetZ() - a.z;
        const hitDist = buoy.radius + 2.6;
        if (physicsSystem.WereBodiesInContact(aircraftBodyId, bId) || dx * dx + dy * dy + dz * dz <= hitDist * hitDist) {
          const dist = Math.max(0.25, Math.hypot(dx, dy, dz));
          const impulse = Math.max(22, a.speed * 0.8);
          bodyInterface.SetGravityFactor(bId, 1.35);
          tmpImpulse.Set(((dx / dist) * impulse + a.vx * 0.45) * 6, Math.max(8, (dy / dist) * impulse + 10) * 6, ((dz / dist) * impulse + a.vz * 0.45) * 6);
          bodyInterface.AddImpulse(bId, tmpImpulse);
          buoy.popped = true;
          buoy.respawnTimer = BUOY_RESPAWN_TIME;
          state.buoysClipped += 1;
          a.combo += 1;
          a.comboTimer = COMBO_WINDOW;
          a.boostEnergy = Math.min(1, a.boostEnergy + 0.18);
          buoyClippedId = buoy.id;
        }
      }

      jolt.Step(dt, 1);

      const newPos = bodyInterface.GetPosition(aircraftBodyId);
      const newVel = bodyInterface.GetLinearVelocity(aircraftBodyId);
      a.x = newPos.GetX();
      a.y = newPos.GetY();
      a.z = newPos.GetZ();
      a.vx = newVel.GetX();
      a.vy = newVel.GetY();
      a.vz = newVel.GetZ();

      const preX = a.x;
      const preBoundY = a.y;
      const preZ = a.z;
      const terrainFloor = applyWorldBounds(a, dt, sampleTerrainHeight);
      if (Math.abs(a.x - preX) > 0.001 || Math.abs(a.y - preBoundY) > 0.001 || Math.abs(a.z - preZ) > 0.001) {
        syncAircraftBody(a);
      }
      a.seaSkimming = a.y <= terrainFloor + SEA_SKIM_HEIGHT;

      for (let i = 0; i < state.buoys.length && i < buoyBodyIds.length; i++) {
        const bp = bodyInterface.GetPosition(buoyBodyIds[i]);
        const bv = bodyInterface.GetLinearVelocity(buoyBodyIds[i]);
        state.buoys[i].x = bp.GetX();
        state.buoys[i].y = bp.GetY();
        state.buoys[i].z = bp.GetZ();
        state.buoys[i].vx = bv.GetX();
        state.buoys[i].vy = bv.GetY();
        state.buoys[i].vz = bv.GetZ();
      }

      return { ringClearedId: stepSkyRings(state, dt), buoyClippedId, combo: a.combo, seaSkimming: a.seaSkimming, barrelRollStarted, boostIgnited };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const id of [...buoyBodyIds, aircraftBodyId, terrainBodyId]) {
        bodyInterface.RemoveBody(id);
        bodyInterface.DestroyBody(id);
      }
      for (const obj of [
        ...buoyBodyIds, aircraftBodyId, terrainBodyId,
        ...buoyAllocations, tmpVec, tmpImpulse, tmpRVec, tmpQuat, tmpZero, gravityVec,
        zeroRVec, aircraftShape, aircraftCreation, terrainCreation, hfSettings,
        jolt, joltSettings, bpFilter, pairFilter, bpStatic, bpDynamic, bpInterface,
      ]) {
        Jolt.destroy(obj);
      }
    },
  };
}
