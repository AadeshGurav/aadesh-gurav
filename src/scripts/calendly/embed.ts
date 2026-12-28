/**
 * Shared Calendly embed URL builders, postMessage origin/event guards,
 * and inline widget initializer for `/book/`.
 */

export const CALENDLY_DEFAULT_URL = "https://calendly.com/guravaadesh99/30min";
export const CALENDLY_CONFIRMED_PATH = "/book/confirmed/";
export const CALENDLY_FRAME_TITLE = "Schedule a call with Aadesh Gurav on Calendly";

const DEFAULT_EMBED_DOMAIN = "aadeshgurav.online";
const CALENDLY_THEME_PARAMS =
  "hide_event_type_details=1&hide_gdpr_banner=1&background_color=0b1a22&text_color=ece6dd&primary_color=d97742";

/** Appends portfolio dark-theme parameters to a Calendly scheduling URL. */
export function buildCalendlyThemedUrl(calendlyUrl = CALENDLY_DEFAULT_URL): string {
  const separator = calendlyUrl.includes("?") ? "&" : "?";
  return `${calendlyUrl}${separator}${CALENDLY_THEME_PARAMS}`;
}

const PAPER_COLOURS = "background_color=f4f7f9&text_color=101c25&primary_color=c34517";
const LIGHTS_OFF_COLOURS = "background_color=0c181d&text_color=eaeff1&primary_color=ed845b";

/** The colours of the calendar's sheet on /book/ (--color-paper-2 in styles/paper.css), which Calendly only takes as hex in the URL. */
export function buildPaperThemedUrl(themedUrl: string, lightsOff: boolean): string {
  return themedUrl.replace(/background_color=.*$/, lightsOff ? LIGHTS_OFF_COLOURS : PAPER_COLOURS);
}

/** The page's "Lights off" switch. The old home page has none and keeps the dark calendar. */
export const lightSwitch = () => document.querySelector<HTMLInputElement>("#story-dark");

/** The iframe address for this page, in the colours it shows right now. */
export function currentEmbedUrl(baseSrc: string): string {
  const lights = lightSwitch();
  return buildCalendlyEmbedUrl(
    lights ? buildPaperThemedUrl(baseSrc, lights.checked) : baseSrc,
    window.location.hostname,
  );
}

/** Adds `embed_domain` and `embed_type=Inline` to a Calendly embed base URL. */
export function buildCalendlyEmbedUrl(baseSrc: string, hostname: string): string {
  const safeHost = hostname.trim() || DEFAULT_EMBED_DOMAIN;
  const separator = baseSrc.includes("?") ? "&" : "?";
  return `${baseSrc}${separator}embed_domain=${encodeURIComponent(safeHost)}&embed_type=Inline`;
}

/** Verifies that a postMessage origin is an HTTPS Calendly origin. */
export function isCalendlyOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "calendly.com" || parsed.hostname.endsWith(".calendly.com"))
    );
  } catch {
    return false;
  }
}

/** Checks whether a MessageEvent is a verified `calendly.event_scheduled` event. */
export function isCalendlyScheduledEvent(
  event: Pick<MessageEvent, "origin" | "data">,
): boolean {
  if (!isCalendlyOrigin(event.origin)) return false;
  if (typeof event.data !== "object" || event.data === null || Array.isArray(event.data)) {
    return false;
  }
  return (event.data as { event?: unknown }).event === "calendly.event_scheduled";
}

/** The height Calendly says its page needs, from a `calendly.page_height` message. */
export function calendlyHeight(event: Pick<MessageEvent, "origin" | "data">): number | null {
  if (!isCalendlyOrigin(event.origin) || event.data?.event !== "calendly.page_height") return null;
  const height = Number.parseInt(event.data.payload?.height, 10);
  return height > 0 && height < 5000 ? height : null;
}

/** Mounts the inline Calendly iframe on `/book/` and redirects upon booking completion. */
export function initInlineCalendlyEmbed(): () => void {
  const container = document.querySelector<HTMLElement>("[data-calendly-inline]");
  const frame = container?.querySelector<HTMLIFrameElement>("[data-calendly-frame]");

  if (!container || !frame) {
    return () => {};
  }

  const baseSrc = frame.dataset.calendlySrc;
  if (!baseSrc) {
    return () => {};
  }

  let tornDown = false;
  let redirected = false;

  const onFrameLoad = () => {
    if (tornDown || !frame.getAttribute("src")) return;
    container.dataset.calendlyState = "ready";
  };

  const onMessage = (event: MessageEvent) => {
    if (tornDown || redirected) return;
    const height = calendlyHeight(event);
    if (height) frame.style.height = `${height}px`;
    if (isCalendlyOrigin(event.origin)) {
      if (event.data?.event === "calendly.date_and_time_selected") container.dataset.step = "2";
      if (event.data?.event === "calendly.event_type_viewed") container.dataset.step = "1";
    }
    if (!isCalendlyScheduledEvent(event)) return;
    redirected = true;
    window.location.assign(CALENDLY_CONFIRMED_PATH);
  };

  frame.addEventListener("load", onFrameLoad);
  window.addEventListener("message", onMessage);

  const load = () => {
    container.dataset.calendlyState = "loading";
    frame.src = currentEmbedUrl(baseSrc);
  };
  // Calendly weighs about 4 MB. It waits for the visitor's first move, so the page itself is there at once.
  const signs = ["pointermove", "pointerdown", "scroll", "keydown"];
  const lights = lightSwitch();
  const stopWaiting = () => signs.forEach((sign) => window.removeEventListener(sign, wake));
  const wake = () => {
    stopWaiting();
    load();
    lights?.addEventListener("change", load);
  };
  for (const sign of signs) window.addEventListener(sign, wake, { passive: true });

  return () => {
    tornDown = true;
    stopWaiting();
    frame.removeEventListener("load", onFrameLoad);
    lights?.removeEventListener("change", load);
    window.removeEventListener("message", onMessage);
  };
}
