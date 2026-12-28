# /// script
# requires-python = ">=3.11"
# ///
"""Downloads the photoscanned ground and plants (Poly Haven, CC0) into .cache/ratnagiri/polyhaven and checks every file."""

import hashlib
import json
import urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / ".cache/ratnagiri/polyhaven"
GROUND = ["red_laterite_soil_stones", "terrain_red_01", "aerial_grass_rock", "aerial_rocks_02", "coast_sand_01", "asphalt_02"]
PLANTS = ["island_tree_01", "island_tree_02", "shrub_03"]


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "asset-fetch/1.0"}), timeout=120) as r:
        return r.read()


def save(path, info):
    if not (path.exists() and hashlib.md5(path.read_bytes()).hexdigest() == info["md5"]):
        data = get(info["url"])
        if hashlib.md5(data).hexdigest() != info["md5"]:
            raise SystemExit(f"{path.name} does not match its published checksum")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    print(f"{path.relative_to(OUT)}  {info['size'] / 1e6:.1f} MB", flush=True)


for name in GROUND:
    files = json.loads(get(f"https://api.polyhaven.com/files/{name}"))
    for kind in ("Diffuse", "nor_gl", "arm", "Displacement"):
        save(OUT / name / f"{kind}.jpg", files[kind]["1k"]["jpg"])
for name in PLANTS:
    model = json.loads(get(f"https://api.polyhaven.com/files/{name}"))["gltf"]["1k"]["gltf"]
    save(OUT / name / f"{name}.gltf", model)
    for part, info in model["include"].items():
        target = (OUT / name / part).resolve()
        if not target.is_relative_to(OUT / name):
            raise SystemExit(f"Refusing to write outside the folder: {part}")
        save(target, info)
