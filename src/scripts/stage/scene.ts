/**
 * The work stage: one WebGL point cloud that redraws itself as each project's
 * system, plus the Senderrr send demo (one message to 150 groups, exactly once).
 *
 * Positions are mixed on the CPU (3,200 points is nothing) and uploaded only
 * while a morph runs; colour, the activity wave and the send live in the shader.
 * The render loop runs only while something moves, and the caller decides
 * when ambient motion is allowed (on screen, tab visible, not paused).
 */
import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Group,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";
import { GROUPS, POINTS, buildFormation, groupCentres, partLabels, type FormationId } from "./formations";

export type RGB = [number, number, number];

export interface StagePalette {
  paper: RGB;
  muted: RGB;
  ink: RGB;
  accent: RGB;
  error: RGB;
}

export interface DemoRunOptions {
  from: number;
  to: number;
  durationMs?: number;
  failed?: boolean;
  onProgress?: (progress: number) => void;
  onDone?: () => void;
}

export interface Stage {
  show(id: FormationId): void;
  /** Flies one message to every group; onLanded reports how many groups have it so far. */
  deliver(onLanded: (groups: number) => void): void;
  /** Draws a refused duplicate: a red ring leaves the phone and falls back. */
  refuse(): void;
  /** Sweeps the demo progress from `from` to `to` along the formation's order. */
  runDemo(options: DemoRunOptions): void;
  /** Exits demo mode and restores the formation's ambient activity wave. */
  clearDemo(): void;
  /** Nudges the stage yaw by `deltaYaw` radians (e.g. from keyboard arrows). */
  rotateBy(deltaYaw: number): void;
  /** Smoothly returns the stage yaw to zero. */
  resetView(): void;
  setAmbient(on: boolean): void;
  dispose(): void;
}

const VIEWS: Record<FormationId, { tilt: number; z: number }> = {
  senderrr: { tilt: 0.28, z: 5.3 },
  fastapi: { tilt: 0.22, z: 5.2 },
  panchayat: { tilt: 0.45, z: 5.0 },
  alphaforge: { tilt: 0.3, z: 5.0 },
  polystore: { tilt: 0.4, z: 5.0 },
  tiffin: { tilt: 0.32, z: 5.0 },
};

const MORPH_MS = 1500;
const SEND_MS = 2600;
const SEND_END = 1.15; // the shader's last group lands at order*0.85 + 0.15 = 1.0; a little past for the tail
const DEMO_MS = 1400;

const pointVertex = /* glsl */ `
  attribute float aRole;
  attribute float aOrder;
  uniform float uPixelRatio, uScale, uTime, uWave, uSend, uSendOn, uDenied, uLens, uAspect;
  uniform float uDemoOn, uDemo, uDemoFail, uDemoWave;
  uniform vec2 uPointer;
  uniform vec3 uPaper, uMuted, uInk, uAccent, uError;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float unit = clamp(aRole, 0.0, 1.0);
    float core = clamp(aRole - 1.0, 0.0, 1.0);
    vec3 c = mix(uMuted, uInk, unit);
    c = mix(c, mix(uAccent, uError, uDenied), core);
    // The activity wave: work moving through the system in its real order.
    float wave = uWave * smoothstep(0.035, 0.0, abs(fract(uTime * 0.07) - aOrder)) * unit * (1.0 - core);
    // The send: a group turns to the accent the moment its one message lands.
    float landed = uSendOn * step(1.0, (uSend - aOrder * 0.85) / 0.15) * unit * (1.0 - core);
    c = mix(c, uAccent, max(wave, landed));

    // Demo progress: light everything up to uDemo, keep everything past uDemo dimmed.
    float reached = step(aOrder, uDemo + 0.0001);
    float front = smoothstep(0.06, 0.0, abs(uDemo - aOrder));
    float failFront = max(uDemoFail, uDenied) * smoothstep(0.08, 0.0, abs(uDemo - aOrder));
    vec3 dimColor = mix(uMuted, uPaper, 0.45);
    vec3 litColor = mix(mix(uInk, uAccent, 0.25), uAccent, max(unit, core));
    litColor = mix(litColor, uAccent, front * uDemoWave * 0.85);
    vec3 demoColor = mix(dimColor, litColor, reached);
    float errCore = core * max(uDenied, uDemoFail * reached);
    demoColor = mix(demoColor, uError, clamp(max(failFront, errCore), 0.0, 1.0));
    c = mix(c, demoColor, uDemoOn);

    // Depth: farther points sink toward the paper, so the cloud reads as a solid.
    float depth = smoothstep(3.6, 6.8, -mv.z);
    vColor = mix(c, uPaper, depth * 0.6);
    // The lens: the part of the system under the pointer comes forward, so you can read it closely.
    vec2 toPointer = (gl_Position.xy / gl_Position.w - uPointer) * vec2(uAspect, 1.0);
    float lens = uLens * smoothstep(0.34, 0.0, length(toPointer));
    float lensStrength = lens * 0.85 * mix(1.0, 0.35 + 0.65 * reached, uDemoOn);
    vColor = mix(vColor, mix(uInk, uAccent, max(unit, core)), lensStrength);

    float baseSize = 2.0 + 0.6 * unit + 0.8 * core + 1.6 * wave + 2.2 * landed;
    float demoSize = mix(1.75, 2.1 + 0.7 * unit + 0.9 * core + 2.0 * front * uDemoWave + 1.8 * failFront, reached);
    demoSize = max(demoSize, 1.75 + 1.8 * failFront);
    float size = mix(baseSize, demoSize, uDemoOn) * uScale * (1.0 + lens * 0.9);
    gl_PointSize = min(size * uPixelRatio * (5.0 / -mv.z), 14.0 * uPixelRatio);
  }
`;

const packetVertex = /* glsl */ `
  attribute float aOrder;
  uniform float uPixelRatio, uScale, uSend, uDenied;
  varying float vAlpha;
  varying float vDenied;
  void main() {
    float k = clamp((uSend - aOrder * 0.85) / 0.15, 0.0, 1.0);
    float flight = step(0.001, k) * (1.0 - step(0.999, k));
    // A blocked duplicate: a ring bursts out of the phone and falls straight back.
    float bounce = uDenied * (1.0 - uDenied) * 4.0;
    vDenied = (1.0 - flight) * step(0.01, uDenied);
    vAlpha = max(flight, vDenied * min(1.0, uDenied * 2.0));
    vec3 p = flight > 0.5 ? position * k : position * 0.28 * bounce;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (5.0 + vDenied) * uScale * uPixelRatio * (5.0 / -mv.z);
  }
`;

const discFragment = /* glsl */ `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = 1.0 - smoothstep(0.36, 0.5, d);
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor, a);
  }
`;

const packetFragment = /* glsl */ `
  uniform vec3 uAccent, uError;
  varying float vAlpha;
  varying float vDenied;
  void main() {
    float a = (1.0 - smoothstep(0.3, 0.5, length(gl_PointCoord - 0.5))) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(uAccent, uError, vDenied), a);
  }
`;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** A fixed per-point random in 0..1, so each point starts its trip at its own moment. */
const hash = (i: number) => (((i * 2654435761) >>> 0) % 1000) / 1000;

export function createStage(canvas: HTMLCanvasElement, labelLayer: HTMLElement, palette: StagePalette, reducedMotion: boolean): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "low-power" });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches ? 1.5 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);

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
    uPixelRatio: { value: pixelRatio },
    uScale: { value: 1 },
    uTime: { value: 0 },
    uWave: { value: 0 },
    uSend: { value: 0 },
    uSendOn: { value: 1 },
    uDenied: { value: 0 },
    uDemoOn: { value: 0 },
    uDemo: { value: 0 },
    uDemoFail: { value: 0 },
    uDemoWave: { value: 0 },
    uLens: { value: 0 },
    uAspect: { value: 1 },
    uPointer: { value: [0, 0] as [number, number] },
    uPaper: { value: palette.paper },
    uMuted: { value: palette.muted },
    uInk: { value: palette.ink },
    uAccent: { value: palette.accent },
    uError: { value: palette.error },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: pointVertex,
    fragmentShader: discFragment,
    transparent: true,
    depthWrite: false,
  });
  world.add(new Points(geometry, material));

  // The packets: one per group, flying out from the phone when the message is sent.
  const centres = groupCentres();
  const packetGeometry = new BufferGeometry();
  packetGeometry.setAttribute("position", new BufferAttribute(new Float32Array(centres.flat()), 3));
  packetGeometry.setAttribute("aOrder", new BufferAttribute(Float32Array.from(centres, (_, g) => g / (GROUPS - 1)), 1));
  const packetMaterial = new ShaderMaterial({
    uniforms: { uPixelRatio: uniforms.uPixelRatio, uScale: uniforms.uScale, uSend: uniforms.uSend, uDenied: uniforms.uDenied, uAccent: uniforms.uAccent, uError: uniforms.uError },
    vertexShader: packetVertex,
    fragmentShader: packetFragment,
    transparent: true,
    depthWrite: false,
  });
  const packets = new Points(packetGeometry, packetMaterial);
  world.add(packets);

  interface DemoRun {
    start: number;
    from: number;
    to: number;
    durationMs: number;
    failed: boolean;
    onProgress?: (progress: number) => void;
    onDone?: () => void;
  }

  const state = {
    target: "senderrr" as FormationId,
    morphStart: -1,
    sendStart: -1,
    onLanded: (_groups: number) => {},
    demo: null as DemoRun | null,
    ambient: false,
    yawVelocity: 0,
    resettingView: false,
    dragging: false,
    last: performance.now(),
    lensTarget: 0,
  };
  const view = { ...VIEWS.senderrr };
  world.rotation.x = view.tilt;

  function fitDistance(z: number): number {
    // Narrow stages pull the camera back so the widest formation still fits.
    return z * Math.max(1, 1.15 / camera.aspect);
  }

  function resize(): void {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    uniforms.uAspect.value = w / h;
    // Small stages draw smaller points, so dense clusters stay points instead of blots.
    uniforms.uScale.value = Math.min(1, Math.max(0.6, w / 720));
    camera.updateProjectionMatrix();
    camera.position.z = fitDistance(view.z);
    renderOnce();
  }

  function stepMorph(now: number): boolean {
    if (state.morphStart < 0) return false;
    const target = formationOf(state.target);
    const elapsed = reducedMotion ? MORPH_MS * 2 : now - state.morphStart;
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

  function stepSend(now: number): boolean {
    if (state.sendStart < 0) return false;
    const p = reducedMotion ? SEND_END : ((now - state.sendStart) / SEND_MS) * SEND_END;
    uniforms.uSend.value = Math.min(p, SEND_END);
    // Group g lands at order*0.85 + 0.15 (the shader's rule), with order = g / (GROUPS - 1).
    state.onLanded(Math.max(0, Math.min(GROUPS, Math.floor(((p - 0.15) / 0.85) * (GROUPS - 1)) + 1)));
    if (p >= SEND_END) state.sendStart = -1;
    return p < SEND_END;
  }

  function stepDemo(now: number): boolean {
    const run = state.demo;
    if (!run) return false;
    const instant = reducedMotion || run.durationMs <= 0 || Math.abs(run.to - run.from) < 1e-4;
    const raw = instant ? 1 : Math.min(1, Math.max(0, (now - run.start) / run.durationMs));
    const p = run.from + (run.to - run.from) * easeInOut(raw);
    uniforms.uDemo.value = p;
    if (!reducedMotion && !instant) uniforms.uDemoWave.value = 1;
    run.onProgress?.(p);
    if (raw < 1) return true;

    state.demo = null;
    if (run.failed) {
      uniforms.uDemoFail.value = 1;
      if (!reducedMotion) uniforms.uDenied.value = 1;
    }
    if (reducedMotion) uniforms.uDemoWave.value = 0;
    run.onDone?.();
    return false;
  }

  function resetDemoState(): void {
    state.demo = null;
    uniforms.uDemoOn.value = 0;
    uniforms.uDemo.value = 0;
    uniforms.uDemoFail.value = 0;
    uniforms.uDemoWave.value = 0;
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

  function frame(now: number): void {
    const dt = Math.min(0.05, (now - state.last) / 1000);
    state.last = now;
    const morphing = stepMorph(now);
    const sending = stepSend(now);
    const demoing = stepDemo(now);
    uniforms.uDenied.value = Math.max(0, uniforms.uDenied.value - dt * 1.4);
    if (!demoing) uniforms.uDemoWave.value = Math.max(0, uniforms.uDemoWave.value - dt * 4);

    const goal = VIEWS[state.target];
    const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * 3);
    view.tilt += (goal.tilt - view.tilt) * ease;
    view.z += (goal.z - view.z) * ease;
    world.rotation.x = view.tilt;
    camera.position.z = fitDistance(view.z);

    if (state.ambient && !reducedMotion) {
      uniforms.uTime.value += dt;
      if (!state.dragging && !state.resettingView) world.rotation.y += dt * 0.07;
    }
    if (!state.dragging) state.yawVelocity *= Math.exp(-dt * 3);
    world.rotation.y += state.yawVelocity * dt;
    if (state.resettingView) {
      if (reducedMotion) {
        world.rotation.y = 0;
        state.resettingView = false;
      } else {
        world.rotation.y += (0 - world.rotation.y) * (1 - Math.exp(-dt * 6));
        if (Math.abs(world.rotation.y) < 0.002) {
          world.rotation.y = 0;
          state.resettingView = false;
        }
      }
    }

    uniforms.uLens.value += (state.lensTarget - uniforms.uLens.value) * (1 - Math.exp(-dt * 8));

    renderer.render(scene, camera);
    placeLabels(state.morphStart < 0);

    const settling =
      Math.abs(goal.z - view.z) > 0.002 ||
      Math.abs(state.yawVelocity) > 0.002 ||
      state.resettingView ||
      uniforms.uDenied.value > 0 ||
      uniforms.uDemoWave.value > 0 ||
      Math.abs(state.lensTarget - uniforms.uLens.value) > 0.01;
    if (!state.ambient && !morphing && !sending && !demoing && !settling && !state.dragging) renderer.setAnimationLoop(null);
  }

  function wake(): void {
    state.last = performance.now();
    renderer.setAnimationLoop(frame);
  }

  function renderOnce(): void {
    renderer.render(scene, camera);
  }

  // Direct manipulation: a horizontal drag turns the system; vertical drags stay page scrolls.
  let lastX = 0;
  const onDown = (e: PointerEvent) => {
    state.dragging = true;
    state.resettingView = false;
    lastX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
    wake();
  };
  const onMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    uniforms.uPointer.value = [((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1];
    state.lensTarget = 1;
    wake();
    if (!state.dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    world.rotation.y += dx * 0.008;
    state.yawVelocity = dx * 0.4;
  };
  const onUp = (e: PointerEvent) => {
    state.dragging = false;
    if (e.pointerType !== "mouse") state.lensTarget = 0; // a lifted finger leaves no pointer behind
  };
  const onLeave = () => {
    state.lensTarget = 0;
    wake();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  canvas.addEventListener("webglcontextrestored", resize);

  resize();
  uniforms.uWave.value = 0;

  return {
    show(id) {
      const hadDemo = state.demo !== null || uniforms.uDemoOn.value > 0.5;
      resetDemoState();
      if (id === state.target) {
        if (hadDemo) {
          uniforms.uWave.value = id === "senderrr" || reducedMotion ? 0 : 1;
          wake();
        }
        return;
      }
      from.set(current);
      roleFrom.set(roleNow);
      orderAttr.copyArray(formationOf(id).order);
      orderAttr.needsUpdate = true;
      state.target = id;
      state.morphStart = performance.now();
      setLabels(id);
      const isSend = id === "senderrr";
      uniforms.uSendOn.value = isSend ? 1 : 0;
      uniforms.uWave.value = isSend || reducedMotion ? 0 : 1;
      packets.visible = isSend;
      wake();
    },
    deliver(onLanded) {
      state.onLanded = onLanded;
      uniforms.uSend.value = 0;
      state.sendStart = performance.now();
      wake();
    },
    refuse() {
      if (!reducedMotion) uniforms.uDenied.value = 1; // the status line says it either way
      wake();
    },
    runDemo({ from: startP, to: endP, durationMs = DEMO_MS, failed = false, onProgress, onDone }) {
      const clampedFrom = Math.min(1, Math.max(0, startP));
      const clampedTo = Math.min(1, Math.max(0, endP));
      uniforms.uDemoOn.value = 1;
      uniforms.uDemo.value = clampedFrom;
      uniforms.uDemoFail.value = 0;
      uniforms.uWave.value = 0;
      state.demo = {
        start: performance.now(),
        from: clampedFrom,
        to: clampedTo,
        durationMs,
        failed,
        onProgress,
        onDone,
      };
      wake();
    },
    clearDemo() {
      resetDemoState();
      uniforms.uWave.value = state.target === "senderrr" || reducedMotion ? 0 : 1;
      wake();
    },
    rotateBy(deltaYaw) {
      state.resettingView = false;
      if (reducedMotion) {
        world.rotation.y += deltaYaw;
        state.yawVelocity = 0;
      } else {
        world.rotation.y += deltaYaw * 0.25;
        state.yawVelocity += deltaYaw * 2.25;
      }
      wake();
    },
    resetView() {
      world.rotation.y = Math.atan2(Math.sin(world.rotation.y), Math.cos(world.rotation.y));
      state.yawVelocity = 0;
      state.resettingView = true;
      wake();
    },
    setAmbient(on) {
      state.ambient = on;
      if (on) wake();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      labelLayer.replaceChildren();
      geometry.dispose();
      material.dispose();
      packetGeometry.dispose();
      packetMaterial.dispose();
      renderer.dispose();
    },
  };
}
