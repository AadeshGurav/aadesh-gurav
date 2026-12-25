/**
 * Keeps the Work list and the stage in step: the project you read, point at or open is the
 * one being drawn. three.js loads once the stage is on screen; without it the list stands alone.
 */
import "../../styles/axis-controls.css";
import type { RGB, Stage, StagePalette } from "./scene";

/** How long a pointer has to stay on a row before the drawing changes. */
const INTENT_MS = 90;
/** How long a chosen project keeps the stage while the page scrolls to it. */
const HOLD_MS = 1000;

const stageEl = document.querySelector<HTMLElement>("[data-stage]");
if (stageEl) init(stageEl);

function init(el: HTMLElement): void {
  const q = <T extends Element>(sel: string, root: ParentNode = el) => root.querySelector<T>(sel)!;
  const work = q<HTMLElement>("#work", document);
  const legends = new Map(Array.from(el.querySelectorAll<HTMLElement>("[data-legend]"), (l) => [l.dataset.legend!, l]));
  const projects = Array.from(work.querySelectorAll<HTMLElement>("article.project"));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sideBySide = window.matchMedia("(min-width: 60rem)");
  let active = projects.find((p) => p.classList.contains("is-active"))!;
  let stage: Stage | null = null;
  const ambient = { seen: false, hover: false };

  /* ── Which project is drawn ── */

  const showing = () => projects.filter((p) => !p.hidden);

  let heldUntil = 0;
  function activate(project: HTMLElement, hold = true): void {
    if (hold) heldUntil = performance.now() + HOLD_MS;
    if (project !== active) el.querySelectorAll(".is-lit").forEach((li) => li.classList.remove("is-lit"));
    active = project;
    projects.forEach((p) => p.classList.toggle("is-active", p === project));
    legends.forEach((legend, id) => legend.classList.toggle("is-on", id === project.id));
    const list = showing();
    q("[data-stage-name]").textContent = q("h4", project).textContent!.split(" — ")[0];
    q("[data-stage-count]").textContent = `${list.indexOf(project) + 1} of ${list.length}`;
    stage?.show(project.id);
  }

  let intent = 0;
  let pending: HTMLElement | null = null;
  const settle = (project: HTMLElement | null) => {
    if (project === pending) return;
    pending = project;
    clearTimeout(intent);
    if (project) intent = window.setTimeout(() => { pending = null; activate(project); }, INTENT_MS);
  };
  work.addEventListener("pointermove", (e) => {
    // A row that scrolls under a resting pointer is not being pointed at.
    if (e.pointerType === "touch" || (e.movementX === 0 && e.movementY === 0)) return;
    const project = (e.target as Element).closest<HTMLElement>("article.project");
    settle(project === active ? null : project);
  });
  /**
   * Scrolling reads down the list: while the stage is pinned, the reading line moves from the middle
   * of the first project to the middle of the last, so each gets its turn with the drawing in view.
   */
  let queued = false;
  function follow(): void {
    queued = false;
    if (!sideBySide.matches || !ambient.seen || performance.now() < heldUntil) return;
    const [top, stageBox, list] = [q("h2", work), el, q(".work", work)].map((n) => n.getBoundingClientRect());
    const travel = list.bottom - top.top - stageBox.height;
    const read = travel > 0 ? Math.min(1, Math.max(0, (stageBox.top - top.top) / travel)) : 0;
    const rows = showing();
    const [from, to] = [rows[0], rows.at(-1)!].map((p) => p.getBoundingClientRect().top + p.offsetHeight / 2);
    activate(rows.findLast((p) => p.getBoundingClientRect().top <= from + read * (to - from))!, false);
  }
  window.addEventListener("scroll", () => {
    if (!queued) requestAnimationFrame(follow);
    queued = true;
  }, { passive: true });
  projects.forEach((project) => project.addEventListener("focusin", () => activate(project)));
  el.querySelectorAll<HTMLElement>("[data-stage-step]").forEach((button) =>
    button.addEventListener("click", () => {
      const list = showing();
      activate(list[(list.indexOf(active) + Number(button.dataset.stageStep) + list.length) % list.length]);
    }),
  );

  /** A link straight to one project opens it. */
  const openTarget = () => {
    const project = projects.find((p) => p.id === location.hash.slice(1));
    if (!project) return;
    q<HTMLDetailsElement>("details", project).open = true;
    activate(project);
  };
  openTarget();
  window.addEventListener("hashchange", openTarget);

  /* ── Filtering, from the tools in the Stack section ── */

  const status = q("[data-filter-status]", work);
  const clear = q<HTMLButtonElement>("[data-filter-clear]", work);
  function filter(tech: string | null): void {
    projects.forEach((p) => (p.hidden = tech !== null && !p.dataset.stack!.split("|").includes(tech)));
    work.querySelectorAll<HTMLElement>("[data-work-group]").forEach((g) => (g.hidden = !g.querySelector("article.project:not([hidden])")));
    const count = projects.filter((p) => !p.hidden).length;
    status.textContent = tech ? `${count} ${count === 1 ? "project uses" : "projects use"} ${tech}` : "";
    clear.hidden = tech === null;
    activate(active.hidden ? showing()[0] ?? active : active);
  }
  clear.addEventListener("click", () => {
    filter(null);
    q<HTMLElement>("summary", projects[0]).focus({ preventScroll: true });
  });
  document.querySelectorAll<HTMLAnchorElement>("[data-filter-and-jump]").forEach((link) =>
    link.addEventListener("click", () => filter(link.dataset.filterAndJump!)),
  );

  /* ── The drawing ── */

  const syncAmbient = () =>
    stage?.setAmbient(ambient.seen && !ambient.hover && !reduced.matches && document.visibilityState === "visible");
  const light = (part: number) =>
    legends.get(active.id)!.querySelectorAll("li").forEach((li, n) => li.classList.toggle("is-lit", n === part));

  async function load(): Promise<void> {
    try {
      const { createStage } = await import("./scene");
      stage = createStage(q("[data-stage-canvas]"), q("[data-stage-balloons]"), readPalette(), reduced.matches, active.id, light);
      syncAmbient();
    } catch (error) {
      console.warn("Work stage unavailable, showing the list alone.", error);
      el.dataset.state = "static";
    }
  }

  legends.forEach((legend) =>
    legend.querySelectorAll("li").forEach((li, n) => {
      li.addEventListener("pointerenter", () => stage?.point(n));
      li.addEventListener("pointerleave", () => stage?.point(-1));
    }),
  );
  const view = q<HTMLElement>(".stage__view");
  view.addEventListener("pointerenter", () => ((ambient.hover = true), syncAmbient()));
  view.addEventListener("pointerleave", () => ((ambient.hover = false), syncAmbient()));
  document.addEventListener("visibilitychange", syncAmbient);
  reduced.addEventListener("change", () => { stage?.setReducedMotion(reduced.matches); syncAmbient(); });
  new IntersectionObserver(([e]) => ((ambient.seen = e.isIntersecting), syncAmbient())).observe(view);

  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    (window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 200)))(() => void load());
  }, { threshold: 0.3 });
  near.observe(view);
}

/** Reads the page's colour tokens and lets the browser convert OKLCH to sRGB for the shader. */
function readPalette(): StagePalette {
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const styles = getComputedStyle(document.documentElement);
  const rgb = (token: string): RGB => {
    probe.fillStyle = styles.getPropertyValue(token).trim();
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };
  return { muted: rgb("--color-muted"), ink: rgb("--color-ink"), accent: rgb("--color-accent") };
}
