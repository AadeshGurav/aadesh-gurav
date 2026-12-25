"""Draws public/og/<projectId>.png (1200x630) for each case study in src/content/pages.ts.

Run from the repo root after a case study's title or result changes:
    python3 docs/share-images.py      (needs Python Playwright and its Chromium)
"""
import html, json, pathlib, subprocess

from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
studies = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e",
     "import {caseStudies} from './src/content/pages.ts'; console.log(JSON.stringify(caseStudies))"],
    cwd=root))
fonts = (root / "public/fonts").as_uri()
page_html = """<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:G;src:url({f}/gambetta-500.woff2);font-weight:500}}
@font-face{{font-family:S;src:url({f}/switzer-400.woff2);font-weight:400}}
@font-face{{font-family:S;src:url({f}/switzer-600.woff2);font-weight:600}}
body{{margin:0;width:1200px;height:630px;box-sizing:border-box;padding:72px 64px;display:flex;flex-direction:column;
background:oklch(0.17 0.02 225);color:oklch(0.94 0.012 85);font:400 28px/1.45 S}}
.kind{{font-weight:600;color:oklch(0.7 0.15 42)}} h1{{font:500 76px/1.12 G;margin:28px 0;text-wrap:balance}}
.by{{margin-top:auto;color:oklch(0.72 0.025 220)}}
</style><div class="kind">{kind}</div><h1>{title}</h1><div>{result}</div><div class="by">Aadesh Gurav · aadeshgurav.online</div>"""

(root / "public/og").mkdir(exist_ok=True)
tmp = root / "public/og/.page.html"  # a file:// page, so the fonts load
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1200, "height": 630})
    for study in studies:
        tmp.write_text(page_html.format(f=fonts, **{k: html.escape(study[k]) for k in ("kind", "title", "result")}))
        page.goto(tmp.as_uri())
        page.evaluate("document.fonts.ready")
        page.screenshot(path=str(root / f"public/og/{study['projectId']}.png"))
    browser.close()
tmp.unlink()
