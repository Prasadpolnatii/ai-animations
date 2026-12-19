/**
 * Lists the satellite tiles every `base="satellite"` MapShot needs, frame by frame.
 * Usage: scripts/fetch_sat.sh (bundles this, then downloads what is missing into public/sat/).
 */
import { existsSync } from "node:fs";
import { CHAPTER_DEFS } from "../src/ep/chapters";
import { cameraAt, CamKey } from "../src/lib/geo";
import { SAT_URL, satLayers, satPath } from "../src/lib/satTiles";

type Props = { base?: string; cam: (CamKey & { t: number })[]; drift?: number };
const find = (el: any, depth = 0): Props | null => {
  if (!el || typeof el !== "object" || depth > 6) return null;
  if (el.props?.base === "satellite" && el.props?.cam) return el.props;
  const ch = el.props?.children;
  for (const c of Array.isArray(ch) ? ch : [ch]) { const r = find(c, depth + 1); if (r) return r; }
  return null;
};

const need = new Set<string>();
for (const def of CHAPTER_DEFS) {
  const shots = [...def.shots].sort((a, b) => a.from - b.from);
  shots.forEach((s, i) => {
    const p = find(s.el);
    if (!p) return;
    const end = (shots[i + 1]?.from ?? s.from + 10) + 1.0; // + transition overlap
    const keys = p.cam.map((k) => ({ ...k, t: k.t * 30 }));
    for (let t = s.from - 0.5; t <= end; t += 1 / 30) {
      const c = cameraAt(t * 30, keys);
      const cam = { ...c, zoom: c.zoom + Math.max(0, t - s.from) * (p.drift ?? 0.01) };
      for (const l of satLayers(cam)) for (const tile of l.tiles) need.add(`${tile.z}/${tile.x}/${tile.y}`);
    }
    console.error(`${def.id} ${s.from.toFixed(1)}-${end.toFixed(1)}: ${need.size} tiles so far`);
  });
}
for (const k of need) {
  const [z, x, y] = k.split("/").map(Number);
  const file = `public/${satPath({ z, x, y })}`;
  if (!existsSync(file)) console.log(`${SAT_URL(z, x, y)} ${file}`);
}
