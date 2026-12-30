import React from "react";
import { AbsoluteFill } from "remotion";
import { inter, montserrat } from "./fonts";
import score from "./score.json";
import { clamp, easeOut, ramp, useTime } from "./time";
import widths from "./widths.json";

const GOLD = "#F5C736";
const INK = "#171007";

/** When the narrator says word i of a passage; the last number is its end. The times come from audio/score.py: with a new recording everything here moves along. */
const S = score.said as Record<string, number[]>;
const { A1, A2, B1, B2, D1, D2, D3, E1, F1, F2, G1, G2, H1, H2, I1, I2 } = S;
const END = score.duration;

/** One row of a title. `at`: when it comes (default: with the title). `struck`: when a line goes through it. */
type Row = { text: string; gold?: boolean; size: number; at?: number; struck?: number };
type Title = { from: number; to: number; top?: number; rows: Row[]; sub?: string; subAt?: number };

/** A new reason to keep watching, at least every five seconds. Never two texts at once. */
export const TITLES: Title[] = [
  { from: 0, to: A1[8] - 0.06, top: 150, rows: [{ text: "A DRONE SHOT", size: 132 }, { text: "IN THE BIBLE", gold: true, size: 146, at: A1[5] - 0.08 }] },
  { from: A2[8] - 0.05, to: A2[13] + 0.28, top: 170, rows: [{ text: "SOMETHING", size: 154 }, { text: "DOESN’T ADD UP", gold: true, size: 112, at: A2[9] - 0.05 }] },
  { from: B1[2] - 0.04, to: B1[8] - 0.06, top: 110, rows: [{ text: "120", gold: true, size: 262 }, { text: "YEARS OLD", size: 126, at: B1[6] - 0.06 }] },
  { from: B1[11] - 0.05, to: B2[0] - 0.08, top: 150, rows: [{ text: "MOUNT NEBO", gold: true, size: 138 }], sub: "Deuteronomy 34:1", subAt: B1[12] + 0.12 },
  { from: D1[1] - 0.06, to: D1[8] - 0.12, top: 160, rows: [{ text: "COULD HE", size: 176 }, { text: "REALLY SEE IT?", gold: true, size: 120, at: D1[3] - 0.05 }] },
  { from: D2[1] - 0.05, to: D2[2] - 0.12, top: 190, rows: [{ text: "YES", gold: true, size: 300 }] },
  { from: D2[4] - 0.05, to: D2[5] - 0.12, top: 210, rows: [{ text: "HIDDEN", size: 212 }] },
  { from: D2[6] - 0.05, to: D2[7] - 0.12, top: 210, rows: [{ text: "HIDDEN", size: 212 }] },
  { from: D2[7] - 0.05, to: D3[0] - 0.1, top: 150, rows: [{ text: "NINE TENTHS", size: 138 }, { text: "HIDDEN", gold: true, size: 212, at: D2[12] - 0.05 }], sub: "of the land from Dan to Beersheba", subAt: D2[9] },
  { from: D3[12] - 0.05, to: E1[0] - 0.12, top: 170, rows: [{ text: "REMEMBER IT", gold: true, size: 134 }], sub: "107 km from Mount Nebo", subAt: D3[13] + 0.1 },
  { from: E1[9] - 0.05, to: E1[11] - 0.1, top: 180, rows: [{ text: "MOSES SAW", size: 152, struck: E1[10] + 0.22 }] },
  { from: E1[13] - 0.05, to: E1[17] - 0.12, top: 150, rows: [{ text: "THE LORD", size: 178 }, { text: "SHOWED HIM", gold: true, size: 146, at: E1[15] - 0.06 }] },
  { from: E1[17] - 0.06, to: F1[0] - 0.25, top: 130, rows: [{ text: "THE WHOLE", size: 156 }, { text: "LAND", gold: true, size: 268, at: E1[19] - 0.06 }], sub: "Deuteronomy 34:1", subAt: E1[19] + 0.4 },
  { from: F1[13] - 0.05, to: F2[0] - 0.3, top: 150, rows: [{ text: "YOU WILL NOT", size: 128 }, { text: "CROSS OVER", gold: true, size: 146, at: F1[16] - 0.05 }], sub: "Deuteronomy 34:4", subAt: F1[17] + 0.3 },
  { from: F2[5] - 0.05, to: G1[0] - 0.12, top: 170, rows: [{ text: "ONE RIVER", size: 160 }, { text: "AWAY", gold: true, size: 236, at: F2[7] - 0.05 }] },
  { from: G1[8] - 0.05, to: G2[0] - 0.06, top: 170, rows: [{ text: "ONCE MORE", gold: true, size: 152 }] },
  { from: G2[0] - 0.02, to: G2[6] - 0.08, top: 150, rows: [{ text: "1,000+", gold: true, size: 230, at: G2[2] - 0.05 }, { text: "YEARS LATER", size: 134, at: G2[4] - 0.05 }] },
  { from: G2[19] - 0.05, to: H1[0] - 0.12, top: 150, rows: [{ text: "MOSES", gold: true, size: 236 }], sub: "Luke 9:28–32", subAt: G2[19] + 0.4 },
  { from: H1[0] - 0.05, to: H1[1] - 0.06, top: 190, rows: [{ text: "WHERE?", gold: true, size: 220 }] },
  { from: H2[9] - 0.05, to: I1[0] - 0.12, top: 190, rows: [{ text: "AT LAST", gold: true, size: 208 }] },
  { from: I1[5] - 0.05, to: I2[0] - 0.1, top: 190, rows: [{ text: "SUBSCRIBE", gold: true, size: 150 }] },
  { from: I2[12] - 0.05, to: END - 0.12, top: 170, rows: [{ text: "LOOK", size: 236 }, { text: "CLOSER", gold: true, size: 206, at: I2[13] - 0.06 }] },
];

/** The narration in cards. "|" begins a new card, "/" a new row, "*" makes a word golden, "~": a title or the picture itself says it. */
const LINES: Record<string, string> = {
  A1: "~There ~is ~a ~drone ~shot ~in ~the ~Bible. | Thousands / of *years | before / *drones.",
  A2: "We flew it | over the *real / *mountains. | ~And ~something ~does ~not ~add ~up.",
  B1: "~Moses ~is ~a ~hundred ~and ~twenty ~years ~old | when he / *climbs | ~Mount ~Nebo.",
  B2: "God had / told him | *where / *to *look. | ~West. ~North. ~South. ~And ~east.",
  C1: "Then comes / a *list | of *names. | It looks / *boring. | But on / a *map, | it is a / *flight *path.",
  C2: "~Gilead. ~Dan. ~Naphtali. ~Ephraim. ~Manasseh. ~Judah, ~as ~far ~as ~the ~sea. ~The ~Negev. ~Jericho. ~Zoar.",
  D1: "~But ~could ~he ~really ~see ~all ~of ~that? | We *calculated / it, | with every / *mountain, | and the *curve / of the *Earth.",
  D2: "~Jericho? ~Yes. ~The ~sea? ~Hidden. ~Dan? ~Hidden. ~Nine ~tenths ~of ~the ~land? ~Hidden.",
  D3: "And far / in the *north, | one *round / *mountain | still catches / the *light. | ~Remember ~it.",
  E1: "Now read / the *verse *again. | It does / *not say: | ~Moses ~saw. | It *says: | ~the ~Lord ~showed ~him. ~The ~whole ~land.",
  F1: "Then / *God says: | I have let you / *see it | with your / *eyes. | ~But ~you ~will ~not ~cross ~over.",
  F2: "He *dies / on that / *mountain. | ~One ~river ~away.",
  G1: "But the *Bible / shows him | on a / *mountain | ~once ~more.",
  G2: "~More ~than ~a ~thousand ~years ~later, | three *fishermen / wake up. | Beside *Jesus | stand / *two *men. | One of / them is | ~Moses.",
  H1: "~Where? | The Bible / does *not say. | The *oldest / *tradition says: | ~Mount ~Tabor. | The *round / *one.",
  H2: "If that / is right, | he *did reach / the *land. | ~At ~last.",
  I1: "If this was / *informative, | then | ~subscribe.",
  I2: "And the / next time | you find / a *boring *list | in the *Bible, | ~look ~closer.",
};
const SOFT = new Set(["I1"]);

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

const SKY = "linear-gradient(178deg, #ffffff 8%, #ffffff 44%, #dfe6ee 60%, #f7f9fb 76%, #c9d2dc 98%)";
const SUN = "linear-gradient(178deg, #fff3c2 6%, #fbd95c 40%, #dfa321 58%, #f9d558 74%, #b9790f 98%)";
/** A round, even outline that goes down into a solid edge. A large letter needs more copies, or its corners become stairs in 4K. */
const edge = (size: number) => {
  const r = size * 0.026, n = r < 5 ? 24 : 36, deep = Math.max(3, Math.round(size * 0.045)), ring = (y: number) => Array.from({ length: n }, (_, i) => `${(r * Math.cos((i * 2 * Math.PI) / n)).toFixed(2)}px ${(y + r * Math.sin((i * 2 * Math.PI) / n)).toFixed(2)}px 0 ${INK}`);
  return [...ring(0), ...ring(deep / 2), ...ring(deep)].join(", ");
};
const face = (size: number): React.CSSProperties => ({ fontFamily: montserrat, fontWeight: 900, fontSize: size, lineHeight: 1.08, letterSpacing: size * -0.012, whiteSpace: "pre" });

/** One row: every letter comes flying out of the distance, banks, and stands; later it flies on, past the camera. */
export const Flight: React.FC<{ row: Row; at: number; to: number; t: number; still?: boolean }> = ({ row, at, to, t, still }) => {
  const size = sizeOf(row), letters = [...row.text], n = letters.length, cut = row.struck ? easeOut(t, row.struck, row.struck + 0.2, 2) : 0;
  const pose = letters.map((_, i) => {
    const u = n > 1 ? i / (n - 1) : 0, side = u - 0.5, k = still ? 1 : easeOut(t, at + Math.abs(side) * 0.10, at + Math.abs(side) * 0.10 + 0.30, 3.2), o = clamp((t - (to - 0.17 + (0.5 - Math.abs(side)) * 0.03)) / 0.14) ** 1.7, far = 1 - k;
    return { transform: `translate3d(${(side * o * size * 2.6).toFixed(2)}px, ${(far * size * 0.9 - o * size * 0.5).toFixed(2)}px, ${(-far * 2600 + o * 760).toFixed(1)}px) rotateX(${(far * 38).toFixed(2)}deg) rotateZ(${(side * far * -26).toFixed(2)}deg)`, opacity: clamp(k * 2.2) * (1 - o) };
  });
  return (
    <div style={{ position: "relative", alignSelf: "stretch", height: size * 1.06, filter: `drop-shadow(0 ${(size * 0.045).toFixed(1)}px ${(size * 0.075).toFixed(1)}px rgba(0,0,0,.55)) drop-shadow(0 0 ${(size * 0.2).toFixed(1)}px rgba(0,0,0,.35))` }}>
      {[0, 1].map((top) => (
        <div key={top} style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "center", perspective: 1100, perspectiveOrigin: "50% 130%" }}>
          {letters.map((c, i) => (
            <span key={i} style={{ ...face(size), display: "inline-block", ...pose[i], ...(top ? { background: row.gold ? SUN : SKY, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" } : { color: INK, textShadow: edge(size) }) }}>{c}</span>
          ))}
        </div>
      ))}
      {cut > 0 ? <div style={{ position: "absolute", left: 60, top: size * 0.5, height: size * 0.1, width: 960 * cut, borderRadius: 99, background: SUN, boxShadow: `0 4px 0 ${INK}, 0 8px 14px rgba(0,0,0,.6)`, rotate: "-3.5deg", opacity: 1 - ramp(t, to - 0.14, to - 0.02) }} /> : null}
    </div>
  );
};

const Big: React.FC<{ title: Title; t: number }> = ({ title, t }) => {
  const sub = title.subAt ?? title.from + 0.2;
  return (
    <div style={{ position: "absolute", top: title.top ?? 170, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      {title.rows.map((r) => <Flight key={r.text} row={r} at={r.at ?? title.from} to={title.to} t={t} still={title.from === 0 && !r.at} />)}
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

/** What the pilot sees: the corners of the picture. Only while the drone is really flying a picture for us. */
const Finder: React.FC<{ t: number }> = ({ t }) => {
  const M = score.marks, on = (a: number, b: number) => ramp(t, a, a + 0.22) * (1 - ramp(t, b - 0.22, b)), k = Math.max(t < 3 ? 1 - ramp(t, 1.95, 2.2) : 0, on(END - 0.24, END + 9), on(M.flight + 0.25, M.zoar + 0.35), on(M.dive + 0.3, M.wrong + 0.1));
  if (k <= 0) return null;
  const L = 78, x0 = 58, x1 = 1022, y0 = 92, y1 = 1560, d = [`M${x0} ${y0 + L} V${y0} H${x0 + L}`, `M${x1 - L} ${y0} H${x1} V${y0 + L}`, `M${x1} ${y1 - L} V${y1} H${x1 - L}`, `M${x0 + L} ${y1} H${x0} V${y1 - L}`];
  return <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.82 * k, filter: "drop-shadow(0 1px 3px rgba(0,0,0,.6))" }}>{d.map((p) => <path key={p} d={p} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="square" />)}</svg>;
};

/** Everything that is written on the film. One text at a time. */
export const Words: React.FC = () => {
  const t = useTime(), title = TITLES.find((x) => t >= x.from && t < x.to), c = title ? undefined : CARDS.find((x) => t >= x.from - 0.05 && t < x.to);
  return (
    <AbsoluteFill>
      <Finder t={t} />
      {title ? <Big title={title} t={t} /> : null}
      {c ? <Caption c={c} t={t} /> : null}
    </AbsoluteFill>
  );
};
