// Is there a new hook at least every five seconds, and never two on screen at once?   node checks/hooks.mjs
import { readFileSync } from "node:fs";
const at = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const score = JSON.parse(at("src/score.json")), M = score.marks, src = at("src/Words.tsx");
const list = (name) => [...src.slice(src.indexOf(`const ${name}`)).split("\n];")[0].matchAll(/\{ from: ([^,]+), to: ([^,]+),.*?text: "([^"]+)"(?:.*?text: "([^"]+)")?/g)].map((m) => ({ from: Math.max(0, eval(m[1])), to: Math.min(score.duration, eval(m[2])), text: [m[3], m[4]].filter(Boolean).join(" ") }));
// SEA and DESERT stand on the map itself (lens/shots.h); the cities are counted by their own component
const all = [...list("HOOKS: HookSpec"), ...list("TAGS: TagSpec"), { from: M.count, to: M.why - 0.12, text: "1 to 20 CITIES" }, { from: 9.72, to: 11.1, text: "SEA (on the map)" }, { from: 11.1, to: 12.4, text: "DESERT (on the map)" }].sort((a, b) => a.from - b.from);
let worst = 0, clash = 0;
all.forEach((h, i) => { const gap = (all[i + 1]?.from ?? score.duration) - h.from; worst = Math.max(worst, gap); if (all[i + 1] && all[i + 1].from < h.to - 0.001) clash++; console.log(h.from.toFixed(2).padStart(6), "-", h.to.toFixed(2).padStart(5), " next in", gap.toFixed(2), "s ", h.text); });
console.log(`${all.length} hooks in ${score.duration} s | longest wait for a new one ${worst.toFixed(2)} s | overlapping: ${clash}`);
process.exit(worst <= 5 && clash === 0 ? 0 : 1);
