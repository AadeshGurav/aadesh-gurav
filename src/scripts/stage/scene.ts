/**
 * The work stage: one drawing of light for each project, standing over dark water.
 * Points are mixed on the CPU and uploaded only while one drawing turns into the next.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DynamicDrawUsage, Group,
  PerspectiveCamera, Points, Scene, ShaderMaterial, WebGLRenderer,
} from "three";
import { attachAxisDragControls, lockOriginPosition } from "../landing/axis-drag";
import { createWebGLFrameGuard } from "../landing/webgl-guard";
import { createBalloons } from "./balloons";
import { buildFormation, drawings } from "./formations";
import { FLOOR, POINTS, standAt, type Formation } from "./formations/primitives";
import { pointFragment, pointVertex } from "./shaders";

export type RGB = [number, number, number];
export interface StagePalette { muted: RGB; ink: RGB; accent: RGB; }

export interface Stage {
  show(id: string): void;
  /** Points at one numbered part of the drawing; -1 lets go. */
  point(part: number): void;
  setAmbient(on: boolean): void;
  setReducedMotion(reduced: boolean): void;
}

const MORPH_MS = 1500;
/** Seconds the light takes to run through a drawing, start to end. */
const SWEEP_S = 7;
const SWEEP_START = -0.12;
const MAX_PARALLAX = 0.1;
const SWAY = 0.15;
/** Pixels kept clear at each edge, so balloons have room. */
const margin = (size: number) => Math.min(46, size * 0.07);

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const toward = (now: number, goal: number, dt: number, rate: number) => now + (goal - now) * (1 - Math.exp(-dt * rate));
/** A fixed per-point random in 0..1, so neighbours do not travel in step. */
const hash = (i: number) => (((i * 2654435761) >>> 0) % 1000) / 1000;

export function createStage(
  canvas: HTMLCanvasElement, layer: HTMLElement, palette: StagePalette,
  startReduced: boolean, startId: string, onPart: (part: number) => void,
): Stage {
  const renderer = new WebGLRenderer({ canvas, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  const guard = createWebGLFrameGuard(renderer.getContext());
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  const scene = new Scene();
  const world = new Group();
  scene.add(world);

  const built = new Map<string, Formation>();
  const formationOf = (id: string): Formation => {
    if (!built.has(id)) built.set(id, buildFormation(id));
    return built.get(id)!;
  };

  // Everything starts as faint dust lying on the water; the first drawing rises out of it.
  const first = formationOf(startId);
  const position = Float32Array.from(first.position, (v, i) => (i % 3 === 1 ? FLOOR + hash(i) * 0.05 : v * 1.25));
  const role = new Float32Array(POINTS);
  const tone = new Float32Array(POINTS).fill(0.1);
  const order = Float32Array.from(first.order);
  const from = { position: position.slice(), role: role.slice(), tone: tone.slice() };

  const geometry = new BufferGeometry();
  const attribute = (name: string, array: Float32Array, size: number) => {
    const attr = new BufferAttribute(array, size).setUsage(DynamicDrawUsage);
    geometry.setAttribute(name, attr);
    return attr;
  };
  const moving = [attribute("position", position, 3), attribute("aRole", role, 1), attribute("aTone", tone, 1)];
  const orderAttr = attribute("aOrder", order, 1);

  const uniforms = {
    uPixelRatio: { value: 1 }, uScale: { value: 1 }, uAspect: { value: 1 }, uFocus: { value: 5 },
    uTime: { value: 0 }, uSweep: { value: SWEEP_START }, uFloor: { value: FLOOR },
    uPointer: { value: [0, 0] as [number, number] }, uLens: { value: 0 },
    uMuted: { value: palette.muted }, uInk: { value: palette.ink }, uAccent: { value: palette.accent },
  };
  for (const uMirror of [0, 1]) {
    const cloud = new Points(geometry, new ShaderMaterial({
      uniforms: { ...uniforms, uMirror: { value: uMirror } }, vertexShader: pointVertex, fragmentShader: pointFragment,
      transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending,
    }));
    cloud.frustumCulled = false;
    world.add(cloud);
  }

  const state = {
    id: startId, morphStart: performance.now(), last: performance.now(), clock: 0, ambient: false, reduced: startReduced,
    lens: 0, parallax: [0, 0], parallaxGoal: [0, 0], pointed: -1, hovered: -1, part: -1,
  };
  let ready = false;
  const view = { ...drawings[startId].view, x: 0, y: 0, z: 6 };
  let goal = { ...view };
  const balloons = createBalloons(layer);
  balloons.set(drawings[startId].parts);

  /** Finds the spot the drawing fills the stage from, at both ends of its sway. */
  function aim(): void {
    const { tilt, yaw } = drawings[state.id].view;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const [x, y, z] = standAt(formationOf(state.id), tilt, [yaw - SWAY, yaw + SWAY], tan * camera.aspect * (1 - (2 * margin(w)) / w), tan * (1 - (2 * margin(h)) / h));
    goal = { tilt, yaw, x, y, z };
    // Points scale with the drawing, so strokes stay strokes on a small stage.
    uniforms.uScale.value = Math.min(1.4, Math.max(0.55, h / (2 * z * tan) / 230));
  }
  const still = () => state.reduced || guard.isStaticOnly();

  /** Moves every point along its way. The new drawing appears in the order its system works. */
  function stepMorph(now: number): boolean {
    if (state.morphStart < 0) return false;
    const target = formationOf(state.id);
    const progress = still() ? 1 : Math.min(1, (now - state.morphStart) / MORPH_MS);
    for (let i = 0; i < POINTS; i++) {
      const e = easeInOut(Math.min(1, Math.max(0, (progress - target.order[i] * 0.4 - hash(i) * 0.15) / 0.45)));
      const drift = Math.sin(Math.PI * e) * (hash(i + 7919) - 0.5);
      for (let k = 0; k < 3; k++) {
        const j = i * 3 + k;
        position[j] = from.position[j] + (target.position[j] - from.position[j]) * e + drift * (k === 1 ? 0.6 : 0.3);
      }
      role[i] = from.role[i] + (target.role[i] - from.role[i]) * e;
      tone[i] = (from.tone[i] + (target.tone[i] - from.tone[i]) * e) * (1 - 0.55 * Math.sin(Math.PI * e));
    }
    moving.forEach((attr) => (attr.needsUpdate = true));
    if (progress === 1) state.morphStart = -1;
    return progress < 1;
  }

  /** The part being talked about: the one pointed at, else the one under the pointer, else where the light is. */
  function currentPart(): number {
    if (state.pointed >= 0) return state.pointed;
    if (state.hovered >= 0) return state.hovered;
    const { parts } = drawings[state.id];
    for (let n = parts.length - 1; n >= 0; n--) {
      const behind = uniforms.uSweep.value - parts[n].order;
      if (behind >= 0 && behind < 0.16) return n;
    }
    return -1;
  }

  function render(): void {
    renderer.render(scene, camera);
    const part = currentPart();
    balloons.place(canvas, world, camera, part);
    if (part !== state.part) onPart((state.part = part));
  }

  function resize(): void {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const ratio = guard.isStaticOnly() ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uniforms.uPixelRatio.value = ratio;
    uniforms.uAspect.value = w / h;
    aim();
    wake();
  }

  function frame(now: number): void {
    const dt = Math.min(0.05, (now - state.last) / 1000);
    state.last = now;
    const morphing = stepMorph(now);
    const jump = still() ? 1000 : 1;
    for (const k of ["tilt", "yaw", "x", "y", "z"] as const) view[k] = toward(view[k], goal[k], dt * jump, 3);
    state.parallax = state.parallax.map((v, k) => toward(v, state.parallaxGoal[k], dt * jump, 6));

    if (state.ambient && !still()) {
      state.clock += dt;
      uniforms.uTime.value = state.clock;
      uniforms.uSweep.value += dt / SWEEP_S;
      if (uniforms.uSweep.value > 1.35) uniforms.uSweep.value = SWEEP_START;
    }
    const dragging = axis.step(dt);
    const [dx, dy, dz] = axis.getRotation();
    // A slow sway, never a spin: a drawing is only worth reading from the front.
    world.rotation.set(view.tilt + Math.sin(state.clock * 0.27) * 0.035 + state.parallax[0] + dx, view.yaw + Math.sin(state.clock * 0.36) * SWAY + state.parallax[1] + dy, dz);
    lockOriginPosition(world);
    camera.position.set(view.x, view.y, view.z);
    uniforms.uFocus.value = view.z;

    const lensGoal = state.pointed >= 0 || state.hovered >= 0 ? 1 : 0;
    uniforms.uLens.value = toward(uniforms.uLens.value, lensGoal, dt * jump, 8);
    if (state.pointed >= 0) uniforms.uPointer.value = balloons.where(state.pointed);

    const settling = Math.abs(uniforms.uLens.value - lensGoal) > 0.01 || Math.abs(view.z - goal.z) + Math.abs(view.yaw - goal.yaw) > 0.002
      || state.parallax.some((v, k) => Math.abs(v - state.parallaxGoal[k]) > 0.001);
    const tooSlow = guard.recordFrame(guard.measure(render));
    if (tooSlow || (!state.ambient && !morphing && !settling && !dragging)) renderer.setAnimationLoop(null);
  }

  function wake(): void {
    if (!ready) return;
    state.last = performance.now() - 16;
    renderer.setAnimationLoop(frame);
  }

  const axis = attachAxisDragControls(canvas, world, {
    reducedMotion: startReduced,
    onDragStart: () => { state.hovered = -1; state.parallaxGoal = [0, 0]; wake(); },
    onChange: () => wake(),
  });
  // A finger turns the drawing sideways; up and down still scrolls the page.
  canvas.style.touchAction = "pan-y";
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" || axis.isDragging()) return;
    const box = canvas.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left, e.clientY - box.top];
    const [nx, ny] = [(x / box.width) * 2 - 1, 1 - (y / box.height) * 2];
    state.hovered = balloons.nearest(x, y);
    uniforms.uPointer.value = [nx, ny];
    if (!state.reduced) state.parallaxGoal = [-ny * MAX_PARALLAX, nx * MAX_PARALLAX];
    wake();
  });
  canvas.addEventListener("pointerleave", () => { state.hovered = -1; state.parallaxGoal = [0, 0]; wake(); });
  canvas.addEventListener("webglcontextrestored", resize);

  // Shaders compile before the first timed frame, or that one slow frame would read as a slow device.
  new ResizeObserver(resize).observe(canvas);
  void renderer.compileAsync(scene, camera).then(() => {
    ready = true;
    state.morphStart = performance.now();
    resize();
    render();
  });

  return {
    show(id) {
      if (id === state.id) return;
      from.position.set(position);
      from.role.set(role);
      from.tone.set(tone);
      order.set(formationOf(id).order);
      orderAttr.needsUpdate = true;
      Object.assign(state, { id, morphStart: performance.now(), pointed: -1, hovered: -1 });
      uniforms.uSweep.value = SWEEP_START;
      balloons.set(drawings[id].parts);
      aim();
      wake();
    },
    point(part) { state.pointed = part; wake(); },
    setAmbient(on) { state.ambient = on; if (on) wake(); },
    setReducedMotion(reduced) {
      state.reduced = reduced;
      uniforms.uSweep.value = SWEEP_START;
      axis.setReducedMotion(reduced);
      wake();
    },
  };
}
