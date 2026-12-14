/**
 * Mounts the Konkan Coastal Flight playground on any `[data-drive-root]` element,
 * managing lazy Three.js loading, Web Audio synthesis, HUD telemetry, and cleanup.
 */

import { createFlightAudio } from "./audio.ts";
import { attachDriveControls, type DriveControls } from "./controls.ts";
import { FALLBACK_DRIVE_PALETTE, type DrivePalette, type RGB } from "./palette.ts";
import { TRACK_STATIONS } from "./track.ts";
import type { DriveSnapshot, DriveWorld } from "./world.ts";

function readDrivePalette(): DrivePalette {
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) return FALLBACK_DRIVE_PALETTE;
  const styles = getComputedStyle(document.documentElement);

  const readToken = (token: string, fallback: RGB): RGB => {
    const raw = styles.getPropertyValue(token).trim();
    if (!raw) return fallback;
    probe.fillStyle = "#000";
    probe.fillStyle = raw;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };

  const paper2 = readToken("--color-paper-2", FALLBACK_DRIVE_PALETTE.paper2);
  const palette: DrivePalette & { paper3?: RGB } = {
    paper: readToken("--color-paper", FALLBACK_DRIVE_PALETTE.paper),
    paper2,
    paper3: readToken("--color-paper-3", paper2),
    muted: readToken("--color-muted", FALLBACK_DRIVE_PALETTE.muted),
    ink: readToken("--color-ink", FALLBACK_DRIVE_PALETTE.ink),
    accent: readToken("--color-accent", FALLBACK_DRIVE_PALETTE.accent),
    error: readToken("--color-error", FALLBACK_DRIVE_PALETTE.error),
  };
  return palette;
}

function renderStationCard(card: HTMLElement, stationId: string | null): void {
  const station = stationId ? TRACK_STATIONS.find((s) => s.id === stationId) : null;
  if (!station) {
    card.hidden = true;
    return;
  }

  const eyebrow = card.querySelector<HTMLElement>("[data-drive-card-eyebrow]");
  const title = card.querySelector<HTMLElement>("[data-drive-card-title]");
  const summary = card.querySelector<HTMLElement>("[data-drive-card-summary]");
  const detail = card.querySelector<HTMLElement>("[data-drive-card-detail]");
  const stack = card.querySelector<HTMLElement>("[data-drive-card-stack]");
  const link = card.querySelector<HTMLAnchorElement>("[data-drive-card-link]");
  const priv = card.querySelector<HTMLElement>("[data-drive-card-private]");

  if (eyebrow) eyebrow.textContent = station.eyebrow;
  if (title) title.textContent = station.label;
  if (summary) summary.textContent = station.summary;
  if (detail) detail.textContent = station.detail;

  if (stack) {
    const items = station.stack.map((tech) => {
      const li = document.createElement("li");
      li.className = "drive-card__chip";
      li.textContent = tech;
      return li;
    });
    stack.replaceChildren(...items);
  }

  if (link && priv) {
    if (station.private || !station.repoUrl) {
      link.hidden = true;
      priv.hidden = false;
    } else {
      link.hidden = false;
      priv.hidden = true;
      link.href = station.repoUrl;
      link.textContent =
        station.kind === "beacon" ? "Email Aadesh" : `Open ${station.label} on GitHub`;
    }
  }

  card.hidden = false;
}

export function initCoastalDrive(rootEl: HTMLElement): () => void {
  const canvas = rootEl.querySelector<HTMLCanvasElement>("[data-drive-canvas]");
  const labelLayer = rootEl.querySelector<HTMLElement>("[data-drive-labels]");
  const card = rootEl.querySelector<HTMLElement>("[data-drive-card]");
  const speedEl = rootEl.querySelector<HTMLElement>("[data-drive-speed]");
  const altitudeEl = rootEl.querySelector<HTMLElement>("[data-drive-altitude]");
  const boostFill = rootEl.querySelector<HTMLElement>("[data-drive-boost-fill]");
  const ringsEl = rootEl.querySelector<HTMLElement>("[data-drive-rings]");
  const visitedEl = rootEl.querySelector<HTMLElement>("[data-drive-visited]");
  const muteBtn = rootEl.querySelector<HTMLButtonElement>("[data-drive-mute]");
  const startBtn = rootEl.querySelector<HTMLButtonElement>("[data-drive-start]");
  const exitBtn = rootEl.querySelector<HTMLButtonElement>("[data-drive-exit]");
  const resetFlightBtn =
    rootEl.querySelector<HTMLButtonElement>("[data-drive-reset-flight]") ??
    rootEl.querySelector<HTMLButtonElement>("[data-drive-reset-car]");
  const resetCamBtn = rootEl.querySelector<HTMLButtonElement>("[data-drive-reset-cam]");
  const cardCloseBtn = rootEl.querySelector<HTMLButtonElement>("[data-drive-card-close]");
  const warpBtns = Array.from(rootEl.querySelectorAll<HTMLButtonElement>("[data-drive-warp]"));

  if (!canvas || !labelLayer) return () => {};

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
    world?.setActive(visible && document.visibilityState === "visible");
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
    if (boostFill) boostFill.style.transform = `scaleX(${snap.boostEnergy.toFixed(3)})`;
    rootEl.dataset.driveBoosting = String(snap.isBoosting);
    if (ringsEl) ringsEl.textContent = `${snap.ringsCleared}/${snap.totalRings}`;
    if (visitedEl) visitedEl.textContent = `${snap.visitedCount}/${TRACK_STATIONS.length}`;
    pushAudioTelemetry(snap);
  };

  const highlightStation = (stationId: string | null) => {
    warpBtns.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.driveWarp === stationId));
    });
    if (card) renderStationCard(card, stationId);
  };

  const warpTo = (stationId: string) => {
    audio.unlockAndStart();
    setActive(true);
    if (world) {
      world.warpToStation(stationId);
    } else {
      highlightStation(stationId);
    }
  };

  syncMuteButton();

  muteBtn?.addEventListener("click", () => {
    audio.toggleMute();
    if (!audio.isMuted()) audio.unlockAndStart();
    syncMuteButton();
  });

  startBtn?.addEventListener("click", () => {
    audio.unlockAndStart();
    setActive(true);
  });
  exitBtn?.addEventListener("click", () => setActive(false));
  resetFlightBtn?.addEventListener("click", () => world?.resetAircraft());
  resetCamBtn?.addEventListener("click", () => world?.resetCamera());
  cardCloseBtn?.addEventListener("click", () => {
    if (card) card.hidden = true;
  });

  warpBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.driveWarp;
      if (id) warpTo(id);
    });
  });

  labelLayer.addEventListener("click", (e) => {
    const hit = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-station-id]") : null;
    const id = hit?.dataset.stationId;
    if (id) warpTo(id);
  });

  const onReducedChange = () => world?.setReducedMotion(reducedQuery.matches);
  const onVisibility = () => syncState();
  reducedQuery.addEventListener("change", onReducedChange);
  document.addEventListener("visibilitychange", onVisibility);

  const loadWorld = async () => {
    if (world || tornDown) return;
    try {
      const { createDriveWorld } = await import("./world.ts");
      if (tornDown || !canvas.isConnected) return;
      world = createDriveWorld(canvas, labelLayer, readDrivePalette(), reducedQuery.matches, {
        onStationChange: highlightStation,
        onStationDiscovered: () => audio.playStationChord(),
        onRingCleared: (combo) => audio.playRingChime(combo),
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
      console.warn("Konkan Coastal Flight WebGL unavailable; island explorer remains active.", error);
      rootEl.dataset.driveReady = "static";
    }
  };

  const viewObserver = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible && !world) void loadWorld();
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
