import React from "react";
import { AbsoluteFill } from "remotion";
import { inter, montserrat } from "./fonts";
import score from "./score.json";
import { clamp, easeOut, lerp, ramp, useTime } from "./time";
import widths from "./widths.json";

const GOLD = "#F5C736";
const INK = "#171007";

/** When the narrator says word i of a passage; the last number is its end. The times come from audio/score.py: with a new recording everything here moves along. */
const S = score.said as Record<string, number[]>;
const { A1, A2, B1, B2, C1, D1, D2, E1, E2, F1, F2, G1, G2, H1, L1 } = S;
const M = score.marks, END = score.duration;

/** What a word is made of. */
type Metal = "gold" | "clay";
/** One row of a title. `at`: when it comes (default: with the title). `count`: a number that runs: from, to, and how long it takes. `quick`: the whole word strikes at once. `smaller`: every letter is smaller than the one before. */
type Row = { text: string; metal?: Metal; size: number; at?: number; count?: [number, number, number]; quick?: boolean; smaller?: boolean };
/** `stands`: the one title that rises instead of falling, and does not crumble. `loop`: it stays to the last picture, because the first picture carries it too. `swap`: the next word takes its place at once. */
type Title = { from: number; to: number; top?: number; rows: Row[]; sub?: string; subAt?: number; stands?: boolean; loop?: boolean; swap?: boolean };

/** The last row of a title may come a little before he says it: every row has to stand whole for a quarter of a second at least (checks/stand.mjs). */
/** A new reason to keep watching, at least every five seconds. Never two texts at once: where the land itself carries the words (the year in the valley, the Dead Sea), nothing is written over it. */
export const TITLES: Title[] = [
  { from: 0, to: A1[4] - 0.04, top: 110, rows: [{ text: "THIS STONE", metal: "gold", size: 164 }, { text: "SHRANK GOLIATH", size: 120 }] },
  { from: A1[4] - 0.02, to: A2[0] - 0.13, top: 96, rows: [{ text: "−91 CM", metal: "gold", size: 236, count: [0, 91, 0.42], quick: true }], sub: "3 feet shorter", subAt: A1[4] + 0.42 },
  { from: A2[0] - 0.05, to: A2[3] - 0.09, top: 1130, rows: [{ text: "NOT", size: 176 }, { text: "DAVID’S", metal: "gold", size: 196, at: A2[1] - 0.05 }] },
  { from: A2[3] - 0.05, to: B1[0] - 0.14, top: 96, rows: [{ text: "THIS", size: 186 }, { text: "ONE", metal: "gold", size: 236, at: A2[4] - 0.05 }] },
  { from: B1[5] - 0.05, to: B1[10] - 0.1, top: 96, rows: [{ text: "6 CUBITS", metal: "gold", size: 180 }, { text: "+ A SPAN", size: 150, at: B1[7] - 0.05 }] },
  { from: B1[10] - 0.05, to: B2[0] - 0.24, top: 96, rows: [{ text: "2.97 M", metal: "gold", size: 226 }], sub: "9 feet 9 inches", subAt: B1[10] + 0.3 },
  { from: B2[1] - 0.05, to: B2[7] - 0.12, top: 110, rows: [{ text: "THE OLDEST", size: 146 }, { text: "COPIES", size: 176, at: B2[4] - 0.05 }, { text: "LOST", metal: "clay", size: 240, at: B2[6] - 0.05 }] },
  { from: C1[6] - 0.05, to: C1[9] + 0.02, top: 130, rows: [{ text: "48 KM", metal: "gold", size: 236 }], sub: "from Goliath’s valley", subAt: C1[6] + 0.2 },
  { from: C1[11] - 0.07, to: C1[13] + 0.62, top: 110, rows: [{ text: "ANOTHER", size: 176 }, { text: "SHEPHERD", metal: "gold", size: 164, at: C1[12] - 0.05 }] },
  { from: S.C2[5] - 0.05, to: S.C2[7] + 0.66, top: 150, rows: [{ text: "SOMETHING", size: 148 }, { text: "BREAKS", metal: "gold", size: 206, at: S.C2[6] - 0.05 }] },
  { from: D1[0] - 0.05, to: D1[1] - 0.12, top: 150, rows: [{ text: "SCROLLS", metal: "gold", size: 196 }] },
  { from: D1[1] - 0.05, to: D2[0] - 0.33, top: 130, rows: [{ text: "1,000 YEARS", metal: "gold", size: 148 }, { text: "OLDER", size: 214, at: D1[4] - 0.05 }], sub: "than any Hebrew Bible they had", subAt: D1[5] + 0.05 },
  { from: D2[4] - 0.05, to: D2[6] - 0.1, top: 130, rows: [{ text: "11", metal: "gold", size: 290 }, { text: "CAVES", size: 196, at: D2[5] - 0.05 }] },
  { from: D2[6] - 0.05, to: E1[0] - 0.36, top: 130, rows: [{ text: "900+", metal: "gold", size: 276, count: [0, 900, 0.66], quick: true }, { text: "TEXTS", size: 196, at: D2[10] - 0.05 }] },
  { from: E1[1] - 0.05, to: E1[3] + 0.14, top: 150, rows: [{ text: "CAVE 4", metal: "gold", size: 210 }] },
  { from: E1[7] - 0.05, to: E1[10] - 0.08, top: 150, rows: [{ text: "THOUSANDS", metal: "gold", size: 152 }], sub: "of them", subAt: E1[8] },
  { from: E2[0] - 0.05, to: E2[6] - 0.2, top: 96, rows: [{ text: "NOT 6 CUBITS", size: 122 }, { text: "+ A SPAN", size: 122, at: E2[3] - 0.05 }] },
  { from: E2[6] - 0.05, to: F1[0] - 0.16, top: 96, rows: [{ text: "4 CUBITS", metal: "gold", size: 176 }, { text: "+ A SPAN", size: 120, at: E2[6] + 0.24 }], sub: "2.06 m  ·  6 feet 9", subAt: E2[6] + 0.66 },
  { from: F1[1] - 0.05, to: F1[5] - 0.1, top: 130, rows: [{ text: "WAS THE BIBLE", size: 128 }, { text: "CHANGED?", metal: "gold", size: 180, at: F1[4] - 0.05 }] },
  { from: F1[13] - 0.05, to: F2[0] - 0.14, top: 130, rows: [{ text: "1,000 YEARS", metal: "gold", size: 148 }, { text: "BY HAND", size: 190, at: F1[18] - 0.05 }] },
  { from: F2[1] - 0.05, to: F2[7] - 0.1, top: 110, rows: [{ text: "2,600+", metal: "gold", size: 226, count: [0, 2600, 0.95], quick: true }, { text: "DIFFERENCES", size: 138, at: F2[6] - 0.05 }] },
  { from: F2[11] - 0.03, to: F2[13] - 0.03, top: 190, swap: true, rows: [{ text: "A LETTER", metal: "gold", size: 176, quick: true }] },
  { from: F2[13] - 0.03, to: F2[15] - 0.03, top: 190, swap: true, rows: [{ text: "A SPELLING", metal: "gold", size: 156, quick: true }] },
  { from: F2[15] - 0.03, to: F2[17] - 0.06, top: 190, rows: [{ text: "A WORD", metal: "gold", size: 196, quick: true }] },
  { from: F2[17] - 0.02, to: G1[0] - 0.3, top: 130, rows: [{ text: "STILL", size: 176, quick: true }, { text: "THE SAME", size: 166, at: F2[20] - 0.05 }, { text: "BOOK", metal: "gold", size: 252, at: F2[22] - 0.05 }] },
  { from: G1[2] - 0.05, to: G1[6] - 0.1, top: 1140, rows: [{ text: "3 METERS", size: 158 }, { text: "OR 2", metal: "gold", size: 226, at: G1[4] - 0.05 }] },
  { from: G1[9] - 0.03, to: G1[14] - 0.06, top: 96, swap: true, rows: [{ text: "A SHEPHERD", size: 138, quick: true }, { text: "BOY", metal: "gold", size: 226, at: G1[11] - 0.05, quick: true }] },
  { from: G2[1] - 0.05, to: G2[4] + 1.06, top: 96, rows: [{ text: "THE GIANT", size: 158 }, { text: "FALLS", metal: "gold", size: 232, at: G2[3] - 0.05 }] },
  { from: H1[0] - 0.05, to: H1[4] - 0.14, top: 110, rows: [{ text: "THE GIANT", size: 172 }, { text: "GOT SMALLER", size: 176, at: H1[2] - 0.05, smaller: true }] },
  { from: H1[4] - 0.06, to: L1[0] - 0.14, top: 130, stands: true, rows: [{ text: "GOD", metal: "gold", size: 290 }, { text: "DID NOT.", size: 176, at: H1[5] - 0.05 }], sub: "1 Samuel 17", subAt: H1[7] + 0.1 },
  { from: L1[5] - 0.06, to: M.again - 0.05, top: 150, rows: [{ text: "SUBSCRIBE", metal: "gold", size: 150, quick: true }] },
  { from: M.again + 0.15, to: END, top: 110, loop: true, rows: [{ text: "THIS STONE", metal: "gold", size: 164, quick: true }, { text: "SHRANK GOLIATH", size: 120, quick: true }] },
];

/** The narration in cards. "|" begins a new card, "/" a new row, "*" makes a word golden, "~": a title or the picture itself says it. */
const LINES: Record<string, string> = {
  A1: "~This ~stone ~made ~Goliath ~almost ~a ~meter ~smaller.",
  A2: "~Not ~David's ~stone. ~This ~one.",
  B1: "Most / *Bibles | say / he *stood | ~six ~cubits ~and ~a ~span. ~Almost ~three ~meters.",
  B2: "~But ~the ~oldest ~Hebrew ~copies ~were ~lost. | *Nobody / could | *check.",
  C1: "~Then, ~in ~nineteen ~forty-seven, ~less ~than ~fifty ~kilometers ~from ~Goliath's ~valley, ~another ~shepherd ~throws | a / *stone.",
  C2: "Into a | *dark / *cave. | ~And ~something ~breaks.",
  D1: "~Scrolls. ~A ~thousand ~years ~older ~than ~any ~Hebrew ~Bible ~they ~had.",
  D2: "And the / *hunt / begins. | ~Eleven ~caves. ~More ~than ~nine ~hundred ~texts.",
  E1: "~In ~cave ~four, | there are / only *shreds. | ~Thousands ~of ~them. | And on / *one | of them | *stands / *Goliath.",
  E2: "~Not ~six ~cubits ~and ~a ~span. ~Four.",
  F1: "~So, ~was ~the ~Bible ~changed? | They put it / to the *test | with / *Isaiah. | ~A ~thousand ~years ~of ~copying ~by ~hand.",
  F2: "~More ~than ~two ~thousand ~six ~hundred ~differences. | Most of them / *tiny: | ~a ~letter, ~a ~spelling, ~a ~word. ~It ~is ~still ~the ~same ~book.",
  G1: "And / *Goliath? | ~Three ~meters, ~or ~two: | in *every / copy, | ~a ~shepherd ~boy ~comes ~with | a / *stone.",
  G2: "~And ~the ~giant ~falls.",
  H1: "~The ~giant ~got ~smaller. ~God ~did ~not.",
  L1: "If this was / *informative, | ~then ~subscribe.",
};
const SOFT = new Set(["L1"]);

type Card = { from: number; to: number; words: { text: string; at: number; gold: boolean }[]; breaks: number[]; soft: boolean };
export const CARDS: Card[] = (() => {
  const all: Card[] = [];
  for (const [key, line] of Object.entries(LINES)) {
    let i = 0;
    const said = S[key];
    for (const part of line.split(" | ")) {
      const words: Card["words"] = [], breaks: number[] = [];
      let silent = false;
      for (const w of part.split(" ")) { if (w === "/") breaks.push(words.length); else { silent = silent || w.startsWith("~"); words.push({ text: w.replace(/[*~]/, ""), gold: w.startsWith("*"), at: said[i++] }); } }
      if (!silent) all.push({ from: words[0].at, to: said[i] + (i === said.length - 1 ? 0.34 : 0), words, breaks, soft: SOFT.has(key) });
    }
    if (i !== said.length - 1) throw new Error(`the captions of "${key}" have ${i} words, he says ${said.length - 1}`);
  }
  // a caption waits until a title has gone, and leaves before the next text comes
  return all.map((c, k) => ({ ...c, from: Math.max(c.from, ...TITLES.filter((t) => t.from <= c.from && t.to > c.from).map((t) => t.to + 0.05)), to: Math.min(c.to, all[k + 1] ? all[k + 1].from - 0.05 : END, ...TITLES.filter((t) => t.from > c.from).map((t) => t.from - 0.03)) }));
})();

const wide = (c: string) => ((widths as Record<string, number>)[c] ?? 0.7) - 0.012;
/** A row never gets wider than the picture. */
const part = (r: Row, i: number) => (r.smaller ? lerp(1.3, 0.56, i / (r.text.length - 1)) : 1);
const sizeOf = (r: Row) => Math.min(r.size, 976 / [...r.text].reduce((a, c, i) => a + wide(c) * part(r, i), 0));
/** What a running number shows at a time. The sign, the comma, the plus and the unit belong to the text. */
const shown = (r: Row, at: number, t: number) => {
  if (!r.count) return r.text;
  const [a, b, lasts] = r.count, k = clamp((t - at) / lasts), n = Math.round(a + (b - a) * (1 - (1 - k) ** 2.2)), digits = n >= 1000 ? `${Math.floor(n / 1000)},${String(n % 1000).padStart(3, "0")}` : `${n}`;
  return r.text.replace(/[\d,]+/, digits).replace("+", k >= 1 ? "+" : "");
};

type Stops = [string, number][];
const WHITE: Stops = [["#ffffff", 8], ["#ffffff", 44], ["#dfe6ee", 60], ["#f7f9fb", 76], ["#c9d2dc", 98]];
const METALS: Record<Metal, Stops> = {
  gold: [["#fff3c2", 6], ["#fbd95c", 40], ["#dfa321", 58], ["#f9d558", 74], ["#b9790f", 98]],
  clay: [["#f3e6cb", 6], ["#d9bf93", 40], ["#a98a5e", 58], ["#cdb084", 74], ["#83663f", 98]],
};
/** A round, even outline that goes down into a solid edge. A large letter needs more copies, or its corners become stairs in 4K. */
const edge = (size: number) => {
  const r = size * 0.026, n = r < 5 ? 24 : 36, deep = Math.max(3, Math.round(size * 0.045)), ring = (y: number) => Array.from({ length: n }, (_, i) => `${(r * Math.cos((i * 2 * Math.PI) / n)).toFixed(2)}px ${(y + r * Math.sin((i * 2 * Math.PI) / n)).toFixed(2)}px 0 ${INK}`);
  return [...ring(0), ...ring(deep / 2), ...ring(deep)].join(", ");
};
const face = (size: number): React.CSSProperties => ({ fontFamily: montserrat, fontWeight: 900, fontSize: size, lineHeight: 1.08, letterSpacing: size * -0.012, whiteSpace: "pre" });

const paint = (a: Stops) => `linear-gradient(178deg, ${a.map(([c, at]) => `${c} ${at}%`).join(", ")})`;
/** A number between 0 and 1 that is always the same for the same letter. */
const dice = (i: number, salt: number) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };
const DROP = 0.15, CRUMBLE = 0.3, SHARDS = 4;
/** One letter breaks into four pieces round a point: their outlines, far beyond the letter, so that its edge and shadow stay whole. */
const shard = (i: number, k: number) => {
  const cx = 50 + 26 * (dice(i, 1) - 0.5), cy = 50 + 30 * (dice(i, 2) - 0.5), a0 = dice(i, 3) * 90, ray = (a: number) => `${(cx + 320 * Math.cos((a * Math.PI) / 180)).toFixed(1)}% ${(cy + 320 * Math.sin((a * Math.PI) / 180)).toFixed(1)}%`, turn = (j: number) => a0 + j * (360 / SHARDS) + 26 * (dice(i + 7, (j % SHARDS) + 4) - 0.5);
  return `polygon(${cx.toFixed(1)}% ${cy.toFixed(1)}%, ${ray(turn(k))}, ${ray((turn(k) + turn(k + 1)) / 2)}, ${ray(turn(k + 1))})`;
};

/** One row: its letters fall like stones, strike and settle; when their time is over they break and fall down, like the empires. Only the words of Isaiah rise, and stay whole. */
export const Stones: React.FC<{ row: Row; at: number; to: number; t: number; still?: boolean; stands?: boolean; loop?: boolean; up?: boolean; swap?: boolean }> = ({ row, at, to, t, still, stands, loop, up, swap }) => {
  const size = sizeOf(row), letters = [...shown(row, at, t)], n = letters.length, step = row.quick ? 0.008 : Math.min(0.03, 0.26 / n), metal = row.metal ? METALS[row.metal] : WHITE, fade = stands ? 1 - ramp(t, to - 0.26, to - 0.02) : swap ? 1 - ramp(t, to - 0.05, to - 0.01) : 1, big = (i: number) => size * part(row, i);
  const pose = letters.map((_, i) => {
    const a = at + (stands ? i : Math.floor(dice(i, 9) * 3) * 0.4 + i) * step;
    if (still) return { transform: "none", opacity: 1 };
    if (stands) { const k = easeOut(t, a, a + 0.5, 3); return { transform: `perspective(1200px) rotateX(${((1 - k) * 88).toFixed(2)}deg)`, opacity: clamp(k * 4), transformOrigin: "50% 86%" }; }
    if (up) { const k = clamp((t - a) / 0.2), far = (1 - k) ** 2.4, b = clamp((t - a - 0.2) / 0.16); return { transform: `translateY(${(far * size * 1.15 - 4 * b * (1 - b) * size * 0.03).toFixed(2)}px) rotate(${(far * (dice(i, 5) - 0.5) * 40).toFixed(2)}deg)`, opacity: clamp(k * 4), transformOrigin: "50% 86%" }; }        // the rows below are thrown up from below: no letter flies over another word
    const k = clamp((t - a) / DROP), b = clamp((t - a - DROP) / 0.17), hit = t > a + DROP ? Math.exp(-(t - a - DROP) / 0.055) : 0, y = -(1 - k * k) * size * 1.25 - 4 * b * (1 - b) * size * 0.075;
    return { transform: `translateY(${y.toFixed(2)}px) rotate(${((1 - k) * (dice(i, 5) - 0.5) * 34).toFixed(2)}deg) scale(${(1 + 0.07 * hit).toFixed(4)}, ${(1 - 0.13 * hit).toFixed(4)})`, opacity: clamp(k * 5), transformOrigin: "50% 86%" };
  });
  const broken = !stands && !loop && !swap && t > to - CRUMBLE;
  const piece = (i: number, k: number): React.CSSProperties => { const u = Math.max(0, t - (to - CRUMBLE) - dice(i, 6) * 0.05), g = size * 9.5, x = (dice(i, 10 + k) - 0.5) * size * 2.6 * u; return { transform: `translate(${x.toFixed(2)}px, ${(g * u * u - size * 0.5 * u * dice(i, 20 + k)).toFixed(2)}px) rotate(${((dice(i, 30 + k) - 0.5) * 620 * u).toFixed(2)}deg)`, opacity: 1 - clamp((u - 0.1) / (CRUMBLE - 0.13)) ** 1.6 }; };
  const skin = (i: number): React.CSSProperties => {
    const pass = still ? t - 0.12 : t - at - 0.55, round = Math.floor(pass / 1.9), x = (pass - round * 1.9) / 0.62, where = lerp(-1.6, n + 0.6, x) - i, on = row.metal === "gold" && pass > 0 && x < 1.05 ? 1 : 0;          // light runs along the golden word, again and again
    const sweep = on > 0 && Math.abs(where) < 2.6 ? `linear-gradient(102deg, rgba(255,255,255,0) ${(where * 100 - 5).toFixed(1)}%, rgba(255,255,255,.95) ${(where * 100 + 50).toFixed(1)}%, rgba(255,255,255,0) ${(where * 100 + 105).toFixed(1)}%), ` : "";
    // backgroundImage, not background: the short form would undo the clipping to the letters whenever the shine moves on
    return { backgroundImage: `${sweep}${paint(metal)}`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" };
  };
  return (
    <div style={{ position: "relative", alignSelf: "stretch", height: size * 1.06, opacity: fade, filter: `drop-shadow(0 ${(size * 0.045).toFixed(1)}px ${(size * 0.075).toFixed(1)}px rgba(0,0,0,.55)) drop-shadow(0 0 ${(size * 0.2).toFixed(1)}px rgba(0,0,0,.35))` }}>
      {[0, 1].map((top) => (
        <div key={top} style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "center", alignItems: "baseline", fontVariantNumeric: row.count ? "tabular-nums" : "normal" }}>
          {letters.map((c, i) => {
            const look: React.CSSProperties = top ? skin(i) : { color: INK, textShadow: edge(big(i)) };
            if (!broken || c === " ") return <span key={i} style={{ ...face(big(i)), display: "inline-block", ...pose[i], ...look }}>{c}</span>;
            return <span key={i} style={{ ...face(big(i)), display: "inline-block", position: "relative" }}><span style={{ visibility: "hidden" }}>{c}</span>{Array.from({ length: SHARDS }, (_, k) => <span key={k} style={{ position: "absolute", inset: 0, clipPath: shard(i, k), ...piece(i, k) }}><span style={{ display: "inline-block", ...look }}>{c}</span></span>)}</span>;
          })}
        </div>
      ))}
    </div>
  );
};

const Big: React.FC<{ title: Title; t: number }> = ({ title, t }) => {
  const sub = title.subAt ?? title.from + 0.2;
  return (
    <div style={{ position: "absolute", top: title.top ?? 170, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      {title.rows.map((r, i) => <Stones key={r.text} up={i > 0} row={r} at={r.at ?? title.from} to={title.to} t={t} still={title.from === 0 && !r.at} stands={title.stands} loop={title.loop} swap={title.swap} />)}
      {title.sub ? <div style={{ fontFamily: inter, fontWeight: 750, fontSize: 54, marginTop: 16, color: "#fff", textShadow: "0 2px 5px rgba(0,0,0,.85), 0 4px 20px rgba(0,0,0,.8), 0 0 46px rgba(0,0,0,.6)", whiteSpace: "nowrap", opacity: ramp(t, sub, sub + 0.18) * (1 - ramp(t, title.to - 0.14, title.to - 0.02)) }}>{title.sub}</div> : null}
    </div>
  );
};

const outline = (r: number) => [[1, 28], [0.6, 14]].flatMap(([k, n]) => Array.from({ length: n }, (_, i) => `${(r * k * Math.cos((i * 2 * Math.PI) / n)).toFixed(2)}px ${(r * k * Math.sin((i * 2 * Math.PI) / n)).toFixed(2)}px 0 ${INK}`)).join(", ");
const Caption: React.FC<{ c: Card; t: number }> = ({ c, t }) => {
  const size = c.soft ? 68 : 80, out = ramp(t, c.to - 0.09, c.to - 0.01);
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 1392, translate: "0 -50%", display: "flex", flexDirection: "column", alignItems: "center", rowGap: size * 0.1, opacity: (1 - out) * (c.soft ? 0.96 : 1), filter: `drop-shadow(0 ${(size * 0.05).toFixed(1)}px ${(size * 0.11).toFixed(1)}px rgba(0,0,0,.6))` }}>
      {[0, ...c.breaks].map((from, row, all) => (
        <div key={row} style={{ display: "flex", columnGap: size * 0.27 }}>
          {c.words.slice(from, all[row + 1] ?? c.words.length).map((w, i) => { const k = ramp(t, w.at - 0.05, w.at + 0.07); return <span key={i} style={{ ...face(size), fontWeight: c.soft ? 750 : 850, letterSpacing: 0, color: w.gold ? GOLD : "#fff", textShadow: outline(size * 0.066), opacity: k, translate: `0 ${(1 - k) * 18}px` }}>{w.text}</span>; })}
        </div>
      ))}
    </div>
  );
};

/** Everything that is written on the film. One text at a time. */
export const Words: React.FC = () => {
  const t = useTime(), title = TITLES.find((x) => t >= x.from && t < x.to), c = title ? undefined : CARDS.find((x) => t >= x.from - 0.05 && t < x.to);
  return (
    <AbsoluteFill>
      {title ? <Big title={title} t={t} /> : null}
      {c ? <Caption c={c} t={t} /> : null}
    </AbsoluteFill>
  );
};
