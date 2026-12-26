// Bakes the tree pictures: node tools/ratnagiri-map/trees.cjs <playwright-core folder> <chrome>
const fs = require("node:fs");
const path = require("node:path");
const [, , playwright, executablePath] = process.argv;
const { chromium } = require(playwright);
const root = path.resolve(__dirname, "../..");
const types = { ".html": "text/html", ".js": "text/javascript", ".gltf": "model/gltf+json", ".jpg": "image/jpeg" };

(async () => {
  const browser = await chromium.launch({ executablePath, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage();
  page.on("console", (m) => console.log(m.text()));
  page.on("pageerror", (e) => console.log("ERROR", e.message));
  await page.route("http://bake.test/**", (route) => {
    const file = path.join(root, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404 });
    route.fulfill({ body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? "application/octet-stream" });
  });
  await page.goto("http://bake.test/tools/ratnagiri-map/trees.html");
  const { sheets, shapes } = await page.evaluate(() => window.baked);
  fs.writeFileSync(path.join(root, "src/scripts/flight/tree-shapes.json"), JSON.stringify(shapes) + "\n");
  ["trees-color.png", "trees-normal.png", "twigs.png"].forEach((name, i) => {
    const file = path.join(root, ".cache/ratnagiri", name);
    fs.writeFileSync(file, Buffer.from(sheets[i].split(",")[1], "base64"));
    console.log(name, (fs.statSync(file).size / 1024).toFixed(0), "KB");
  });
  await browser.close();
})();
