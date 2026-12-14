/**
 * Accessible mobile navigation drawer backed by a modal <dialog> and
 * horizontal CSS scroll-snap gesture dismissal.
 */

const DESKTOP_QUERY = "(min-width: 60rem)";

export function initMobileNavDrawer(): () => void {
  const drawer = document.querySelector<HTMLDialogElement>("[data-nav-drawer]");
  const openBtn = document.querySelector<HTMLButtonElement>("[data-nav-open]");
  const scroller = drawer?.querySelector<HTMLElement>("[data-nav-scroller]");
  const sheet = drawer?.querySelector<HTMLElement>("[data-nav-sheet]");
  const closeBtn = drawer?.querySelector<HTMLButtonElement>("[data-nav-close]");

  if (!drawer || !openBtn || !scroller || !sheet || !closeBtn) {
    return () => {};
  }

  let pendingAnchor: string | null = null;
  let tornDown = false;

  const updateFallbackBackdrop = () => {
    const width = sheet.offsetWidth || 1;
    const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
    drawer.style.setProperty("--drawer-backdrop", ratio.toFixed(3));
  };

  const openDrawer = async () => {
    if (tornDown || drawer.open) return;
    pendingAnchor = null;
    drawer.showModal();

    if (!CSS.supports("scroll-initial-target", "nearest")) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: "instant" });
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
    }

    if (tornDown || !drawer.open) return;
    scroller.scrollTo({ left: 0, behavior: "auto" });
  };

  const closeDrawer = () => {
    if (!drawer.open) return;
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
  };

  const onDrawerOpened = () => {
    openBtn.setAttribute("aria-expanded", "true");
  };

  const onDrawerClosed = () => {
    if (drawer.open) drawer.close();
    openBtn.setAttribute("aria-expanded", "false");

    if (pendingAnchor) {
      const targetId = pendingAnchor.slice(1);
      pendingAnchor = null;
      const target = document.getElementById(targetId);
      if (target) {
        requestAnimationFrame(() => {
          target.scrollIntoView();
          history.replaceState(null, "", `#${targetId}`);
        });
      }
    }
  };

  const visibleThreshold = 1 / Math.max(window.innerWidth, 1);
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      if (!entry) return;
      if (entry.intersectionRatio < visibleThreshold && drawer.open) {
        onDrawerClosed();
      } else if (entry.intersectionRatio >= 0.99 && drawer.open) {
        onDrawerOpened();
      }
    },
    { root: drawer, threshold: [visibleThreshold, 0.99] },
  );
  observer.observe(sheet);

  const onOpenClick = () => {
    void openDrawer();
  };
  const onCloseClick = () => closeDrawer();

  const onDrawerClick = (event: MouseEvent) => {
    if (event.target instanceof Node && !sheet.contains(event.target)) {
      closeDrawer();
    }
  };

  const onDrawerCancel = (event: Event) => {
    if (event.cancelable) {
      event.preventDefault();
      closeDrawer();
    }
  };

  const onNativeClose = () => {
    openBtn.setAttribute("aria-expanded", "false");
  };

  const onSheetClick = (event: MouseEvent) => {
    const link =
      event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>('a[href^="#"]')
        : null;
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || href.length < 2) return;
    event.preventDefault();
    pendingAnchor = href;
    closeDrawer();
  };

  const desktopMedia = window.matchMedia(DESKTOP_QUERY);
  const onDesktopChange = () => {
    if (desktopMedia.matches && drawer.open) {
      pendingAnchor = null;
      drawer.close();
    }
  };

  const useScrollFallback = !CSS.supports("animation-timeline: scroll()");
  if (useScrollFallback) {
    scroller.addEventListener("scroll", updateFallbackBackdrop, { passive: true });
  }

  openBtn.addEventListener("click", onOpenClick);
  closeBtn.addEventListener("click", onCloseClick);
  drawer.addEventListener("click", onDrawerClick);
  drawer.addEventListener("cancel", onDrawerCancel);
  drawer.addEventListener("close", onNativeClose);
  sheet.addEventListener("click", onSheetClick);
  desktopMedia.addEventListener("change", onDesktopChange);

  return () => {
    tornDown = true;
    observer.disconnect();
    if (useScrollFallback) {
      scroller.removeEventListener("scroll", updateFallbackBackdrop);
    }
    openBtn.removeEventListener("click", onOpenClick);
    closeBtn.removeEventListener("click", onCloseClick);
    drawer.removeEventListener("click", onDrawerClick);
    drawer.removeEventListener("cancel", onDrawerCancel);
    drawer.removeEventListener("close", onNativeClose);
    sheet.removeEventListener("click", onSheetClick);
    desktopMedia.removeEventListener("change", onDesktopChange);
  };
}
