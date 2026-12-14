/**
 * Accessible floating axis-mode pill bar (`Free · X · Y · Z · Reset`) for
 * Three.js interactive canvases. Dynamically mounted inside `[data-hero-visual]`
 * and `[data-stage]` without altering static Astro templates or shared stylesheets.
 */
import "../../styles/axis-controls.css";
import type { AxisDragController, AxisMode } from "./axis-drag";

const MODES: readonly { mode: AxisMode; label: string; title: string }[] = [
  { mode: "free", label: "Free", title: "Rotate X/Y freely (Shift, edge ring, or two-finger twist for Z)" },
  { mode: "x", label: "X", title: "Constrain drag rotation to X axis (pitch)" },
  { mode: "y", label: "Y", title: "Constrain drag rotation to Y axis (yaw)" },
  { mode: "z", label: "Z", title: "Constrain drag rotation to Z axis (roll)" },
];

export interface AxisControlsOptions {
  label?: string;
}

/** Mounts a compact glass axis-mode toolbar inside `container` and returns a cleanup callback. */
export function mountAxisControls(
  container: HTMLElement,
  controller: AxisDragController,
  options: AxisControlsOptions = {},
): () => void {
  container.querySelector("[data-axis-controls]")?.remove();

  const bar = document.createElement("div");
  bar.className = "axis-controls";
  bar.dataset.axisControls = "";
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", options.label ?? "3D rotation axis controls");

  const buttons: HTMLButtonElement[] = [];
  const modeButtons = new Map<AxisMode, HTMLButtonElement>();

  for (const spec of MODES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "axis-controls__btn";
    btn.dataset.axisMode = spec.mode;
    btn.textContent = spec.label;
    btn.title = spec.title;
    btn.addEventListener("click", () => controller.setMode(spec.mode));
    modeButtons.set(spec.mode, btn);
    buttons.push(btn);
    bar.appendChild(btn);
  }

  const sep = document.createElement("span");
  sep.className = "axis-controls__sep";
  sep.setAttribute("aria-hidden", "true");
  bar.appendChild(sep);

  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.className = "axis-controls__btn axis-controls__btn--reset";
  resetBtn.dataset.axisReset = "";
  resetBtn.textContent = "Reset";
  resetBtn.title = "Reset 3D rotation";
  resetBtn.setAttribute("aria-label", "Reset 3D rotation");
  resetBtn.addEventListener("click", () => controller.reset());
  buttons.push(resetBtn);
  bar.appendChild(resetBtn);

  const syncPressed = () => {
    const active = controller.getMode();
    for (const [mode, btn] of modeButtons) {
      const isMatch = mode === active;
      btn.setAttribute("aria-pressed", String(isMatch));
    }
  };

  const syncTabStops = (focused?: HTMLButtonElement) => {
    const activeEl = focused ?? modeButtons.get(controller.getMode()) ?? buttons[0];
    buttons.forEach((btn) => { btn.tabIndex = btn === activeEl ? 0 : -1; });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const idx = document.activeElement instanceof HTMLButtonElement
      ? buttons.indexOf(document.activeElement)
      : -1;
    if (idx === -1) return;
    let next = -1;
    if (e.key === "ArrowRight") next = (idx + 1) % buttons.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + buttons.length) % buttons.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = buttons.length - 1;
    if (next === -1) return;
    e.preventDefault();
    syncTabStops(buttons[next]);
    buttons[next].focus();
  };

  const onFocusIn = (e: FocusEvent) => {
    if (e.target instanceof HTMLButtonElement && buttons.includes(e.target)) syncTabStops(e.target);
  };

  bar.addEventListener("keydown", onKeyDown);
  bar.addEventListener("focusin", onFocusIn);
  const unsubscribe = controller.subscribe(syncPressed);
  syncPressed();
  syncTabStops();
  container.appendChild(bar);

  return () => {
    unsubscribe();
    bar.removeEventListener("keydown", onKeyDown);
    bar.removeEventListener("focusin", onFocusIn);
    bar.remove();
  };
}
