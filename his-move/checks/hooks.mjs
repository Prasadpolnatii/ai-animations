// Is there a new hook at least every five seconds, and never two texts on screen at once?   node checks/hooks.mjs
import { readFileSync } from "node:fs";
const at = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const score = JSON.parse(at("src/score.json")), M = score.marks, src = at("src/Words.tsx"), cards = JSON.parse(at("src/captions.json"));
const list = src.slice(src.indexOf("const HOOKS")).split("\n];")[0].split("\n").filter((l) => /^ {2}\{ from:/.test(l)).map((l) => { const m = l.match(/from: ([^,]+), to: ([^,]+),/); return { from: Math.max(0, eval(m[1])), to: Math.min(score.duration, eval(m[2])), text: [...l.matchAll(/text: "([^"]+)"/g)].map((x) => x[1]).join(" ") }; });
// these two stand on the map itself (lens/play.h)
const all = [...list, { from: M.empire + 1.75, to: M.india, text: "INDIA (on the map)" }, { from: M.india + 0.7, to: M.order - 0.4, text: "ETHIOPIA (on the map)" }].sort((a, b) => a.from - b.from);
let worst = 0, clash = 0;
all.forEach((h, i) => { const gap = (all[i + 1]?.from ?? score.duration) - h.from; worst = Math.max(worst, gap); if (all[i + 1] && all[i + 1].from < h.to - 0.001) { clash++; } console.log(h.from.toFixed(2).padStart(6), "-", h.to.toFixed(2).padStart(5), " next in", gap.toFixed(2), "s ", h.text); });
for (const card of cards) { const c = { ...card, from: Math.max(card.from, ...list.filter((h) => h.from < card.from && h.to > card.from && card.words.at(-1).at > h.to).map((h) => h.to)) }, end = Math.min(c.to, ...list.filter((h) => h.from > c.from).map((h) => h.from - 0.04)), h = list.find((x) => x.from < end && x.to > c.from + 0.03); if (h) { clash++; console.log("caption over title:", c.words.map((w) => w.text).join(" "), "|", h.text); } const runsOn = cards.some((n) => n.from > c.from && n.from - end < 0.1);        // the sentence goes on in the next card
  if (end - c.words.at(-1).at < (runsOn ? 0.1 : 0.18)) console.log("caption gone too soon:", c.words.map((w) => w.text).join(" "), (end - c.words.at(-1).at).toFixed(2)); }
console.log(`${all.length} hooks in ${score.duration} s | longest wait for a new one ${worst.toFixed(2)} s | overlapping: ${clash}`);
process.exit(worst <= 5 && clash === 0 ? 0 : 1);
