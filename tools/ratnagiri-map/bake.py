# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy", "scipy", "numba", "pillow", "pyproj"]
# ///
"""Turns .cache/ratnagiri/ (see fetch.py) into the files the flight game downloads.

Writes public/flight/: near + far heights (delta-coded, gzip), near + far photos and the shore
distance field (WebP), and map.json with the runway and landmarks in game coordinates.
Game coordinates: metres, +x east, +z south, y up, origin at the map centre.
"""

import gzip
import json
from pathlib import Path

import numpy as np
from numba import njit
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache" / "ratnagiri"
OUT = ROOT / "public" / "flight"
META = json.loads((CACHE / "meta.json").read_text())
INNER, OUTER = META["inner"], META["outer"]
SHORE_RANGE_M = 320  # the shore field covers this far on each side of the waterline
HEIGHT_STEP = {"near": 0.5, "far": 2.0}  # metres per stored unit
DROPLETS = 900_000
HAZE = np.array([0.010, 0.017, 0.022])  # light the air itself added to red, green and blue that morning

to_utm = Transformer.from_crs(4326, 32643, always_xy=True)


def local(lon, lat):
    e, n = to_utm.transform(lon, lat)
    return e - META["cx"], META["cy"] - n


def resize(a, n):
    return ndi.zoom(a, n / a.shape[0], order=1, mode="nearest", grid_mode=True)


def components(mask, dem, keep):
    """Keeps the connected patches for which keep(area_px, mean_height, height_spread, highest) is true."""
    labels, count = ndi.label(mask)
    ids = np.arange(1, count + 1)
    area = ndi.sum_labels(mask, labels, ids)
    stats = [f(dem, labels, ids) for f in (ndi.mean, ndi.standard_deviation, ndi.maximum)]
    return np.concatenate([[False], keep(area, *stats)])[labels]


def water_mask(kind, dem):
    """Sea, rivers and flat lakes, found by how dark water is in infrared."""
    g, nir = (np.load(CACHE / f"{b}_{kind}.npy") / 10000 for b in ("green", "nir"))
    dem = resize(dem, g.shape[0])
    dark = (g > nir) & (nir < 0.09) | ((g == 0) & (dem <= 0.5))
    pad = np.pad(dark, 4, mode="edge")  # so the map's border is not mistaken for a shore
    dark = ndi.binary_opening(ndi.binary_closing(pad))[4:-4, 4:-4]
    least = 400 if kind == "inner" else 60
    low = components(dark & (dem < 14), dem, lambda area, *_: area > least)
    lakes = components(dark & (dem >= 14), dem, lambda area, _m, spread, _t: (area > least) & (spread < 4))
    wet = low | lakes
    return ~components(~wet, dem, lambda area, _m, _s, top: (area > 12) & (top > 1.5))


def shore_distance(wet, metres_per_px):
    """Signed distance to the waterline: positive on land, negative at sea."""
    return (ndi.distance_transform_edt(~wet) - ndi.distance_transform_edt(wet)) * metres_per_px


@njit(cache=True)
def erode(h, drops, seed):
    """Droplet hydraulic erosion. Heights and distances are both in cells, so slopes are real."""
    np.random.seed(seed)
    n = h.shape[0]
    for _ in range(drops):
        x, y = np.random.random() * (n - 3) + 1, np.random.random() * (n - 3) + 1
        dx = dy = sediment = 0.0
        speed, water = 1.0, 1.0
        for _step in range(48):
            ix, iy = int(x), int(y)
            u, v = x - ix, y - iy
            a, b, c, d = h[iy, ix], h[iy, ix + 1], h[iy + 1, ix], h[iy + 1, ix + 1]
            gx = (b - a) * (1 - v) + (d - c) * v
            gy = (c - a) * (1 - u) + (d - b) * u
            here = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v
            if here <= 0:
                break
            dx, dy = dx * 0.08 - gx * 0.92, dy * 0.08 - gy * 0.92
            length = (dx * dx + dy * dy) ** 0.5
            if length < 1e-7:
                break
            dx, dy = dx / length, dy / length
            x, y = x + dx, y + dy
            if x < 1 or y < 1 or x >= n - 2 or y >= n - 2:
                break
            jx, jy = int(x), int(y)
            s, t = x - jx, y - jy
            there = (h[jy, jx] * (1 - s) + h[jy, jx + 1] * s) * (1 - t) + (h[jy + 1, jx] * (1 - s) + h[jy + 1, jx + 1] * s) * t
            drop = there - here
            capacity = max(-drop, 0.004) * speed * water * 5.0
            if sediment > capacity or drop > 0:
                amount = min(drop, sediment) if drop > 0 else (sediment - capacity) * 0.3
                sediment -= amount
            else:
                amount = -min((capacity - sediment) * 0.3, -drop)
                sediment -= amount
            h[iy, ix] += amount * (1 - u) * (1 - v)
            h[iy, ix + 1] += amount * u * (1 - v)
            h[iy + 1, ix] += amount * (1 - u) * v
            h[iy + 1, ix + 1] += amount * u * v
            speed = max(0.05, speed * speed - drop * 4.0) ** 0.5
            water *= 0.985
    return h


def runway_from_osm(osm):
    way = next(e for e in osm if e["tags"].get("aeroway") == "runway")
    pts = np.array([local(p["lon"], p["lat"]) for p in way["geometry"]])
    return pts[0], pts[-1], float(way["tags"].get("width", 45))


def beaches(n):
    """Where OpenStreetMap maps a beach, softened at the rim: 1 on sand, 0 elsewhere."""
    big = Image.new("L", (n, n))
    pen = ImageDraw.Draw(big)
    for e in json.loads((CACHE / "osm-shore.json").read_text())["elements"]:
        if e.get("tags", {}).get("natural") != "beach":
            continue
        rings = [e["geometry"]] if "geometry" in e else [m["geometry"] for m in e["members"] if m.get("role") == "outer"]
        for ring in rings:
            if len(ring) > 2:
                pen.polygon([tuple((v + INNER / 2) * n / INNER for v in local(p["lon"], p["lat"])) for p in ring], fill=1)
    grown = ndi.binary_dilation(np.asarray(big) > 0, iterations=round(12 / (INNER / n)) or 1)
    return ndi.gaussian_filter(grown.astype(np.float32), 9 / (INNER / n))


def flatten_runway(h, res, a, b):
    """Grades a smooth strip under the runway, like the real one, and blends it into the hill."""
    n = h.shape[0]
    zz, xx = np.mgrid[0:n, 0:n]
    px, pz = (xx + 0.5) * res - INNER / 2, (zz + 0.5) * res - INNER / 2
    axis, length = (b - a) / np.linalg.norm(b - a), np.linalg.norm(b - a)
    along = (px - a[0]) * axis[0] + (pz - a[1]) * axis[1]
    across = np.abs(-(px - a[0]) * axis[1] + (pz - a[1]) * axis[0])
    on = (across < 40) & (along > 0) & (along < length)
    slope, base = np.polyfit(along[on], h[on], 1)
    grade = base + slope * np.clip(along, 0, length)
    past = np.maximum(np.maximum(-along, along - length) - 60, 0)
    away = np.hypot(np.maximum(across - 75, 0), past)
    k = np.clip(1 - away / 220, 0, 1)
    k = k * k * (3 - 2 * k)
    return h * (1 - k) + grade * k, k, float(base), float(base + slope * length)


def pack_heights(h, step):
    """Predicts each height from its neighbours, then stores the small leftovers as two byte planes."""
    q = np.round(h / step).astype(np.int32)
    p = np.pad(q, ((1, 0), (1, 0)))
    left, up, corner = p[1:, :-1], p[:-1, 1:], p[:-1, :-1]
    residual = q - (left + up - corner)
    zigzag = ((residual << 1) ^ (residual >> 31)).astype(np.uint16)
    return gzip.compress((zigzag & 255).astype(np.uint8).tobytes() + (zigzag >> 8).astype(np.uint8).tobytes(), 9, mtime=0)


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def photo(kind, wet, shore):
    """Surface colour from the satellite: haze removed, brightened, and calm flat colour far out at sea."""
    rgb = np.stack([np.load(CACHE / f"{b}_{kind}.npy") for b in ("red", "green", "blue")], -1) / 10000
    rgb = np.clip(rgb - HAZE, 0, None)
    land = rgb * 2.9
    grey = land @ np.array([0.2126, 0.7152, 0.0722])
    land = np.clip(grey[..., None] + (land - grey[..., None]) * 1.18, 0, 1)
    land = land / (1 + 0.45 * land)

    sea = np.stack([ndi.gaussian_filter(np.where(wet, rgb[..., i], 0), 3) for i in range(3)], -1)
    weight = ndi.gaussian_filter(wet.astype(np.float32), 3)[..., None]
    sea = sea / np.maximum(weight, 1e-3) * 2.3
    out = np.where(wet[..., None], sea, land)
    calm = np.clip((-shore - 1500) / 2500, 0, 1)[..., None]
    open_sea = np.median(sea[wet & (shore < -3000)], axis=0)
    return srgb(out * (1 - calm) + open_sea * calm)


def save_webp(name, a, **options):
    Image.fromarray(np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)).save(OUT / name, "WEBP", method=6, **options)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    osm = json.loads((CACHE / "osm.json").read_text())["elements"]
    dem = {k: np.nan_to_num(np.load(CACHE / f"dem_{k}.npy")).astype(np.float64) for k in ("inner", "outer")}
    wet = {k: water_mask(k, dem[k]) for k in dem}
    shore = {"inner": shore_distance(wet["inner"], INNER / 3072), "outer": shore_distance(wet["outer"], OUTER / 1024)}

    # Near land: real heights, a clean waterline, then fine gullies cut by simulated rain.
    n, res = 2048, INNER / 2048
    s = resize(shore["inner"], n)
    h = np.maximum(ndi.gaussian_filter(dem["inner"], 0.7), 0.6)
    a, b, width = runway_from_osm(osm)
    h, strip, y0, y1 = flatten_runway(h, res, a, b)
    level = np.where(dem["inner"] < 14, 0, dem["inner"])  # lakes keep their height, sea and rivers sit at zero
    base = np.where(s > 0, level + (h - level) * np.clip(s / 25, 0.12, 1), level)
    sand = beaches(n)
    # The height data sees trees and huts, so a real beach's long gentle slope is put back.
    base = np.where(s > 0, base + (np.minimum(base, 0.5 + s * 0.035) - base) * np.clip(sand * 1.6, 0, 1), base)
    cut = erode((base / res).copy(), DROPLETS, 7) * res - base
    cut -= ndi.gaussian_filter(cut, 6)
    gy, gx = np.gradient(ndi.gaussian_filter(base, 2), res)
    steep = np.clip((np.hypot(gx, gy) - 0.04) / 0.16, 0, 1)
    detail = np.clip(cut, -9, 5) * steep * np.clip(s / 60, 0, 1) * (1 - strip) * (1 - np.clip(sand * 1.6, 0, 1))
    near = np.where(s > 0, np.maximum(base + detail, 0.5), base)
    print(f"land {(s > 0).mean():.0%}, highest {near.max():.0f} m, gullies change heights by {np.abs(detail[s > 0]).mean():.2f} m on average")

    far = np.where(shore["outer"] > 0, np.maximum(dem["outer"], 1), 0)
    print(f"far land highest {far.max():.0f} m")

    (OUT / "near.bin").write_bytes(pack_heights(near, HEIGHT_STEP["near"]))
    (OUT / "far.bin").write_bytes(pack_heights(far, HEIGHT_STEP["far"]))
    near_photo, far_photo = photo("inner", wet["inner"], shore["inner"]), photo("outer", wet["outer"], shore["outer"])
    save_webp("near.webp", near_photo, quality=71)
    save_webp("far.webp", far_photo, quality=70)
    # Red: distance to the waterline. Green: how open the water is, so surf breaks on the coast but not up rivers. Blue: sand.
    field = resize(shore["inner"], 1536)
    core = (shore["inner"] < -250).astype(np.float32)
    exposed = np.clip(resize(ndi.gaussian_filter(core, 300 / (INNER / 3072), mode="nearest"), 1536) * 2.5, 0, 1)
    save_webp("shore.webp", np.stack([0.5 + field / (2 * SHORE_RANGE_M), exposed, beaches(1536)], -1), quality=92)

    places = {
        "lighthouse": ("Ratnagiri Lighthouse", 73.2724, 16.9877),
        "fort": ("Bhagvati Fort", 73.2700, 16.9963),
        "palace": ("Thibaw Palace", 73.3111, 16.9835),
        "mandavi": ("Mandavi Beach", 73.2840, 16.9907),
        "bhatye": ("Bhatye Beach", 73.2944, 16.9745),
        "aareware": ("Aare Ware Beach", 73.2846, 17.0575),
        "ganpatipule": ("Ganpatipule", 73.2653, 17.1469),
    }
    info = {
        "near": {"size": INNER, "px": n, "step": HEIGHT_STEP["near"]},
        "far": {"size": OUTER, "px": 1024, "step": HEIGHT_STEP["far"]},
        "shoreRange": SHORE_RANGE_M,
        "center": {"lon": 73.325, "lat": 17.035},
        "runway": {"a": [round(float(v), 1) for v in a], "b": [round(float(v), 1) for v in b], "ya": round(y0, 2), "yb": round(y1, 2), "width": width},
        "places": [{"id": k, "name": v[0], "x": round(local(v[1], v[2])[0]), "z": round(local(v[1], v[2])[1])} for k, v in places.items()],
    }
    (OUT / "map.json").write_text(json.dumps(info, indent=1) + "\n")
    print(json.dumps(info["runway"]))

    total = 0
    for f in sorted(OUT.iterdir()):
        total += f.stat().st_size
        print(f"{f.name:12} {f.stat().st_size / 1024:8.0f} KB")
    print(f"total {total / 1024 / 1024:.2f} MB")

    for name, a_ in (("near", near), ("far", far)):  # quick look, not shipped
        gy, gx = np.gradient(a_, INNER / n if name == "near" else OUTER / 1024)
        shade = np.clip(0.5 + (gx * 0.7 + gy * 0.7) * 1.6, 0, 1)
        Image.fromarray((shade * 255).astype(np.uint8)).save(CACHE / f"look_{name}_shade.png")


if __name__ == "__main__":
    main()
