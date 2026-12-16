import { initCalendlyDialog } from "@/scripts/calendly/dialog";
import { initInlineCalendlyEmbed } from "@/scripts/calendly/embed";
import { initPullUpReveals } from "@/scripts/motion/pull-up";
import { initMobileNavDrawer } from "@/scripts/nav/drawer";

/**
 * Shared page chrome: scroll pull-up reveals, mobile navigation drawer,
 * Calendly scheduler modal/inline embed, pointer spotlight, and clipboard copy button.
 */
export function initPageChrome(): void {
  initPullUpReveals();
  initMobileNavDrawer();
  initCalendlyDialog();
  initInlineCalendlyEmbed();

  requestAnimationFrame(() =>
    document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-in")),
  );

  const spotlight = document.querySelector<HTMLElement>("[data-spotlight]");
  const allowSpotlight = window.matchMedia(
    "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",
  ).matches;

  if (spotlight && allowSpotlight) {
    let rafId = 0;
    let nextX = 0;
    let nextY = 0;
    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        nextX = event.clientX;
        nextY = event.clientY;
        if (rafId) return;
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          spotlight.style.setProperty("--spot-x", `${nextX}px`);
          spotlight.style.setProperty("--spot-y", `${nextY}px`);
        });
      },
      { passive: true },
    );
  }

  const copy = document.querySelector<HTMLButtonElement>("[data-copy]");
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(copy.dataset.copy ?? "");
        copy.textContent = "Copied";
      } catch {
        copy.textContent = "Copy failed: select the address above";
      }
      window.setTimeout(() => (copy.textContent = "Copy address"), 2400);
    });
  }
}
