/**
 * The map: a small round one that turns with the jet, and a big one to look around, pick a place and go there.
 * Both are drawn from the same satellite photos and roads as the world itself.
 */

import type { MapData } from "./map-data.ts";
import { PLACES, type Place } from "./places.ts";
import { ROAD_HALF, forBuildingsNear } from "./town-data.ts";

const SEA = "#343c41"; // open sea in the far photo
const ROAD = ["#ffd079", "#ffd079", "#fff1cf", "#e4dccb"];
const JET = "#ff8a4c";
/** Metres from the middle of the small map to its rim. */
const REACH = 2600;
const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];

export interface Spot {
  x: number;
  z: number;
  /** Degrees clockwise from north. */
  heading: number;
}

export interface Pictures {
  near: HTMLCanvasElement;
  far: HTMLCanvasElement;
}

/** Copies the photos for the map. Must run before the world is built, which hands the photos to the graphics card. */
export function copyPhotos(map: MapData, small: boolean): Pictures {
  const copy = (photo: ImageBitmap, px: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = px;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(photo, 0, 0, px, px);
    return canvas;
  };
  const near = copy(map.nearPhoto, small ? 1536 : 2048);
  const ctx = near.getContext("2d")!;
  const scale = near.width / map.info.near.size;
  ctx.setTransform(scale, 0, 0, scale, near.width / 2, near.width / 2);
  for (const { kind, points } of map.town.roads) {
    if (kind > 2) continue;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.strokeStyle = ROAD[kind];
    ctx.lineWidth = (kind < 2 ? 1.7 : 1.1) / scale;
    ctx.stroke();
  }
  return { near, far: copy(map.farPhoto, 1024) };
}

/** Metres and compass direction from one point to another. */
export function bearing(from: { x: number; z: number }, to: { x: number; z: number }) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  return { metres: Math.hypot(dx, dz), degrees: ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360 };
}

export const distanceText = (metres: number) => (metres < 950 ? `${Math.round(metres / 50) * 50} m` : `${(metres / 1000).toFixed(1)} km`);

export interface ChartHooks {
  /** The big map has opened or closed; the flight waits while it is open. */
  onOpen(open: boolean): void;
  onFlyTo(place: Place): void;
}

export function createChart(root: HTMLElement, map: MapData, pictures: Pictures, found: ReadonlySet<string>, hooks: ChartHooks) {
  const find = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-${name}]`)!;
  const mini = find<HTMLCanvasElement>("mini");
  const target = find("target");
  const dialog = find<HTMLDialogElement>("chart");
  const sheet = find<HTMLCanvasElement>("sheet");
  const pins = find("pins");
  const card = find("card");
  const miniPen = mini.getContext("2d")!;
  const pen = sheet.getContext("2d")!;
  const { near, far, runway } = map.info;
  const sharp = () => Math.min(2, window.devicePixelRatio || 1);
  const jet: Spot = { x: 0, z: 0, heading: 0 };
  let goal: Place | null = null;
  let picked: Place | null = null;
  /** Places the player has not come across yet are left off. */
  const known = (place: Place) => !place.reach || found.has(place.name);

  const roads = map.town.roads.map(({ kind, points }) => {
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < points.length; i += 2) {
      box[0] = Math.min(box[0], points[i]);
      box[1] = Math.min(box[1], points[i + 1]);
      box[2] = Math.max(box[2], points[i]);
      box[3] = Math.max(box[3], points[i + 1]);
    }
    return { kind, points, box };
  });

  /** Lays the photos down with (x, z) in the middle; `scale` is canvas pixels per metre. */
  const ground = (ctx: CanvasRenderingContext2D, x: number, z: number, scale: number, turn: number) => {
    const { width: w, height: h } = ctx.canvas;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = SEA;
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-turn);
    ctx.scale(scale, scale);
    ctx.translate(-x, -z);
    ctx.drawImage(pictures.far, -far.size / 2, -far.size / 2, far.size, far.size);
    ctx.drawImage(pictures.near, -near.size / 2, -near.size / 2, near.size, near.size);
  };

  const strip = (ctx: CanvasRenderingContext2D, scale: number) => {
    for (const [colour, wide] of [["#fff", 4.5], ["#2b2f33", 2.5]] as const) {
      ctx.beginPath();
      ctx.moveTo(...runway.a);
      ctx.lineTo(...runway.b);
      ctx.strokeStyle = colour;
      ctx.lineWidth = Math.max(runway.width, (wide * sharp()) / scale);
      ctx.stroke();
    }
  };

  /** The jet from above, nose up, about `r` pixels long each way. */
  const arrow = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number) => {
    ctx.setTransform(1, 0, 0, 1, x, y);
    ctx.rotate(turn);
    ctx.beginPath();
    for (const [px, py] of [[0, -1], [0.72, 0.8], [0, 0.42], [-0.72, 0.8]]) ctx.lineTo(px * r, py * r);
    ctx.closePath();
    ctx.lineWidth = r * 0.34;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgb(8 18 26 / 0.85)";
    ctx.stroke();
    ctx.fillStyle = JET;
    ctx.fill();
  };

  const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.lineWidth = r * 0.5;
    ctx.strokeStyle = "rgb(8 18 26 / 0.8)";
    ctx.stroke();
  };

  const drawMini = () => {
    const px = Math.round(mini.clientWidth * sharp());
    if (!px) return;
    if (mini.width !== px) mini.width = mini.height = px;
    const turn = (jet.heading * Math.PI) / 180;
    const half = px / 2;
    const scale = half / REACH;
    ground(miniPen, jet.x, jet.z, scale, turn);
    strip(miniPen, scale);
    miniPen.setTransform(1, 0, 0, 1, half, half);
    const r = sharp() * 3.2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    /** Where a point falls, held at the rim when it is further away. */
    const at = (dx: number, dz: number, rim: number) => {
      const [x, y] = [(dx * c + dz * s) * scale, (dz * c - dx * s) * scale];
      const pull = Math.min(1, (half - rim) / Math.hypot(x, y));
      return [x * pull, y * pull] as const;
    };
    for (const place of PLACES) if (place !== goal && known(place) && bearing(jet, place).metres < REACH) dot(miniPen, ...at(place.x - jet.x, place.z - jet.z, r), r, "#fff");
    if (goal) dot(miniPen, ...at(goal.x - jet.x, goal.z - jet.z, r * 2.4), r * 1.5, JET);
    const [nx, ny] = at(0, -1e6, r * 3);
    miniPen.font = `700 ${Math.round(sharp() * 12)}px system-ui, sans-serif`;
    miniPen.textAlign = "center";
    miniPen.textBaseline = "middle";
    miniPen.lineWidth = sharp() * 3;
    miniPen.strokeStyle = "rgb(8 18 26 / 0.8)";
    miniPen.strokeText("N", nx, ny);
    miniPen.fillStyle = "#fff";
    miniPen.fillText("N", nx, ny);
    arrow(miniPen, half, half, sharp() * 9, 0);
  };

  // ── The big map ──────────────────────────────────────

  const view = { x: 0, z: 0, scale: 0.05 }; // scale is CSS pixels per metre
  const buttons = PLACES.map((place) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "flight-pin";
    button.innerHTML = "<span></span>";
    button.firstElementChild!.textContent = place.name;
    button.setAttribute("aria-label", place.name);
    button.addEventListener("click", () => {
      view.x = place.x;
      view.z = place.z;
      pick(place);
    });
    pins.append(button);
    return button;
  });

  const drawSheet = () => {
    asked = 0;
    const { clientWidth: w, clientHeight: h } = sheet;
    if (!w || !dialog.open) return;
    const ratio = sharp();
    if (sheet.width !== Math.round(w * ratio) || sheet.height !== Math.round(h * ratio)) {
      sheet.width = Math.round(w * ratio);
      sheet.height = Math.round(h * ratio);
    }
    const scale = view.scale * ratio;
    ground(pen, view.x, view.z, scale, 0);
    const [left, top, right, low] = [view.x - w / 2 / view.scale, view.z - h / 2 / view.scale, view.x + w / 2 / view.scale, view.z + h / 2 / view.scale];
    pen.lineCap = pen.lineJoin = "round";
    for (const kind of [3, 2, 1, 0]) {
      if (kind === 3 && view.scale < 0.07) continue;
      pen.beginPath();
      for (const { kind: k, points, box } of roads) {
        if (k !== kind || box[2] < left || box[0] > right || box[3] < top || box[1] > low) continue;
        pen.moveTo(points[0], points[1]);
        for (let i = 2; i < points.length; i += 2) pen.lineTo(points[i], points[i + 1]);
      }
      pen.strokeStyle = ROAD[kind];
      pen.lineWidth = Math.max(ROAD_HALF[kind] * 2, [2.4, 2.4, 1.6, 1][kind] / view.scale);
      pen.stroke();
    }
    if (view.scale > 0.45) {
      pen.beginPath();
      forBuildingsNear(map.town, view.x, view.z, Math.max(w, h) / 2 / view.scale, (i) => {
        const [x, z, long, deep, turn] = map.town.boxes.subarray(i * 5, i * 5 + 5);
        const [c, s] = [Math.cos(turn) / 2, Math.sin(turn) / 2];
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], k) => {
          const px = x + u * long * c - v * deep * s;
          const pz = z + u * long * s + v * deep * c;
          if (k) pen.lineTo(px, pz);
          else pen.moveTo(px, pz);
        });
        pen.closePath();
      });
      pen.fillStyle = "rgb(214 120 82 / 0.9)";
      pen.fill();
    }
    strip(pen, scale);
    const on = (x: number, z: number) => [(x - view.x) * view.scale + w / 2, (z - view.z) * view.scale + h / 2] as const;
    if (goal) {
      const [x0, y0] = on(jet.x, jet.z);
      const [x1, y1] = on(goal.x, goal.z);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.setLineDash([8, 8]);
      pen.beginPath();
      pen.moveTo(x0, y0);
      pen.lineTo(x1, y1);
      pen.strokeStyle = JET;
      pen.lineWidth = 2.5;
      pen.stroke();
      pen.setLineDash([]);
    }
    if (picked && !PLACES.includes(picked)) {
      const [x, y] = on(picked.x, picked.z);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      dot(pen, x, y, 8, JET);
    }
    const [jx, jy] = on(jet.x, jet.z);
    arrow(pen, jx * ratio, jy * ratio, ratio * 13, (jet.heading * Math.PI) / 180);

    // Names that would cover an earlier one shrink to their dot.
    const taken: number[][] = [];
    PLACES.forEach((place, i) => {
      const [x, y] = on(place.x, place.z);
      const button = buttons[i];
      button.hidden = !known(place) || x < -40 || y < -40 || x > w + 40 || y > h + 40;
      if (button.hidden) return;
      button.style.translate = `${x}px ${y}px`;
      button.toggleAttribute("data-picked", place === picked);
      const wide = 30 + place.name.length * 8;
      const covers = taken.some(([tx, ty, tw]) => Math.abs(y - ty) < 30 && x < tx + tw && tx < x + wide);
      button.toggleAttribute("data-quiet", covers && place !== picked);
      if (!covers) taken.push([x, y, wide]);
    });
  };
  let asked = 0;
  const redraw = () => (asked ||= requestAnimationFrame(drawSheet));

  const zoom = (by: number, x = sheet.clientWidth / 2, y = sheet.clientHeight / 2) => {
    const next = Math.min(3, Math.max(Math.min(sheet.clientWidth, sheet.clientHeight) / 60_000, view.scale * by));
    const [dx, dy] = [x - sheet.clientWidth / 2, y - sheet.clientHeight / 2];
    // The point under the finger or cursor stays where it is.
    view.x += dx / view.scale - dx / next;
    view.z += dy / view.scale - dy / next;
    view.scale = next;
    redraw();
  };
  const move = (dx: number, dy: number) => {
    const edge = near.size / 2;
    view.x = Math.min(edge, Math.max(-edge, view.x - dx / view.scale));
    view.z = Math.min(edge, Math.max(-edge, view.z - dy / view.scale));
    redraw();
  };

  const pick = (place: Place | null) => {
    picked = place;
    card.hidden = !place;
    if (place) {
      const { metres, degrees } = bearing(jet, place);
      find("card-name").textContent = place.name;
      find("card-note").textContent = place.note;
      find("card-note").hidden = !place.note;
      find("card-way").textContent = `${distanceText(metres)} to the ${COMPASS[Math.round(degrees / 45) % 8]}`;
      find("guide").textContent = place === goal ? "Stop guiding" : "Guide me there";
    }
    redraw();
  };

  const touches = new Map<number, [number, number]>();
  let start = [0, 0];
  let dragged = false;
  sheet.addEventListener("pointerdown", (e) => {
    sheet.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (touches.size === 1) start = [e.offsetX, e.offsetY];
    dragged = touches.size > 1;
  });
  sheet.addEventListener("pointermove", (e) => {
    const was = touches.get(e.pointerId);
    if (!was) return;
    // A finger always slips a little.
    dragged ||= Math.hypot(e.offsetX - start[0], e.offsetY - start[1]) > 8;
    if (!dragged) return;
    const other = [...touches].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const gap = ([x, y]: [number, number]) => Math.hypot(x - other[0], y - other[1]);
      move((e.offsetX - was[0]) / 2, (e.offsetY - was[1]) / 2);
      zoom(gap([e.offsetX, e.offsetY]) / Math.max(1, gap(was)), (e.offsetX + other[0]) / 2, (e.offsetY + other[1]) / 2);
    } else move(e.offsetX - was[0], e.offsetY - was[1]);
    touches.set(e.pointerId, [e.offsetX, e.offsetY]);
  });
  sheet.addEventListener("pointerup", (e) => {
    // A tap, not a drag, marks that spot.
    if (touches.size === 1 && !dragged) {
      const x = view.x + (e.offsetX - sheet.clientWidth / 2) / view.scale;
      const z = view.z + (e.offsetY - sheet.clientHeight / 2) / view.scale;
      pick({ name: "This spot", note: "", x, z, from: bearing({ x, z }, jet).degrees });
    }
    touches.delete(e.pointerId);
  });
  sheet.addEventListener("pointercancel", (e) => touches.delete(e.pointerId));
  sheet.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), e.offsetX, e.offsetY);
    },
    { passive: false },
  );
  dialog.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.code];
    if (step) move(step[0], step[1]);
    else if (e.key === "+" || e.key === "=") zoom(1.4);
    else if (e.key === "-") zoom(1 / 1.4);
    else if (e.code === "KeyM") dialog.close();
    e.stopPropagation(); // so the same key does not also steer the jet
  });

  const home = () => {
    view.x = jet.x;
    view.z = jet.z;
    move(0, 0);
  };
  const open = () => {
    if (dialog.open) return;
    dialog.showModal();
    view.scale = Math.min(sheet.clientWidth, sheet.clientHeight) / 9000;
    home();
    pick(goal);
    hooks.onOpen(true);
  };
  dialog.addEventListener("close", () => hooks.onOpen(false));
  find("open-chart").addEventListener("click", open);
  find("zoom-in").addEventListener("click", () => zoom(1.6));
  find("zoom-out").addEventListener("click", () => zoom(1 / 1.6));
  find("home").addEventListener("click", home);
  find("guide").addEventListener("click", () => {
    goal = picked === goal ? null : picked;
    dialog.close();
    show();
  });
  find("fly-to").addEventListener("click", () => {
    const place = picked!;
    goal = place;
    dialog.close();
    hooks.onFlyTo(place);
  });
  const watcher = new ResizeObserver(redraw);
  watcher.observe(sheet);

  const show = () => {
    drawMini();
    const text = goal ? `${goal.name} · ${distanceText(bearing(jet, goal).metres)}` : "";
    if (target.textContent !== text) target.textContent = text;
  };

  return {
    open,
    /** Moves the jet on the small map. */
    update(x: number, z: number, heading: number) {
      jet.x = x;
      jet.z = z;
      jet.heading = heading;
      show();
    },
    dispose: () => watcher.disconnect(),
  };
}
