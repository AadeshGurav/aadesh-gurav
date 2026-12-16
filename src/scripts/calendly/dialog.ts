import {
  CALENDLY_CONFIRMED_PATH,
  buildCalendlyEmbedUrl,
  isCalendlyScheduledEvent,
} from "./embed";

/**
 * Progressive-enhancement controller for the native Calendly <dialog> scheduler.
 * Defers third-party iframe loading until a booking trigger is activated.
 */

export function initCalendlyDialog(): () => void {
  const dialog = document.querySelector<HTMLDialogElement>("[data-calendly-dialog]");
  const frame = dialog?.querySelector<HTMLIFrameElement>("[data-calendly-frame]");

  if (!dialog || !frame) {
    return () => {};
  }

  let tornDown = false;
  let redirected = false;

  const loadFrameIfNeeded = () => {
    if (frame.getAttribute("src")) return;
    const baseSrc = frame.dataset.calendlySrc;
    if (!baseSrc) return;

    dialog.dataset.calendlyState = "loading";
    frame.src = buildCalendlyEmbedUrl(baseSrc, window.location.hostname);
  };

  const onFrameLoad = () => {
    if (tornDown || !frame.getAttribute("src")) return;
    dialog.dataset.calendlyState = "ready";
  };

  const onMessage = (event: MessageEvent) => {
    if (tornDown || redirected || !dialog.open) return;
    if (!isCalendlyScheduledEvent(event)) return;
    redirected = true;
    dialog.close();
    window.location.assign(CALENDLY_CONFIRMED_PATH);
  };

  const closeOpenNavDrawer = () => {
    const navDrawer = document.querySelector<HTMLDialogElement>("[data-nav-drawer][open]");
    if (navDrawer) {
      navDrawer.close();
    }
  };

  const openModal = () => {
    if (tornDown) return;
    closeOpenNavDrawer();
    loadFrameIfNeeded();
    if (!dialog.open) {
      dialog.showModal();
    }
  };

  const onDocumentClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const trigger =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-calendly-trigger]")
        : null;
    if (!trigger) return;

    event.preventDefault();
    openModal();
  };

  frame.addEventListener("load", onFrameLoad);
  document.addEventListener("click", onDocumentClick);
  window.addEventListener("message", onMessage);

  let cleanupClosedBy = () => {};
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;

    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = dialog.open && outside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && dialog.open && outside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    cleanupClosedBy = () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }

  return () => {
    tornDown = true;
    frame.removeEventListener("load", onFrameLoad);
    document.removeEventListener("click", onDocumentClick);
    window.removeEventListener("message", onMessage);
    cleanupClosedBy();
  };
}
