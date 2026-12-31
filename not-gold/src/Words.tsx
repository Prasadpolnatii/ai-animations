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
const { A1, A2, B1, B2, C1, C2, D1, D2, E2, F1, F2, G1, H1, H2, H3, I1, J1, K1, K2 } = S;
const END = score.duration;

/** What a word is made of. The shine of a shield runs over everything of metal. */
type Metal = "gold" | "bronze" | "light";
/** One row of a title. `at`: when it comes (default: with the title). `dulls`: when it turns out that it is not gold. */
type Row = { text: string; metal?: Metal; size: number; at?: number; dulls?: number };
type Title = { from: number; to: number; top?: number; rows: Row[]; sub?: string; subAt?: number };

/** A new reason to keep watching, at least every five seconds. Never two texts at once. */
export const TITLES: Title[] = [
  { from: 0, to: A1[4] - 0.08, top: 130, rows: [{ text: "THIS IS NOT", size: 140 }, { text: "GOLD", metal: "gold", size: 330, dulls: A1[2] }] },
  { from: A2[4] - 0.06, to: A2[5] - 0.04, top: 170, rows: [{ text: "STOLEN", metal: "gold", size: 214 }] },
  { from: A2[8] - 0.06, to: B1[0] - 0.14, top: 150, rows: [{ text: "SIGNED", size: 196 }, { text: "HIS NAME", metal: "gold", size: 176, at: A2[9] - 0.05 }] },
  { from: B1[3] - 0.05, to: B1[7] - 0.10, top: 120, rows: [{ text: "500", metal: "gold", size: 300 }, { text: "GOLDEN SHIELDS", size: 112, at: B1[5] - 0.06 }], sub: "1 Kings 10:16–17", subAt: B1[6] + 0.1 },
  { from: B1[7] - 0.04, to: B2[0] - 0.14, top: 140, rows: [{ text: "ALMOST", size: 150 }, { text: "2 TONNES", metal: "gold", size: 184, at: B1[8] - 0.05 }] },
  { from: C1[14] - 0.05, to: score.marks.shishak - 0.12, top: 130, rows: [{ text: "1,200", metal: "gold", size: 290 }, { text: "CHARIOTS", size: 158, at: C1[16] - 0.06 }], sub: "2 Chronicles 12:3", subAt: C1[16] + 0.12 },
  { from: C2[5] - 0.06, to: C2[6] - 0.10, top: 1250, rows: [{ text: "SHISHAK", metal: "gold", size: 190 }] },
  { from: C2[9] - 0.06, to: C2[10] - 0.08, top: 1250, rows: [{ text: "SHOSHENQ", metal: "gold", size: 172 }] },
  { from: D1[4] - 0.06, to: D1[5] - 0.10, top: 150, rows: [{ text: "KARNAK", metal: "gold", size: 212 }], sub: "Egypt", subAt: D1[4] + 0.12 },
  { from: D1[13] - 0.06, to: D2[0] - 0.18, top: 130, rows: [{ text: "156", metal: "gold", size: 300 }, { text: "BOUND MEN", size: 142, at: D1[17] - 0.06 }] },
  { from: E2[8] - 0.06, to: F1[0] - 0.28, top: 150, rows: [{ text: "HIS NAME", metal: "gold", size: 180 }], sub: "Megiddo", subAt: E2[9] + 0.05 },
  { from: F1[1] - 0.05, to: F1[5] - 0.12, top: 150, rows: [{ text: "ONE NAME", size: 168 }, { text: "IS MISSING", metal: "gold", size: 150, at: F1[3] - 0.05 }] },
  { from: F1[10] - 0.06, to: F2[0] - 0.18, top: 170, rows: [{ text: "JERUSALEM", metal: "gold", size: 156 }], sub: "not on what is left of the list", subAt: F1[10] + 0.35 },
  { from: F2[0] - 0.05, to: F2[1] - 0.10, top: 180, rows: [{ text: "WHY?", metal: "gold", size: 250 }] },
  { from: F2[10] - 0.05, to: F2[13] - 0.08, top: 140, rows: [{ text: "HE TOOK", size: 178 }, { text: "EVERYTHING", metal: "gold", size: 142, at: F2[12] - 0.06 }], sub: "1 Kings 14:26", subAt: F2[12] + 0.25 },
  { from: G1[4] - 0.05, to: G1[6] - 0.12, top: 150, rows: [{ text: "NOBODY", size: 190 }, { text: "KNOWS", metal: "gold", size: 206, at: G1[5] - 0.05 }] },
  { from: G1[14] - 0.06, to: H1[0] - 0.24, top: 150, rows: [{ text: "HIS NAME", metal: "gold", size: 180 }], sub: "Egyptian Museum, Cairo", subAt: G1[15] + 0.05 },
  { from: H1[10] - 0.05, to: H2[0] - 0.24, top: 160, rows: [{ text: "OF", size: 130 }, { text: "BRONZE", metal: "bronze", size: 212, at: H1[11] - 0.06 }], sub: "1 Kings 14:27", subAt: H1[11] + 0.25 },
  { from: H3[0] - 0.05, to: H3[3] - 0.10, top: 140, rows: [{ text: "THE SAME", size: 164 }, { text: "WALK", metal: "gold", size: 268, at: H3[2] - 0.05 }] },
  { from: H3[3] - 0.05, to: H3[6] - 0.10, top: 140, rows: [{ text: "THE SAME", size: 164 }, { text: "SHINE", metal: "gold", size: 252, at: H3[5] - 0.05 }] },
  { from: H3[6] - 0.05, to: I1[0] - 0.28, top: 150, rows: [{ text: "NO", size: 190 }, { text: "GOLD", metal: "gold", size: 300, at: H3[7] - 0.06, dulls: H3[7] + 0.30 }] },
  { from: I1[12] - 0.05, to: I1[15] - 0.12, top: 130, rows: [{ text: "HE LEFT", size: 178 }, { text: "GOD", metal: "gold", size: 280, at: I1[14] - 0.05 }], sub: "2 Chronicles 12:1", subAt: I1[14] + 0.2 },
  { from: I1[15] - 0.05, to: J1[0] - 0.26, top: 140, rows: [{ text: "THEN HE LOST", size: 130 }, { text: "THE GOLD", metal: "gold", size: 172, at: I1[18] - 0.05 }] },
  { from: J1[0] - 0.05, to: J1[4] - 0.18, top: 110, rows: [{ text: "PEOPLE SEE", size: 142 }, { text: "THE SHINE", metal: "gold", size: 164, at: J1[2] - 0.05 }] },
  { from: J1[4] - 0.05, to: K1[0] - 0.22, top: 84, rows: [{ text: "GOD SEES", size: 158 }, { text: "THE HEART", metal: "light", size: 158, at: J1[6] - 0.05 }], sub: "1 Samuel 16:7", subAt: J1[7] + 0.3 },
  { from: K1[5] - 0.05, to: K2[0] - 0.12, top: 180, rows: [{ text: "SUBSCRIBE", metal: "gold", size: 150 }] },
  { from: K2[2] - 0.05, to: END - 0.12, top: 150, rows: [{ text: "LOOK AT THAT", size: 128 }, { text: "SHIELD", metal: "gold", size: 214, at: K2[5] - 0.06 }, { text: "AGAIN", size: 170, at: K2[6] - 0.06 }] },
];

/** The narration in cards. "|" begins a new card, "/" a new row, "*" makes a word golden, "~": a title or the picture itself says it. */
const LINES: Record<string, string> = {
  A1: "~This ~is ~not ~gold. | It only / *shines | like *gold.",
  A2: "The *real / *gold was | ~stolen. | And the / *thief | ~signed ~his ~name.",
  B1: "*King / *Solomon had | ~five ~hundred ~golden ~shields. | ~Almost ~two ~tonnes ~of ~gold.",
  B2: "They stood / in a *hall | of *cedar / *trunks, | like a / *forest.",
  C1: "Then *Solomon / *died. | In his son’s / fifth year, | an *army / came up | from *Egypt. | ~Twelve ~hundred ~chariots.",
  C2: "The Bible calls / the *robber | ~Shishak. | *Egypt / calls him | ~Shoshenq. | And this is / his *wall.",
  D1: "It *still / *stands, in | ~Karnak. | A *god / holds *ropes. | And on / the *ropes, | ~a ~hundred ~and ~fifty-six ~bound ~men.",
  D2: "Each one / is a *place. | *Read / them, | and the wall / becomes | a *map.",
  E1: "~Gibeon. ~Beth-Shean. ~Taanach. ~Megiddo.",
  E2: "There, they / even *dug up | a *stone / with | ~his ~name.",
  F1: "But | ~one ~name ~is ~missing. | The *greatest / *prize | of all. | ~Jerusalem.",
  F2: "~Why? | Many / *historians | think it / *paid him. | The *Bible / says: | ~he ~took ~everything. | Even the / *golden | *shields.",
  F3: "The *city / still stood. | The *gold / was *gone.",
  G1: "*Where is it / today? | ~Nobody ~knows. | But this / *bracelet | is *real. | And *inside / it, | ~his ~name.",
  H1: "And the *king / in Jerusalem? | He had / *new *shields | made. | ~Of ~bronze.",
  H2: "When he walked / to the *Temple, | the *guards / carried them | beside *him.",
  H2b: "Then they / were put | *away / again.",
  H3: "~The ~same ~walk. ~The ~same ~shine. ~No ~gold.",
  I1: "And the *Bible / says how | it *began. | When he / had become | *strong, | ~he ~left ~God. ~Then ~he ~lost ~the ~gold.",
  J1: "~People ~see ~the ~shine. ~God ~sees ~the ~heart.",
  K1: "If this was / *informative, | then | ~subscribe.",
  K2: "And now | ~look ~at ~that ~shield ~again.",
};
const SOFT = new Set(["K1"]);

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
  return all.map((c, k) => ({ ...c, to: Math.min(c.to, all[k + 1] ? all[k + 1].from - 0.05 : END, ...TITLES.filter((t) => t.from > c.from).map((t) => t.from - 0.03)) }));
})();

const wide = (c: string) => ((widths as Record<string, number>)[c] ?? 0.7) - 0.012;
/** A row never gets wider than the picture. */
const sizeOf = (r: Row) => Math.min(r.size, 976 / [...r.text].reduce((a, c) => a + wide(c), 0));

type Stops = [string, number][];
const WHITE: Stops = [["#ffffff", 8], ["#ffffff", 44], ["#dfe6ee", 60], ["#f7f9fb", 76], ["#c9d2dc", 98]];
const METALS: Record<Metal, Stops> = {
  gold: [["#fff3c2", 6], ["#fbd95c", 40], ["#dfa321", 58], ["#f9d558", 74], ["#b9790f", 98]],
  bronze: [["#ffe3bd", 6], ["#e2a163", 40], ["#b46c30", 58], ["#dc9a5a", 74], ["#824517", 98]],
  light: [["#fffdf4", 6], ["#ffefc0", 40], ["#f3d583", 58], ["#fff0c8", 74], ["#d9b566", 98]],
};
/** Gold that is none: brass that nobody has polished. */
const DULL: Stops = [["#b9ab90", 6], ["#94836a", 40], ["#6f5f49", 58], ["#8d7c63", 74], ["#574937", 98]];
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const paint = (a: Stops, b: Stops, k: number) => `linear-gradient(178deg, ${a.map(([c, at], i) => { const x = hex(c), y = hex(b[i][0]); return `rgb(${x.map((v, j) => Math.round(lerp(v, y[j], k))).join(",")}) ${at}%`; }).join(", ")})`;

/** A round, even outline that goes down into a solid edge. A large letter needs more copies, or its corners become stairs in 4K. */
const edge = (size: number) => {
  const r = size * 0.026, n = r < 5 ? 24 : 36, deep = Math.max(3, Math.round(size * 0.045)), ring = (y: number) => Array.from({ length: n }, (_, i) => `${(r * Math.cos((i * 2 * Math.PI) / n)).toFixed(2)}px ${(y + r * Math.sin((i * 2 * Math.PI) / n)).toFixed(2)}px 0 ${INK}`);
  return [...ring(0), ...ring(deep / 2), ...ring(deep)].join(", ");
};
const face = (size: number): React.CSSProperties => ({ fontFamily: montserrat, fontWeight: 900, fontSize: size, lineHeight: 1.08, letterSpacing: size * -0.012, whiteSpace: "pre" });

/** One row: its letters turn towards us like a row of shields, and each of them flashes when it faces the sun. Later they turn away again. */
export const Turning: React.FC<{ row: Row; at: number; to: number; t: number; still?: boolean }> = ({ row, at, to, t, still }) => {
  const size = sizeOf(row), letters = [...row.text], n = letters.length, step = Math.min(0.026, 0.24 / n), metal = row.metal ? METALS[row.metal] : WHITE;
  const pose = letters.map((_, i) => {
    const a = at + i * step, k = still ? 1 : easeOut(t, a, a + 0.34, 3.4), o = clamp((t - (to - 0.18 + i * Math.min(0.006, 0.05 / n))) / 0.12) ** 1.5, far = 1 - k;
    return { transform: `translate3d(${(far * -size * 0.10).toFixed(2)}px, 0, ${(-far * 260 - o * 60).toFixed(1)}px) rotateY(${(far * -112 + o * 88).toFixed(2)}deg)`, opacity: clamp(k * 3) * (1 - o ** 3) };
  });
  const skin = (i: number): React.CSSProperties => {
    const dull = row.dulls === undefined ? 0 : ramp(t, row.dulls + i * 0.05, row.dulls + i * 0.05 + 0.34), base = paint(metal, DULL, dull), a = at + i * step;
    const flash = still ? 0 : Math.exp(-(((t - a - 0.17) / 0.085) ** 2)), pass = still ? t - 0.12 : t - at - 0.62, round = Math.floor(pass / 1.9), x = (pass - round * 1.9) / 0.62, where = lerp(-1.6, n + 0.6, x) - i, on = row.metal && pass > 0 && x < 1.05 ? 1 - dull : 0;          // the light runs along the word, again and again
    const sweep = on > 0 && Math.abs(where) < 2.6 ? `linear-gradient(102deg, rgba(255,255,255,0) ${(where * 100 - 5).toFixed(1)}%, rgba(255,255,255,${(0.95 * on).toFixed(3)}) ${(where * 100 + 50).toFixed(1)}%, rgba(255,255,255,0) ${(where * 100 + 105).toFixed(1)}%), ` : "";
    // backgroundImage, not background: the short form would undo the clipping to the letters whenever the shine moves on
    return { backgroundImage: `${flash > 0.02 ? `linear-gradient(rgba(255,255,255,${(0.92 * flash).toFixed(3)}), rgba(255,250,232,${(0.92 * flash).toFixed(3)})), ` : ""}${sweep}${base}`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" };
  };
  return (
    <div style={{ position: "relative", alignSelf: "stretch", height: size * 1.06, filter: `drop-shadow(0 ${(size * 0.045).toFixed(1)}px ${(size * 0.075).toFixed(1)}px rgba(0,0,0,.55)) drop-shadow(0 0 ${(size * 0.2).toFixed(1)}px rgba(0,0,0,.35))` }}>
      {[0, 1].map((top) => (
        <div key={top} style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "center", perspective: 1100, perspectiveOrigin: "50% 60%" }}>
          {letters.map((c, i) => (
            <span key={i} style={{ ...face(size), display: "inline-block", ...pose[i], ...(top ? skin(i) : { color: INK, textShadow: edge(size) }) }}>{c}</span>
          ))}
        </div>
      ))}
    </div>
  );
};

const Big: React.FC<{ title: Title; t: number }> = ({ title, t }) => {
  const sub = title.subAt ?? title.from + 0.2;
  return (
    <div style={{ position: "absolute", top: title.top ?? 170, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      {title.rows.map((r) => <Turning key={r.text} row={r} at={r.at ?? title.from} to={title.to} t={t} still={title.from === 0 && !r.at} />)}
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
