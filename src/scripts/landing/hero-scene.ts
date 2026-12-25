/**
 * Liquid-Glass Signal Manifold scene for the landing hero.
 * Supports 3-axis rotation dragging (X, Y, Z) with strictly locked origin (0, 0, 0),
 * smooth breathing/parallax blending, reduced-motion static rendering, and full GPU disposal.
 */
import {
  ACESFilmicToneMapping, BackSide, BufferAttribute, BufferGeometry, Color, FrontSide,
  Group, Line, LineSegments, Mesh, PerspectiveCamera, Points, Scene, ShaderMaterial,
  SRGBColorSpace, Timer, WebGLRenderer, type Side,
} from "three";
import { attachAxisDragControls, createAxisDragController, lockOriginPosition, type AxisDragHandle } from "./axis-drag";
import {
  DEFAULT_MANIFOLD_OPTIONS, MAX_PARALLAX_RAD, buildBioluminescentMotes, buildSignalManifold,
  buildTelemetryRings, computeParallaxTilt,
} from "./hero-math";
import {
  ABOUT_BASE_ROTATION, ABOUT_MANIFOLD_OPTIONS, ABOUT_MOTE_COUNT, ABOUT_MOTE_SEED, ABOUT_RING_SPECS,
} from "./about-math";
import {
  MANIFOLD_FRAG, MANIFOLD_VERT, MOTE_FRAG, MOTE_VERT, RING_FRAG, RING_VERT,
} from "./hero-shaders";
import { createWebGLFrameGuard, gpuFinished, yieldToMain } from "./webgl-guard";

export type RGB = [number, number, number];
export interface LandingPalette { paper: RGB; muted: RGB; ink: RGB; accent: RGB; }
export interface LandingSculpture {
  axis: AxisDragHandle;
  setAmbient(active: boolean): void;
  setReducedMotion(reduced: boolean): void;
  setPointer(nx: number, ny: number): void;
  dispose(): void;
}

export type SculptureVariant = "hero" | "about";
export interface LandingSculptureOptions { variant?: SculptureVariant; }
const HERO_BASE_ROTATION: readonly [number, number, number] = [0.28, -0.36, 0.08];
const HERO_CAMERA_Z = 5;
const ABOUT_CAMERA_Z = 4.6;
const STATIC_TIME = 1.15;
const RING_SPEEDS = [0.045, -0.032, 0.022] as const;

const toLinear = (rgb: RGB) => new Color().setRGB(rgb[0], rgb[1], rgb[2], SRGBColorSpace);
const clampUnit = (v: number) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);

/** Mounts an interactive 3-axis Liquid-Glass sculpture onto `canvas`. */
export async function createLandingSculpture(
  canvas: HTMLCanvasElement,
  palette: LandingPalette,
  reducedMotion: boolean,
  signal?: AbortSignal,
  options: LandingSculptureOptions = {},
): Promise<LandingSculpture> {
  const isAbout = options.variant === "about";
  const baseRotation = isAbout ? ABOUT_BASE_ROTATION : HERO_BASE_ROTATION;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const frameGuard = createWebGLFrameGuard(renderer.getContext());
  const getDpr = () => (frameGuard.isStaticOnly() ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setPixelRatio(getDpr());
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene(), camera = new PerspectiveCamera(35, 1, 0.1, 40), world = new Group();
  scene.add(world);
  const uTime = { value: STATIC_TIME }, uPixelRatio = { value: renderer.getPixelRatio() }, uPointer = { value: [0, 0] as [number, number] };
  const colors = {
    uPaper: { value: toLinear(palette.paper) }, uMuted: { value: toLinear(palette.muted) },
    uInk: { value: toLinear(palette.ink) }, uAccent: { value: toLinear(palette.accent) },
  };
  const geometries: BufferGeometry[] = [];
  const materials: ShaderMaterial[] = [];

  const wasConnected = canvas.isConnected;
  let disposed = Boolean(signal?.aborted), cleanedUp = false, staticRaf = 0;
  let timer: Timer | null = null, axis: AxisDragHandle | null = null, resizeObserver: ResizeObserver | null = null;
  let detachListeners: (() => void)[] = [];
  const onAbort = () => { disposed = true; };
  signal?.addEventListener("abort", onAbort, { once: true });

  const dispose = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    disposed = true;
    signal?.removeEventListener("abort", onAbort);
    if (staticRaf) cancelAnimationFrame(staticRaf);
    renderer.setAnimationLoop(null);
    axis?.dispose();
    timer?.dispose();
    resizeObserver?.disconnect();
    detachListeners.forEach((off) => off());
    scene.traverse((obj) => { const d = obj as { dispose?: () => void }; if (typeof d.dispose === "function") d.dispose(); });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    renderer.dispose();
  };
  const checkDisposed = () => {
    if (wasConnected && !canvas.isConnected) disposed = true;
    if (!disposed) return false;
    dispose();
    return true;
  };
  const abortedHandle = (): LandingSculpture => ({
    axis: { ...createAxisDragController({ reducedMotion }), dispose },
    setAmbient() {}, setReducedMotion() {}, setPointer() {}, dispose,
  });

  if (checkDisposed()) return abortedHandle();
  await yieldToMain();
  if (checkDisposed()) return abortedHandle();

  const makeGeo = (attrs: Record<string, [Float32Array, number]>, index?: Uint16Array | Uint32Array) => {
    const geo = new BufferGeometry();
    for (const [name, [data, size]] of Object.entries(attrs)) geo.setAttribute(name, new BufferAttribute(data, size));
    if (index) geo.setIndex(new BufferAttribute(index, 1));
    geometries.push(geo);
    return geo;
  };
  const makeMat = (vertexShader: string, fragmentShader: string, extra: Record<string, { value: unknown }>, depthWrite: boolean, side?: Side) => {
    const mat = new ShaderMaterial({ uniforms: { uTime, ...colors, ...extra }, vertexShader, fragmentShader, transparent: true, depthWrite, ...(side !== undefined ? { side } : {}) });
    materials.push(mat);
    return mat;
  };

  const manifoldOpts = isAbout ? ABOUT_MANIFOLD_OPTIONS : DEFAULT_MANIFOLD_OPTIONS;
  const mf = buildSignalManifold(
    frameGuard.isStaticOnly()
      ? { ...manifoldOpts, uSegments: 96, vSegments: 20 }
      : manifoldOpts,
  );
  const mfGeo = makeGeo({ position: [mf.position, 3], normal: [mf.normal, 3], uv: [mf.uv, 2], aRidge: [mf.ridge, 1] }, mf.index);
  for (const [side, sideSign, depthWrite, order] of [[BackSide, -1, false, 1], [FrontSide, 1, true, 2]] as const) {
    const mesh = new Mesh(mfGeo, makeMat(MANIFOLD_VERT, MANIFOLD_FRAG, { uPointer, uSide: { value: sideSign } }, depthWrite, side));
    mesh.renderOrder = order;
    world.add(mesh);
  }

  const ringGroups = buildTelemetryRings(isAbout ? ABOUT_RING_SPECS : undefined).map((ring, idx) => {
    const geo = makeGeo({ position: [ring.position, 3], aProgress: [ring.progress, 1] });
    const mat = makeMat(RING_VERT, RING_FRAG, { uPhase: { value: idx * 0.31 }, uHasPulse: { value: ring.kind === "loop" ? 1 : 0 } }, false);
    const obj = ring.kind === "loop" ? new Line(geo, mat) : new LineSegments(geo, mat);
    obj.renderOrder = 3;
    const holder = new Group();
    holder.rotation.set(...ring.tilt);
    holder.add(obj);
    world.add(holder);
    return { obj, speed: RING_SPEEDS[idx] ?? 0.03 };
  });

  const md = isAbout
    ? buildBioluminescentMotes(ABOUT_MOTE_COUNT, ABOUT_MOTE_SEED)
    : buildBioluminescentMotes();
  const motes = new Points(
    makeGeo({ position: [md.position, 3], aSeed: [md.seed, 1], aScale: [md.scale, 1], aTone: [md.tone, 1] }),
    makeMat(MOTE_VERT, MOTE_FRAG, { uPixelRatio }, false),
  );
  motes.renderOrder = 4;
  world.add(motes);

  await yieldToMain();
  if (checkDisposed()) return abortedHandle();

  const localTimer = new Timer();
  localTimer.connect(document);
  timer = localTimer;

  let ambient = false, reduced = reducedMotion, contextLost = false, elapsed = 0, ambientBlend = 1;
  const pointerTarget: [number, number] = [0, 0];
  const pointerCurrent: [number, number] = [0, 0];

  const renderOnce = () => !disposed && !contextLost && renderer.render(scene, camera);
  const applyPose = (dt: number, blend: number) => {
    dragAxis.step(dt);
    const [dx, dy, dz] = dragAxis.getRotation();
    const [tiltX, tiltY] = computeParallaxTilt(pointerCurrent[0], pointerCurrent[1], MAX_PARALLAX_RAD);
    world.rotation.set(
      baseRotation[0] + Math.sin(elapsed * 0.31) * 0.06 * blend + tiltX * blend + dx,
      baseRotation[1] + elapsed * 0.09 + tiltY * blend + dy,
      baseRotation[2] + Math.cos(elapsed * 0.23) * 0.04 * blend + dz,
    );
    lockOriginPosition(world);
  };
  const scheduleStaticRender = () => {
    if (disposed || contextLost || staticRaf) return;
    staticRaf = requestAnimationFrame(() => {
      staticRaf = 0;
      applyPose(1 / 60, reduced || frameGuard.isStaticOnly() ? 0 : ambientBlend);
      renderOnce();
    });
  };

  const dragAxis = attachAxisDragControls(canvas, world, {
    reducedMotion,
    onDragStart: () => pointerTarget.fill(0),
    onChange: () => { if (reduced || !ambient || frameGuard.isStaticOnly()) scheduleStaticRender(); },
  });
  axis = dragAxis;

  const applyRestingPose = () => {
    uTime.value = STATIC_TIME;
    uPointer.value = [0, 0];
    applyPose(0, 0);
    ringGroups.forEach(({ obj }) => (obj.rotation.y = 0));
  };

  const animate = (timestamp: number) => {
    if (disposed || reduced || !ambient || contextLost) return;
    localTimer.update(timestamp);
    const dt = Math.min(0.05, Math.max(0, localTimer.getDelta()));
    const dragging = dragAxis.isDragging();
    ambientBlend += ((dragging ? 0 : 1) - ambientBlend) * (1 - Math.exp(-dt * 8));
    if (!dragging) elapsed += dt * ambientBlend;
    const smooth = 1 - Math.exp(-dt * 4.5);
    pointerCurrent[0] += (pointerTarget[0] - pointerCurrent[0]) * smooth;
    pointerCurrent[1] += (pointerTarget[1] - pointerCurrent[1]) * smooth;
    uPointer.value = [pointerCurrent[0], pointerCurrent[1]];
    uTime.value = STATIC_TIME + elapsed;
    applyPose(dt, ambientBlend);
    ringGroups.forEach((ring) => (ring.obj.rotation.y = elapsed * ring.speed));
    const renderMs = frameGuard.measure(renderOnce);
    if (frameGuard.recordFrame(renderMs)) renderer.setAnimationLoop(null);
  };

  const syncLoop = () => {
    if (!disposed && !reduced && ambient && !contextLost && !frameGuard.isStaticOnly()) { localTimer.reset(); renderer.setAnimationLoop(animate); }
    else renderer.setAnimationLoop(null);
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h || disposed) return;
    renderer.setPixelRatio(getDpr());
    uPixelRatio.value = renderer.getPixelRatio();
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = (isAbout ? ABOUT_CAMERA_Z : HERO_CAMERA_Z) * Math.max(1, 1.02 / camera.aspect);
    camera.updateProjectionMatrix();
    const renderMs = frameGuard.measure(renderOnce);
    if (frameGuard.recordFrame(renderMs)) renderer.setAnimationLoop(null);
  };
  const setPointer = (nx: number, ny: number) => { pointerTarget[0] = clampUnit(nx); pointerTarget[1] = clampUnit(ny); };
  const onPointerMove = (e: PointerEvent) => {
    if (disposed || reduced || frameGuard.isStaticOnly() || dragAxis.isDragging() || (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen")) return;
    const r = canvas.getBoundingClientRect();
    if (r.width && r.height) setPointer((e.clientX - (r.left + r.width * 0.5)) / Math.max(r.width * 0.65, 240), -(e.clientY - (r.top + r.height * 0.5)) / Math.max(r.height * 0.65, 240));
  };
  const listen = (target: EventTarget, type: string, fn: EventListener, opts?: AddEventListenerOptions) => {
    target.addEventListener(type, fn, opts);
    return () => target.removeEventListener(type, fn, opts);
  };
  detachListeners = [
    listen(window, "pointermove", onPointerMove as EventListener, { passive: true }),
    listen(document, "mouseleave", () => setPointer(0, 0)),
    listen(canvas, "webglcontextlost", (e) => { e.preventDefault(); contextLost = true; renderer.setAnimationLoop(null); }),
    listen(canvas, "webglcontextrestored", () => { contextLost = false; resize(); syncLoop(); }),
  ];

  // The first frame compiles and draws out of sight: the page would freeze until the GPU finished a visible one.
  applyRestingPose();
  canvas.style.visibility = "hidden";
  await renderer.compileAsync(scene, camera);
  if (checkDisposed()) return abortedHandle();
  await new Promise<void>((drawn) => {
    resizeObserver = new ResizeObserver(() => { resize(); drawn(); });
    resizeObserver.observe(canvas);
  });
  await gpuFinished(renderer.getContext() as WebGL2RenderingContext);
  if (checkDisposed()) return abortedHandle();
  canvas.style.visibility = "";

  return {
    axis: dragAxis,
    setAmbient(active) { ambient = active; syncLoop(); },
    setReducedMotion(nextReduced) {
      reduced = nextReduced;
      dragAxis.setReducedMotion(nextReduced);
      if (reduced) { pointerTarget.fill(0); pointerCurrent.fill(0); applyRestingPose(); }
      syncLoop();
      if (reduced) renderOnce();
    },
    setPointer,
    dispose,
  };
}
