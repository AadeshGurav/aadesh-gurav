/**
 * Reusable 3-axis rotation drag controller and pointer attachment for Three.js
 * scenes. Strictly locks object position at (0, 0, 0) across mouse and touch.
 */
import {
  DEFAULT_MAX_PITCH, DEFAULT_SENSITIVITY, clampAbs, clampPitch, computeAxisDragRotation,
  finiteOrZero, isPerimeterRollZone, lockOriginPosition, normalizePointerToCircle,
  shortestAngleDelta, wrapAngle, type AxisMode, type AxisRotatable, type EulerTriple,
} from "./axis-math.ts";

export * from "./axis-math.ts";

export interface AxisDragControllerOptions {
  initialMode?: AxisMode;
  sensitivity?: number;
  damping?: number;
  smoothing?: number;
  maxPitch?: number;
  reducedMotion?: boolean;
  onChange?: () => void;
}

export interface AxisDragController {
  getMode(): AxisMode;
  setMode(mode: AxisMode): void;
  setReducedMotion(reduced: boolean): void;
  isDragging(): boolean;
  isSettled(): boolean;
  getRotation(): EulerTriple;
  getTarget(): EulerTriple;
  getVelocity(): EulerTriple;
  beginDrag(): void;
  applyDelta(delta: EulerTriple, dt?: number): void;
  endDrag(): void;
  reset(): void;
  step(dt: number): boolean;
  applyTo(target: AxisRotatable, baseRotation?: EulerTriple): void;
  subscribe(listener: () => void): () => void;
}

export interface AttachAxisDragOptions extends AxisDragControllerOptions {
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

export interface AxisDragHandle extends AxisDragController {
  dispose(): void;
}

const DEFAULT_DAMPING = 6.5;
const DEFAULT_SMOOTHING = 18;
const MAX_VELOCITY = 12;
const MIN_RADIUS_FOR_ANGLE = 0.15;
const SETTLE_EPS = 0.0005;
const VELOCITY_EPS = 0.002;

/** Creates a stateful 3-axis rotation controller with damping and origin locking. */
export function createAxisDragController(options: AxisDragControllerOptions = {}): AxisDragController {
  let mode: AxisMode = options.initialMode ?? "free";
  let reducedMotion = Boolean(options.reducedMotion);
  const damping = Math.max(0.5, finiteOrZero(options.damping ?? DEFAULT_DAMPING) || DEFAULT_DAMPING);
  const smoothing = Math.max(1, finiteOrZero(options.smoothing ?? DEFAULT_SMOOTHING) || DEFAULT_SMOOTHING);
  const maxPitch = options.maxPitch ?? DEFAULT_MAX_PITCH;

  let dragging = false;
  const current: EulerTriple = [0, 0, 0];
  const target: EulerTriple = [0, 0, 0];
  const velocity: EulerTriple = [0, 0, 0];
  const listeners = new Set<() => void>(options.onChange ? [options.onChange] : []);
  const notify = () => listeners.forEach((fn) => fn());
  const snapCurrent = () => { current[0] = target[0]; current[1] = target[1]; current[2] = target[2]; };

  const isSettled = (): boolean =>
    !dragging &&
    Math.abs(target[0] - current[0]) < SETTLE_EPS &&
    Math.abs(shortestAngleDelta(current[1], target[1])) < SETTLE_EPS &&
    Math.abs(shortestAngleDelta(current[2], target[2])) < SETTLE_EPS &&
    Math.max(Math.abs(velocity[0]), Math.abs(velocity[1]), Math.abs(velocity[2])) < VELOCITY_EPS;

  return {
    getMode: () => mode,
    setMode(nextMode) { if (mode !== nextMode) { mode = nextMode; notify(); } },
    setReducedMotion(reduced) {
      reducedMotion = reduced;
      if (reduced) { velocity.fill(0); snapCurrent(); }
      notify();
    },
    isDragging: () => dragging,
    isSettled,
    getRotation: () => [current[0], current[1], current[2]],
    getTarget: () => [target[0], target[1], target[2]],
    getVelocity: () => [velocity[0], velocity[1], velocity[2]],
    beginDrag() { dragging = true; velocity.fill(0); notify(); },
    applyDelta([drx, dry, drz], dt = 1 / 60) {
      const safeDt = Math.max(0.004, Math.min(0.05, finiteOrZero(dt) || 1 / 60));
      const nextPitch = clampPitch(target[0] + finiteOrZero(drx), maxPitch);
      const samples: EulerTriple = [nextPitch - target[0], finiteOrZero(dry), finiteOrZero(drz)];
      target[0] = nextPitch;
      target[1] = wrapAngle(target[1] + samples[1]);
      target[2] = wrapAngle(target[2] + samples[2]);
      if (reducedMotion) {
        velocity.fill(0);
        snapCurrent();
      } else {
        for (let i = 0; i < 3; i++) velocity[i] = clampAbs(velocity[i] * 0.45 + (samples[i] / safeDt) * 0.55, MAX_VELOCITY);
      }
      notify();
    },
    endDrag() { dragging = false; if (reducedMotion) velocity.fill(0); notify(); },
    reset() { target.fill(0); velocity.fill(0); if (reducedMotion) snapCurrent(); notify(); },
    step(dt) {
      const safeDt = Math.max(0, Math.min(0.05, finiteOrZero(dt)));
      if (reducedMotion) { velocity.fill(0); snapCurrent(); return false; }
      if (!dragging && safeDt > 0) {
        const prevPitch = target[0];
        target[0] = clampPitch(target[0] + velocity[0] * safeDt, maxPitch);
        if (Math.abs(target[0] - prevPitch) < 1e-7 && Math.abs(velocity[0]) > 0) velocity[0] = 0;
        target[1] = wrapAngle(target[1] + velocity[1] * safeDt);
        target[2] = wrapAngle(target[2] + velocity[2] * safeDt);
        const decay = Math.exp(-damping * safeDt);
        for (let i = 0; i < 3; i++) { velocity[i] *= decay; if (Math.abs(velocity[i]) < VELOCITY_EPS) velocity[i] = 0; }
      }
      const alpha = safeDt > 0 ? 1 - Math.exp(-smoothing * safeDt) : 1;
      current[0] = clampPitch(current[0] + (target[0] - current[0]) * alpha, maxPitch);
      current[1] = wrapAngle(current[1] + shortestAngleDelta(current[1], target[1]) * alpha);
      current[2] = wrapAngle(current[2] + shortestAngleDelta(current[2], target[2]) * alpha);
      return !isSettled();
    },
    applyTo(obj, baseRotation = [0, 0, 0]) {
      obj.rotation.x = baseRotation[0] + current[0];
      obj.rotation.y = baseRotation[1] + current[1];
      obj.rotation.z = baseRotation[2] + current[2];
      lockOriginPosition(obj);
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
}

interface TrackedPointer { x: number; y: number; angle: number; radius: number; rollLocked: boolean; }

/** Attaches pointer & touch 3-axis rotation dragging to `canvas` while keeping `target` at origin. */
export function attachAxisDragControls(
  canvas: HTMLCanvasElement,
  target: AxisRotatable,
  options: AttachAxisDragOptions = {},
): AxisDragHandle {
  const controller = createAxisDragController(options);
  const sensitivity = options.sensitivity ?? DEFAULT_SENSITIVITY;
  const pointers = new Map<number, TrackedPointer>();
  let lastTwistAngle = 0;
  let lastMoveTime = performance.now();

  const syncDataset = () => {
    canvas.dataset.axisInteractive = "true";
    canvas.dataset.axisMode = controller.getMode();
    canvas.dataset.axisDragging = String(controller.isDragging());
  };
  canvas.style.pointerEvents = "auto";
  canvas.style.touchAction = "none";
  lockOriginPosition(target);
  syncDataset();

  const twoFingerAngle = () => {
    const [a, b] = Array.from(pointers.values());
    return Math.atan2(b.y - a.y, b.x - a.x);
  };

  const reanchorSingle = () => {
    const entry = pointers.values().next().value;
    if (!entry) return;
    const norm = normalizePointerToCircle(entry.x, entry.y, canvas.getBoundingClientRect());
    entry.angle = norm.angle;
    entry.radius = norm.radius;
    entry.rollLocked = isPerimeterRollZone(norm.nx, norm.ny);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    try { canvas.setPointerCapture?.(e.pointerId); } catch { /* synthetic or detached */ }
    const norm = normalizePointerToCircle(e.clientX, e.clientY, canvas.getBoundingClientRect());
    pointers.set(e.pointerId, {
      x: e.clientX, y: e.clientY, angle: norm.angle, radius: norm.radius,
      rollLocked: isPerimeterRollZone(norm.nx, norm.ny),
    });
    lastMoveTime = performance.now();
    if (pointers.size === 1) { controller.beginDrag(); syncDataset(); options.onDragStart?.(); }
    else if (pointers.size === 2) { lastTwistAngle = twoFingerAngle(); }
  };

  const onPointerMove = (e: PointerEvent) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const now = performance.now();
    const dt = (now - lastMoveTime) / 1000;
    lastMoveTime = now;

    if (pointers.size >= 2) {
      prev.x = e.clientX;
      prev.y = e.clientY;
      const nextTwist = twoFingerAngle();
      const angleDelta = shortestAngleDelta(lastTwistAngle, nextTwist);
      lastTwistAngle = nextTwist;
      controller.applyDelta(computeAxisDragRotation({ mode: "z", dx: 0, dy: 0, angleDelta, sensitivity }), dt);
      lockOriginPosition(target);
      return;
    }

    const curr = normalizePointerToCircle(e.clientX, e.clientY, canvas.getBoundingClientRect());
    const angleDelta = prev.radius > MIN_RADIUS_FOR_ANGLE && curr.radius > MIN_RADIUS_FOR_ANGLE
      ? shortestAngleDelta(prev.angle, curr.angle)
      : undefined;
    controller.applyDelta(
      computeAxisDragRotation({
        mode: controller.getMode(), dx: e.clientX - prev.x, dy: e.clientY - prev.y,
        shiftKey: e.shiftKey, inPerimeter: prev.rollLocked, angleDelta, sensitivity,
      }),
      dt,
    );
    prev.x = e.clientX; prev.y = e.clientY; prev.angle = curr.angle; prev.radius = curr.radius;
    lockOriginPosition(target);
  };

  const finishPointer = (e: PointerEvent) => {
    if (!pointers.has(e.pointerId)) return;
    try { if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    pointers.delete(e.pointerId);
    if (pointers.size === 1) reanchorSingle();
    if (pointers.size === 0 && controller.isDragging()) { controller.endDrag(); syncDataset(); options.onDragEnd?.(); }
  };

  const unsubscribe = controller.subscribe(syncDataset);
  const events: readonly [string, (e: PointerEvent) => void][] = [
    ["pointerdown", onPointerDown], ["pointermove", onPointerMove],
    ["pointerup", finishPointer], ["pointercancel", finishPointer], ["lostpointercapture", finishPointer],
  ];
  events.forEach(([type, fn]) => canvas.addEventListener(type, fn as EventListener));

  return {
    ...controller,
    dispose() {
      pointers.clear();
      unsubscribe();
      events.forEach(([type, fn]) => canvas.removeEventListener(type, fn as EventListener));
      delete canvas.dataset.axisInteractive;
      delete canvas.dataset.axisMode;
      delete canvas.dataset.axisDragging;
    },
  };
}
