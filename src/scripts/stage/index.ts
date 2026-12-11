/**
 * Wires the work stage to the page. three.js loads only once the stage is
 * near the viewport and the browser is idle, so the text paints first.
 * Without script or WebGL the page is complete: the captions carry the facts.
 */
import type { FormationId } from "./formations";
import type { RGB, Stage, StagePalette } from "./scene";

const SEND_MS = 2600;

const stageEl = document.querySelector<HTMLElement>("[data-stage]");
if (stageEl) init(stageEl);

function init(el: HTMLElement): void {
  const canvas = el.querySelector<HTMLCanvasElement>("[data-stage-canvas]")!;
  const caption = el.querySelector<HTMLElement>("[data-stage-caption]")!;
  const sendButton = el.querySelector<HTMLButtonElement>("[data-send]")!;
  const newButton = el.querySelector<HTMLButtonElement>("[data-new]")!;
  const status = el.querySelector<HTMLElement>("[data-send-status]")!;
  const loopToggle = el.querySelector<HTMLButtonElement>("[data-loop-toggle]")!;
  const chapters = Array.from(document.querySelectorAll<HTMLElement>("[data-formation]"));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  let stage: Stage | null = null;
  let active: FormationId = "senderrr";
  const ambient = { seen: false, hover: false, held: false };
  const initialStatus = status.textContent ?? "";
  let blocked = 0;
  let deliveredTimer = 0;

  function syncAmbient(): void {
    const run = ambient.seen && !ambient.hover && !ambient.held && !reduced.matches && document.visibilityState === "visible";
    stage?.setAmbient(run);
    loopToggle.textContent = ambient.held ? "Play" : "Pause";
    loopToggle.setAttribute("aria-pressed", String(ambient.held));
  }

  function activate(chapter: HTMLElement): void {
    const id = chapter.dataset.formation as FormationId;
    if (id === active) return;
    active = id;
    el.dataset.active = id;
    caption.textContent = chapter.dataset.caption ?? "";
    stage?.show(id);
  }

  // The chapter crossing the reading line (a band just above the middle) owns the stage.
  const chapterObserver = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && activate(e.target as HTMLElement)),
    { rootMargin: "-38% 0px -58% 0px" },
  );
  chapters.forEach((c) => chapterObserver.observe(c));

  sendButton.addEventListener("click", () => {
    if (!stage) return;
    if (stage.send() === "sent") {
      status.textContent = "Sending one message to 150 groups.";
      window.clearTimeout(deliveredTimer);
      deliveredTimer = window.setTimeout(
        () => {
          if (blocked === 0) status.textContent = "Delivered to 150 of 150 groups, once each.";
          newButton.hidden = false;
        },
        reduced.matches ? 0 : SEND_MS,
      );
      sendButton.textContent = "Send it again";
    } else {
      blocked += 1;
      status.textContent = `The send-lock held. Duplicates blocked: ${blocked}.`;
    }
  });

  newButton.addEventListener("click", () => {
    stage?.reset();
    blocked = 0;
    newButton.hidden = true;
    sendButton.textContent = "Send to 150 groups";
    status.textContent = initialStatus;
    sendButton.focus();
  });

  loopToggle.addEventListener("click", () => {
    ambient.held = !ambient.held;
    syncAmbient();
  });
  el.addEventListener("pointerenter", () => ((ambient.hover = true), syncAmbient()));
  el.addEventListener("pointerleave", () => ((ambient.hover = false), syncAmbient()));
  document.addEventListener("visibilitychange", syncAmbient);
  reduced.addEventListener("change", syncAmbient);

  new IntersectionObserver(([e]) => {
    ambient.seen = e.isIntersecting;
    syncAmbient();
  }).observe(el);

  const load = async () => {
    try {
      const { createStage } = await import("./scene");
      stage = createStage(canvas, readPalette(), reduced.matches);
      el.dataset.state = "live";
      if (active !== "senderrr") stage.show(active);
      syncAmbient();
    } catch (error) {
      // No WebGL (old device, blocked GPU): the captions still tell every system.
      console.warn("Work stage unavailable, showing captions only.", error);
      el.dataset.state = "static";
    }
  };

  const nearObserver = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      nearObserver.disconnect();
      const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      idle(() => void load());
    },
    { rootMargin: "200px" },
  );
  nearObserver.observe(el);
}

/** Reads the page's colour tokens and lets the browser convert OKLCH to sRGB for the shader. */
function readPalette(): StagePalette {
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const styles = getComputedStyle(document.documentElement);
  const rgb = (token: string): RGB => {
    probe.fillStyle = "#000";
    probe.fillStyle = styles.getPropertyValue(token).trim();
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };
  return {
    paper: rgb("--color-paper"),
    muted: rgb("--color-muted"),
    ink: rgb("--color-ink"),
    accent: rgb("--color-accent"),
    error: rgb("--color-error"),
  };
}
