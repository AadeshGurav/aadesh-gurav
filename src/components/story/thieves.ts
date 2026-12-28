/**
 * Leave the page alone and tiny people come to take it apart. They peek in, tiptoe, check on the visitor and
 * carry it off letter by letter, while a small kid pulls at the red dot. Any sign of life and they are gone in
 * a puff of glitter, with everything back where it was.
 *
 * No words are rewritten. Letters are hidden with a CSS highlight and carried as copies; bigger parts
 * are moved with `translate` and `scale`. Hidden parts stay in the accessibility tree.
 */

import { CREW, KID, LOOKOUT, draw, type Character } from "./cast.ts";

/** How long the page has to be left alone, in ms. Somewhere in between, and never the same twice. */
const IDLE = [3000, 16_000];
const IDLE_TOUCH = [8000, 24_000]; // Reading on a phone looks the same as leaving it, so touch screens get longer.
const TALL = 55; // px, feet to hat
const SMALL = 38;

/** Taken in one piece. */
const WHOLE = "a, img, svg, video, button, .pill, .phone, .slip, .roll, .drop, .shoulder, .dot, .rail__rule, .theme, .coast__window";
/** Frames, taken once what they hold is gone. */
const FRAMES = ".sheet, .sheet__sign, .ending li + li";

interface Loot {
  x: number; // the middle of what can be seen of it
  y: number;
  width: number;
  height: number;
  el: HTMLElement | SVGElement;
  /** Set for text, which is carried as a copy. */
  text?: Range;
  /** Coloured, or a picture. */
  bright: boolean;
  taken?: boolean;
}

interface Thief {
  who: Character;
  el: HTMLElement;
  x: number;
  y: number;
  tall: number;
}

const layer = document.querySelector<HTMLElement>(".heist")!;
const pen = document.querySelector<HTMLElement>(".pen");
const pointer = { x: 0, y: 0, seen: false };

const any = (from: number, to: number) => from + Math.random() * (to - from);
const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const shuffled = <T>(list: readonly T[]) => list.map((item) => ({ item, at: Math.random() })).sort((a, b) => a.at - b.at).map(({ item }) => item);

let raid: ReturnType<typeof startRaid> | null = null;
let timer: ReturnType<typeof setTimeout> | 0 = 0;

/* ---------- what there is to take ---------- */

function inWindow(box: DOMRect) {
  return box.width > 0 && box.height > 0 && box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth;
}

function seen(el: Element) {
  return el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true });
}

/** Big type goes letter by letter, small type in runs of words, so there are never more than about 130 trips. */
function findText(): Loot[] {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const red = pen && getComputedStyle(pen).backgroundColor;
  const letters: Range[] = [];
  const words: Range[] = [];
  const range = (node: Node, from: number, to: number) => {
    const made = new Range();
    made.setStart(node, from);
    made.setEnd(node, to);
    return made;
  };
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const parent = node.parentElement!;
    if (!node.data.trim() || parent.closest(`${WHOLE}, .sr, .skip, .heist, script, style, noscript, template`)) continue;
    if (!inWindow(range(node, 0, node.length).getBoundingClientRect()) || !seen(parent)) continue;
    // Safari leaves out highlights on loose text with a block beside it, so that text gets an element of its own.
    if ([...parent.children].some((child) => !getComputedStyle(child).display.startsWith("inline"))) {
      const own = document.createElement("loose-text");
      node.replaceWith(own);
      own.append(node);
    }
    const big = Number.parseFloat(getComputedStyle(parent).fontSize) >= 28;
    for (const { 0: found, index } of node.data.matchAll(big ? /\S/gu : /\S+/gu)) (big ? letters : words).push(range(node, index, index + found.length));
  }
  const bundle = (list: Range[], most: number) => {
    const size = Math.ceil(list.length / most);
    const out: Range[] = [];
    let held = 0;
    for (const next of list) {
      const last = out.at(-1);
      const sameLine = last && last.endContainer === next.startContainer && Math.abs(last.getBoundingClientRect().top - next.getBoundingClientRect().top) < 2;
      if (sameLine && held < size) {
        last.setEnd(next.endContainer, next.endOffset);
        held++;
      } else {
        out.push(next);
        held = 1;
      }
    }
    return out;
  };
  return [...bundle(letters, 70), ...bundle(words, 40)].flatMap((text) => {
    const box = text.getBoundingClientRect();
    if (!inWindow(box)) return [];
    const style = getComputedStyle(text.startContainer.parentElement!);
    const el = document.createElement("span");
    el.className = "loot";
    el.textContent = text.toString();
    el.style.cssText = `left:${box.left}px;top:${box.top}px;font:${style.font};line-height:${box.height}px;letter-spacing:${style.letterSpacing};font-variant-numeric:${style.fontVariantNumeric};color:${style.color}`;
    return [{ el, text, x: box.left + box.width / 2, y: box.top + box.height / 2, width: box.width, height: box.height, bright: style.color === red }];
  });
}

function findParts(selector: string): Loot[] {
  return [...document.querySelectorAll<HTMLElement>(selector)].flatMap((el) => {
    const box = el.getBoundingClientRect();
    if (el.parentElement!.closest(WHOLE) || el.closest(".sr, .heist") || !inWindow(box) || !seen(el)) return [];
    const [top, bottom] = [Math.max(box.top, 0), Math.min(box.bottom, innerHeight)];
    const [left, right] = [Math.max(box.left, 0), Math.min(box.right, innerWidth)];
    return [{ el, x: (left + right) / 2, y: (top + bottom) / 2, width: box.width, height: box.height, bright: el.matches("img, video, .dot, .drop, .coast__window") }];
  });
}

/* ---------- the raid ---------- */

function startRaid() {
  const cast = shuffled(CREW).slice(0, innerWidth < 700 ? 8 : CREW.length);
  const left = [...findText(), ...findParts(WHOLE)];
  const frames = findParts(FRAMES);
  const stolen = new Highlight();
  const taken: Loot[] = [];
  const thieves = new Set<Thief>();
  const began = performance.now();
  /** Some gangs are in a hurry, some have all day. A bare page takes them anything from half a minute to three. */
  const tempo = 2 ** any(-1.7, 1);
  const scouts = Math.ceil(any(0, 4));
  let over = false;
  CSS.highlights.set("stolen", stolen);

  /** Everything moves through here. When the raid ends, no step after this one happens. */
  const play = async (el: Element, frames: Keyframe[] | PropertyIndexedKeyframes, options: KeyframeAnimationOptions) => {
    if (over) throw new Error("caught");
    await el.animate(frames, { fill: "forwards", ...options }).finished;
    if (over) throw new Error("caught");
  };
  const wait = (ms: number) => play(layer, [], { duration: ms, fill: "none" });
  /** They grow bolder: more than twice as fast after 40 seconds. */
  const nerve = () => tempo * (1 + Math.min((performance.now() - began) / 32_000, 1.25));

  const spawn = (who: Character, x: number, y: number): Thief => {
    const el = document.createElement("div");
    el.className = "thief";
    el.innerHTML = draw(who);
    Object.assign(el.dataset, { who: who.name, eyes: who.eyes, gait: who.gait, shape: who.shape ?? "" });
    el.style.cssText = `--skin:${who.skin};--shirt:${who.shirt};--trim:${who.trim};--legs:${who.legs ?? who.trim};--aura:${who.aura};--lag:${-any(0, 2900)}ms;transform:translate(${x}px,${y}px)`;
    if (who.mask) el.style.setProperty("--mask", who.mask);
    layer.append(el);
    const thief = { who, el, x, y, tall: who === KID ? SMALL : TALL + (who.shape === "tall" ? 13 : 0) };
    thieves.add(thief);
    return thief;
  };

  const does = (me: Thief, what: string) => (me.el.dataset.does = what);
  const face = (me: Thief, x: number) => me.el.style.setProperty("--face", x < me.x ? "-1" : "1");

  /** Eyes on the visitor's cursor. */
  const watch = (me: Thief) => {
    if (!pointer.seen) return;
    const [dx, dy] = [pointer.x - me.x, pointer.y - (me.y - me.tall)];
    const far = Math.hypot(dx, dy) || 1;
    const flip = me.el.style.getPropertyValue("--face") === "-1" ? -1 : 1;
    me.el.style.setProperty("--eye-x", `${((dx / far) * 1.5 * flip).toFixed(2)}px`);
    me.el.style.setProperty("--eye-y", `${((dy / far) * 1.7).toFixed(2)}px`);
  };

  /** What a character leaves in the air behind it. */
  const leaveTrail = (me: Thief, x: number, y: number, duration: number) => {
    const count = Math.min(Math.ceil(Math.hypot(x - me.x, y - me.y) / 34), 16);
    const up = me.who.magic && "load" in me.el.dataset ? me.tall + me.who.magic : 0;
    for (let i = 0; i < count; i++) {
      const part = (i + Math.random()) / count;
      const mote = document.createElement("i");
      mote.className = "mote";
      mote.dataset.kind = me.who.trail;
      mote.style.cssText = `--c:${me.who.aura};left:${me.x + (x - me.x) * part + any(-9, 9)}px;top:${me.y + (y - me.y) * part - up - any(4, 38)}px`;
      const rise = me.who.trail === "leaf" || me.who.trail === "dust" ? any(8, 24) : any(-34, -12);
      mote.animate({ opacity: [0, 1, 0], translate: ["0 0", `${any(-14, 14)}px ${rise}px`], rotate: ["0deg", `${any(-160, 160)}deg`], scale: [0.4, 1.1, 0.5] }, { delay: duration * part, duration: any(700, 1300), fill: "both" }).onfinish = () => mote.remove();
      layer.prepend(mote);
    }
  };

  const go = async (me: Thief, x: number, y: number, pace: number, loot?: Loot) => {
    const far = Math.hypot(x - me.x, y - me.y);
    if (far < 1) return;
    const speed = pace * me.who.pace;
    const duration = (far / speed) * 1000;
    me.el.style.setProperty("--step", `${Math.round(Math.min(Math.max(26_000 / speed, 90), 280))}ms`);
    face(me, x);
    does(me, "walk");
    leaveTrail(me, x, y, duration);
    const steps = [play(me.el, { transform: [`translate(${me.x}px, ${me.y}px)`, `translate(${x}px, ${y}px)`] }, { duration })];
    if (loot) steps.push(play(loot.el, { translate: [shift(me, loot), shift({ ...me, x, y }, loot)] }, { duration }));
    await Promise.all(steps);
    [me.x, me.y] = [x, y];
  };

  /** Stops to do whatever it is that this one does. */
  const pause = async (me: Thief, ms: number, habit = pick(me.who.habits)) => {
    does(me, habit);
    watch(me);
    await wait(ms);
  };

  /** How small a thing has to be before one tiny person can carry it. */
  const carried = (loot: Loot) => Math.min(1, 96 / Math.max(loot.width, loot.height));
  /** Where loot sits when it is held up over someone's head. */
  const shift = (me: Thief, loot: Loot) => `${me.x - loot.x}px ${me.y - me.tall - 2 - (me.who.magic ?? 0) - (loot.height * carried(loot)) / 2 - loot.y}px`;

  const grab = async (me: Thief, loot: Loot) => {
    // Some things come off at once, some need a bit of thought.
    if (Math.random() < 0.35) await pause(me, any(200, 1500) / nerve(), "look");
    taken.push(loot);
    const size = carried(loot);
    if (loot.text) {
      layer.prepend(loot.el);
      stolen.add(loot.text);
    } else {
      // Shrink towards the part that shows, not the middle of a line three screens long.
      const box = loot.el.getBoundingClientRect();
      loot.el.style.transformOrigin = `${loot.x - box.left}px ${loot.y - box.top}px`;
    }
    if (size < 0.8) {
      // Too big. A few taps with a hammer fix that, or a spell.
      does(me, me.who.shape === "robe" ? "cast" : "whack");
      const hits = [1, 0.8, 0.55, 0.35, 0].map((part) => String(size + (1 - size) * part));
      await play(loot.el, { scale: hits, easing: "cubic-bezier(0.3, 1.8, 0.6, 1)" }, { duration: any(500, 2400) / tempo });
    }
    does(me, "hop");
    me.el.dataset.load = "";
    await play(loot.el, { translate: ["0px 0px", shift(me, loot)], scale: [String(size), String(size)] }, { duration: any(240, 620), easing: "cubic-bezier(0.34, 1.6, 0.6, 1)" });
    if (me.who.magic) loot.el.animate({ rotate: ["-7deg", "7deg"] }, { duration: 800, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
  };

  const door = (me: Thief) => ({ x: me.x < innerWidth / 2 ? -110 : innerWidth + 110, y: Math.min(Math.max(me.y + any(-70, 70), 120), innerHeight - 8) });

  /** Something near and to its taste, but not always the nearest: a few random looks, take the best. */
  const next = (me: Thief) => {
    const from = left.length ? left : frames;
    if (!from.length) return null;
    const { likes } = me.who;
    const cost = (loot: Loot) => {
      const size = Math.min(loot.width * loot.height, 40_000) / 40;
      return Math.hypot(loot.x - me.x, loot.y - me.y) + (likes === "big" ? -size : likes === "small" ? size : 0) - (likes === "bright" && loot.bright ? 900 : 0);
    };
    const best = Array.from({ length: likes ? 9 : 5 }, () => pick(from)).reduce((a, b) => (cost(a) < cost(b) ? a : b));
    return from.splice(from.indexOf(best), 1)[0];
  };

  const feet = (loot: Loot) => Math.min(loot.y + Math.min(loot.height, 90) / 2 + 4, innerHeight - 4);

  /** Comes in over any edge: shows a head and looks around first. A few have their own way in. */
  const arrive = async (who: Character) => {
    const y = any(innerHeight * 0.2, innerHeight * 0.95);
    const x = any(innerWidth * 0.08, innerWidth * 0.92);
    const tall = who === KID ? SMALL : TALL;
    if (who.enters) {
      const me = spawn(who, x, who.enters === "falls" ? -20 : y);
      if (who.enters === "falls") {
        does(me, "walk");
        await play(me.el, { transform: [`translate(${x}px, -20px)`, `translate(${x}px, ${y}px)`], easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" }, { duration: 620 });
        me.y = y;
      } else {
        if (who.enters === "poof") puff(x, y - 26);
        await play(me.el, { opacity: [0, 1] }, { duration: who.enters === "poof" ? 160 : 1300 });
      }
      await pause(me, any(900, 1600) / nerve());
      return me;
    }
    const [from, peek] = {
      left: [{ x: -28, y }, { x: 4, y }],
      right: [{ x: innerWidth + 28, y }, { x: innerWidth - 4, y }],
      bottom: [{ x, y: innerHeight + tall + 14 }, { x, y: innerHeight + tall * 0.4 }],
      top: [{ x, y: -4 }, { x, y: tall * 0.8 }],
    }[pick(["left", "right", "left", "right", "bottom", "top"])];
    const me = spawn(who, from.x, from.y);
    await go(me, peek.x, peek.y, 60);
    face(me, innerWidth / 2);
    await pause(me, any(700, 1500) / nerve(), "look");
    return me;
  };

  const creep = async (me: Thief, x: number, y: number) => {
    // Stops on the way to see whether anybody is watching. The bolder they get, the less they care.
    if (Math.random() < 1.25 / nerve() ** 2 && Math.hypot(x - me.x, y - me.y) > 160) {
      const part = any(0.35, 0.65);
      await go(me, me.x + (x - me.x) * part, me.y + (y - me.y) * part, 110 * nerve());
      await pause(me, any(900, 1700) / nerve());
    }
    await go(me, x, y, 120 * nerve());
  };

  const leave = async (me: Thief, loot?: Loot) => {
    const { x, y } = door(me);
    await go(me, x, y, 150 * nerve(), loot);
    if (!loot) return;
    loot.taken = true;
    loot.el.style.opacity = "0";
    delete me.el.dataset.load;
  };

  const steal = async (who: Character) => {
    const me = await arrive(who);
    for (let loot = next(me); loot; loot = next(me)) {
      await creep(me, loot.x, feet(loot));
      await grab(me, loot);
      await leave(me, loot);
    }
    await leave(me);
  };

  /** One keeps an eye on the visitor, right beside the cursor. */
  const lookout = async () => {
    await wait(any(0, 7000));
    const me = await arrive(LOOKOUT);
    const spot = pointer.seen ? pointer : { x: innerWidth / 2, y: innerHeight * 0.8 };
    const side = spot.x < innerWidth / 2 ? 1 : -1;
    await creep(me, Math.min(Math.max(spot.x + side * 34, 24), innerWidth - 24), Math.min(Math.max(spot.y + 26, TALL + 4), innerHeight - 4));
    while (left.length || frames.length || busy) {
      face(me, spot.x);
      await pause(me, any(900, 2000));
    }
    does(me, "hop");
    await wait(700);
    await leave(me);
  };

  /** The kid wants the red dot, and only the red dot. */
  const kid = async () => {
    await wait(any(0, 9000));
    const me = await arrive(KID);
    const box = pen?.getBoundingClientRect();
    if (!pen || pen.hidden || !box || !inWindow(box)) return leave(me);
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
    const side = x < innerWidth - 60 ? 1 : -1;
    await creep(me, x + side * 18, y + 14);
    pen.style.zIndex = "8"; // Out from under the drawing, if that is where it was.
    const pull = (far: number, ms: number) => play(pen, { translate: ["0 0", `${side * far * 0.8}px 1px`, `${side * far}px 2px`, "0 0"], easing: ["ease-out", "ease-in", "cubic-bezier(0.3, 2.4, 0.5, 1)"] }, { duration: ms, fill: "none" });
    while (left.length || frames.length || busy) {
      face(me, x);
      does(me, "tug");
      for (const far of [6, 9, 15]) await pull(far, any(520, 760));
      // Slips, sits down hard, has a think, tries again.
      does(me, "sit");
      await wait(any(700, 1300));
      await pause(me, any(500, 1100));
    }
    does(me, "tug");
    await pull(20, 900);
    const loot: Loot = { el: pen, x, y, width: 24, height: 24, bright: true };
    await grab(me, loot);
    does(me, "hop");
    await wait(900);
    await leave(me, loot);
  };

  let busy = 0;
  const job = async (work: () => Promise<void>, delay: number) => {
    busy++;
    try {
      await wait(delay);
      await work();
    } finally {
      busy--;
    }
  };

  // A scout or a few, then everybody else.
  const crew = cast.map((who, i) => job(() => steal(who), (i < scouts ? i * any(300, 1200) : 2400 + i * any(300, 1100)) / tempo));
  const company = [lookout(), kid()];
  Promise.all([...crew, ...company]).then(
    () => {
      document.documentElement.classList.add("bare");
      layer.replaceChildren();
      CSS.highlights.delete("stolen");
      quit.abort();
    },
    () => {}, // Caught. end() has already put everything back.
  );

  return {
    end() {
      over = true;
      const spots = [...thieves].map(({ el }) => el.firstElementChild!.getBoundingClientRect()).filter(inWindow);
      for (const { el } of thieves) el.remove();
      for (const mote of layer.querySelectorAll(".mote")) mote.remove();
      pen?.style.removeProperty("z-index");
      for (const box of spots) puff(box.left + box.width / 2, box.top + box.height / 2);
      for (const { el, text } of taken) {
        const { translate, scale } = getComputedStyle(el);
        for (const move of el.getAnimations()) if (!(move instanceof CSSAnimation)) move.cancel();
        el.style.opacity = "";
        const home = el.animate({ translate: [translate === "none" ? "0 0" : translate, "0 0"], scale: [scale === "none" ? "1" : scale, "1"] }, { duration: 460, easing: "cubic-bezier(0.3, 1.25, 0.5, 1)" });
        home.onfinish = home.oncancel = () => {
          if (text) {
            stolen.delete(text);
            el.remove();
          } else el.style.transformOrigin = "";
        };
      }
      for (const move of [...layer.getAnimations(), ...(pen?.getAnimations() ?? [])]) if (!(move instanceof CSSAnimation) && !taken.some(({ el }) => el === pen)) move.cancel();
    },
  };
}

/** A little smoke, a lot of glitter. */
function puff(x: number, y: number) {
  const cloud = document.createElement("div");
  cloud.className = "puff";
  cloud.style.cssText = `left:${x}px;top:${y}px`;
  const bit = (name: string, frames: PropertyIndexedKeyframes, duration: number) => {
    const el = document.createElement("i");
    el.className = name;
    cloud.append(el);
    el.animate(frames, { duration, easing: "cubic-bezier(0.15, 0.8, 0.4, 1)", fill: "both" });
    return el;
  };
  for (let i = 0; i < 4; i++) bit("puff__smoke", { translate: ["0 0", `${any(-20, 20)}px ${any(-26, 8)}px`], scale: [0.4, any(1.2, 2)], opacity: [1, 0] }, any(420, 720));
  for (let i = 0; i < 11; i++) {
    const turn = any(0, Math.PI * 2);
    const far = any(18, 52);
    const [dx, dy] = [Math.cos(turn) * far, Math.sin(turn) * far - 8];
    bit("puff__glitter", { translate: ["0 0", `${dx}px ${dy}px`, `${dx * 1.15}px ${dy + 22}px`], scale: [0.3, any(0.8, 1.7), 0], rotate: ["0deg", `${any(-180, 180)}deg`], opacity: [1, 1, 0] }, any(620, 1100)).style.setProperty("--c", `var(--glitter-${1 + (i % 4)})`);
  }
  layer.append(cloud);
  setTimeout(() => cloud.remove(), 1200);
}

/* ---------- is anyone there? ---------- */

const quit = new AbortController();

function stir() {
  if (raid) {
    raid.end();
    raid = null;
  }
  clearTimeout(timer);
  const [least, most] = matchMedia("(hover: none)").matches ? IDLE_TOUCH : IDLE;
  timer = setTimeout(begin, any(least, most));
}

function begin() {
  // Not behind the visitor's back in another tab, and not while the flight game is loading or open.
  if (document.hidden || document.querySelector(".cockpit")) return stir();
  raid = startRaid();
}

// Search engines should see the page with all its letters on.
if (CSS.highlights && !/bot|crawl|spider/i.test(navigator.userAgent) && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
  const options = { passive: true, capture: true, signal: quit.signal };
  addEventListener("pointermove", ({ clientX, clientY }) => {
    // Browsers also send this when the page moves under a still cursor.
    if (pointer.seen && clientX === pointer.x && clientY === pointer.y) return;
    Object.assign(pointer, { x: clientX, y: clientY, seen: true });
    stir();
  }, options);
  for (const type of ["pointerdown", "wheel", "scroll", "touchmove", "keydown", "resize", "focusin"]) addEventListener(type, stir, options);
  document.addEventListener("visibilitychange", stir, options);
  stir();
}
