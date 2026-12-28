/** Opens the flight game from the story: it loads out of sight, then the window grows to fill the screen. */

import { outline } from "./outline.ts";

const link = document.querySelector<HTMLAnchorElement>(".coast__window")!;
const video = link.querySelector("video")!;
const pill = link.querySelector(".pill")!;
const story = document.querySelector<HTMLElement>(".story")!;
const invite = pill.textContent!;
const title = document.title;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

let game: HTMLIFrameElement | null = null;
let ready = false;

if (!calm) {
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) void video.play().catch(() => {}); // Low-power mode refuses; the still is fine.
    else video.pause();
  }).observe(link);
}

const inView = () => {
  const { top, bottom } = link.getBoundingClientRect();
  return Math.min(bottom, innerHeight) - Math.max(top, 0) > (bottom - top) / 2;
};

/** Runs the window's outline from the link (0) to the whole screen (1), or back. */
const grow = (from: number, to: number) =>
  new Promise<void>((done) => {
    const start = performance.now();
    const box = link.getBoundingClientRect();
    const step = (now: number) => {
      const part = calm ? 1 : Math.min(Math.max(now - start, 0) / 1100, 1);
      game!.style.clipPath = part === 1 && to === 1 ? "" : `path("${outline(box, innerWidth, innerHeight, from + (to - from) * part)}")`;
      if (part < 1) requestAnimationFrame(step);
      else done();
    };
    step(start);
  });

/** A flight's first frames stutter while the graphics card warms up. Waits for ten even ones in a row. */
async function settled() {
  let last = performance.now();
  const end = last + 3000;
  for (let even = 0; even < 10 && last < end; ) {
    const now = await new Promise(requestAnimationFrame);
    even = now - last < 34 ? even + 1 : 0;
    last = now;
  }
}

async function open() {
  history.pushState({ flying: true }, "", link.href);
  document.title = game!.contentDocument!.title;
  document.documentElement.classList.add("flying");
  story.inert = true;
  const grown = grow(0, 1);
  game!.classList.remove("cockpit--waiting");
  await grown;
  video.pause();
  game?.contentWindow!.focus();
}

async function close() {
  document.title = title;
  if (!calm) void video.play().catch(() => {});
  await grow(1, 0);
  reset();
  document.documentElement.classList.remove("flying");
  story.inert = false;
  link.focus({ preventScroll: true });
}

function reset() {
  game?.remove();
  game = null;
  ready = false;
  pill.textContent = invite;
  link.style.removeProperty("--loaded");
}

function load() {
  pill.textContent = "Loading…";
  game = document.createElement("iframe");
  game.className = "cockpit cockpit--waiting";
  game.title = "Konkan coastal flight";
  game.allow = "fullscreen; autoplay";
  game.src = link.href;
  game.addEventListener("load", () => {
    const page = game!.contentDocument!;
    const root = page.querySelector<HTMLElement>("[data-flight]");
    if (!root) return location.assign(link.href);
    const watch = new MutationObserver(() => {
      const { state } = root.dataset;
      const done = Number.parseInt(root.querySelector("[data-status]")!.textContent!.replace(/\D/g, ""), 10) || 0;
      if (state === "loading") {
        pill.textContent = done < 100 ? `Loading ${done}%` : "Starting the engine…";
        link.style.setProperty("--loaded", String(done / 100));
      } else if (state === "failed") {
        location.assign(link.href); // The game's own page says what went wrong.
      } else if (state === "flying" && !ready) {
        ready = true;
        watch.disconnect();
        void settled().then(() => {
          // Someone who has scrolled on is reading. The game waits for them.
          if (inView()) void open();
          else pill.textContent = "Ready. Take off";
        });
      }
    });
    watch.observe(root, { attributes: true, attributeFilter: ["data-state"], childList: true, characterData: true, subtree: true });
    root.querySelector<HTMLElement>("[data-play=air]")!.click();
    root.querySelector(".flight-top a")!.addEventListener("click", (event) => {
      event.preventDefault();
      history.back();
    });
  }, { once: true });
  document.body.append(game);
}

link.addEventListener("click", (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (!game) load();
  else if (ready && !document.documentElement.classList.contains("flying")) void open();
});

addEventListener("popstate", () => {
  if (history.state?.flying) location.reload(); // Forward again: the game's own page.
  else if (document.documentElement.classList.contains("flying")) void close();
});
