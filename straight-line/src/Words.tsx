import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { inter } from "./fonts";
import labels from "./labels.json";
import score from "./score.json";
import { clamp, easeOut, M, ramp, useTime } from "./time";

const GOLD = "#F5C736";
const WHITE = "#FFFFFF";
const INK = "#0A0F1B";

/** A caption: words come up when he says them. A star marks a word that is yellow, "/" begins a new row. */
type Card = { to: number; words: [string, number][]; breaks: number[]; soft?: boolean };
const card = (to: number, line: string, soft = false): Card => {
  const words: [string, number][] = [], breaks: number[] = [];
  for (const w of line.split(" ")) { if (w === "/") breaks.push(words.length); else { const [a, b] = w.split("@"); words.push([a, Number(b)]); } }
  return { to, words, breaks, soft };
};
/** Seconds of the film: what the recogniser heard in the finished voice. */
export const CARDS: Card[] = [
  card(3.44, "Don\u2019t@2.44 believe@2.62 me?@2.84"),
  card(4.7, "*Watch.@3.52"),
  card(6.46, "A@4.76 map@4.88 is@5.14 *flat.@5.48"),
  card(8.18, "The@6.54 Earth@6.7 *isn\u2019t.@6.92"),
  card(9.54, "And@8.26 on@8.38 the@8.5 *real@8.66 *Earth...@8.86"),
  card(11.52, "this@9.58 line@9.84 *never@10.16 *bends.@10.64"),
  card(12.33, "It\u2019s@11.66 the@11.82 *longest@11.98"),
  card(14.02, "straight@12.38 line@12.78 / you@13.04 can@13.22 sail.@13.4"),
  card(21.84, "You@20.32 start@20.48 / near@20.74 *Karachi.@20.98"),
  card(22.7, "You@22 slip@22.12 between@22.4"),
  card(25.72, "You@24.66 *squeeze@24.8 between@25.3"),
  card(28.94, "And@28.08 then...@28.28"),
  card(30.2, "nothing.@29.04"),
  card(31.58, "Just@30.7 *ocean,@30.94"),
  card(33.62, "almost@31.72 *halfway@31.98 / around@32.42 the@32.8 planet.@32.96"),
  card(36.66, "someone@34.88 posted@35.16 it@35.52 / on@35.74 *Reddit.@35.96"),
  card(38.74, "But@36.78 was@36.92 it@37.2 really@37.36 / the@37.72 *longest?@37.94"),
  card(40.2, "To@38.86 be@38.98 sure,@39.12 you\u2019d@39.64 / have@39.78 to@39.92 check@40.06"),
  card(44.46, "Two@42.42 scientists@42.6 / found@43.14 a@43.52 *shortcut.@43.7"),
  card(45.72, "And@44.56 a@44.68 *laptop@44.8 / proved@45.12 it...@45.52"),
  card(48.5, "Their@47.5 *advice?@47.74"),
  card(53.36, "If@50.66 this@50.8 was@50.98 informative,@51.18 / then@52.4 *subscribe.@52.6", true),
  card(55.15, "So,@53.86 next@54.46 time@54.62 you@54.86 see@55.02"),
  card(56.56, "this@55.2 *curve@55.5 on@55.8 a@55.96 map,@56.1"),
  card(57.62, "remember:@56.6"),
];

type Row = { text: string; gold?: boolean; size: number; at?: number };
type Title = { from: number; to: number; top: number; rows: Row[]; x?: number };
/** Large words. While one stands, there is no caption. */
export const TITLES: Title[] = [
  { from: 0, to: 2.38, top: 205, rows: [{ text: "THIS LINE", size: 164 }, { text: "IS STRAIGHT", gold: true, size: 150, at: 0.42 }] },
  { from: M.posted + 0.02, to: 34.82, top: 215, rows: [{ text: "2012", gold: true, size: 300 }] },
  { from: 45.78, to: 47.22, top: 200, rows: [{ text: "ABOUT", size: 116 }, { text: "10 MINUTES", gold: true, size: 160, at: 46.14 }] },
  { from: M.dont + 0.02, to: 49.94, top: 200, rows: [{ text: "PLEASE", size: 138 }, { text: "DON\u2019T TRY IT", gold: true, size: 146, at: 48.88 }] },
];
/** Names on the map: they stand where the place is. */
export const NAMES: { from: number; to: number; text: string[]; size: number; x?: number; y?: number; pin?: keyof typeof labels }[] = [
  { from: 14.34, to: 16.12, text: ["PAKISTAN"], size: 84, pin: "pakistan" },
  { from: 15.3, to: 16.12, text: ["RUSSIA"], size: 84, pin: "russia" },
  { from: 22.76, to: 24.4, text: ["AFRICA"], size: 104, x: 762, y: 560 },
  { from: 23.42, to: 24.4, text: ["MADAGASCAR"], size: 84, x: 336, y: 700 },
  { from: 25.78, to: 27.72, text: ["SOUTH", "AMERICA"], size: 92, x: 286, y: 470 },
  { from: 26.84, to: 27.72, text: ["ANTARCTICA"], size: 84, x: 770, y: 740 },
];
/** Numbers that run. */
const go = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
export const COUNTS = [
  { from: M.far + 0.1, to: M.karachi - 0.34, top: 235, size: 178, unit: "KM", value: (t: number) => 32090 * go(t, M.far + 0.35, M.karachi - 0.55), under: "without touching land", at: 18.0 },
  { from: 40.24, to: 42.3, top: 225, size: 105, unit: "", value: (t: number) => 5038848000000 * easeOut(t, 40.24, 41.75, 2.4), under: "points to check", at: 41.3 },
];

/** A round, even outline: the letter in ink, moved a little into every direction. */
const ring = (r: number) => [[1, 32], [0.62, 16], [0.3, 8]].flatMap(([k, n]) => Array.from({ length: n }, (_, i) => `${(r * k * Math.cos((i * 2 * Math.PI) / n)).toFixed(2)}px ${(r * k * Math.sin((i * 2 * Math.PI) / n)).toFixed(2)}px 0 ${INK}`)).join(", ");
const thick = (size: number): React.CSSProperties => ({ fontFamily: inter, fontWeight: 900, fontSize: size, lineHeight: 1, letterSpacing: size * -0.004, wordSpacing: size * 0.05, whiteSpace: "pre", textShadow: ring(size * 0.075), filter: `drop-shadow(0 ${(size * 0.05).toFixed(1)}px ${(size * 0.09).toFixed(1)}px rgba(0,0,0,.55))` });
/** Comes up a little too large and settles. */
const pop = (t: number, at: number) => { const k = clamp((t - at + 0.03) / 0.2); return { opacity: clamp(k * 2.6), scale: 1 + 0.22 * (1 - k) * (1 - k) - 0.05 * Math.sin(k * Math.PI) }; };

const Big: React.FC<{ title: Title; t: number }> = ({ title, t }) => {
  const out = title.to >= score.duration ? 0 : ramp(t, title.to - 0.13, title.to - 0.01);
  return (
    <div style={{ position: "absolute", top: title.top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, opacity: 1 - out }}>
      {title.rows.map((r) => { const at = r.at ?? title.from, p = at <= 0 ? { opacity: 1, scale: 1 + 0.05 * (1 - easeOut(t, 0, 0.3)) } : pop(t, at); return <div key={r.text} style={{ ...thick(r.size), color: r.gold ? GOLD : WHITE, opacity: p.opacity, scale: String(p.scale) }}>{r.text}</div>; })}
    </div>
  );
};
const Count: React.FC<{ c: (typeof COUNTS)[number]; t: number }> = ({ c, t }) => {
  const p = pop(t, c.from), q = pop(t, c.at), out = ramp(t, c.to - 0.13, c.to - 0.01);
  return (
    <div style={{ position: "absolute", top: c.top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 16, opacity: 1 - out }}>
      <div style={{ ...thick(c.size), color: GOLD, fontVariantNumeric: "tabular-nums", opacity: p.opacity, scale: String(p.scale) }}>{Math.round(c.value(t)).toLocaleString("en-US") + (c.unit ? ` ${c.unit}` : "")}</div>
      <div style={{ ...thick(74), color: WHITE, opacity: q.opacity, scale: String(q.scale) }}>{c.under}</div>
    </div>
  );
};
const NameTag: React.FC<{ n: (typeof NAMES)[number]; t: number; frame: number }> = ({ n, t, frame }) => {
  const p = pop(t, n.from), out = ramp(t, n.to - 0.13, n.to - 0.01); let x = n.x ?? 540, y = n.y ?? 600;
  if (n.pin) { const l = labels[n.pin], a = l.at[Math.min(l.at.length - 1, Math.max(0, frame - l.from))]; const half = n.text[0].length * n.size * 0.34; x = clamp(a[0] * 1080, 46 + half, 1034 - half); y = a[1] * 1920 - 96; }
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: "-50% -50%", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, opacity: p.opacity * (1 - out), scale: String(p.scale) }}>
      {n.text.map((w) => <div key={w} style={{ ...thick(n.size), color: GOLD }}>{w}</div>)}
    </div>
  );
};
const Caption: React.FC<{ c: Card; t: number }> = ({ c, t }) => {
  const size = c.soft ? 66 : 84, out = c.to >= score.duration ? 0 : ramp(t, c.to - 0.1, c.to - 0.01);
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 1385, translate: "0 -50%", display: "flex", flexDirection: "column", alignItems: "center", rowGap: size * 0.14, opacity: (1 - out) * (c.soft ? 0.96 : 1) }}>
      {[0, ...c.breaks].map((from, row, all) => (
        <div key={row} style={{ display: "flex", columnGap: size * 0.26 }}>
          {c.words.slice(from, all[row + 1] ?? c.words.length).map(([w, at], i) => { const k = ramp(t, at - 0.03, at + 0.09), gold = w.startsWith("*"); return <span key={i} style={{ ...thick(size), fontWeight: c.soft ? 700 : 900, color: gold ? GOLD : WHITE, opacity: k, translate: `0 ${(1 - k) * 20}px` }}>{gold ? w.slice(1) : w}</span>; })}
        </div>
      ))}
    </div>
  );
};

/** Everything that is written on the film. One text at a time; only names of places stand together. */
export const Words: React.FC = () => {
  const t = useTime(), frame = useCurrentFrame();
  const c = CARDS.find((x) => t >= x.words[0][1] - 0.03 && t < x.to);
  return (
    <AbsoluteFill>
      {TITLES.filter((x) => t >= x.from && t < x.to).map((x) => <Big key={x.from} title={x} t={t} />)}
      {COUNTS.filter((x) => t >= x.from && t < x.to).map((x) => <Count key={x.from} c={x} t={t} />)}
      {NAMES.filter((x) => t >= x.from - 0.03 && t < x.to).map((x) => <NameTag key={x.text[0]} n={x} t={t} frame={frame} />)}
      {c ? <Caption c={c} t={t} /> : null}
    </AbsoluteFill>
  );
};
