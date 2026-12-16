/**
 * Scroll pull-up reveal utility for `[data-pull]` elements.
 * Pairs an IntersectionObserver with an rAF-throttled scroll/resize sweep
 * so fast wheel flicks or short bottom sections never remain unrevealed.
 */

const REVEAL_LINE_RATIO = 0.96;
const PAGE_BOTTOM_TOLERANCE_PX = 32;

/** Returns true when an element rect should transition to its pulled-up state. */
export function shouldRevealRect(
  top: number,
  bottom: number,
  viewportHeight: number,
  atPageBottom: boolean
): boolean {
  if (atPageBottom || bottom <= 0) return true;
  return top <= viewportHeight * REVEAL_LINE_RATIO;
}

/** Observes `[data-pull]` elements inside `root` and marks them `"is-pulled"` on reveal. */
export function initPullUpReveals(root?: ParentNode): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }

  const scope = root ?? document;
  const targets = Array.from(scope.querySelectorAll("[data-pull]"));
  if (targets.length === 0) return () => {};

  const reducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    for (const el of targets) el.classList.add("is-pulled");
    return () => {};
  }

  const pending = new Set(targets.filter((el) => !el.classList.contains("is-pulled")));
  if (pending.size === 0) return () => {};

  let tornDown = false;
  let scheduled = false;
  let rafId = 0;
  let observer: IntersectionObserver | null = null;

  function reveal(el: Element): void {
    if (!pending.has(el)) return;
    el.classList.add("is-pulled");
    pending.delete(el);
    observer?.unobserve(el);
  }

  function cleanup(): void {
    if (tornDown) return;
    tornDown = true;
    observer?.disconnect();
    observer = null;
    window.removeEventListener("scroll", scheduleSweep);
    window.removeEventListener("resize", scheduleSweep);
    if (scheduled) {
      window.cancelAnimationFrame(rafId);
      scheduled = false;
    }
  }

  function sweep(): void {
    if (tornDown) return;
    const viewportHeight = window.innerHeight;
    const scrollHeight = document.documentElement.scrollHeight;
    const atPageBottom =
      window.scrollY + viewportHeight >= scrollHeight - PAGE_BOTTOM_TOLERANCE_PX;

    const toReveal = Array.from(pending).filter((el) => {
      const { top, bottom } = el.getBoundingClientRect();
      return shouldRevealRect(top, bottom, viewportHeight, atPageBottom);
    });
    for (const el of toReveal) reveal(el);

    if (pending.size === 0) cleanup();
  }

  function scheduleSweep(): void {
    if (tornDown || scheduled) return;
    scheduled = true;
    rafId = window.requestAnimationFrame(() => {
      scheduled = false;
      sweep();
    });
  }

  sweep();
  if (pending.size === 0) return cleanup;

  if (typeof IntersectionObserver !== "undefined") {
    observer = new IntersectionObserver(
      (entries) => {
        if (tornDown) return;
        for (const entry of entries) {
          if (entry.isIntersecting) reveal(entry.target);
        }
        if (pending.size === 0) cleanup();
      },
      { threshold: 0.04, rootMargin: "0px 0px -4% 0px" }
    );
    for (const el of pending) observer.observe(el);
  }

  window.addEventListener("scroll", scheduleSweep, { passive: true });
  window.addEventListener("resize", scheduleSweep, { passive: true });

  return cleanup;
}
