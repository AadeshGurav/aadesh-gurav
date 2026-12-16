/**
 * Mounts the landing hero's Liquid-Glass Signal Manifold when `[data-hero-canvas]`
 * is present, reads `:root` colour tokens, and manages visibility / reduced-motion lifecycle.
 */
import "../../styles/axis-controls.css";
import type { LandingPalette, LandingSculpture, RGB } from "./hero-scene";

const FALLBACK_PALETTE: LandingPalette = {
  paper: [0.043, 0.102, 0.133],
  muted: [0.561, 0.643, 0.682],
  ink: [0.922, 0.902, 0.867],
  accent: [0.89, 0.502, 0.302],
};

const activeCleanups = new WeakMap<HTMLCanvasElement, () => void>();

function scheduleIdle(cb: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(cb, { timeout: 450 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(cb, 120);
  return () => window.clearTimeout(id);
}

/** Reads `:root` CSS colour tokens (converting OKLCH via 2D canvas) into normalized sRGB triples. */
function readLandingPalette(): LandingPalette {
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) return FALLBACK_PALETTE;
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

  return {
    paper: readToken("--color-paper", FALLBACK_PALETTE.paper),
    muted: readToken("--color-muted", FALLBACK_PALETTE.muted),
    ink: readToken("--color-ink", FALLBACK_PALETTE.ink),
    accent: readToken("--color-accent", FALLBACK_PALETTE.accent),
  };
}

/** Finds `[data-hero-canvas]` within `root` and mounts the Liquid-Glass hero sculpture. */
export function initLandingHero(root: ParentNode = document): void {
  const canvas = root.querySelector<HTMLCanvasElement>("[data-hero-canvas]");
  if (!canvas) return;

  activeCleanups.get(canvas)?.();

  const visual = canvas.closest<HTMLElement>("[data-hero-visual]") ?? root.querySelector<HTMLElement>("[data-hero-visual]");
  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let sculpture: LandingSculpture | null = null;
  let seen = false;
  let tornDown = false;
  let cancelDeferred = () => {};
  const abortController = new AbortController();

  const syncAmbient = () => {
    if (!sculpture || tornDown) return;
    const allowMotion = seen && document.visibilityState === "visible" && !reducedQuery.matches;
    sculpture.setAmbient(allowMotion);
  };

  const onReducedChange = () => {
    sculpture?.setReducedMotion(reducedQuery.matches);
    syncAmbient();
  };

  const intersectionObserver = new IntersectionObserver(([entry]) => {
    seen = Boolean(entry?.isIntersecting);
    syncAmbient();
  });
  intersectionObserver.observe(visual ?? canvas);

  document.addEventListener("visibilitychange", syncAmbient);
  reducedQuery.addEventListener("change", onReducedChange);

  const cleanup = () => {
    if (tornDown) return;
    tornDown = true;
    abortController.abort();
    cancelDeferred();
    intersectionObserver.disconnect();
    document.removeEventListener("visibilitychange", syncAmbient);
    reducedQuery.removeEventListener("change", onReducedChange);
    window.removeEventListener("pagehide", onPageHide);
    sculpture?.dispose();
    sculpture = null;
    if (activeCleanups.get(canvas) === cleanup) activeCleanups.delete(canvas);
  };

  const onPageHide = (event: PageTransitionEvent) => {
    if (!event.persisted) cleanup();
  };
  window.addEventListener("pagehide", onPageHide);
  activeCleanups.set(canvas, cleanup);

  const mountSculpture = async () => {
    if (tornDown || !canvas.isConnected) return;
    try {
      const { createLandingSculpture } = await import("./hero-scene");
      if (tornDown || !canvas.isConnected) {
        cleanup();
        return;
      }
      const created = await createLandingSculpture(canvas, readLandingPalette(), reducedQuery.matches, abortController.signal);
      if (tornDown || !canvas.isConnected) {
        created.dispose();
        cleanup();
        return;
      }
      sculpture = created;
      if (visual) {
        visual.dataset.heroState = "live";
      }
      syncAmbient();
    } catch (error) {
      console.warn("Landing sculpture unavailable, falling back to static visual.", error);
      if (visual) visual.dataset.heroState = "static";
      cleanup();
    }
  };

  const rafId = requestAnimationFrame(() => {
    if (tornDown || !canvas.isConnected) return;
    cancelDeferred = scheduleIdle(() => {
      void mountSculpture();
    });
  });
  cancelDeferred = () => cancelAnimationFrame(rafId);
}
