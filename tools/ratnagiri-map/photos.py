# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""Turns the owner's own photos of Ratnagiri into repeating surfaces. Usage: photos.py <folder with the photos>

laterite.png  a wall laid from blocks cut out of one photo, 4 across and 8 up
cement.png    grey plaster
litter.png    dry leaves on red earth, with the rubbish left out
bark.png      trunk of a roadside tree
The photos stay out of the repo. No people, plates, signs or brand names are inside the parts used here.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage as ndi

OUT = Path(__file__).resolve().parents[2] / ".cache/ratnagiri/photos"
N = 512
rng = np.random.default_rng(7)


def photo(name, box):
    path = next(Path(sys.argv[1]).glob(f"{name}*"))
    with Image.open(path) as im:
        return np.asarray(ImageOps.exif_transpose(im).convert("RGB").crop(box), dtype=np.float32) / 255


def even(a, size, keep=0.0):
    """Takes out slow changes of light across a photo, so a repeat does not show as bands."""
    slow = np.stack([ndi.gaussian_filter(a[..., k], size, mode="nearest") for k in range(3)], -1)
    return a * (slow.mean((0, 1)) / np.maximum(slow, 0.02)) ** (1 - keep)


def mean_to(a, linear):
    """Sets the average colour, given as light reflected (0 to 1), and returns ordinary picture values."""
    lin = np.clip(a, 0, 1) ** 2.2
    return np.clip(lin * np.array(linear) / lin.mean((0, 1)), 0, 1) ** (1 / 2.2)


def seam(cost):
    """Cheapest path from top to bottom through a strip: True to the right of it."""
    total = cost.copy()
    for y in range(1, len(total)):
        total[y] += ndi.minimum_filter1d(total[y - 1], 3, mode="nearest")
    cut = np.zeros_like(cost, bool)
    x = int(total[-1].argmin())
    for y in range(len(total) - 1, -1, -1):
        cut[y, x:] = True
        if y:
            lo = max(0, x - 1)
            x = lo + int(total[y - 1, lo : x + 2].argmin())
    return cut


def quilt(source, valid, patch, lap, apart=0.0, tries=2500):
    """A repeating tile sewn from patches of a photo, each cut along the line where it differs least from the rest."""
    step = patch - lap
    cells = N // step
    assert cells * step == N
    good = ndi.minimum_filter(valid.astype(np.uint8), patch, origin=-(patch // 2), mode="constant")
    ys, xs = np.nonzero(good[: source.shape[0] - patch, : source.shape[1] - patch])
    out, done, used = np.zeros((N, N, 3), np.float32), np.zeros((N, N), bool), []
    for r in range(cells):
        for c in range(cells):
            at = np.ix_((np.arange(patch) + r * step) % N, (np.arange(patch) + c * step) % N)
            have, was = done[at], out[at]
            miss = {}
            for i in rng.integers(len(ys), size=tries):
                # Never close to a piece already used, or the same few spots would come back again and again.
                if any(abs(ys[i] - y) + abs(xs[i] - x) < patch * apart for y, x in used):
                    continue
                miss[i] = (((source[ys[i] : ys[i] + patch, xs[i] : xs[i] + patch] - was) ** 2).sum(-1) * have).sum()
            i = min(miss, key=miss.get)
            used.append((ys[i], xs[i]))
            best = source[ys[i] : ys[i] + patch, xs[i] : xs[i] + patch]
            take = np.ones((patch, patch), bool)
            cost = ((best - was) ** 2).sum(-1)
            if have[patch // 2, : lap // 2].all():
                take[:, :lap] &= seam(cost[:, :lap])
            if have[patch // 2, -lap // 2 :].all():
                take[:, -lap:] &= seam(cost[:, ::-1][:, :lap])[:, ::-1]
            if have[: lap // 2, patch // 2].all():
                take[:lap] &= seam(cost[:lap].T).T
            if have[-lap // 2 :, patch // 2].all():
                take[-lap:] &= seam(cost[::-1][:lap].T).T[::-1]
            soft = np.where(have, np.clip(ndi.gaussian_filter(take.astype(np.float32), 1.2), 0, 1), 1)[..., None]
            out[at] = was + (best - was) * soft
            done[at] = True
    return out


def stamp_out(a, bad, tries=3000):
    """Covers each bad spot with the piece of clean ground from elsewhere that fits its surroundings best."""
    a, bad = a.copy(), bad.copy()
    names, count = ndi.label(bad)
    for i, box in enumerate(ndi.find_objects(names), 1):
        y0, x0 = max(box[0].start - 6, 0), max(box[1].start - 6, 0)
        y1, x1 = min(box[0].stop + 6, a.shape[0]), min(box[1].stop + 6, a.shape[1])
        spot = names[y0:y1, x0:x1] == i
        rim = ndi.binary_dilation(spot, iterations=5) & ~bad[y0:y1, x0:x1]
        best, least = None, np.inf
        for y, x in zip(rng.integers(a.shape[0] - (y1 - y0) + 1, size=tries), rng.integers(a.shape[1] - (x1 - x0) + 1, size=tries)):
            here = bad[y : y + y1 - y0, x : x + x1 - x0]
            dirt = (here & spot).sum()
            if dirt > spot.sum() * 0.02:
                continue
            p = a[y : y + y1 - y0, x : x + x1 - x0]
            miss = (((p - a[y0:y1, x0:x1]) ** 2).sum(-1) * rim).sum()
            if miss < least:
                best, least = p.copy(), miss
        if best is None:
            continue
        soft = np.clip(ndi.gaussian_filter(ndi.binary_dilation(spot, iterations=2).astype(np.float32), 1.5), 0, 1)[..., None]
        a[y0:y1, x0:x1] += (best - a[y0:y1, x0:x1]) * soft
        bad[y0:y1, x0:x1] &= ~spot
    print(f"  {count} spots, {bad.mean():.1%} left")
    return a, bad


def laterite():
    hut = photo("e23c1872", (733, 793, 1337, 1337))
    # Each block with the mortar round it: left, top, right, bottom.
    boxes = [(hut, b) for b in [
        (101, 191, 224, 249), (221, 192, 342, 246), (180, 250, 299, 310), (298, 250, 425, 307), (425, 249, 554, 307),
        (223, 317, 342, 374), (344, 313, 469, 365), (291, 374, 412, 430), (54, 128, 160, 187), (95, 60, 205, 122),
    ]]
    wide, tall, lap = N // 4, N // 8, 10
    out = np.zeros((N, N, 3), np.float32)
    ramp = lambda n: np.clip(np.minimum(np.arange(n) + 0.5, n - np.arange(n) - 0.5) / lap, 0, 1)
    soft = np.outer(ramp(tall + lap), ramp(wide + lap))[..., None]
    total = np.zeros((N, N, 1), np.float32)
    order = np.concatenate([rng.permutation(len(boxes)) for _ in range(4)])
    for k in range(32):
        src, (x0, y0, x1, y1) = boxes[order[k]]
        cell = (np.clip(src[y0:y1, x0:x1], 0, 1) * 255).astype(np.uint8)
        im = Image.fromarray(cell).resize((wide + lap, tall + lap), Image.Resampling.LANCZOS)
        if rng.random() < 0.5:
            im = ImageOps.mirror(im)
        a = np.asarray(im, dtype=np.float32) / 255
        inner = a[lap * 2 : -lap * 2, lap * 2 : -lap * 2].mean((0, 1))
        a = a * (np.array([0.43, 0.24, 0.21]) * rng.uniform(0.86, 1.16) / inner) ** 0.85
        row, col = k // 4, k % 4
        at = np.ix_((np.arange(tall + lap) + row * tall - lap // 2) % N, (np.arange(wide + lap) + col * wide + (row % 2) * wide // 2 - lap // 2) % N)
        out[at] += a * soft
        total[at] += soft
    return mean_to(out / np.maximum(total, 1e-3), (0.158, 0.077, 0.054))


def cement():
    wall = even(photo("e23c1872", (4833, 412, 5163, 672)), 40)
    return mean_to(quilt(wall, np.ones(wall.shape[:2], bool), 176, 48), (0.34, 0.325, 0.305))


def litter():
    ground = photo("e23c1872", (230, 1640, 2330, 2520))
    # Seen at a slant: made shorter near the camera's feet than it is wide, so leaves get their true shape back.
    ground = np.asarray(Image.fromarray((ground * 255).astype(np.uint8)).resize((1050, 700), Image.Resampling.LANCZOS), dtype=np.float32) / 255
    high, low = ground.max(-1), ground.min(-1)
    grey = (high - low) / np.maximum(high, 1e-3)
    r, g, b = np.moveaxis(ground, -1, 0)
    earth = (r >= g * 1.02) & (g >= b * 0.98) & (r - g < 0.2)
    rubbish = ((high > 0.62) & (grey < 0.22)) | (~earth & (high > 0.25)) | ((grey > 0.62) & (high > 0.45))
    rubbish = ndi.binary_dilation(ndi.binary_opening(rubbish, iterations=1), iterations=3)
    print(f"litter: {rubbish.mean():.0%} of the photo is rubbish")
    ground, rubbish = stamp_out(even(ground, 60, 0.3), rubbish)
    # A big rubbish spot that found no cover is skipped by allowing only patches that are nearly clean.
    return mean_to(quilt(ground, ~ndi.binary_opening(rubbish, iterations=3), 144, 16, apart=0.5), (0.175, 0.11, 0.078))


def bark():
    strips = []
    for box in [(638, 1050, 708, 1330), (762, 1090, 828, 1370)]:
        a = photo("eec7d7ab", box)
        a = a / np.maximum(ndi.gaussian_filter1d(a.mean(0, keepdims=True), 12, axis=1), 0.02) * a.mean((0, 1))
        strips.append(np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((140, 252), Image.Resampling.LANCZOS), dtype=np.float32) / 255)
    out = np.concatenate([strips[0][:, :112], np.zeros((252, 28, 3), np.float32), strips[1][:, 28:]], 1)
    k = np.linspace(0, 1, 28)[None, :, None]
    out[:, 112:140] = strips[0][:, 112:] * (1 - k) + strips[1][:, :28] * k
    return mean_to(out, (0.2, 0.155, 0.112))


OUT.mkdir(parents=True, exist_ok=True)
for make in (laterite, cement, litter, bark):
    a = make()
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(OUT / f"{make.__name__}.png")
    print(make.__name__, a.shape)
