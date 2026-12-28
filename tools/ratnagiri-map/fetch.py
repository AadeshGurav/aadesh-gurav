# /// script
# requires-python = ">=3.12"
# dependencies = ["rasterio", "numpy", "pyproj", "pillow"]
# ///
"""Reads only the Ratnagiri windows of the open elevation and satellite files into .cache/ratnagiri/.

Sources: Copernicus GLO-30 (heights), Sentinel-2A L2A of 2026-11-11 (photo bands), OpenStreetMap (beaches).
"""

import json
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
import rasterio
from pyproj import Transformer
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.vrt import WarpedVRT

CACHE = Path(__file__).resolve().parents[2] / ".cache" / "ratnagiri"
UTM = "EPSG:32643"
CENTER_LONLAT = (73.325, 17.035)
INNER_M, OUTER_M = 30_720, 122_880
DATE = "2026-11-11"

cx, cy = Transformer.from_crs(4326, UTM, always_xy=True).transform(*CENTER_LONLAT)
CX, CY = round(cx / 10) * 10, round(cy / 10) * 10


def grid(size_m, px):
    res = size_m / px
    return from_origin(CX - size_m / 2, CY + size_m / 2, res, res), px


def mosaic(urls, size_m, px, resampling, nodata=0, band=1, **open_options):
    transform, n = grid(size_m, px)
    out = np.zeros((n, n), np.float32)
    seen = np.zeros((n, n), bool)
    for url in urls:
        with rasterio.open(url, **open_options) as src, WarpedVRT(
            src, crs=UTM, transform=transform, width=n, height=n, resampling=resampling, src_nodata=nodata, nodata=nodata
        ) as vrt:
            values = vrt.read(band).astype(np.float32)
        take = (values != nodata) & ~seen
        out[take], seen = values[take], seen | take
        print("  read", url.rsplit("/", 2)[-2][-28:], url.rsplit("/", 1)[-1], f"{take.mean():.0%}", flush=True)
    return out


PLACES_QUERY = """
[out:json][timeout:90];
(
  nwr["aeroway"](16.98,73.29,17.05,73.36);
  nwr["landuse"="military"](16.90,73.20,17.16,73.46);
  nwr["military"](16.90,73.20,17.16,73.46);
  nwr["historic"](16.93,73.24,17.08,73.36);
  nwr["man_made"="lighthouse"](16.93,73.24,17.08,73.36);
  nwr["tourism"](16.93,73.24,17.08,73.36);
  nwr["amenity"="place_of_worship"](16.96,73.26,17.01,73.32);
  nwr["barrier"="city_wall"](16.93,73.24,17.08,73.36);
  nwr["name"~"Thiba|Thibaw|Ratnadurg|Ratnadurga|Bhagwati|Bhagavati|Light ?house|Bhatye|Mandavi|Mandvi|Bhate",i](16.93,73.24,17.08,73.36);
);
out tags geom;
"""


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    dem = [
        f"/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_{t}_00_DEM/Copernicus_DSM_COG_10_{t}_00_DEM.tif"
        for t in ("N16_00_E073", "N17_00_E073", "N16_00_E072", "N17_00_E072")
    ]
    ok = []
    for url in dem:  # all-sea squares are not published
        try:
            rasterio.open(url).close()
            ok.append(url)
        except rasterio.errors.RasterioIOError:
            print("  no file for", url[-40:])
    np.save(CACHE / "dem_inner.npy", mosaic(ok, INNER_M, 2048, Resampling.cubic, nodata=-9999))
    np.save(CACHE / "dem_outer.npy", mosaic(ok, OUTER_M, 1024, Resampling.average, nodata=-9999))

    lon, lat = CENTER_LONLAT
    body = {
        "collections": ["sentinel-2-l2a"],
        "bbox": [lon - 0.6, lat - 0.6, lon + 0.6, lat + 0.6],
        "datetime": f"{DATE}T00:00:00Z/{DATE}T23:59:59Z",
        "limit": 20,
    }
    req = urllib.request.Request(
        "https://earth-search.aws.element84.com/v1/search", json.dumps(body).encode(), {"content-type": "application/json"}
    )
    items = json.load(urllib.request.urlopen(req, timeout=60))["features"]
    items = [i for i in items if i["id"].split("_")[1].startswith("43Q")]
    items.sort(key=lambda i: "CU" not in i["id"])
    print("scenes:", [(i["id"], i["properties"].get("earthsearch:boa_offset_applied")) for i in items])
    for band in ("red", "green", "blue", "nir"):
        urls = ["/vsicurl/" + i["assets"][band]["href"] for i in items]
        if not (CACHE / f"{band}_inner.npy").exists():
            np.save(CACHE / f"{band}_inner.npy", mosaic(urls, INNER_M, 3072, Resampling.bilinear))
        if not (CACHE / f"{band}_outer.npy").exists():  # the files' own 80 m preview level is enough here
            np.save(CACHE / f"{band}_outer.npy", mosaic(urls, OUTER_M, 1024, Resampling.average, OVERVIEW_LEVEL=2))
    if not (CACHE / "osm-shore.json").exists():
        box = "16.88,73.17,17.19,73.48"
        query = f'[out:json][timeout:80];(way["natural"="beach"]({box});relation["natural"="beach"]({box}););out geom;'
        body = urllib.parse.urlencode({"data": query}).encode()
        req = urllib.request.Request("https://overpass-api.de/api/interpreter", body, {"user-agent": "map-build-script"})
        (CACHE / "osm-shore.json").write_bytes(urllib.request.urlopen(req, timeout=100).read())
    if not (CACHE / "osm-places.json").exists():  # the airfield for town.py, and the outlines landmarks.json was drawn from
        body = urllib.parse.urlencode({"data": PLACES_QUERY}).encode()
        req = urllib.request.Request("https://overpass-api.de/api/interpreter", body, {"user-agent": "map-build-script"})
        (CACHE / "osm-places.json").write_bytes(urllib.request.urlopen(req, timeout=100).read())
    (CACHE / "meta.json").write_text(json.dumps({"cx": CX, "cy": CY, "inner": INNER_M, "outer": OUTER_M, "date": DATE}))


if __name__ == "__main__":
    main()
