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
  const count = el.querySelector<HTMLElement>("[data-send-count]")!;
  const compose = el.querySelector<HTMLFormElement>("[data-compose]")!;
  const message = compose.elements.namedItem("message") as HTMLInputElement;
  const status = el.querySelector<HTMLElement>("[data-send-status]")!;
  const loopToggle = el.querySelector<HTMLButtonElement>("[data-loop-toggle]")!;
  const chapters = Array.from(document.querySelectorAll<HTMLElement>("[data-formation]"));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  let stage: Stage | null = null;
  let active: FormationId = "senderrr";
  const ambient = { seen: false, hover: false, held: false };
  // The send-lock, as Senderrr keys it: one delivery per distinct message, however often Send is pressed.
  const sentKeys = new Set<string>();
  let blocked = 0;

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

  // The chapter crossing the reading line owns the stage. Side by side the line sits just above the
  // middle; on phones the stage pins the top half, so the line sits just below it, where the text is read.
  const sideBySide = window.matchMedia("(min-width: 60rem)").matches;
  const chapterObserver = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && activate(e.target as HTMLElement)),
    { rootMargin: sideBySide ? "-38% 0px -58% 0px" : "-58% 0px -36% 0px" },
  );
  chapters.forEach((c) => chapterObserver.observe(c));

  compose.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = message.value.trim();
    if (!text) {
      status.textContent = "Type a message first.";
      message.focus();
      return;
    }
    if (!stage) return; // the form is shown only once the stage is live
    const key = text.replace(/\s+/g, " ").toLowerCase();
    if (sentKeys.has(key)) {
      blocked += 1;
      count.textContent = "";
      stage.refuse();
      status.textContent = `Blocked by the idempotency key: every group already has this message. Duplicates stopped: ${blocked}. Edit it to send a new one.`;
      return;
    }
    sentKeys.add(key);
    blocked = 0;
    status.textContent = "Delivering to 150 groups.";
    // The live count is for the eye; the status line announces only the start and the end.
    stage.deliver((groups) => {
      count.textContent = groups < 150 ? `${groups} of 150` : "";
      if (groups === 150) status.textContent = "Delivered to 150 of 150 groups, once each. Now press Send again.";
    });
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
      stage = createStage(canvas, el.querySelector<HTMLElement>("[data-stage-labels]")!, readPalette(), reduced.matches);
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
