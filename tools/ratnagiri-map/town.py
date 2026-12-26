# /// script
# requires-python = ">=3.12"
# dependencies = ["duckdb", "numpy", "shapely", "pyproj", "pillow"]
# ///
"""Packs every real building and road on the near map into public/flight/town.bin.

Position, size, direction and height are measured (see buildings.py). Whether a roof is tiled, sheet metal or flat is a
guess from its height, size and satellite colour. unpackTown() in src/scripts/flight/town-data.ts reads this back.

The outlines come from satellite pictures and the roads from OpenStreetMap, and the two can be a few metres apart. So a
house that would stand on a road is moved off it, or trimmed. The landmarks in src/scripts/flight/landmarks.json are
added as solid shapes of their own kind (3), and no ordinary house may stand in them. The airport belongs to the Coast Guard: only its real
hangar and terminal stand there.
"""

import gzip
import json
from pathlib import Path

import duckdb
import numpy as np
import shapely
from PIL import Image
from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache" / "ratnagiri"
OUT = ROOT / "public" / "flight"
META = json.loads((CACHE / "meta.json").read_text())
SIZE, CELLS = META["inner"], 256
CELL = SIZE / CELLS
ROAD_HALF = (5, 3.75, 3, 2.1)  # as in town-data.ts
GAP = 1.0  # metres kept free between a wall and the paved edge
FENCE, NO_HOUSES = 60, 300  # metres round the airport's fence, and each side of the runway, without houses
WIDTHS = {"trunk": 0, "primary": 1, "secondary": 2, "tertiary": 2, "unclassified": 3, "residential": 3}
to_utm = Transformer.from_crs(4326, 32643, always_xy=True)


def local(lonlat):
    e, n = to_utm.transform(lonlat[:, 0], lonlat[:, 1])
    return np.stack([e - META["cx"], META["cy"] - n], -1)


def boxes(shape, depth=0):
    """Turned rectangles that cover an outline. L and U shapes are cut in halves until each part is close to a box."""
    ring = shapely.get_coordinates(shapely.minimum_rotated_rectangle(shape))
    if len(ring) < 5:
        return []
    a, b = ring[1] - ring[0], ring[2] - ring[1]
    if np.hypot(*a) < np.hypot(*b):
        ring, a, b = np.roll(ring[:4], -1, 0), b, -a
    w, d, mid = np.hypot(*a), np.hypot(*b), ring[:4].mean(0)
    if w * d > 90 and shape.area / (w * d) < 0.8 and depth < 3:
        u, v = a / w, b / d
        parts = []
        for s in (-1, 1):
            c = mid + u * s * w / 4
            half = shapely.Polygon([c + u * i * w / 4 + v * j * d * 0.51 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            for part in shapely.get_parts(shapely.intersection(shape, half)):
                if part.geom_type == "Polygon" and part.area > 10:
                    parts += boxes(part, depth + 1)
        return parts
    fit = max(np.sqrt(shape.area / (w * d)), 0.85)  # the box keeps about the real floor area
    return [(*mid, w * fit, d * fit, np.arctan2(a[1], a[0]) % np.pi)]


def rectangle(x, z, w, d, angle):
    u, v = np.array([np.cos(angle), np.sin(angle)]), np.array([-np.sin(angle), np.cos(angle)])
    return np.array([(x, z) + u * i * w / 2 + v * j * d / 2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])


def off_the_road(box, roads):
    """The same house moved up to 6 m off the roads beside it. What is still on them is cut away; may leave nothing."""
    x, z, w, d, angle = box
    start = np.array([x, z])
    at = start.copy()
    for _ in range(8):
        corners = rectangle(*at, w, d, angle)
        shape = shapely.Polygon(corners)
        worst, push = 0.05, None
        for line, half in roads:
            if shape.distance(line) >= half + GAP:
                continue
            s = line.project(shapely.Point(at))
            near = shapely.get_coordinates(line.interpolate(s))[0]
            away = at - near
            if np.hypot(*away) < 0.3:
                a, b = shapely.get_coordinates([line.interpolate(max(0, s - 1)), line.interpolate(s + 1)])
                away = np.array([a[1] - b[1], b[0] - a[0]])
            away /= np.hypot(*away)
            need = half + GAP - ((corners - near) @ away).min()
            if need > worst:
                worst, push = need, away * need
        if push is None or np.hypot(*(at + push - start)) > 6:
            break
        at = at + push
    on = shapely.union_all([line.buffer(half + GAP) for line, half in roads])
    shape = shapely.Polygon(rectangle(*at, w, d, angle))
    if not shape.intersects(on):
        return [(*at, w, d, angle)]
    left = []
    for part in shapely.get_parts(shape.difference(on)):
        for x, z, w, d, angle in boxes(part) if part.geom_type == "Polygon" and part.area > 14 else []:
            while min(w, d) > 2.6 and shapely.Polygon(rectangle(x, z, w, d, angle)).intersects(on):
                w, d = w * 0.93, d * 0.93
            if min(w, d) > 2.6 and w * d > 14:
                left.append((x, z, w, d, angle))
    return left


def landmarks():
    """x, z, length, depth, direction and height of everything solid about the landmarks, then the yards to keep empty."""
    sites = json.loads((ROOT / "src/scripts/flight/landmarks.json").read_text())
    found = [(x, z, w, d, np.radians(turn), h) for x, z, w, d, turn, h in sites["solids"]]
    for lines, thick, h in ((sites["fortWall"], 3, 5), (sites["outerWall"], 2, 2.8)):
        for line in lines:
            for a, b in zip(line, line[1:]):
                n = int(np.ceil(np.hypot(b[0] - a[0], b[1] - a[1]) / 14))
                for k in range(n):
                    p, q = ((np.array(a) + (np.array(b) - a) * t) for t in (k / n, (k + 1) / n))
                    found.append((*(p + q) / 2, max(2, np.hypot(*(q - p))), thick, np.arctan2(*(q - p)[::-1]) % np.pi, h))
    return found, [(x, z, w, d, np.radians(turn)) for x, z, w, d, turn in sites["courtyards"]]


def main():
    rows = duckdb.sql(f"SELECT source, coalesce(confidence, 1), outline FROM '{CACHE}/buildings/outlines.parquet'").fetchall()
    shapes = shapely.make_valid(shapely.from_wkb([bytes(r[2]) for r in rows]))
    shapes = shapely.transform(shapes, local)
    tall = np.load(CACHE / "buildings" / "heights.npy").astype(np.float32)
    px = SIZE / tall.shape[0]
    photo = np.asarray(Image.open(OUT / "near.webp").convert("RGB")).astype(np.float32)
    pp = SIZE / photo.shape[0]
    shore = np.asarray(Image.open(OUT / "shore.webp"))[..., 0].astype(np.float32) / 255
    ps = SIZE / shore.shape[0]
    strip = json.loads((OUT / "map.json").read_text())["runway"]
    places = {e["id"]: shapely.Polygon(local(np.array([(p["lon"], p["lat"]) for p in e["geometry"]])))
              for e in json.loads((CACHE / "osm-places.json").read_text())["elements"] if len(e.get("geometry", [])) > 3}
    airport, hangar, terminal = (places[i] for i in (113661409, 677857033, 1360873486))
    marks, open_ground = landmarks()
    taken = shapely.union_all([shapely.Polygon(rectangle(*mark[:5])) for mark in marks + open_ground]).buffer(0.8)
    shapely.prepare(taken)
    keep_clear = shapely.union_all([airport.buffer(FENCE), shapely.LineString([strip["a"], strip["b"]]).buffer(NO_HOUSES)])

    # Lanes that run past big sheds are the industrial estate's roads: wider, with lines.
    big = shapely.STRtree(shapely.centroid(shapes[shapely.area(shapes) > 420]))
    ways = []
    for way in json.loads((CACHE / "osm.json").read_text())["elements"]:
        road = WIDTHS.get(way.get("tags", {}).get("highway", ""))
        if road is None:
            continue
        road += 8 * (way["tags"].get("bridge", "no") != "no")
        line = shapely.LineString(local(np.array([(p["lon"], p["lat"]) for p in way["geometry"]]))).simplify(0.7)
        for part in shapely.get_parts(line.intersection(shapely.box(*([-SIZE / 2 + 30] * 2), *([SIZE / 2 - 30] * 2)))):
            if part.geom_type == "LineString" and part.length > 5:
                busy = road == 3 and part.length > 60 and len(big.query(part, "dwithin", 45)) > part.length / 90
                ways.append((2 if busy else road, np.round(np.array(part.coords) * 2).astype(int)))
    print(f"{len(ways)} roads, {sum(np.hypot(*np.diff(p, axis=0).T).sum() for _, p in ways) / 2000:.0f} km")
    lines = [(shapely.LineString(p / 2), ROAD_HALF[kind & 7]) for kind, p in ways]
    beside = shapely.STRtree([line for line, _ in lines])

    out = []
    moved = [0, 0]
    for sure, shape in [(1, hangar), (1, terminal)] + [(r[1], shape) for r, shape in zip(rows, shapes)]:
        area = shape.area
        ours = shape is hangar or shape is terminal
        if area < 14 or (sure < 0.68 and area < 30) or (not ours and (keep_clear.intersects(shape) or taken.intersects(shape))):
            continue
        found = []
        for box in boxes(shape):
            near = [lines[k] for k in beside.query(shapely.Polygon(rectangle(*box)), "dwithin", 13)]
            clear = off_the_road(box, near) if near else [box]
            moved[0] += clear != [box]
            moved[1] += not clear
            found += clear
        for x, z, w, d, angle in found:
            if max(abs(x), abs(z)) > SIZE / 2 - 60:
                continue
            if (shore[int((z + SIZE / 2) / ps), int((x + SIZE / 2) / ps)] - 0.5) * 640 < -14:
                continue  # a ship or raft taken for a house
            u, v = np.array([np.cos(angle), np.sin(angle)]), np.array([-np.sin(angle), np.cos(angle)])
            grid = np.array([(i * w * 0.4, j * d * 0.4) for i in (-1, -0.5, 0, 0.5, 1) for j in (-1, 0, 1)])
            at = (np.array([x, z]) + grid[:, :1] * u + grid[:, 1:] * v + SIZE / 2) / px
            h = float(np.percentile(tall[at[:, 1].astype(int), at[:, 0].astype(int)], 80))
            r, g, b = photo[int((z + SIZE / 2) / pp), int((x + SIZE / 2) / pp)]
            out.append((x, z, min(w, 127), min(d, 127), angle, h, (r - b) / (r + b + 1)))
    a = np.array(out + [(*mark, 0) for mark in marks])
    print(f"{moved[0]} moved or trimmed off a road, {moved[1]} of them gone")
    print(f"{len(rows)} outlines, {len(a)} boxes")
    print("measured height, metres:", dict(zip(("5%", "25%", "50%", "75%", "95%", "99.9%", "most"), np.percentile(a[:, 5], [5, 25, 50, 75, 95, 99.9, 100]).round(1))))

    rng = np.random.default_rng(7)
    area = a[:, 2] * a[:, 3]
    height = np.clip(a[:, 5], 2.8, 60)
    red = a[:, 6].argsort().argsort() / len(a)
    dice = rng.random(len(a))
    kind = np.where(dice < 0.25 + 0.5 * red, 0, np.where(dice < 0.8, 1, 2))
    kind = np.where((height > 7) | ((height > 5.5) & (dice > 0.45)), 2, kind)
    kind = np.where((area > 420) & (height < 11), np.where(dice < 0.7, 1, 2), kind)
    kind[-len(marks):] = 3
    print("tiled, sheet, flat, landmark:", np.bincount(kind))

    gx, gz = (np.floor((a[:, k] + SIZE / 2) / CELL).astype(int) for k in (0, 1))
    fx, fz = (np.round((((a[:, k] + SIZE / 2) / CELL) % 1) * 255).astype(int) for k in (0, 1))
    order = np.lexsort((fx, gz * CELLS + gx))
    counts = np.bincount(gz * CELLS + gx, minlength=CELLS * CELLS)
    assert counts.max() < 256, counts.max()
    fx, first = fx[order], np.r_[True, np.diff((gz * CELLS + gx)[order]) != 0]
    step = np.where(first, fx, np.diff(fx, prepend=0))
    planes = [counts, step, fz[order]]
    planes += [np.clip(np.round(v[order]), lo, 255) for v, lo in ((a[:, 2] * 2, 4), (a[:, 3] * 2, 4), ((a[:, 4] / np.pi * 256) % 256 // 1, 0), (height * 4, 8), (kind, 0))]

    moves = np.concatenate([np.diff(p, axis=0, prepend=[[0, 0]]) for _, p in ways]).T.ravel()
    zig = np.where(moves < 0, -2 * moves - 1, 2 * moves)
    assert zig.max() < 65536
    lengths = np.array([len(p) for _, p in ways])
    planes += [[r for r, _ in ways], lengths & 255, lengths >> 8, zig & 255, zig >> 8]

    raw = np.array([len(a), len(ways), lengths.sum()], "<u4").tobytes() + b"".join(np.asarray(p).astype(np.uint8).tobytes() for p in planes)
    (OUT / "town.bin").write_bytes(gzip.compress(raw, 9, mtime=0))
    print(f"town.bin {(OUT / 'town.bin').stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
