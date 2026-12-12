/**
 * Wires the work stage to the page. three.js loads only once the stage is
 * near the viewport and the browser is idle, so the text paints first.
 * Without script or WebGL the page is complete: the captions carry the facts.
 */
import type { FormationId } from "./formations";
import type { RGB, Stage, StagePalette } from "./scene";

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
  const projects = Array.from(document.querySelectorAll<HTMLElement>("article.project[data-formation]"));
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

  function syncActiveProjectCard(id: FormationId): void {
    for (const card of projects) {
      card.dataset.activeProject = String(card.dataset.formation === id);
    }
  }

  function activate(chapter: HTMLElement): void {
    const id = chapter.dataset.formation as FormationId;
    if (!id || id === active) return;
    active = id;
    el.dataset.active = id;
    caption.textContent = chapter.dataset.caption ?? "";
    syncActiveProjectCard(id);
    stage?.show(id);
  }

  function scrollToTarget(target: HTMLElement): void {
    target.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "center" });
  }

  initFocusGroupFallbacks();
  const ensureVisible = initWorkFilterAndStackLinks(projects, activate, scrollToTarget);
  void ensureVisible;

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

/** Roving-tabindex fallback for toolbars where native focusgroup is unsupported. */
function initFocusGroupFallbacks(): void {
  if ("focusGroup" in HTMLElement.prototype) return;
  for (const bar of document.querySelectorAll<HTMLElement>('[role="toolbar"][focusgroup]')) {
    const items = Array.from(bar.querySelectorAll<HTMLElement>("button, a[href]"));
    if (!items.length) continue;
    items.forEach((item, i) => (item.tabIndex = i === 0 ? 0 : -1));
    bar.addEventListener("focusin", ({ target }) => {
      const hit = target instanceof HTMLElement ? target.closest<HTMLElement>("button, a[href]") : null;
      if (hit && items.includes(hit)) items.forEach((item) => (item.tabIndex = item === hit ? 0 : -1));
    });
    bar.addEventListener("keydown", (event) => {
      const vertical = bar.getAttribute("aria-orientation") === "vertical";
      const rtl = getComputedStyle(bar).direction === "rtl";
      const steps: Record<string, number> = vertical ? { ArrowDown: 1, ArrowUp: -1 } : { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };
      const idx = document.activeElement instanceof HTMLElement ? items.indexOf(document.activeElement) : -1;
      if (idx === -1) return;
      const next = event.key in steps ? (idx + steps[event.key] + items.length) % items.length : event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : -1;
      if (next === -1) return;
      event.preventDefault();
      items[next].focus();
    });
  }
}

/** Filters #work by stack tag, wires Inspect buttons, and jumps from #skills links/popovers. */
function initWorkFilterAndStackLinks(
  projects: HTMLElement[],
  activate: (chapter: HTMLElement) => void,
  scrollToTarget: (target: HTMLElement) => void,
): (target: HTMLElement) => void {
  const filterStatus = document.querySelector<HTMLElement>("[data-filter-status]");
  const clearBtn = document.querySelector<HTMLButtonElement>("[data-filter-clear]");
  const allBtn = document.querySelector<HTMLButtonElement>("[data-filter-all]");
  const techButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-stack-filter]"));
  let currentTech: string | null = null;

  function setFilter(tech: string | null): HTMLElement | null {
    currentTech = tech;
    let shown = 0;
    let firstMatch: HTMLElement | null = null;
    for (const card of projects) {
      const match = tech === null || (card.dataset.stack ?? "").split("|").includes(tech);
      card.hidden = !match;
      card.dataset.match = String(match);
      if (match) {
        shown += 1;
        firstMatch ??= card;
      }
    }
    allBtn?.setAttribute("aria-pressed", String(tech === null));
    techButtons.forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.stackFilter === tech)));
    if (clearBtn) clearBtn.hidden = tech === null;
    if (filterStatus) {
      filterStatus.textContent = tech === null ? `Showing all ${shown} systems` : `Showing ${shown} ${shown === 1 ? "system" : "systems"} using ${tech}`;
    }
    return firstMatch;
  }

  const resetFilter = (refocus: boolean) => {
    const first = setFilter(null);
    if (first) activate(first);
    if (refocus) allBtn?.focus();
  };
  allBtn?.addEventListener("click", () => resetFilter(false));
  clearBtn?.addEventListener("click", () => resetFilter(true));
  techButtons.forEach((btn) => btn.addEventListener("click", () => {
    const tech = btn.dataset.stackFilter ?? null;
    const first = setFilter(currentTech === tech ? null : tech);
    if (first) activate(first);
  }));

  document.querySelectorAll<HTMLButtonElement>("[data-inspect-project]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.inspectProject ?? "");
      if (target) { activate(target); scrollToTarget(target); }
    });
  });

  const hasPopover = "popover" in HTMLElement.prototype;
  const popovers = Array.from(document.querySelectorAll<HTMLElement>(".stack__popover"));
  const closePopovers = (except?: HTMLElement) => popovers.forEach((pop) => {
    if (pop === except) return;
    if (hasPopover && pop.matches(":popover-open")) pop.hidePopover();
    else if (!hasPopover) pop.removeAttribute("data-popover-open");
    document.querySelector<HTMLButtonElement>(`[popovertarget="${pop.id}"]`)?.setAttribute("aria-expanded", "false");
  });

  popovers.forEach((pop) => {
    const trigger = document.querySelector<HTMLButtonElement>(`[popovertarget="${pop.id}"]`);
    if (hasPopover) {
      pop.addEventListener("toggle", (e) => trigger?.setAttribute("aria-expanded", String((e as ToggleEvent).newState === "open")));
    } else if (trigger) {
      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = !pop.hasAttribute("data-popover-open");
        closePopovers(open ? pop : undefined);
        pop.toggleAttribute("data-popover-open", open);
        trigger.setAttribute("aria-expanded", String(open));
        if (!open) return;
        const r = trigger.getBoundingClientRect();
        pop.style.top = `${Math.min(r.bottom + 6, window.innerHeight - 160)}px`;
        pop.style.left = `${Math.max(12, Math.min(r.left, window.innerWidth - 320))}px`;
      });
    }
  });
  if (!hasPopover) {
    document.addEventListener("click", (e) => !(e.target instanceof Element && e.target.closest(".stack__popover")) && closePopovers());
    document.addEventListener("keydown", (e) => e.key === "Escape" && closePopovers());
  }

  document.querySelectorAll<HTMLAnchorElement>("[data-jump-project]").forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = link.dataset.jumpProject ?? "";
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      closePopovers();
      if (target.hidden || (id === "work-more" && currentTech !== null)) setFilter(null);
      if (target.dataset.formation) activate(target);
      scrollToTarget(target);
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-filter-and-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closePopovers();
      const first = setFilter(btn.dataset.filterAndJump ?? null);
      if (first) { activate(first); scrollToTarget(first); }
    });
  });

  return (target: HTMLElement) => { if (target.hidden) setFilter(null); };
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
