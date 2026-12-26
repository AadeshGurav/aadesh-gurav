# /// script
# requires-python = ">=3.11"
# dependencies = ["duckdb", "rasterio", "numpy", "pyproj"]
# ///
"""Fetches every building outline on the near map, and how tall each one is.

Outlines: Google Open Buildings v3, Microsoft and OpenStreetMap, merged by VIDA (ODbL 1.0).
Heights: Google Open Buildings 2.5D Temporal, 2023 (CC BY 4.0 or ODbL 1.0), measured from satellite pictures.
Only the part around Ratnagiri is read, not the whole files. All are credited in the game.
"""

import json
import urllib.request
from pathlib import Path

import duckdb
import numpy as np
from fetch import CX, CY, INNER_M, mosaic
from rasterio.enums import Resampling

OUT = Path(__file__).resolve().parents[2] / ".cache/ratnagiri/buildings/outlines.parquet"
BASE = "https://data.source.coop/vida/google-microsoft-osm-open-buildings/geoparquet/by_country_s2/country_iso=IND"
W, E, S, N = 73.178, 73.472, 16.893, 17.177

OUT.parent.mkdir(parents=True, exist_ok=True)
db = duckdb.connect()
db.execute("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial;")
urls = [f"{BASE}/{cell}.parquet" for cell in (4317544667764752384, 4305722718742904832)]
print([c[0] for c in db.execute("DESCRIBE SELECT * FROM read_parquet(?)", [urls]).fetchall()], flush=True)
db.execute(f"""
  COPY (
    SELECT bf_source AS source, confidence, area_in_meters AS area, ST_AsWKB(geometry) AS outline
    FROM read_parquet({urls!r})
    WHERE bbox.xmin < {E} AND bbox.xmax > {W} AND bbox.ymin < {N} AND bbox.ymax > {S}
  ) TO '{OUT}' (FORMAT parquet)
""")
print(db.execute(f"SELECT source, count(*), round(avg(area)), round(avg(confidence), 2) FROM '{OUT}' GROUP BY 1").fetchall())
print(f"{OUT.stat().st_size / 1e6:.1f} MB")

TILES = "https://storage.googleapis.com/open-buildings-temporal-data/v1"
manifest = json.load(urllib.request.urlopen(f"{TILES}/manifests/3b_EPSG_32643_2023_06_30.json", timeout=60))

half = INNER_M / 2
urls = []
for source in manifest["tilesets"][0]["sources"]:
    at, size = source["affineTransform"], source["dimensions"]
    x, y = at["translateX"], at["translateY"]
    if x < CX + half and x + size["width"] / 2 > CX - half and y > CY - half and y - size["height"] / 2 < CY + half:
        urls.append(f"/vsicurl/{TILES}/geotiffs/3b{source['uris'][0]}")
print(len(urls), "height tiles", flush=True)
np.save(OUT.parent / "heights.npy", mosaic(urls, INNER_M, 7680, Resampling.average, nodata=-99, band=2, OVERVIEW_LEVEL=11).astype(np.float16))
