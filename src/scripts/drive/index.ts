/**
 * Mounts the Konkan Coastal Flight playground on any `[data-drive-root]` element,
 * managing lazy Three.js loading, Web Audio synthesis, minimized HUD telemetry, and cleanup.
 */

import { createFlightAudio } from "./audio.ts";
import { attachDriveControls, type DriveControls } from "./controls.ts";
import type { DriveSnapshot, DriveWorld } from "./world.ts";

export function initCoastalDrive(rootEl: HTMLElement): () => void {
  const canvas = rootEl.querySelector<HTMLCanvasElement>("[data-drive-canvas]");
  const speedEl = rootEl.querySelector<HTMLElement>("[data-drive-speed]");
  const altitudeEl = rootEl.querySelector<HTMLElement>("[data-drive-altitude]");
  const boostFill = rootEl.querySelector<HTMLElement>("[data-drive-boost-fill]");
  const ringsEl = rootEl.querySelector<HTMLElement>("[data-drive-rings]");
  const muteBtn = rootEl.querySelector<HTMLButtonElement>("[data-drive-mute]");
  const startBtn = rootEl.querySelector<HTMLButtonElement>("[data-drive-start]");
  const exitBtn = rootEl.querySelector<HTMLButtonElement>("[data-drive-exit]");
  const resetFlightBtn =
    rootEl.querySelector<HTMLButtonElement>("[data-drive-reset-car]") ??
    rootEl.querySelector<HTMLButtonElement>("[data-drive-reset-flight]");

  if (!canvas) return () => {};

  const isFullscreen = rootEl.dataset.driveMode === "fullscreen";
  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const audio = createFlightAudio();

  let active = isFullscreen;
  let visible = isFullscreen;
  let tornDown = false;
  let world: DriveWorld | null = null;
  let controls: DriveControls | null = null;

  const isFlightRunning = () => active && visible && document.visibilityState === "visible";

  const pushAudioTelemetry = (snap: DriveSnapshot) => {
    audio.updateTelemetry({
      speedRatio: Math.max(0, snap.speedKts / 260),
      boosting: snap.isBoosting,
      seaSkimming: snap.seaSkimming,
      active: isFlightRunning(),
    });
  };

  const syncMuteButton = () => {
    if (!muteBtn) return;
    const muted = audio.isMuted();
    muteBtn.textContent = muted ? "Music: Off" : "Music: On";
    muteBtn.setAttribute("aria-pressed", String(!muted));
  };

  const syncState = () => {
    rootEl.dataset.driveActive = String(active);
    controls?.syncActive(active);
    world?.setActive(isFlightRunning());
    if (world) {
      pushAudioTelemetry(world.getSnapshot());
    }
  };

  const setActive = (next: boolean) => {
    active = isFullscreen ? true : next;
    syncState();
  };

  const applySnapshot = (snap: DriveSnapshot) => {
    if (speedEl) speedEl.textContent = `${snap.speedKts}`;
    if (altitudeEl) altitudeEl.textContent = `${snap.altitudeM}`;
    if (boostFill instanceof HTMLProgressElement) {
      boostFill.value = Math.round(snap.boostEnergy * 100);
    } else if (boostFill) {
      boostFill.style.transform = `scaleX(${snap.boostEnergy.toFixed(3)})`;
    }
    rootEl.dataset.driveBoosting = String(snap.isBoosting);
    if (ringsEl) ringsEl.textContent = `${snap.ringsCleared}/${snap.totalRings}`;
    pushAudioTelemetry(snap);
  };

  syncMuteButton();

  muteBtn?.addEventListener("click", () => {
    audio.toggleMute();
    if (!audio.isMuted()) audio.unlockAndStart();
    syncMuteButton();
  });

  startBtn?.addEventListener("click", async () => {
    audio.unlockAndStart();
    const label = startBtn.textContent;
    startBtn.textContent = "Loading flight…";
    startBtn.disabled = true;
    await loadWorld();
    startBtn.disabled = false;
    startBtn.textContent = world ? label : "3D flight is unavailable in this browser";
    if (world) setActive(true);
  });
  exitBtn?.addEventListener("click", () => setActive(false));
  resetFlightBtn?.addEventListener("click", () => world?.resetAircraft());

  const onReducedChange = () => world?.setReducedMotion(reducedQuery.matches);
  const onVisibility = () => syncState();
  reducedQuery.addEventListener("change", onReducedChange);
  document.addEventListener("visibilitychange", onVisibility);

  const loadWorld = async () => {
    if (world || tornDown) return;
    try {
      const [{ createDriveWorld }, { readDrivePalette }] = await Promise.all([
        import("./world.ts"),
        import("./palette.ts"),
      ]);
      if (tornDown || !canvas.isConnected) return;
      world = createDriveWorld(canvas, readDrivePalette(), reducedQuery.matches, {
        onRingCleared: (combo) => audio.playRingChime(combo),
        onBuoyPopped: () => audio.playStationChord(),
        onSnapshot: applySnapshot,
      });
      controls = attachDriveControls({
        root: rootEl,
        canvas,
        world,
        isActive: () => active,
        onResetFlight: () => world?.resetAircraft(),
        onUserGesture: () => audio.unlockAndStart(),
      });
      rootEl.dataset.driveReady = "live";
      applySnapshot(world.getSnapshot());
      syncState();
    } catch (error) {
      console.warn("Konkan Coastal Flight WebGL unavailable.", error);
      rootEl.dataset.driveReady = "static";
    }
  };

  const viewObserver = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      syncState();
    },
    { rootMargin: "200px" },
  );
  viewObserver.observe(rootEl);

  if (isFullscreen) {
    void loadWorld();
  }

  return () => {
    if (tornDown) return;
    tornDown = true;
    viewObserver.disconnect();
    reducedQuery.removeEventListener("change", onReducedChange);
    document.removeEventListener("visibilitychange", onVisibility);
    controls?.dispose();
    world?.dispose();
    audio.dispose();
  };
}

document.querySelectorAll<HTMLElement>("[data-drive-root]").forEach((el) => {
  const dispose = initCoastalDrive(el);
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) dispose();
  });
});
