# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""Packs the close-up ground patterns into one tile: treetops in red, dry earth in green, rock in blue.

Dry earth and rock are Material Maker's own example materials (MIT), exported first with:
  "Material Maker" --export-material --target "Unity/URP" --size 512 -o .cache/ratnagiri/mm dry_earth.ptex rock.ptex
"""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
MM = ROOT / ".cache/ratnagiri/mm"
N = 512


def gray(name):
    return np.asarray(Image.open(MM / name).convert("L").resize((N, N)), dtype=np.float32) / 255


def level(a, spread=0.2):
    """Same middle and contrast for every pattern, so none makes the ground darker overall."""
    return np.clip(0.5 + (a - a.mean()) / a.std() * spread, 0, 1)


def treetops(seed=5):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    top = np.zeros((N, N), np.float32)
    for _ in range(330):
        cx, cy, r = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(16, 40)
        dx, dy = (x - cx + N / 2) % N - N / 2, (y - cy + N / 2) % N - N / 2
        top = np.maximum(top, np.sqrt(np.clip(1 - (dx**2 + dy**2) / r**2, 0, 1)) * r / 40 * rng.uniform(0.8, 1.1))
    leaves = ndi.gaussian_filter(rng.normal(size=(N, N)), 1.6, mode="wrap")
    return top + leaves / leaves.std() * 0.07


def lit(name):
    normal = np.asarray(Image.open(MM / name).convert("RGB").resize((N, N)), dtype=np.float32) / 127.5 - 1
    return normal @ np.array([0.45, 0.45, 0.77], dtype=np.float32)


def rough(seed=9):
    """Tiling fractal noise: gravel and patchy dry grass between the cracks."""
    rng = np.random.default_rng(seed)
    out = np.zeros((N, N), np.float32)
    for blur in (0.7, 2, 5, 14, 34):
        layer = ndi.gaussian_filter(rng.normal(size=(N, N)), blur, mode="wrap")
        out += layer / layer.std()
    return out / out.std()


earth = gray("dry_earth_height.png")
earth = rough() + 0.45 * (earth - earth.mean()) / earth.std()
rgb = np.stack([level(treetops()), level(earth, 0.15), level(lit("rock_normal.png"))], -1)
out = ROOT / "public/flight/ground.webp"
Image.fromarray((rgb * 255).astype(np.uint8)).save(out, quality=72, method=6)
print(f"{out.name} {out.stat().st_size / 1024:.0f} KB")
