/**
 * Wires the work stage, interactive system demos, stack filters, and keyboard controls.
 * three.js loads lazily once the stage nears the viewport; without script, captions carry every fact.
 */
import type { Demo } from "./demos";
import { DEMOS, stepsReached } from "./demos";
import type { FormationId } from "./formations";
import type { RGB, Stage as BaseStage, StagePalette } from "./scene";

interface DemoRunOptions {
  from: number; to: number; durationMs?: number; failed?: boolean;
  onProgress?: (progress: number) => void; onDone?: () => void;
}
interface Stage extends BaseStage {
  runDemo(options: DemoRunOptions): void; clearDemo(): void;
  rotateBy(deltaYaw: number): void; resetView(): void;
}

const stageEl = document.querySelector<HTMLElement>("[data-stage]");
if (stageEl) init(stageEl);

function init(el: HTMLElement): void {
  const q = <T extends Element>(sel: string) => el.querySelector<T>(sel)!;
  const canvas = q<HTMLCanvasElement>("[data-stage-canvas]"), caption = q<HTMLElement>("[data-stage-caption]");
  const count = q<HTMLElement>("[data-send-count]"), compose = q<HTMLFormElement>("[data-compose]");
  const message = compose.elements.namedItem("message") as HTMLInputElement;
  const sendStatus = q<HTMLElement>("[data-send-status]"), loopToggle = q<HTMLButtonElement>("[data-loop-toggle]");
  const prevBtn = q<HTMLButtonElement>("[data-stage-prev]"), nextBtn = q<HTMLButtonElement>("[data-stage-next]");
  const resetViewBtn = q<HTMLButtonElement>("[data-stage-reset]"), indexEl = q<HTMLElement>("[data-stage-index]");
  const chapters = Array.from(document.querySelectorAll<HTMLElement>("[data-formation]"));
  const projects = Array.from(document.querySelectorAll<HTMLElement>("article.project[data-formation]"));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  let stage: Stage | null = null, active: FormationId = "senderrr", scrollLockUntil = 0, blocked = 0;
  const ambient = { seen: false, hover: false, held: false }, sentKeys = new Set<string>();
  const demoCtl = initDemoRunner(el, () => stage);

  const syncAmbient = () => {
    const run = ambient.seen && !ambient.hover && !ambient.held && !reduced.matches && document.visibilityState === "visible";
    stage?.setAmbient(run);
    loopToggle.textContent = ambient.held ? "Play" : "Pause";
    loopToggle.setAttribute("aria-pressed", String(ambient.held));
  };

  function activate(chapter: HTMLElement): void {
    const id = chapter.dataset.formation as FormationId;
    if (!id || id === active) return;
    active = id; el.dataset.active = id; caption.textContent = chapter.dataset.caption ?? "";
    const idx = Math.max(0, projects.findIndex((p) => p.dataset.formation === id));
    indexEl.textContent = `${idx + 1} / ${projects.length}`;
    prevBtn.setAttribute("aria-disabled", String(idx <= 0));
    nextBtn.setAttribute("aria-disabled", String(idx >= projects.length - 1));
    projects.forEach((c) => (c.dataset.activeProject = String(c.dataset.formation === id)));
    demoCtl.sync(id);
    stage?.show(id);
  }

  const scrollToTarget = (target: HTMLElement) => {
    scrollLockUntil = reduced.matches ? 0 : performance.now() + 700;
    target.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "center" });
  };

  initFocusGroupFallbacks();
  const ensureVisible = initWorkFilterAndStackLinks(projects, () => active, activate, scrollToTarget);

  const stepProject = (delta: -1 | 1) => {
    const idx = Math.max(0, projects.findIndex((p) => p.dataset.formation === active));
    const target = projects[Math.max(0, Math.min(projects.length - 1, idx + delta))];
    if (!target || target.dataset.formation === active) return;
    ensureVisible(target); activate(target); scrollToTarget(target);
  };
  prevBtn.addEventListener("click", () => prevBtn.getAttribute("aria-disabled") !== "true" && stepProject(-1));
  nextBtn.addEventListener("click", () => nextBtn.getAttribute("aria-disabled") !== "true" && stepProject(1));
  resetViewBtn.addEventListener("click", () => stage?.resetView());
  canvas.addEventListener("keydown", (e) => {
    if (!stage) return;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => stage!.rotateBy(-0.28), ArrowRight: () => stage!.rotateBy(0.28),
      r: () => stage!.resetView(), R: () => stage!.resetView(),
    };
    if (e.key in keys) { e.preventDefault(); keys[e.key](); }
  });

  const sideBySide = window.matchMedia("(min-width: 60rem)").matches;
  const chapterObserver = new IntersectionObserver(
    (entries) => performance.now() >= scrollLockUntil && entries.forEach((e) => e.isIntersecting && activate(e.target as HTMLElement)),
    { rootMargin: sideBySide ? "-38% 0px -58% 0px" : "-58% 0px -36% 0px" },
  );
  chapters.forEach((c) => chapterObserver.observe(c));

  compose.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = message.value.trim();
    if (!text) { sendStatus.textContent = "Type a message first."; message.focus(); return; }
    if (!stage) return;
    const key = text.replace(/\s+/g, " ").toLowerCase();
    if (sentKeys.has(key)) {
      count.textContent = ""; stage.refuse();
      sendStatus.textContent = `Blocked by the idempotency key: every group already has this message. Duplicates stopped: ${++blocked}. Edit it to send a new one.`;
      return;
    }
    sentKeys.add(key); blocked = 0; sendStatus.textContent = "Delivering to 150 groups.";
    stage.deliver((groups) => {
      count.textContent = groups < 150 ? `${groups} of 150` : "";
      if (groups === 150) sendStatus.textContent = "Delivered to 150 of 150 groups, once each. Now press Send again.";
    });
  });

  loopToggle.addEventListener("click", () => ((ambient.held = !ambient.held), syncAmbient()));
  el.addEventListener("pointerenter", () => ((ambient.hover = true), syncAmbient()));
  el.addEventListener("pointerleave", () => ((ambient.hover = false), syncAmbient()));
  document.addEventListener("visibilitychange", syncAmbient);
  reduced.addEventListener("change", syncAmbient);
  new IntersectionObserver(([e]) => ((ambient.seen = e.isIntersecting), syncAmbient())).observe(el);

  const load = async () => {
    try {
      const { createStage } = await import("./scene");
      stage = createStage(canvas, q<HTMLElement>("[data-stage-labels]"), readPalette(), reduced.matches) as Stage;
      el.dataset.state = "live";
      if (active !== "senderrr") stage.show(active);
      demoCtl.sync(active); syncAmbient();
    } catch (error) {
      console.warn("Work stage unavailable, showing captions only.", error);
      el.dataset.state = "static";
    }
  };
  const nearObserver = new IntersectionObserver(
    ([e]) => e.isIntersecting && (nearObserver.disconnect(), (window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200)))(() => void load())),
    { rootMargin: "200px" },
  );
  nearObserver.observe(el);
}

/** Drives the hands-on demo panel for the five non-Senderrr systems. */
function initDemoRunner(el: HTMLElement, getStage: () => Stage | null): { sync: (id: FormationId) => void } {
  const q = <T extends Element>(sel: string) => el.querySelector<T>(sel)!;
  const introEl = q<HTMLElement>("[data-demo-intro]"), optWrap = q<HTMLElement>("[data-demo-option-wrap]");
  const optInput = q<HTMLInputElement>("[data-demo-option]"), optLabel = q<HTMLElement>("[data-demo-option-label]");
  const stepsEl = q<HTMLOListElement>("[data-demo-steps]"), actionBtn = q<HTMLButtonElement>("[data-demo-action]");
  const resetBtn = q<HTMLButtonElement>("[data-demo-reset]"), timerEl = q<HTMLElement>("[data-demo-timer]"), statusEl = q<HTMLElement>("[data-demo-status]");
  let demo: Demo | null = null, phaseIdx = 0, progress = 0, running = false, runToken = 0, timerId: number | null = null, stepNodes: HTMLLIElement[] = [];

  const stopTimer = () => { if (timerId !== null) { clearInterval(timerId); timerId = null; } timerEl.hidden = true; timerEl.textContent = ""; };
  const paintSteps = (p: number, failedAt = false) => {
    if (!demo) return;
    const n = stepsReached(demo, p);
    stepNodes.forEach((li, i) => {
      li.dataset.reached = String(i < n); li.toggleAttribute("data-failed-at", failedAt && i === n);
      if (i < n && i === n - 1) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
  };
  const resetState = (clearStatus: boolean, clearStage: boolean) => {
    runToken += 1; stopTimer(); phaseIdx = 0; progress = 0; running = false;
    actionBtn.removeAttribute("aria-disabled"); resetBtn.hidden = true;
    if (clearStatus) statusEl.textContent = "";
    if (clearStage) getStage()?.clearDemo();
    if (!demo) return;
    actionBtn.hidden = false; actionBtn.textContent = demo.phases[0].button; paintSteps(-1);
  };
  const startWindow = (seconds: number, token: number) => {
    stopTimer(); let left = seconds; timerEl.hidden = false; timerEl.textContent = `${left}s left to approve`;
    timerId = window.setInterval(() => {
      if (token !== runToken) return stopTimer();
      if (--left > 0) { timerEl.textContent = `${left}s left to approve`; return; }
      const expired = demo?.expired ?? "Approval window expired.";
      resetState(false, true); getStage()?.refuse(); statusEl.textContent = expired;
    }, 1000);
  };

  actionBtn.addEventListener("click", () => {
    const stage = getStage(), phase = demo?.phases[phaseIdx];
    if (!demo || !stage || !phase || running || actionBtn.getAttribute("aria-disabled") === "true") return;
    stopTimer();
    const token = ++runToken, fail = Boolean(phase.failed && optInput.checked), to = fail ? phase.failed!.to : phase.to;
    running = true; actionBtn.setAttribute("aria-disabled", "true"); resetBtn.hidden = false; statusEl.textContent = phase.start;
    if (phase.restart) paintSteps(-1);
    stage.runDemo({
      from: phase.restart ? 0 : progress, to, failed: fail,
      onProgress: (p) => token === runToken && paintSteps(p),
      onDone: () => {
        if (token !== runToken || !demo) return;
        running = false; progress = to; actionBtn.removeAttribute("aria-disabled");
        paintSteps(to, fail); statusEl.textContent = fail ? phase.failed!.done : phase.done;
        if (++phaseIdx < demo.phases.length) { actionBtn.textContent = demo.phases[phaseIdx].button; if (phase.window) startWindow(phase.window, token); }
        else { actionBtn.hidden = true; if (document.activeElement === actionBtn) resetBtn.focus(); }
      },
    });
  });
  resetBtn.addEventListener("click", () => { resetState(true, true); actionBtn.focus(); });
  optInput.addEventListener("change", () => !running && phaseIdx > 0 && resetState(true, true));
  return {
    sync: (id) => {
      demo = DEMOS[id] ?? null;
      if (!demo) { stopTimer(); runToken += 1; return; }
      introEl.textContent = demo.intro; optWrap.hidden = !demo.option; optInput.checked = false; optLabel.textContent = demo.option ?? "";
      stepNodes = demo.steps.map((s) => Object.assign(document.createElement("li"), { textContent: s.text }));
      stepsEl.replaceChildren(...stepNodes); resetState(true, false);
    },
  };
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

/** Filters #work by stack tag, wires Inspect buttons, and jumps from #skills links/popovers. */
function initWorkFilterAndStackLinks(
  projects: HTMLElement[], getActive: () => FormationId,
  activate: (chapter: HTMLElement) => void, scrollToTarget: (target: HTMLElement) => void,
): (target: HTMLElement) => void {
  const filterStatus = document.querySelector<HTMLElement>("[data-filter-status]"), clearBtn = document.querySelector<HTMLButtonElement>("[data-filter-clear]");
  const allBtn = document.querySelector<HTMLButtonElement>("[data-filter-all]"), techBtns = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-stack-filter]"));
  let currentTech: string | null = null;

  const setFilter = (tech: string | null): HTMLElement | null => {
    currentTech = tech; let shown = 0, firstMatch: HTMLElement | null = null;
    for (const card of projects) {
      const match = tech === null || (card.dataset.stack ?? "").split("|").includes(tech);
      card.hidden = !match; card.dataset.match = String(match);
      if (match) { shown += 1; firstMatch ??= card; }
    }
    allBtn?.setAttribute("aria-pressed", String(tech === null));
    techBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.stackFilter === tech)));
    if (clearBtn) clearBtn.hidden = tech === null;
    if (filterStatus) filterStatus.textContent = tech === null ? `Showing all ${shown} systems` : `Showing ${shown} ${shown === 1 ? "system" : "systems"} using ${tech}`;
    return firstMatch;
  };
  const applyFilter = (tech: string | null, refocus = false) => {
    const first = setFilter(tech);
    if (first && !projects.some((p) => !p.hidden && p.dataset.formation === getActive())) activate(first);
    if (refocus) allBtn?.focus();
    return first;
  };
  allBtn?.addEventListener("click", () => applyFilter(null));
  clearBtn?.addEventListener("click", () => applyFilter(null, true));
  techBtns.forEach((b) => b.addEventListener("click", () => applyFilter(currentTech === (b.dataset.stackFilter ?? null) ? null : (b.dataset.stackFilter ?? null))));
  document.querySelectorAll<HTMLButtonElement>("[data-inspect-project]").forEach((b) =>
    b.addEventListener("click", () => { const t = document.getElementById(b.dataset.inspectProject ?? ""); if (t) { activate(t); scrollToTarget(t); } }),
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
      e.preventDefault(); closePopovers();
      if (target.hidden || (id === "work-more" && currentTech !== null)) setFilter(null);
      if (target.dataset.formation) activate(target);
      scrollToTarget(target);
    }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-filter-and-jump]").forEach((b) =>
    b.addEventListener("click", () => { closePopovers(); const first = setFilter(b.dataset.filterAndJump ?? null); if (first) { activate(first); scrollToTarget(first); } }),
  );
  return (target: HTMLElement) => { if (target.hidden) setFilter(null); };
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
