// Renders the thumbnail HTML to PNG with headless Chromium.
// Usage: node src/render.js [outName] [query-string] [page]
//   node src/render.js refined-120-people "line1=120&line2=PEOPLE"
//   node src/render.js first-120 "concept=B" compose.html
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json",
  ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2" };

const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  const name = process.argv[2] || "recommended";
  const query = process.argv[3] || "";
  const pageFile = process.argv[4] || "render.html";
  const scale = 2;
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280 * scale, height: 720 * scale }, deviceScaleFactor: 1 });
  page.on("console", m => console.log("[page]", m.text()));
  await page.goto(`http://127.0.0.1:${port}/src/${pageFile}?scale=${scale}&${query}`);
  await page.waitForFunction(() => document.title === "done" || document.title.startsWith("error"), null, { timeout: 120000 });
  const title = await page.title();
  if (title !== "done") throw new Error(title);
  const outDir = path.join(ROOT, "output");
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, `${name}-2560x1440.png`);
  await page.locator("#c").screenshot({ path: out });
  console.log("wrote", out);
  await browser.close();
  server.close();
})().catch(e => { console.error(e); process.exit(1); });
