/**
 * Liquid-Glass Signal Manifold scene for the landing hero.
 * Zero controls: autonomous organic breathing, passive pointer parallax (+/-0.12 rad),
 * reduced-motion static rendering, capped DPR, and full GPU disposal.
 */
import {
  ACESFilmicToneMapping, BackSide, BufferAttribute, BufferGeometry, Color, FrontSide,
  Group, Line, LineSegments, Mesh, PerspectiveCamera, Points, Scene, ShaderMaterial,
  SRGBColorSpace, Timer, WebGLRenderer, type Side,
} from "three";
import {
  MAX_PARALLAX_RAD, buildBioluminescentMotes, buildSignalManifold,
  buildTelemetryRings, computeParallaxTilt,
} from "./hero-math";

export type RGB = [number, number, number];
export interface LandingPalette { paper: RGB; muted: RGB; ink: RGB; accent: RGB; }
export interface LandingSculpture {
  setAmbient(active: boolean): void;
  setReducedMotion(reduced: boolean): void;
  setPointer(nx: number, ny: number): void;
  dispose(): void;
}

const BASE_ROTATION: readonly [number, number, number] = [0.28, -0.36, 0.08];
const STATIC_TIME = 1.15;
const RING_SPEEDS = [0.045, -0.032, 0.022] as const;

const MANIFOLD_VERT = /* glsl */ `
  attribute float aRidge;
  uniform float uTime;
  varying vec3 vViewPos, vViewNormal, vLocalPos;
  varying vec2 vParam;
  varying float vRidge;
  void main() {
    float sx = sin(position.x * 3.3 + uTime * 0.56), cx = cos(position.x * 3.3 + uTime * 0.56);
    float sy = sin(position.y * 3.0 - uTime * 0.41), cy = cos(position.y * 3.0 - uTime * 0.41);
    float cz = cos(position.z * 3.7 - position.x * 2.0 + uTime * 0.47);
    float sz = sin(position.z * 3.7 - position.x * 2.0 + uTime * 0.47);
    vec3 grad = vec3(0.0726 * cx * cy + 0.026 * sz, -0.066 * sx * sy, -0.0481 * sz);
    vec3 displaced = position + normal * (0.022 * sx * cy + 0.013 * cz);
    vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = mv.xyz;
    vViewNormal = normalize(normalMatrix * normalize(normal - (grad - normal * dot(grad, normal)) * 0.9));
    vLocalPos = displaced;
    vParam = uv;
    vRidge = aRidge;
    gl_Position = projectionMatrix * mv;
  }`;

const MANIFOLD_FRAG = /* glsl */ `
  uniform float uTime, uSide;
  uniform vec2 uPointer;
  uniform vec3 uPaper, uMuted, uInk, uAccent;
  varying vec3 vViewPos, vViewNormal, vLocalPos;
  varying vec2 vParam;
  varying float vRidge;
  vec3 safeRefract(vec3 i, vec3 n, float eta, vec3 fb) {
    vec3 r = refract(i, n, eta);
    return dot(r, r) > 1e-5 ? normalize(r) : fb;
  }
  vec3 studioEnv(vec3 dir, vec3 keyDir, vec3 rimDir) {
    float horizon = smoothstep(-0.3, 0.35, dir.y) * smoothstep(0.75, 0.05, dir.y);
    vec3 col = mix(uPaper * 0.85, uMuted * 0.48, horizon);
    col += uInk * (pow(max(dot(dir, keyDir), 0.0001), 10.0) * 0.65 + smoothstep(0.90, 0.985, dot(dir, keyDir)) * 1.55);
    col += uAccent * (pow(max(dot(dir, rimDir), 0.0001), 5.0) * 0.42 + smoothstep(0.80, 0.965, dot(dir, rimDir)) * 1.15);
    return col + mix(uMuted, uInk, 0.35) * pow(max(dot(dir, normalize(vec3(-0.78, -0.35, -0.52))), 0.0001), 8.0) * 0.45;
  }
  void main() {
    vec3 V = normalize(-vViewPos), N = normalize(vViewNormal) * uSide;
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(max(1.0 - ndotv, 0.0001), 3.1), rim = pow(max(1.0 - ndotv, 0.0001), 5.0);
    vec3 keyDir = normalize(vec3(-0.52 + uPointer.x * 0.35, 0.72 + uPointer.y * 0.25, 0.46));
    vec3 rimDir = normalize(vec3(0.74 - uPointer.x * 0.22, -0.44 - uPointer.y * 0.18, 0.44));
    vec3 R = reflect(-V, N), T1 = safeRefract(-V, N, 1.0 / 1.42, R), T2 = safeRefract(-V, N, 1.0 / 1.50, R);
    vec3 envR = studioEnv(R, keyDir, rimDir);
    vec3 envT = mix(studioEnv(T1, keyDir, rimDir), studioEnv(T2, keyDir, rimDir), 0.5);
    float film = (1.0 - ndotv) * 4.2 + dot(vLocalPos, vec3(0.9, 1.25, 0.75)) * 1.4 - uTime * 0.22;
    vec3 irid = mix(mix(uMuted, uInk, 0.5 + 0.5 * cos(film + 2.094)), uAccent, (0.5 + 0.5 * cos(film)) * 0.65);
    float caustic = pow(clamp(sin(dot(T1, vec3(4.2, 5.0, 3.6)) + vParam.x * 12.56637 - uTime * 0.78) * 0.5 + 0.5, 0.0, 1.0), 6.0);
    vec3 backCol = mix(uPaper * 1.1, uMuted * 0.36, fresnel * 0.75) + caustic * mix(uAccent, uInk, 0.35) * 0.55 + fresnel * mix(uMuted, uAccent, 0.45) * 0.55;
    vec3 frontCol = envT * 0.46 + uPaper * 0.16 + irid * (0.16 + 0.58 * fresnel) * (0.65 + 0.35 * vRidge)
      + envR * (0.14 + 0.92 * fresnel) + caustic * uAccent * 0.36 * (0.4 + 0.6 * vRidge) + rim * mix(uInk, uAccent, 0.28) * 0.85;
    gl_FragColor = uSide < 0.0
      ? vec4(backCol, clamp(0.14 + fresnel * 0.34 + caustic * 0.18, 0.12, 0.58))
      : vec4(frontCol, clamp(0.24 + fresnel * 0.66 + clamp(dot(envR, vec3(0.333)), 0.0, 1.0) * 0.24, 0.22, 0.95));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const RING_VERT = /* glsl */ `
  attribute float aProgress;
  varying float vProgress, vDepth;
  void main() {
    vProgress = aProgress;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = smoothstep(4.2, 7.6, -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;

const RING_FRAG = /* glsl */ `
  uniform float uTime, uPhase, uHasPulse;
  uniform vec3 uMuted, uInk, uAccent;
  varying float vProgress, vDepth;
  void main() {
    float pulse = uHasPulse * smoothstep(0.12, 0.0, abs(fract(vProgress - uTime * 0.08 + uPhase) - 0.5));
    float arcFade = mix(1.0, sin(clamp(vProgress, 0.0, 1.0) * 3.14159265), 1.0 - uHasPulse);
    float alpha = (0.14 + pulse * 0.48) * arcFade * (1.0 - vDepth * 0.55);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(mix(uMuted, uInk, 0.25), uAccent, pulse * 0.85), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const MOTE_VERT = /* glsl */ `
  attribute float aSeed, aScale, aTone;
  uniform float uTime, uPixelRatio;
  varying float vTone, vAlpha;
  void main() {
    float phase = aSeed * 6.2831853 + uTime * (0.24 + aSeed * 0.16);
    vec4 mv = modelViewMatrix * vec4(position + vec3(sin(phase), cos(phase * 0.83), sin(phase * 0.67)) * 0.09, 1.0);
    gl_Position = projectionMatrix * mv;
    vTone = aTone;
    vAlpha = (0.28 + 0.38 * sin(uTime * 0.7 + aSeed * 12.0)) * (1.0 - smoothstep(3.8, 8.2, -mv.z) * 0.55);
    gl_PointSize = clamp(aScale * 6.5 * uPixelRatio * (5.5 / max(-mv.z, 1.0)), 1.5, 16.0 * uPixelRatio);
  }`;

const MOTE_FRAG = /* glsl */ `
  uniform vec3 uMuted, uInk, uAccent;
  varying float vTone, vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    gl_FragColor = vec4(vTone > 0.78 ? uAccent : mix(uMuted, uInk, vTone), exp(-d * d * 4.2) * clamp(vAlpha, 0.05, 0.68));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const toLinear = (rgb: RGB) => new Color().setRGB(rgb[0], rgb[1], rgb[2], SRGBColorSpace);
const clampUnit = (v: number) => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0);

/** Mounts the interactive-free, passive-parallax Liquid-Glass Signal Manifold onto `canvas`. */
export function createLandingSculpture(canvas: HTMLCanvasElement, palette: LandingPalette, reducedMotion: boolean): LandingSculpture {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches ? 1.5 : 2);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene(), camera = new PerspectiveCamera(35, 1, 0.1, 40), world = new Group();
  scene.add(world);
  const uTime = { value: STATIC_TIME }, uPixelRatio = { value: pixelRatio }, uPointer = { value: [0, 0] as [number, number] };
  const colors = {
    uPaper: { value: toLinear(palette.paper) }, uMuted: { value: toLinear(palette.muted) },
    uInk: { value: toLinear(palette.ink) }, uAccent: { value: toLinear(palette.accent) },
  };
  const geometries: BufferGeometry[] = [];
  const materials: ShaderMaterial[] = [];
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

  const mf = buildSignalManifold();
  const mfGeo = makeGeo({ position: [mf.position, 3], normal: [mf.normal, 3], uv: [mf.uv, 2], aRidge: [mf.ridge, 1] }, mf.index);
  for (const [side, sideSign, depthWrite, order] of [[BackSide, -1, false, 1], [FrontSide, 1, true, 2]] as const) {
    const mesh = new Mesh(mfGeo, makeMat(MANIFOLD_VERT, MANIFOLD_FRAG, { uPointer, uSide: { value: sideSign } }, depthWrite, side));
    mesh.renderOrder = order;
    world.add(mesh);
  }

  const ringGroups = buildTelemetryRings().map((ring, idx) => {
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

  const md = buildBioluminescentMotes();
  const motes = new Points(
    makeGeo({ position: [md.position, 3], aSeed: [md.seed, 1], aScale: [md.scale, 1], aTone: [md.tone, 1] }),
    makeMat(MOTE_VERT, MOTE_FRAG, { uPixelRatio }, false),
  );
  motes.renderOrder = 4;
  world.add(motes);

  const timer = new Timer();
  timer.connect(document);

  let ambient = false, reduced = reducedMotion, disposed = false, contextLost = false, elapsed = 0;
  const pointerTarget: [number, number] = [0, 0];
  const pointerCurrent: [number, number] = [0, 0];

  const applyRestingPose = () => {
    uTime.value = STATIC_TIME;
    uPointer.value = [0, 0];
    world.rotation.set(...BASE_ROTATION);
    ringGroups.forEach(({ obj }) => (obj.rotation.y = 0));
  };
  const renderOnce = () => !disposed && !contextLost && renderer.render(scene, camera);

  const animate = (timestamp: number) => {
    if (disposed || reduced || !ambient || contextLost) return;
    timer.update(timestamp);
    const dt = Math.min(0.05, Math.max(0, timer.getDelta()));
    elapsed += dt;
    const smooth = 1 - Math.exp(-dt * 4.5);
    pointerCurrent[0] += (pointerTarget[0] - pointerCurrent[0]) * smooth;
    pointerCurrent[1] += (pointerTarget[1] - pointerCurrent[1]) * smooth;
    uPointer.value = [pointerCurrent[0], pointerCurrent[1]];
    uTime.value = STATIC_TIME + elapsed;
    const [tiltX, tiltY] = computeParallaxTilt(pointerCurrent[0], pointerCurrent[1], MAX_PARALLAX_RAD);
    world.rotation.set(BASE_ROTATION[0] + Math.sin(elapsed * 0.31) * 0.06 + tiltX, BASE_ROTATION[1] + elapsed * 0.09 + tiltY, BASE_ROTATION[2] + Math.cos(elapsed * 0.23) * 0.04);
    ringGroups.forEach((ring) => (ring.obj.rotation.y = elapsed * ring.speed));
    renderOnce();
  };

  const syncLoop = () => {
    if (!disposed && !reduced && ambient && !contextLost) { timer.reset(); renderer.setAnimationLoop(animate); }
    else renderer.setAnimationLoop(null);
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h || disposed) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = 6.2 * Math.max(1, 1.02 / camera.aspect);
    camera.updateProjectionMatrix();
    renderOnce();
  };
  const setPointer = (nx: number, ny: number) => { pointerTarget[0] = clampUnit(nx); pointerTarget[1] = clampUnit(ny); };
  const onPointerMove = (e: PointerEvent) => {
    if (disposed || reduced || (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen")) return;
    const r = canvas.getBoundingClientRect();
    if (r.width && r.height) setPointer((e.clientX - (r.left + r.width * 0.5)) / Math.max(r.width * 0.65, 240), -(e.clientY - (r.top + r.height * 0.5)) / Math.max(r.height * 0.65, 240));
  };
  const listen = (target: EventTarget, type: string, fn: EventListener, opts?: AddEventListenerOptions) => {
    target.addEventListener(type, fn, opts);
    return () => target.removeEventListener(type, fn, opts);
  };
  const detachListeners = [
    listen(window, "pointermove", onPointerMove as EventListener, { passive: true }),
    listen(document, "mouseleave", () => setPointer(0, 0)),
    listen(canvas, "webglcontextlost", (e) => { e.preventDefault(); contextLost = true; renderer.setAnimationLoop(null); }),
    listen(canvas, "webglcontextrestored", () => { contextLost = false; resize(); syncLoop(); }),
  ];
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  applyRestingPose();
  resize();

  return {
    setAmbient(active) { ambient = active; syncLoop(); },
    setReducedMotion(nextReduced) {
      reduced = nextReduced;
      if (reduced) { pointerTarget.fill(0); pointerCurrent.fill(0); applyRestingPose(); }
      syncLoop();
      if (reduced) renderOnce();
    },
    setPointer,
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      timer.dispose();
      resizeObserver.disconnect();
      detachListeners.forEach((off) => off());
      scene.traverse((obj) => { const d = obj as { dispose?: () => void }; if (typeof d.dispose === "function") d.dispose(); });
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
