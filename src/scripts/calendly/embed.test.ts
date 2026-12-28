import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CALENDLY_CONFIRMED_PATH,
  calendlyHeight,
  buildCalendlyEmbedUrl,
  buildCalendlyThemedUrl,
  buildPaperThemedUrl,
  initInlineCalendlyEmbed,
  isCalendlyOrigin,
  isCalendlyScheduledEvent,
} from "./embed.ts";

test("buildCalendlyThemedUrl appends theme query params cleanly", () => {
  assert.equal(
    buildCalendlyThemedUrl("https://calendly.com/guravaadesh99"),
    "https://calendly.com/guravaadesh99?hide_event_type_details=1&hide_gdpr_banner=1&background_color=0b1a22&text_color=ece6dd&primary_color=d97742",
  );
  assert.equal(
    buildCalendlyThemedUrl("https://calendly.com/guravaadesh99/30min?month=2026-12"),
    "https://calendly.com/guravaadesh99/30min?month=2026-12&hide_event_type_details=1&hide_gdpr_banner=1&background_color=0b1a22&text_color=ece6dd&primary_color=d97742",
  );
});

test("buildPaperThemedUrl swaps only the colours", () => {
  const themed = buildCalendlyThemedUrl("https://calendly.com/guravaadesh99/30min?month=2026-12");
  const start = "https://calendly.com/guravaadesh99/30min?month=2026-12&hide_event_type_details=1&hide_gdpr_banner=1&";
  assert.equal(
    buildPaperThemedUrl(themed, false),
    `${start}background_color=f4f7f9&text_color=101c25&primary_color=c34517`,
  );
  assert.equal(
    buildPaperThemedUrl(themed, true),
    `${start}background_color=0c181d&text_color=eaeff1&primary_color=ed845b`,
  );
});

test("buildCalendlyEmbedUrl handles ? vs & and hostname fallback", () => {
  assert.equal(
    buildCalendlyEmbedUrl("https://calendly.com/guravaadesh99", "example.com"),
    "https://calendly.com/guravaadesh99?embed_domain=example.com&embed_type=Inline",
  );
  assert.equal(
    buildCalendlyEmbedUrl("https://calendly.com/guravaadesh99?hide_gdpr_banner=1", "localhost"),
    "https://calendly.com/guravaadesh99?hide_gdpr_banner=1&embed_domain=localhost&embed_type=Inline",
  );
  assert.equal(
    buildCalendlyEmbedUrl("https://calendly.com/guravaadesh99?a=1", ""),
    "https://calendly.com/guravaadesh99?a=1&embed_domain=aadeshgurav.online&embed_type=Inline",
  );
  assert.equal(
    buildCalendlyEmbedUrl("https://calendly.com/guravaadesh99?a=1", "   "),
    "https://calendly.com/guravaadesh99?a=1&embed_domain=aadeshgurav.online&embed_type=Inline",
  );
});

test("isCalendlyOrigin accepts HTTPS calendly.com origins and rejects spoofs", () => {
  assert.equal(isCalendlyOrigin("https://calendly.com"), true);
  assert.equal(isCalendlyOrigin("https://app.calendly.com"), true);
  assert.equal(isCalendlyOrigin("https://eu.calendly.com"), true);

  assert.equal(isCalendlyOrigin("http://calendly.com"), false);
  assert.equal(isCalendlyOrigin("https://evil-calendly.com"), false);
  assert.equal(isCalendlyOrigin("https://calendly.com.evil.com"), false);
  assert.equal(isCalendlyOrigin("null"), false);
  assert.equal(isCalendlyOrigin(""), false);
  assert.equal(isCalendlyOrigin("javascript:alert(1)"), false);
});

test("isCalendlyScheduledEvent verifies origin, object shape, and event name", () => {
  assert.equal(
    isCalendlyScheduledEvent({
      origin: "https://calendly.com",
      data: { event: "calendly.event_scheduled", payload: {} },
    }),
    true,
  );
  assert.equal(
    isCalendlyScheduledEvent({
      origin: "https://app.calendly.com",
      data: { event: "calendly.event_scheduled" },
    }),
    true,
  );

  assert.equal(
    isCalendlyScheduledEvent({
      origin: "https://evil-calendly.com",
      data: { event: "calendly.event_scheduled" },
    }),
    false,
  );
  assert.equal(
    isCalendlyScheduledEvent({
      origin: "https://calendly.com",
      data: { event: "calendly.date_and_time_selected" },
    }),
    false,
  );
  assert.equal(
    isCalendlyScheduledEvent({ origin: "https://calendly.com", data: null }),
    false,
  );
  assert.equal(
    isCalendlyScheduledEvent({
      origin: "https://calendly.com",
      data: "calendly.event_scheduled",
    }),
    false,
  );
  assert.equal(
    isCalendlyScheduledEvent({ origin: "https://calendly.com", data: ["calendly.event_scheduled"] }),
    false,
  );
});

test("initInlineCalendlyEmbed loads iframe, updates state, redirects on booking, and cleans up", () => {
  const frameListeners = new Map<string, Set<EventListener>>();
  const windowListeners = new Map<string, Set<EventListener>>();
  const assignedUrls: string[] = [];

  const frame = {
    dataset: { calendlySrc: "https://calendly.com/guravaadesh99?hide_gdpr_banner=1" } as DOMStringMap,
    _src: "",
    get src() {
      return this._src;
    },
    set src(value: string) {
      this._src = value;
    },
    getAttribute(name: string) {
      return name === "src" && this._src ? this._src : null;
    },
    addEventListener(type: string, fn: EventListener) {
      if (!frameListeners.has(type)) frameListeners.set(type, new Set());
      frameListeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: EventListener) {
      frameListeners.get(type)?.delete(fn);
    },
  };

  const container = {
    dataset: { calendlyState: "idle" } as DOMStringMap,
    querySelector: (selector: string) => (selector === "[data-calendly-frame]" ? frame : null),
  };

  const win = {
    location: {
      hostname: "aadeshgurav.online",
      assign: (url: string) => void assignedUrls.push(url),
    },
    addEventListener: (type: string, fn: EventListener) => {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set());
      windowListeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: EventListener) => {
      windowListeners.get(type)?.delete(fn);
    },
  };

  const doc = {
    querySelector: (selector: string) => (selector === "[data-calendly-inline]" ? container : null),
  };

  Object.assign(globalThis, { window: win, document: doc });

  const cleanup = initInlineCalendlyEmbed();
  assert.equal(frame.getAttribute("src"), null, "nothing loads before the visitor moves");
  windowListeners.get("pointermove")?.forEach((fn) => fn({} as MessageEvent));
  assert.equal(windowListeners.get("scroll")?.size, 0, "one sign is enough");
  assert.equal(container.dataset.calendlyState, "loading");
  assert.equal(
    frame.src,
    "https://calendly.com/guravaadesh99?hide_gdpr_banner=1&embed_domain=aadeshgurav.online&embed_type=Inline",
  );

  frameListeners.get("load")?.forEach((fn) => fn({} as Event));
  assert.equal(container.dataset.calendlyState, "ready");

  windowListeners.get("message")?.forEach((fn) =>
    fn({ origin: "https://evil-calendly.com", data: { event: "calendly.event_scheduled" } } as MessageEvent),
  );
  assert.deepEqual(assignedUrls, []);

  windowListeners.get("message")?.forEach((fn) =>
    fn({ origin: "https://calendly.com", data: { event: "calendly.event_scheduled" } } as MessageEvent),
  );
  assert.deepEqual(assignedUrls, [CALENDLY_CONFIRMED_PATH]);

  cleanup();
  assert.equal(frameListeners.get("load")?.size, 0);
  assert.equal(windowListeners.get("message")?.size, 0);
});

test("the calendar takes its height only from Calendly, and only a sane one", () => {
  const from = (origin: string, height: string) => calendlyHeight({ origin, data: { event: "calendly.page_height", payload: { height } } });
  assert.equal(from("https://calendly.com", "1200px"), 1200);
  assert.equal(from("https://evil-calendly.com", "1200px"), null);
  assert.equal(from("https://calendly.com", "nonsense"), null);
  assert.equal(from("https://calendly.com", "999999px"), null);
});
