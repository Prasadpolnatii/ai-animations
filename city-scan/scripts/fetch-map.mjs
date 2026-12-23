// Downloads OpenStreetMap data once and caches it in data/raw. Never runs during renders.
//   core:    everything we fly through (buildings, 3D parts, roads, parks)
//   context: buildings and streets around it for the skyline, in small tiles
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { gzipSync } from "node:zlib";

const run = promisify(execFile);
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const root = new URL("..", import.meta.url).pathname;
const { bbox, contextBbox, contextTiles } = JSON.parse(readFileSync(`${root}place.config.json`, "utf8"));
const str = (b) => [b.south, b.west, b.north, b.east].map((v) => +v.toFixed(5)).join(",");

const SERVERS = [
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass-api.de/api/interpreter",
];

const core = (b) => `[out:json][timeout:90];
(
  way["building"](${b});
  relation["building"](${b});
  way["building:part"](${b});
  way["highway"](${b});
  way["railway"~"^(rail|subway|light_rail)$"](${b});
  way["natural"="water"](${b});
  way["leisure"~"^(park|garden|pitch)$"](${b});
);
out body geom;`;

const context = (b) => `[out:json][timeout:60];
(
  way["building"](${b});
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified)$"](${b});
);
out body geom;`;

const parts = (b) => `[out:json][timeout:60];
way["building:part"](${b});
out body geom;`;

const jobs = [["core", core(str(bbox))]];
const addTiles = (name, [cols, rows], query) => {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = (contextBbox.north - contextBbox.south) / rows;
      const w = (contextBbox.east - contextBbox.west) / cols;
      const tile = {
        south: contextBbox.south + r * h,
        north: contextBbox.south + (r + 1) * h,
        west: contextBbox.west + c * w,
        east: contextBbox.west + (c + 1) * w,
      };
      jobs.push([`${name}_${r}_${c}`, query(str(tile))]);
    }
  }
};
addTiles("context", contextTiles, context);
addTiles("parts", contextTiles, parts); // true shapes of the towers around the core

mkdirSync(`${root}data/raw`, { recursive: true });
let failed = 0;

const download = async ([name, query], offset) => {
  const out = `${root}data/raw/${name}.json.gz`;
  if (existsSync(out)) return console.log("cached:", name);
  for (let attempt = 0; attempt < 9; attempt++) {
    const server = SERVERS[(attempt + offset) % SERVERS.length];
    try {
      // curl, because it honours HTTPS_PROXY without extra setup
      const { stdout } = await run(
        "curl",
        ["-sS", "--fail", "-m", "75", "--compressed", "-A", "osm-city-film/1.0", "--data-urlencode", `data=${query}`, server],
        { maxBuffer: 1 << 29, encoding: "utf8" },
      );
      const json = JSON.parse(stdout);
      if (json.remark) throw new Error(json.remark);
      writeFileSync(out, gzipSync(JSON.stringify(json)));
      return console.log(`${name}: ${json.elements.length} elements from ${new URL(server).host}`);
    } catch (e) {
      console.log(`${name}: ${new URL(server).host}: ${String(e.stderr || e.message).trim().slice(0, 100)}`);
      await sleep(attempt % SERVERS.length === SERVERS.length - 1 ? 30 : 3);
    }
  }
  failed++;
};

// Two at a time: enough to be quick, few enough to be polite to a free service.
// Both workers start on the first server and move on only when it fails.
const queue = [...jobs];
await Promise.all(
  [0, 1].map(async () => {
    while (queue.length) await download(queue.shift(), 0);
  }),
);
if (failed) {
  console.error(`${failed} tiles missing, run again later`);
  process.exit(1);
}
console.log("map complete");
