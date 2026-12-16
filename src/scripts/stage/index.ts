/**
 * Wires the passive work stage, scroll/hover/focus formation morphing, and stack filters.
 * three.js loads lazily once the stage nears the viewport; without script, captions carry every fact.
 */
import "../../styles/axis-controls.css";
import type { FormationId } from "./formations";
import type { RGB, Stage, StagePalette } from "./scene";

const stageEl = document.querySelector<HTMLElement>("[data-stage]");
if (stageEl) init(stageEl);

function init(el: HTMLElement): void {
  const q = <T extends Element>(sel: string) => el.querySelector<T>(sel)!;
  const canvas = q<HTMLCanvasElement>("[data-stage-canvas]");
  const caption = q<HTMLElement>("[data-stage-caption]");
  const chapters = Array.from(document.querySelectorAll<HTMLElement>("[data-formation]"));
  const projects = Array.from(document.querySelectorAll<HTMLElement>("article.project[data-formation]"));
  const allCards = Array.from(document.querySelectorAll<HTMLElement>("article.project"));
  const workGroups = Array.from(document.querySelectorAll<HTMLElement>("[data-work-group]"));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  const firstFormation = projects[0]?.dataset.formation as FormationId | undefined;
  let stage: Stage | null = null;
  let active: FormationId = (el.dataset.active || firstFormation || "autoballooning") as FormationId;
  let scrollLockUntil = 0;
  let loadStarted = false;
  let nearObserver: IntersectionObserver | null = null;
  const ambient = { seen: false, hover: false };

  const syncAmbient = () => {
    const run = ambient.seen && !ambient.hover && !reduced.matches && document.visibilityState === "visible";
    stage?.setAmbient(run);
  };
  const onReducedChange = () => {
    stage?.setReducedMotion(reduced.matches);
    syncAmbient();
  };

  const load = async () => {
    try {
      const { createStage } = await import("./scene");
      const bootFormation = active;
      stage = createStage(canvas, q<HTMLElement>("[data-stage-labels]"), readPalette(), reduced.matches, bootFormation);
      el.dataset.state = "live";
      if (active !== bootFormation) stage.show(active);
      syncAmbient();
    } catch (error) {
      console.warn("Work stage unavailable, showing captions only.", error);
      el.dataset.state = "static";
    }
  };

  const ensureLoaded = (): void => {
    if (loadStarted) return;
    loadStarted = true;
    nearObserver?.disconnect();
    void load();
  };

  function activate(chapter: HTMLElement): void {
    const id = chapter.dataset.formation as FormationId;
    if (!id || id === active) return;
    active = id;
    el.dataset.active = id;
    if (caption) caption.textContent = chapter.dataset.caption ?? "";
    projects.forEach((c) => (c.dataset.activeProject = String(c.dataset.formation === id)));
    stage?.show(id);
  }

  const scrollToTarget = (target: HTMLElement) => {
    scrollLockUntil = reduced.matches ? 0 : performance.now() + 700;
    target.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "center" });
  };

  initFocusGroupFallbacks();
  initWorkFilterAndStackLinks(allCards, projects, workGroups, () => active, activate, scrollToTarget, ensureLoaded);

  const sideBySide = window.matchMedia("(min-width: 60rem)").matches;
  const chapterObserver = new IntersectionObserver(
    (entries) => performance.now() >= scrollLockUntil && entries.forEach((e) => e.isIntersecting && activate(e.target as HTMLElement)),
    { rootMargin: sideBySide ? "-38% 0px -58% 0px" : "-58% 0px -36% 0px" },
  );
  chapters.forEach((c) => chapterObserver.observe(c));

  projects.forEach((project) => {
    project.addEventListener("pointerenter", () => {
      ensureLoaded();
      activate(project);
    });
    project.addEventListener("focusin", () => {
      ensureLoaded();
      activate(project);
    });
  });

  el.querySelectorAll<HTMLElement>("[data-stage-prev], [data-stage-next]").forEach((btn) =>
    btn.addEventListener("click", ensureLoaded),
  );

  el.addEventListener("pointerenter", () => ((ambient.hover = true), syncAmbient()));
  el.addEventListener("pointerleave", () => ((ambient.hover = false), syncAmbient()));
  document.addEventListener("visibilitychange", syncAmbient);
  reduced.addEventListener("change", onReducedChange);
  new IntersectionObserver(([e]) => ((ambient.seen = e.isIntersecting), syncAmbient())).observe(el);

  nearObserver = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting || loadStarted) return;
      nearObserver?.disconnect();
      (window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200)))(ensureLoaded);
    },
    { threshold: 0.35 },
  );
  nearObserver.observe(el);
}

/** Roving-tabindex fallback for toolbars where native focusgroup is unsupported. */
function initFocusGroupFallbacks(): void {
  if ("focusGroup" in HTMLElement.prototype) return;
  document.querySelectorAll<HTMLElement>('[role="toolbar"][focusgroup]').forEach((bar) => {
    const visible = () => Array.from(bar.querySelectorAll<HTMLElement>("button, a[href]")).filter((b) => b.offsetParent !== null);
    visible().forEach((b, i) => (b.tabIndex = i === 0 ? 0 : -1));
    bar.addEventListener("focusin", ({ target }) => {
      const items = visible(), hit = target instanceof HTMLElement ? target.closest<HTMLElement>("button, a[href]") : null;
      if (hit && items.includes(hit)) items.forEach((b) => (b.tabIndex = b === hit ? 0 : -1));
    });
    bar.addEventListener("keydown", (e) => {
      const items = visible(), rtl = getComputedStyle(bar).direction === "rtl";
      const steps: Record<string, number> = bar.getAttribute("aria-orientation") === "vertical"
        ? { ArrowDown: 1, ArrowUp: -1 } : { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };
      const idx = document.activeElement instanceof HTMLElement ? items.indexOf(document.activeElement) : -1;
      const next = idx === -1 || !items.length ? -1 : e.key in steps ? (idx + steps[e.key] + items.length) % items.length : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : -1;
      if (next !== -1) { e.preventDefault(); items[next].focus(); }
    });
  });
}

/** Filters #work by stack tag and jumps from #skills links/popovers. */
function initWorkFilterAndStackLinks(
  allCards: HTMLElement[], stageProjects: HTMLElement[], workGroups: HTMLElement[],
  getActive: () => FormationId, activate: (chapter: HTMLElement) => void,
  scrollToTarget: (target: HTMLElement) => void, ensureLoaded: () => void,
): void {
  const filterStatus = document.querySelector<HTMLElement>("[data-filter-status]"), clearBtn = document.querySelector<HTMLButtonElement>("[data-filter-clear]");
  const allBtn = document.querySelector<HTMLButtonElement>("[data-filter-all]"), techBtns = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-stack-filter]"));
  let currentTech: string | null = null;

  const setFilter = (tech: string | null): HTMLElement | null => {
    currentTech = tech; let shown = 0, firstMatch: HTMLElement | null = null;
    for (const card of allCards) {
      const match = tech === null || (card.dataset.stack ?? "").split("|").includes(tech);
      card.hidden = !match; card.dataset.match = String(match);
      if (match) { shown += 1; firstMatch ??= card; }
    }
    for (const group of workGroups) {
      const groupCards = Array.from(group.querySelectorAll<HTMLElement>("article.project"));
      group.hidden = !groupCards.some((card) => card.dataset.match !== "false");
    }
    allBtn?.setAttribute("aria-pressed", String(tech === null));
    techBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.stackFilter === tech)));
    if (clearBtn) clearBtn.hidden = tech === null;
    if (filterStatus) filterStatus.textContent = tech === null ? `Showing all ${shown} systems` : `Showing ${shown} ${shown === 1 ? "system" : "systems"} using ${tech}`;
    return firstMatch;
  };
  const applyFilter = (tech: string | null, refocus = false) => {
    const first = setFilter(tech);
    if (first && !stageProjects.some((p) => !p.hidden && p.dataset.formation === getActive())) {
      const nextStage = stageProjects.find((p) => !p.hidden);
      if (nextStage) activate(nextStage);
    }
    if (refocus) allBtn?.focus();
    return first;
  };
  allBtn?.addEventListener("click", () => applyFilter(null));
  clearBtn?.addEventListener("click", () => applyFilter(null, true));
  techBtns.forEach((b) =>
    b.addEventListener("click", () => {
      ensureLoaded();
      applyFilter(currentTech === (b.dataset.stackFilter ?? null) ? null : (b.dataset.stackFilter ?? null));
    }),
  );

  const hasPopover = "popover" in HTMLElement.prototype, popovers = Array.from(document.querySelectorAll<HTMLElement>(".stack__popover"));
  const closePopovers = (except?: HTMLElement) => popovers.forEach((pop) => {
    if (pop === except) return;
    if (hasPopover && pop.matches(":popover-open")) pop.hidePopover(); else if (!hasPopover) pop.removeAttribute("data-popover-open");
    document.querySelector<HTMLButtonElement>(`[popovertarget="${pop.id}"]`)?.setAttribute("aria-expanded", "false");
  });
  popovers.forEach((pop) => {
    const trigger = document.querySelector<HTMLButtonElement>(`[popovertarget="${pop.id}"]`);
    if (hasPopover) pop.addEventListener("toggle", (e) => trigger?.setAttribute("aria-expanded", String((e as ToggleEvent).newState === "open")));
    else if (trigger) trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = !pop.hasAttribute("data-popover-open");
      closePopovers(open ? pop : undefined); pop.toggleAttribute("data-popover-open", open); trigger.setAttribute("aria-expanded", String(open));
      if (!open) return;
      const r = trigger.getBoundingClientRect();
      pop.style.top = `${Math.min(r.bottom + 6, window.innerHeight - 160)}px`;
      pop.style.left = `${Math.max(12, Math.min(r.left, window.innerWidth - 320))}px`;
    });
  });
  if (!hasPopover) {
    document.addEventListener("click", (e) => !(e.target instanceof Element && e.target.closest(".stack__popover")) && closePopovers());
    document.addEventListener("keydown", (e) => e.key === "Escape" && closePopovers());
  }
  document.querySelectorAll<HTMLAnchorElement>("[data-jump-project]").forEach((link) =>
    link.addEventListener("click", (e) => {
      const id = link.dataset.jumpProject ?? "", target = document.getElementById(id);
      if (!target) return;
      e.preventDefault(); closePopovers(); ensureLoaded();
      if (target.hidden) setFilter(null);
      if (target.dataset.formation) activate(target);
      scrollToTarget(target);
    }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-filter-and-jump]").forEach((b) =>
    b.addEventListener("click", () => {
      closePopovers();
      ensureLoaded();
      const first = setFilter(b.dataset.filterAndJump ?? null);
      if (first) {
        if (first.dataset.formation) activate(first);
        scrollToTarget(first);
      }
    }),
  );
}

/** Reads the page's colour tokens and lets the browser convert OKLCH to sRGB for the shader. */
function readPalette(): StagePalette {
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!, styles = getComputedStyle(document.documentElement);
  const rgb = (token: string): RGB => {
    probe.fillStyle = "#000"; probe.fillStyle = styles.getPropertyValue(token).trim(); probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };
  return { paper: rgb("--color-paper"), muted: rgb("--color-muted"), ink: rgb("--color-ink"), accent: rgb("--color-accent"), error: rgb("--color-error") };
}
