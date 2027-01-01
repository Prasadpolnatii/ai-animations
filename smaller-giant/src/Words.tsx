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
const { A1, A2, B1, B2, D1, D2, D3, E1, F2, H2, I1, I2, I3, J1, K1, K2, L1, M1 } = S;
const END = score.duration;

/** What a word is made of. */
type Metal = "gold" | "clay";
/** One row of a title. `at`: when it comes (default: with the title). */
type Row = { text: string; metal?: Metal; size: number; at?: number };
/** `stands`: the one title that rises instead of falling, and does not crumble. `loop`: it goes with a quick fade, because the first picture follows. */
type Title = { from: number; to: number; top?: number; rows: Row[]; sub?: string; subAt?: number; stands?: boolean; loop?: boolean };

/** The last row of a title may come a little before he says it: every row has to stand whole for a quarter of a second at least (checks/stand.mjs). */
/** A new reason to keep watching, at least every five seconds. Never two texts at once: where the map itself carries the words (Rome, caliphs, crusaders, sultans), nothing is written over it. */
export const TITLES: Title[] = [
  { from: 0, to: A1[3] - 0.1, top: 96, rows: [{ text: "WATCH", size: 176 }, { text: "THIS STONE", metal: "gold", size: 160 }] },
  { from: A2[0] - 0.12, to: A2[3] - 0.08, top: 150, rows: [{ text: "IN", size: 120 }, { text: "2 SECONDS", metal: "gold", size: 178 }] },
  { from: A2[7] - 0.05, to: A2[16] - 0.14, top: 96, rows: [{ text: "THE OLDEST", size: 142 }, { text: "COMPLETE BOOK", size: 114, at: A2[9] - 0.05 }, { text: "OF THE BIBLE", metal: "gold", size: 130, at: A2[11] - 0.05 }] },
  { from: A2[16] - 0.05, to: B1[0] - 0.16, top: 110, rows: [{ text: "NOBODY", size: 190 }, { text: "KNOWS", metal: "gold", size: 212, at: A2[18] - 0.05 }] },
  { from: B1[0] - 0.05, to: B1[1] - 0.1, top: 150, rows: [{ text: "STOP.", metal: "gold", size: 270 }] },
  { from: B2[2] - 0.05, to: B2[8] - 0.12, top: 150, rows: [{ text: "ALMOST ALL", size: 140 }, { text: "EMPTY", metal: "clay", size: 214, at: B2[6] - 0.02 }] },
  { from: B2[8] - 0.05, to: D1[0] - 0.5, top: 150, rows: [{ text: "NOT", size: 200 }, { text: "THIS ONE", metal: "gold", size: 182, at: B2[9] - 0.05 }] },
  { from: D1[0] - 0.05, to: D1[6], top: 120, rows: [{ text: "OVER", size: 130 }, { text: "2,000", metal: "gold", size: 290, at: D1[1] - 0.05 }, { text: "YEARS AGO", size: 150, at: D1[2] + 0.1 }] },
  { from: D2[0] - 0.05, to: D2[4] - 0.14, top: 140, rows: [{ text: "ONE LINE", size: 176 }, { text: "IS MISSING", metal: "gold", size: 152, at: D2[2] - 0.05 }] },
  { from: D3[8] - 0.05, to: D3[10] - 0.1, top: 130, rows: [{ text: "4 DOTS", metal: "gold", size: 220 }], sub: "in place of the Name", subAt: D3[9] + 0.05 },
  { from: E1[1] - 0.05, to: E1[3] - 0.16, top: 120, rows: [{ text: "ROME", metal: "gold", size: 270 }, { text: "COMES", size: 206, at: E1[2] - 0.05 }] },
  { from: F2[0] - 0.05, to: F2[3] - 0.24, top: 130, rows: [{ text: "THE JAR", size: 190 }, { text: "STAYS", metal: "gold", size: 220, at: F2[2] - 0.05 }] },
  { from: F2[3] - 0.05, to: score.marks.now - 0.02, top: 130, rows: [{ text: "UNTIL", size: 190 }, { text: "NOW", metal: "gold", size: 300, at: F2[4] - 0.17 }], loop: true },
  { from: H2[3] - 0.05, to: H2[5] - 0.2, top: 150, rows: [{ text: "FOR", size: 130 }, { text: "TREASURE", metal: "gold", size: 172, at: H2[4] - 0.05 }] },
  { from: H2[8] - 0.05, to: I1[0] - 0.18, top: 150, rows: [{ text: "OLD", size: 200 }, { text: "LEATHER", metal: "clay", size: 196, at: H2[9] - 0.05 }] },
  { from: I1[4] - 0.05, to: I1[5] - 0.1, top: 130, rows: [{ text: "WORTHLESS", metal: "clay", size: 152 }] },
  { from: I2[0] - 0.05, to: I2[5] + 0.03, top: 130, rows: [{ text: "7 YEARS", metal: "gold", size: 214 }, { text: "LATER", size: 190, at: I2[1] - 0.03 }] },
  { from: I3[3] - 0.05, to: I3[9] + 0.06, top: 120, rows: [{ text: "$250,000", metal: "gold", size: 206 }] },
  { from: J1[2] - 0.05, to: J1[6] + 0.06, top: 110, rows: [{ text: "1,000 YEARS", metal: "gold", size: 142 }, { text: "OLDER", size: 214, at: J1[3] - 0.05 }] },
  { from: J1[17] - 0.05, to: K1[0] - 0.2, top: 110, rows: [{ text: "THE SAME", size: 172 }, { text: "BOOK", metal: "gold", size: 260, at: J1[19] - 0.05 }] },
  { from: K2[7] - 0.05, to: L1[0] - 0.12, top: 120, stands: true, rows: [{ text: "THE WORD", size: 178 }, { text: "OF OUR GOD", size: 146, at: K2[9] - 0.05 }, { text: "STANDS", metal: "gold", size: 214, at: K2[12] - 0.05 }, { text: "FOREVER", metal: "gold", size: 188, at: K2[13] - 0.05 }], sub: "Isaiah 40:8", subAt: K2[13] + 0.35 },
  { from: L1[5] - 0.05, to: L1[6] + 0.3, top: 180, rows: [{ text: "SUBSCRIBE", metal: "gold", size: 150 }] },
  { from: M1[2] - 0.05, to: M1[6] - 0.08, top: 110, rows: [{ text: "1,900", metal: "gold", size: 290 }, { text: "YEARS", size: 214, at: M1[2] + 0.12 }] },
  { from: M1[10] - 0.05, to: M1[15] - 0.1, top: 110, rows: [{ text: "A SHEPHERD.", size: 134 }, { text: "A STONE.", metal: "gold", size: 186, at: M1[13] - 0.05 }] },
  { from: M1[15] - 0.05, to: END - 0.06, top: 84, loop: true, rows: [{ text: "AGAIN.", metal: "gold", size: 236 }], sub: "David: 1 Samuel 17", subAt: M1[15] + 0.3 },
];

/** The narration in cards. "|" begins a new card, "/" a new row, "*" makes a word golden, "~": a title or the picture itself says it. */
const LINES: Record<string, string> = {
  A1: "~Watch ~this ~stone. | A *shepherd | just / *threw it.",
  A2: "~In ~two ~seconds, | it *lands | next to | ~the ~oldest ~complete ~book ~of ~the ~Bible ~on ~earth. | ~And ~nobody ~knows ~it ~is ~there.",
  B1: "~Stop. | We go / *in first.",
  B2: "Clay / *jars. | ~Almost ~all ~of ~them ~are ~empty. | ~Not ~this ~one.",
  D1: "~Over ~two ~thousand ~years ~ago, | a man / copies | *Isaiah | by *hand.",
  D2: "~One ~line ~is ~missing. | *Another / *hand | *squeezes / it in.",
  D3: "And for / the *name | of *God, | he writes | ~four ~dots. | Out of / *awe.",
  E1: "Then | ~Rome ~comes. | *Somebody | closes / the *jar. | *Nobody / comes back.",
  F1: "*Above it, | the *world / turns. | ~Rome ~falls. ~Caliphs, ~crusaders, ~sultans. ~They ~all ~rule ~this ~land. ~And ~they ~all ~go.",
  F2: "~The ~jar ~stays. | ~Until ~now.",
  H1: "He is / *frightened, | and *runs / away.",
  H2: "They come / *back | ~for ~treasure. | And they / *find | ~old ~leather.",
  I1: "A *dealer / calls it | ~worthless. | A *shoemaker | *takes it.",
  I2: "~Seven ~years ~later, | it is in / a *New *York | *newspaper. | ~Under: ~miscellaneous, ~for ~sale.",
  I3: "*Four / scrolls, | for | ~a ~quarter ~of ~a ~million ~dollars.",
  J1: "It is | ~a ~thousand ~years ~older | than the / *oldest | Hebrew / *Bible | they had. | And *yet, | it is | ~the ~same ~book.",
  K1: "And the / *missing / line? | It *stands | beside / *these words.",
  K2: "The *grass / withers, | the *flower / fades. | *But | ~the ~word ~of ~our ~God ~stands ~forever.",
  L1: "If this was / *informative, | then | ~subscribe.",
  M1: "*Empires / had | ~nineteen ~hundred ~years | to *destroy / it. | Then / *came | ~a ~shepherd, ~with ~a ~stone. ~Again.",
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
const sizeOf = (r: Row) => Math.min(r.size, 976 / [...r.text].reduce((a, c) => a + wide(c), 0));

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
export const Stones: React.FC<{ row: Row; at: number; to: number; t: number; still?: boolean; stands?: boolean; loop?: boolean; up?: boolean }> = ({ row, at, to, t, still, stands, loop, up }) => {
  const size = sizeOf(row), letters = [...row.text], n = letters.length, step = Math.min(0.03, 0.26 / n), metal = row.metal ? METALS[row.metal] : WHITE, fade = stands ? 1 - ramp(t, to - 0.26, to - 0.02) : loop ? 1 - ramp(t, to - 0.1, to) : 1;
  const pose = letters.map((_, i) => {
    const a = at + (stands ? i : Math.floor(dice(i, 9) * 3) * 0.4 + i) * step;
    if (still) return { transform: "none", opacity: 1 };
    if (stands) { const k = easeOut(t, a, a + 0.5, 3); return { transform: `perspective(1200px) rotateX(${((1 - k) * 88).toFixed(2)}deg)`, opacity: clamp(k * 4), transformOrigin: "50% 86%" }; }
    if (up) { const k = clamp((t - a) / 0.2), far = (1 - k) ** 2.4, b = clamp((t - a - 0.2) / 0.16); return { transform: `translateY(${(far * size * 1.15 - 4 * b * (1 - b) * size * 0.03).toFixed(2)}px) rotate(${(far * (dice(i, 5) - 0.5) * 40).toFixed(2)}deg)`, opacity: clamp(k * 4), transformOrigin: "50% 86%" }; }        // the rows below are thrown up from below: no letter flies over another word
    const k = clamp((t - a) / DROP), b = clamp((t - a - DROP) / 0.17), hit = t > a + DROP ? Math.exp(-(t - a - DROP) / 0.055) : 0, y = -(1 - k * k) * size * 1.25 - 4 * b * (1 - b) * size * 0.075;
    return { transform: `translateY(${y.toFixed(2)}px) rotate(${((1 - k) * (dice(i, 5) - 0.5) * 34).toFixed(2)}deg) scale(${(1 + 0.07 * hit).toFixed(4)}, ${(1 - 0.13 * hit).toFixed(4)})`, opacity: clamp(k * 5), transformOrigin: "50% 86%" };
  });
  const broken = !stands && !loop && t > to - CRUMBLE;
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
        <div key={top} style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "center" }}>
          {letters.map((c, i) => {
            const look: React.CSSProperties = top ? skin(i) : { color: INK, textShadow: edge(size) };
            if (!broken || c === " ") return <span key={i} style={{ ...face(size), display: "inline-block", ...pose[i], ...look }}>{c}</span>;
            return <span key={i} style={{ ...face(size), display: "inline-block", position: "relative" }}><span style={{ visibility: "hidden" }}>{c}</span>{Array.from({ length: SHARDS }, (_, k) => <span key={k} style={{ position: "absolute", inset: 0, clipPath: shard(i, k), ...piece(i, k) }}><span style={{ display: "inline-block", ...look }}>{c}</span></span>)}</span>;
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
      {title.rows.map((r, i) => <Stones key={r.text} up={i > 0} row={r} at={r.at ?? title.from} to={title.to} t={t} still={title.from === 0 && !r.at} stands={title.stands} loop={title.loop} />)}
      {title.sub ? <div style={{ fontFamily: inter, fontWeight: 750, fontSize: 46, marginTop: 16, color: "#fff", textShadow: "0 2px 5px rgba(0,0,0,.85), 0 4px 20px rgba(0,0,0,.8), 0 0 46px rgba(0,0,0,.6)", whiteSpace: "nowrap", opacity: ramp(t, sub, sub + 0.18) * (1 - ramp(t, title.to - 0.14, title.to - 0.02)) }}>{title.sub}</div> : null}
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
