#!/usr/bin/env node
// Scans public/broll/ for user-supplied b-roll (see BROLL_PROMPTS.md) and
// writes src/data/broll.json: { "<id>": { file, kind, dur } }.
// Inserts whose file is missing simply don't render.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { extname, basename, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "public", "broll");
const out = join(root, "src", "data", "broll.json");
if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

const VIDEO = new Set([".mp4", ".mov", ".webm", ".m4v"]);
const IMAGE = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const manifest = {};

for (const name of readdirSync(dir).sort()) {
  const ext = extname(name).toLowerCase();
  const id = basename(name, extname(name));
  if (!/^br_c\d_[a-z0-9_]+$/.test(id)) continue;
  const file = `broll/${name}`;
  if (VIDEO.has(ext)) {
    const dur = Number(
      execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", join(dir, name)])
        .toString()
        .trim(),
    );
    // A video wins over a still with the same id.
    manifest[id] = { file, kind: "video", dur: Math.round(dur * 1000) / 1000 };
  } else if (IMAGE.has(ext) && manifest[id]?.kind !== "video") {
    manifest[id] = { file, kind: "image", dur: 0 };
  }
}

writeFileSync(out, JSON.stringify(manifest, null, 2) + "\n");
const ids = Object.keys(manifest);
console.log(`broll: ${ids.length} found${ids.length ? " → " + ids.map((i) => `${i} (${manifest[i].kind})`).join(", ") : ""}`);
