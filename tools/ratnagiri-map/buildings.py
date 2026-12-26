# /// script
# requires-python = ">=3.11"
# dependencies = ["duckdb"]
# ///
"""Fetches every building outline on the near map: Google Open Buildings v3, Microsoft and OpenStreetMap, merged by VIDA.

Only the rows around Ratnagiri are read, not the whole files. Licence: ODbL / CC BY 4.0, credited in the game.
"""

from pathlib import Path

import duckdb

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
