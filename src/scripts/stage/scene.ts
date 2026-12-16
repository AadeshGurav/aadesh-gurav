/**
 * The work stage: interactive 3-axis rotatable WebGL point cloud that morphs between
 * each project's system diagram as the user scrolls or hovers project cards.
 *
 * Positions are mixed on the CPU (3,200 points) and uploaded only while a morph
 * runs; rotation supports X, Y, Z axis dragging with position locked at (0, 0, 0).
 */
import {
  BufferAttribute, BufferGeometry, DynamicDrawUsage, Group,
  PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3, WebGLRenderer,
} from "three";
import { attachAxisDragControls, lockOriginPosition, type AxisDragHandle } from "../landing/axis-drag";
import { createWebGLFrameGuard } from "../landing/webgl-guard";
import { POINTS, buildFormation, partLabels, type FormationId } from "./formations";
import { discFragment, pointVertex } from "./shaders";

export type RGB = [number, number, number];

export interface StagePalette { paper: RGB; muted: RGB; ink: RGB; accent: RGB; error?: RGB; }

export interface Stage {
  axis: AxisDragHandle;
  show(id: FormationId): void;
  setAmbient(on: boolean): void;
  setReducedMotion(reduced: boolean): void;
  dispose(): void;
}

const VIEWS: Record<FormationId, { tilt: number; z: number }> = {
  senderrr: { tilt: 0.28, z: 5.3 }, fastapi: { tilt: 0.22, z: 5.2 },
  panchayat: { tilt: 0.45, z: 5.0 }, alphaforge: { tilt: 0.3, z: 5.0 },
  polystore: { tilt: 0.4, z: 5.0 }, tiffin: { tilt: 0.32, z: 5.0 },
};

const MORPH_MS = 1500;
const MAX_PARALLAX = 0.08;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** A fixed per-point random in 0..1, so each point starts its trip at its own moment. */
const hash = (i: number) => (((i * 2654435761) >>> 0) % 1000) / 1000;

export function createStage(canvas: HTMLCanvasElement, labelLayer: HTMLElement, palette: StagePalette, initialReducedMotion: boolean): Stage {
  let reducedMotion = initialReducedMotion;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  const frameGuard = createWebGLFrameGuard(renderer.getContext());
  const getDpr = () => (frameGuard.isStaticOnly() ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setPixelRatio(getDpr());
  renderer.setClearColor(0x000000, 0);
  let frameRaf = 0;

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  const world = new Group();
  scene.add(world);

  // Each formation is built the first time it is shown, then kept: about 3,200 × 5 floats each.
  const formations = new Map<FormationId, ReturnType<typeof buildFormation>>();
  const formationOf = (id: FormationId) => {
    if (!formations.has(id)) formations.set(id, buildFormation(id));
    return formations.get(id)!;
  };

  const start = formationOf("senderrr");
  const current = Float32Array.from(start.position);
  const from = Float32Array.from(start.position);
  const roleNow = Float32Array.from(start.role);
  const roleFrom = Float32Array.from(start.role);

  const geometry = new BufferGeometry();
  const positionAttr = new BufferAttribute(current, 3).setUsage(DynamicDrawUsage);
  const roleAttr = new BufferAttribute(roleNow, 1).setUsage(DynamicDrawUsage);
  const orderAttr = new BufferAttribute(Float32Array.from(start.order), 1);
  geometry.setAttribute("position", positionAttr);
  geometry.setAttribute("aRole", roleAttr);
  geometry.setAttribute("aOrder", orderAttr);

  const uniforms = {
    uPixelRatio: { value: renderer.getPixelRatio() }, uScale: { value: 1 }, uTime: { value: 0 },
    uWave: { value: reducedMotion ? 0 : 1 }, uLens: { value: 0 }, uAspect: { value: 1 },
    uPointer: { value: [0, 0] as [number, number] },
    uPaper: { value: palette.paper }, uMuted: { value: palette.muted },
    uInk: { value: palette.ink }, uAccent: { value: palette.accent },
  };
  const material = new ShaderMaterial({
    uniforms, vertexShader: pointVertex, fragmentShader: discFragment,
    transparent: true, depthWrite: false,
  });
  world.add(new Points(geometry, material));

  const state = {
    target: "senderrr" as FormationId, morphStart: -1, ambient: false, ambientYaw: 0,
    last: performance.now(), lensTarget: 0,
    parallaxX: 0, parallaxY: 0, parallaxTargetX: 0, parallaxTargetY: 0,
  };
  const view = { ...VIEWS.senderrr };
  world.rotation.x = view.tilt;

  function fitDistance(z: number): number {
    // Narrow stages pull the camera back so the widest formation still fits.
    return z * Math.max(1, 1.15 / camera.aspect);
  }

  function stepMorph(now: number): boolean {
    if (state.morphStart < 0) return false;
    const target = formationOf(state.target);
    const elapsed = reducedMotion || frameGuard.isStaticOnly() ? MORPH_MS * 2 : now - state.morphStart;
    let moving = false;
    for (let i = 0; i < POINTS; i++) {
      const delay = hash(i) * 0.4;
      const t = Math.min(1, Math.max(0, (elapsed / MORPH_MS - delay) / 0.6));
      if (t < 1) moving = true;
      const e = easeInOut(t);
      const lift = Math.sin(Math.PI * e) * (hash(i + 7919) - 0.5) * 0.7;
      for (let k = 0; k < 3; k++) {
        const j = i * 3 + k;
        current[j] = from[j] + (target.position[j] - from[j]) * e + (k === 1 ? lift : lift * 0.4);
      }
      roleNow[i] = roleFrom[i] + (target.role[i] - roleFrom[i]) * e;
    }
    positionAttr.needsUpdate = true;
    roleAttr.needsUpdate = true;
    if (!moving) state.morphStart = -1;
    return moving;
  }

  // Part labels: HTML over the canvas, pinned to their 3D anchors and redrawn as the system turns.
  const anchor = new Vector3();
  const centre = new Vector3();
  let labels: { at: Vector3; el: HTMLElement }[] = [];
  function setLabels(id: FormationId): void {
    labels = partLabels(id).map(({ at, text }) => {
      const el = document.createElement("span");
      el.className = "stage__label";
      el.textContent = text;
      return { at: new Vector3(...at), el };
    });
    labelLayer.replaceChildren(...labels.map((l) => l.el));
  }
  function placeLabels(visible: boolean): void {
    labelLayer.dataset.visible = String(visible);
    if (!visible) return;
    const { clientWidth: w, clientHeight: h } = canvas;
    centre.setFromMatrixPosition(world.matrixWorld).project(camera);
    for (const { at, el } of labels) {
      anchor.copy(at).applyMatrix4(world.matrixWorld).project(camera);
      const x = ((anchor.x + 1) / 2) * w;
      const y = ((1 - anchor.y) / 2) * h;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.dataset.side = x > w * 0.62 ? "left" : "right";
      el.dataset.back = String(anchor.z > centre.z + 0.0005); // turned away: recede
    }
  }
  setLabels("senderrr");

  function renderOnce(): void {
    renderer.render(scene, camera);
    placeLabels(state.morphStart < 0);
  }

  function resize(): void {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(getDpr());
    uniforms.uPixelRatio.value = renderer.getPixelRatio();
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    uniforms.uAspect.value = w / h;
    // Small stages draw smaller points, so dense clusters stay points instead of blots.
    uniforms.uScale.value = Math.min(1, Math.max(0.6, w / 720));
    camera.updateProjectionMatrix();
    camera.position.z = fitDistance(view.z);
    const renderMs = frameGuard.measure(renderOnce);
    if (frameGuard.recordFrame(renderMs)) renderer.setAnimationLoop(null);
  }

  function frame(now: number): void {
    const staticOnly = frameGuard.isStaticOnly();
    const instant = reducedMotion || staticOnly;
    const dt = Math.min(0.05, (now - state.last) / 1000);
    state.last = now;
    const morphing = stepMorph(now);

    const goal = VIEWS[state.target];
    const ease = instant ? 1 : 1 - Math.exp(-dt * 3);
    view.tilt += (goal.tilt - view.tilt) * ease;
    view.z += (goal.z - view.z) * ease;

    const parallaxEase = instant ? 1 : 1 - Math.exp(-dt * 6);
    state.parallaxX += (state.parallaxTargetX - state.parallaxX) * parallaxEase;
    state.parallaxY += (state.parallaxTargetY - state.parallaxY) * parallaxEase;

    if (state.ambient && !instant && !axis.isDragging()) {
      uniforms.uTime.value += dt;
      state.ambientYaw += dt * 0.07;
    }

    const dragActive = axis.step(dt);
    const [dx, dy, dz] = axis.getRotation();
    world.rotation.x = view.tilt + state.parallaxX + dx;
    world.rotation.y = state.ambientYaw + state.parallaxY + dy;
    world.rotation.z = dz;
    lockOriginPosition(world);
    camera.position.z = fitDistance(view.z);

    const lensEase = instant ? 1 : 1 - Math.exp(-dt * 8);
    uniforms.uLens.value += (state.lensTarget - uniforms.uLens.value) * lensEase;

    const renderMs = frameGuard.measure(renderOnce);
    if (frameGuard.recordFrame(renderMs)) { renderer.setAnimationLoop(null); return; }

    const settling =
      Math.abs(goal.z - view.z) > 0.002 || Math.abs(goal.tilt - view.tilt) > 0.001 ||
      Math.abs(state.lensTarget - uniforms.uLens.value) > 0.01 ||
      Math.abs(state.parallaxTargetX - state.parallaxX) > 0.001 || Math.abs(state.parallaxTargetY - state.parallaxY) > 0.001;
    if (!state.ambient && !morphing && !settling && !dragActive) renderer.setAnimationLoop(null);
  }

  function requestFrame(): void {
    if (frameRaf) return;
    frameRaf = requestAnimationFrame(() => { frameRaf = 0; state.last = performance.now(); frame(state.last); });
  }

  function wake(): void {
    if (frameGuard.isStaticOnly()) { requestFrame(); return; }
    state.last = performance.now();
    renderer.setAnimationLoop(frame);
  }

  const clearHover = () => { state.lensTarget = 0; state.parallaxTargetX = 0; state.parallaxTargetY = 0; };
  const axis = attachAxisDragControls(canvas, world, {
    reducedMotion,
    onDragStart: () => { clearHover(); wake(); },
    onChange: wake,
  });

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch" || axis.isDragging() || frameGuard.isStaticOnly()) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, -((e.clientY - rect.top) / rect.height) * 2 + 1));
    uniforms.uPointer.value = [nx, ny];
    state.lensTarget = 1;
    if (!reducedMotion) { state.parallaxTargetX = -ny * MAX_PARALLAX; state.parallaxTargetY = nx * MAX_PARALLAX; }
    wake();
  };
  const onLeave = () => { clearHover(); if (!frameGuard.isStaticOnly()) wake(); };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  canvas.addEventListener("webglcontextrestored", resize);

  resize();

  return {
    axis,
    show(id) {
      if (id === state.target) return;
      from.set(current);
      roleFrom.set(roleNow);
      orderAttr.copyArray(formationOf(id).order);
      orderAttr.needsUpdate = true;
      state.target = id;
      state.morphStart = performance.now();
      setLabels(id);
      wake();
    },
    setAmbient(on) {
      state.ambient = on;
      if (on && !frameGuard.isStaticOnly()) wake();
    },
    setReducedMotion(nextReduced) {
      reducedMotion = nextReduced;
      uniforms.uWave.value = nextReduced ? 0 : 1;
      axis.setReducedMotion(nextReduced);
      wake();
    },
    dispose() {
      if (frameRaf) cancelAnimationFrame(frameRaf);
      renderer.setAnimationLoop(null);
      axis.dispose();
      resizeObserver.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextrestored", resize);
      labelLayer.replaceChildren();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
