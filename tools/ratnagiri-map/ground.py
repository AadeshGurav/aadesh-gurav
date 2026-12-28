# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""Packs the close-up ground and the trees for the web. Run scans.py and trees.cjs first.

scan-color.webp   seven ground tiles stacked: laterite, grass, rock, sand, asphalt, forest from above, stones; then three
                  from photos of Ratnagiri (photos.py): fallen leaves, a laterite block wall, grey plaster
scan-relief.webp  the seven ground tiles in grey, side by side: slope east, slope south, height
trees.webp        tree pictures with their outline; trees-normal.webp which way each leaf faces
Ground and trees come from Poly Haven scans (CC0); the forest tile is stamped from the tree pictures.
"""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache/ratnagiri"
OUT = ROOT / "public/flight"
N = 512


def scan(name, kind, mode="RGB"):
    with Image.open(CACHE / "polyhaven" / name / f"{kind}.jpg") as im:
        return np.asarray(im.convert(mode).resize((N, N), Image.Resampling.LANCZOS), dtype=np.float32) / 255


def level(h):
    low, high = np.percentile(h, [1, 99])
    return np.clip((h - low) / max(high - low, 1e-4), 0, 1)


def layer(name, grey=0.0, shade=0.7, tint=(1, 1, 1)):
    """Colour with the scan's own shading worked in, slopes (east, south) and height, all 0 to 1."""
    arm = scan(name, "arm")
    color = scan(name, "Diffuse") * (1 - shade + shade * arm[..., :1])
    color += (color.mean(-1, keepdims=True) - color) * grey
    color *= np.array(tint, dtype=np.float32)
    normal = scan(name, "nor_gl")
    return color, normal[..., 0], 1 - normal[..., 1], level(scan(name, "Displacement", "L"))


def forest(color, normal, seed=3):
    """Tree crowns seen from above, stamped until no ground shows, tallest last so it overlaps the rest."""
    rng = np.random.default_rng(seed)
    rgb = np.zeros((N, N, 3), np.float32) + np.array([0.09, 0.1, 0.05], np.float32)
    slope, high = np.full((N, N, 2), 0.5, np.float32), np.zeros((N, N), np.float32)
    count = 460
    for i in range(count):
        kind = rng.choice([0, 1, 2], p=[0.62, 0.3, 0.08])
        side, size = rng.integers(8), int(rng.uniform(58, 104))
        box = (side * 128, (kind * 3 + 2) * 128, side * 128 + 128, (kind * 3 + 3) * 128)
        c = np.asarray(color.crop(box).resize((size, size), Image.Resampling.LANCZOS), dtype=np.float32) / 255
        n = np.asarray(normal.crop(box).resize((size, size), Image.Resampling.LANCZOS), dtype=np.float32) / 255
        y = (np.arange(size) + rng.integers(N)) % N
        x = (np.arange(size) + rng.integers(N)) % N
        at, a = np.ix_(y, x), c[..., 3:]
        # The picture's own up is turned by its side; undo that so slopes point the right way on the map.
        turn = side / 8 * 2 * np.pi
        nx, nz = n[..., 0] - 0.5, n[..., 2] - 0.5
        flat = np.stack([nx * np.cos(turn) - nz * np.sin(turn), nx * np.sin(turn) + nz * np.cos(turn)], -1) + 0.5
        shade = 0.55 + 0.45 * i / count
        tint = rng.uniform(0.8, 1.3) * np.array([rng.uniform(0.92, 1.12), 1, rng.uniform(0.85, 1.05)])
        rgb[at] += (c[..., :3] * shade * tint - rgb[at]) * a
        slope[at] += (flat - slope[at]) * a
        r = np.hypot(*np.meshgrid(np.linspace(-1, 1, size), np.linspace(-1, 1, size)))
        high[at] += ((shade * np.sqrt(np.clip(1 - r * r, 0, 1))) - high[at]) * a[..., 0]
    return rgb, slope[..., 0], slope[..., 1], level(high)


def spread(im, steps=24):
    """Grows leaf colour outwards under the outline so shrunken copies never pick up a dark rim."""
    a = np.asarray(im, dtype=np.float32)
    inside = a[..., 3] > 100
    near = ndi.distance_transform_edt(~inside, return_distances=False, return_indices=True)
    rgb = a[..., :3][near[0], near[1]]
    return np.dstack([rgb, a[..., 3]]).clip(0, 255).astype(np.uint8)


def save(array, name, **how):
    path = OUT / name
    Image.fromarray(array).save(path, method=6, **how)
    print(f"{name} {path.stat().st_size / 1024:.0f} KB")


trees = Image.open(CACHE / "trees-color.png").convert("RGBA")
facing = Image.open(CACHE / "trees-normal.png").convert("RGBA")
layers = [
    layer("red_laterite_soil_stones"),
    layer("aerial_grass_rock", grey=0.3, tint=(0.86, 1, 1.15)),
    layer("aerial_rocks_02", grey=0.55),
    layer("coast_sand_01"),
    layer("asphalt_02"),
    forest(trees, facing),
    layer("terrain_red_01"),
]
own = [np.asarray(Image.open(CACHE / "photos" / f"{n}.png").convert("RGB"), dtype=np.float32) / 255 for n in ("litter", "laterite", "cement")]
byte = lambda a: (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
save(byte(np.concatenate([c for c, *_ in layers] + own)), "scan-color.webp", quality=48)
save(byte(np.concatenate([np.concatenate(rest, 1) for _, *rest in layers])), "scan-relief.webp", quality=17)
save(spread(trees), "trees.webp", quality=58, alpha_quality=60, exact=True)
twigs = Image.open(CACHE / "twigs.png").convert("RGBA")
trunk = np.pad(np.asarray(Image.open(CACHE / "photos/bark.png").convert("RGB")), ((2, 2), (2, 2), (0, 0)), mode="reflect")
twigs.paste(Image.fromarray(trunk), (768, 256))
save(spread(twigs), "twigs.webp", quality=48, alpha_quality=50, exact=True)
half = Image.fromarray(spread(facing)[..., :3]).resize((facing.width // 2, facing.height // 2), Image.Resampling.BOX)
save(np.asarray(half), "trees-normal.webp", quality=55)
(OUT / "ground.webp").unlink(missing_ok=True)
