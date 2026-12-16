import { test } from "node:test";
import assert from "node:assert/strict";
import { initPullUpReveals, shouldRevealRect } from "./pull-up.ts";

interface FakeEl {
  classList: { add: (c: string) => void; contains: (c: string) => boolean };
  getBoundingClientRect: () => { top: number; bottom: number };
}

function makeEl(top: number, bottom: number): FakeEl {
  const classes = new Set<string>();
  return {
    classList: { add: (c) => void classes.add(c), contains: (c) => classes.has(c) },
    getBoundingClientRect: () => ({ top, bottom }),
  };
}

function setupDom(elements: FakeEl[], reduced = false) {
  const listeners = new Map<string, Set<EventListener>>();
  const passiveOpts: Array<unknown> = [];
  const rafQueue: Array<FrameRequestCallback> = [];
  const cancelled: number[] = [];
  let ioConfig: IntersectionObserverInit | undefined;
  let ioCb: IntersectionObserverCallback | undefined;
  const observed = new Set<Element>();
  let disconnected = false;

  const win = {
    innerHeight: 1000,
    scrollY: 0,
    matchMedia: () => ({ matches: reduced }),
    addEventListener: (type: string, fn: EventListener, opts?: AddEventListenerOptions) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
      passiveOpts.push(opts);
    },
    removeEventListener: (type: string, fn: EventListener) => void listeners.get(type)?.delete(fn),
    requestAnimationFrame: (cb: FrameRequestCallback) => rafQueue.push(cb),
    cancelAnimationFrame: (id: number) => void cancelled.push(id),
  };
  const doc = { documentElement: { scrollHeight: 3000 }, querySelectorAll: () => elements };
  class MockIO {
    constructor(cb: IntersectionObserverCallback, init?: IntersectionObserverInit) {
      ioCb = cb;
      ioConfig = init;
    }
    observe(el: Element) { observed.add(el); }
    unobserve(el: Element) { observed.delete(el); }
    disconnect() { disconnected = true; observed.clear(); }
  }

  Object.assign(globalThis, { window: win, document: doc, IntersectionObserver: MockIO });
  return {
    win, listeners, passiveOpts, rafQueue, cancelled, observed,
    getIoConfig: () => ioConfig,
    isDisconnected: () => disconnected,
    triggerIo: (entries: Array<{ target: unknown; isIntersecting: boolean }>) =>
      ioCb?.(entries as unknown as IntersectionObserverEntry[], {} as IntersectionObserver),
    dispatch: (type: string) => listeners.get(type)?.forEach((fn) => fn({} as Event)),
    flushRaf: () => { while (rafQueue.length) rafQueue.shift()!(0); },
  };
}

test("shouldRevealRect handles above-fold, scrolled-past, 96% boundary, and page-bottom", () => {
  assert.equal(shouldRevealRect(1400, 1600, 1000, true), true);
  assert.equal(shouldRevealRect(-120, 0, 1000, false), true);
  assert.equal(shouldRevealRect(-200, -10, 1000, false), true);
  assert.equal(shouldRevealRect(960, 1200, 1000, false), true);
  assert.equal(shouldRevealRect(961, 1200, 1000, false), false);
});

test("initPullUpReveals marks all elements immediately under reduced motion", () => {
  const els = [makeEl(200, 400), makeEl(2200, 2400)];
  const env = setupDom(els, true);
  const cleanup = initPullUpReveals();
  assert.ok(els.every((e) => e.classList.contains("is-pulled")));
  assert.equal(env.listeners.size, 0);
  assert.equal(env.observed.size, 0);
  cleanup();
});

test("initPullUpReveals reveals on init, IO, rAF-throttled page-bottom sweep, and cleans up", () => {
  const [hero, mid, footer] = [makeEl(100, 300), makeEl(1500, 1700), makeEl(2800, 2980)];
  const env = setupDom([hero, mid, footer]);
  const cleanup = initPullUpReveals();

  assert.equal(hero.classList.contains("is-pulled"), true);
  assert.equal(mid.classList.contains("is-pulled"), false);
  assert.deepEqual(env.getIoConfig(), { threshold: 0.04, rootMargin: "0px 0px -4% 0px" });
  assert.equal(env.observed.size, 2);
  assert.deepEqual(env.passiveOpts, [{ passive: true }, { passive: true }]);

  env.triggerIo([{ target: mid, isIntersecting: true }]);
  assert.equal(mid.classList.contains("is-pulled"), true);
  assert.equal(env.observed.has(mid as unknown as Element), false);

  env.win.scrollY = 1970;
  env.dispatch("scroll");
  env.dispatch("scroll");
  assert.equal(env.rafQueue.length, 1);
  env.flushRaf();

  assert.equal(footer.classList.contains("is-pulled"), true);
  assert.equal(env.isDisconnected(), true);
  assert.equal(env.listeners.get("scroll")?.size, 0);
  assert.equal(env.listeners.get("resize")?.size, 0);
  cleanup();
});

test("initPullUpReveals manual cleanup cancels pending rAF and detaches observers", () => {
  const env = setupDom([makeEl(1800, 2000)]);
  const cleanup = initPullUpReveals();
  env.dispatch("resize");
  assert.equal(env.rafQueue.length, 1);
  cleanup();
  assert.deepEqual(env.cancelled, [1]);
  assert.equal(env.isDisconnected(), true);
  assert.equal(env.listeners.get("resize")?.size, 0);
});

test("sweep batches all layout reads before DOM class writes", () => {
  const ops: string[] = [];
  const tracked = (label: string, top: number, bottom: number): FakeEl => {
    const classes = new Set<string>();
    return {
      classList: {
        add: (c) => {
          ops.push(`write:${label}:${c}`);
          classes.add(c);
        },
        contains: (c) => classes.has(c),
      },
      getBoundingClientRect: () => {
        ops.push(`read:${label}`);
        return { top, bottom };
      },
    };
  };

  setupDom([tracked("a", 100, 200), tracked("b", 300, 400), tracked("c", 1500, 1600)]);
  const cleanup = initPullUpReveals();
  assert.deepEqual(ops, ["read:a", "read:b", "read:c", "write:a:is-pulled", "write:b:is-pulled"]);
  cleanup();
});
