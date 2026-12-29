import React from "react";
import { AbsoluteFill } from "remotion";
import captions from "./captions.json";
import { inter, montserrat } from "./fonts";
import score from "./score.json";
import { clamp, during, easeOut, lerp, M, ramp, useTime } from "./time";
import widths from "./widths.json";

const GOLD = "#F5C736";
const IVORY = "#fff6e4";
const SHADOW = "0 4px 20px rgba(0,0,0,.85), 0 2px 5px rgba(0,0,0,.75), 0 0 54px rgba(0,0,0,.55)";

/** One row of a title. `at`: when the wind brings it (default: with the title). `struck`: when a line goes through it. */
type Row = { text: string; gold?: boolean; size?: number; at?: number; struck?: number };
type HookSpec = { from: number; to: number; top?: number; rows: Row[]; sub?: string; subAt?: number; tick?: boolean };
const { A1, A2, A3, B1, C1, C2, D1, E1, E2, E3, F1, G1, G2, H1, I1, I2, J1 } = score.said;

/** A new reason to keep watching, at least every five seconds. Never two at once.
 *  A1[4] is the moment at which the narrator says word 4 of passage A1: every title belongs to a word, so it moves with him. */
export const HOOKS: HookSpec[] = [
  { from: 0.06, to: A1[4] - 0.08, top: 140, rows: [{ text: "THIS STORM", size: 150 }, { text: "IS REAL", gold: true, size: 214, at: A1[2] - 0.12 }] },
  { from: A1[5] - 0.06, to: M.ship - 0.06, top: 140, rows: [{ text: "SATELLITE", size: 160 }, { text: "2018", gold: true, size: 276, at: A1[9] - 0.06 }], sub: "28 September 2018 \u00b7 NOAA-20", subAt: A1[10] },
  { from: A2[4] - 0.04, to: A2[10] - 0.12, top: 140, rows: [{ text: "A SHIP", size: 186 }, { text: "LOST", size: 236, at: A2[7] - 0.06 }, { text: "RIGHT HERE", gold: true, size: 146, at: A2[8] - 0.06 }] },
  { from: A2[10] - 0.04, to: M.bible - 0.08, top: 140, rows: [{ text: "14", gold: true, size: 372, at: A2[11] - 0.06 }, { text: "NIGHTS", size: 190, at: A2[12] - 0.06 }] },
  { from: A3[8] - 0.06, to: B1[0] - 0.1, top: 140, rows: [{ text: "HE CHECKED", size: 146 }, { text: "THE MATHS", gold: true, size: 158, at: A3[9] - 0.04 }] },
  { from: B1[0] - 0.02, to: B1[8] - 0.12, top: 140, rows: [{ text: "276", gold: true, size: 340 }, { text: "PEOPLE", size: 190, at: B1[4] - 0.06 }], sub: "Acts 27:37", subAt: B1[5] },
  { from: B1[12] - 0.06, to: C1[0] - 0.12, top: 170, rows: [{ text: "PAUL", gold: true, size: 296 }] },
  { from: C1[7] - 0.06, to: C1[8] - 0.1, top: 150, rows: [{ text: "EURAQUILO", gold: true, size: 162 }], sub: "Acts 27:14", subAt: C1[7] + 0.4 },
  { from: C1[12] + 0.01, to: C1[14] - 0.1, top: 150, rows: [{ text: "NOWHERE", size: 186 }, { text: "ELSE", gold: true, size: 236, at: C1[13] - 0.05 }] },
  { from: C1[16] - 0.03, to: M.tunisia - 0.02, top: 150, rows: [{ text: "A MISTAKE?", gold: true, size: 150 }] },
  { from: C2[6] - 0.06, to: C2[9] - 0.05, top: 130, rows: [{ text: "CARVED", size: 190 }, { text: "IN STONE", gold: true, size: 178, at: C2[8] - 0.06 }] },
  { from: D1[0] - 0.06, to: D1[4] - 0.1, top: 150, rows: [{ text: "NO SUN", size: 206 }, { text: "NO STARS", gold: true, size: 172, at: D1[2] - 0.05 }], sub: "Acts 27:20", subAt: D1[3] + 0.3 },
  { from: D1[11] - 0.06, to: M.desk - 0.08, top: 150, rows: [{ text: "THEY GAVE UP", size: 124 }, { text: "HOPE", gold: true, size: 268, at: D1[13] - 0.06 }] },
  { from: E1[1] - 0.06, to: E1[3] - 0.04, top: 150, rows: [{ text: "1848", gold: true, size: 330 }] },
  { from: E1[8] - 0.06, to: E1[10] - 0.04, top: 150, rows: [{ text: "HOW LONG?", gold: true, size: 160 }] },
  { from: E2[2] - 0.06, to: E3[0] - 0.08, top: 130, rows: [{ text: "13 DAYS", gold: true, size: 206 }, { text: "1 HOUR", size: 196, at: E2[4] - 0.06 }, { text: "21 MINUTES", size: 146, at: E2[7] - 0.06 }] },
  { from: E3[6] - 0.06, to: E3[8] - 0.08, top: 140, rows: [{ text: "THE 14TH", size: 178 }, { text: "NIGHT", gold: true, size: 232, at: E3[7] - 0.06 }], sub: "Acts 27:27", subAt: E3[7] + 0.14 },
  { from: F1[4] - 0.06, to: F1[6] - 0.05, top: 140, rows: [{ text: "20", gold: true, size: 372 }, { text: "FATHOMS", size: 172, at: F1[5] - 0.05 }], sub: "about 37 metres", subAt: F1[5] + 0.3 },
  { from: F1[7] - 0.06, to: F1[8] - 0.12, top: 140, rows: [{ text: "15", gold: true, size: 372 }, { text: "FATHOMS", size: 172, at: F1[7] + 0.3 }], sub: "about 27 metres \u00b7 Acts 27:28", subAt: F1[7] + 0.5 },
  { from: F1[8] - 0.06, to: F1[12] - 0.05, top: 140, rows: [{ text: "BOTH ARE", size: 176 }, { text: "STILL THERE", gold: true, size: 138, at: F1[10] - 0.06 }] },
  { from: G1[2] - 0.06, to: G1[4] - 0.06, top: 150, rows: [{ text: "4 ANCHORS", gold: true, size: 158 }], sub: "Acts 27:29", subAt: G1[3] },
  { from: G2[7] - 0.06, to: G2[10] - 0.14, top: 150, rows: [{ text: "HOW MANY", size: 168 }, { text: "SURVIVED?", gold: true, size: 162, at: G2[9] - 0.06 }] },
  { from: G2[10] - 0.06, to: M.host - 0.08, top: 130, rows: [{ text: "ALL", size: 262 }, { text: "276", gold: true, size: 380, at: G2[11] - 0.06 }], sub: "Acts 27:44", subAt: G2[13] },
  { from: H1[5] - 0.06, to: H1[10] - 0.1, top: 130, rows: [{ text: "FIRST MAN", gold: true, size: 162 }, { text: "OF THE ISLAND", size: 122, at: H1[7] - 0.05 }], sub: "Acts 28:7", subAt: H1[9] + 0.3 },
  { from: H1[17] - 0.06, to: M.wind2 - 0.06, top: 130, rows: [{ text: "FOUND", size: 212 }, { text: "IN STONE", gold: true, size: 178, at: H1[19] - 0.06 }], sub: "\u201cfirst of the Maltese\u201d, about AD 14\u201337", subAt: H1[20] + 0.2 },
  { from: I1[0] - 0.08, to: I1[2] - 0.05, top: 170, rows: [{ text: "THE WIND", gold: true, size: 178 }], tick: true },
  { from: I1[2] - 0.05, to: I1[4] - 0.05, top: 170, rows: [{ text: "THE TIME", gold: true, size: 178 }], tick: true },
  { from: I1[4] - 0.05, to: I1[6] - 0.05, top: 170, rows: [{ text: "THE DEPTH", gold: true, size: 166 }], tick: true },
  { from: I1[6] - 0.05, to: M.check - 0.04, top: 170, rows: [{ text: "THE TITLE", gold: true, size: 178 }], tick: true },
  { from: I2[10] - 0.06, to: I2[11] - 0.1, top: 170, rows: [{ text: "\u201cTHEY\u201d", size: 236, struck: I2[10] + 0.42 }] },
  { from: I2[13] - 0.06, to: J1[0] - 0.08, top: 150, rows: [{ text: "\u201cWE\u201d", gold: true, size: 330 }], sub: "Acts 27:37", subAt: I2[13] + 0.35 },
  { from: J1[4] - 0.06, to: M.end - 0.42, top: 190, rows: [{ text: "SUBSCRIBE", gold: true, size: 152, at: J1[5] - 0.06 }] },
];

const wide = (c: string) => ((widths as Record<string, number>)[c] ?? 0.7) - 0.012;
const widthOf = (r: Row) => {
  const sum = [...r.text].reduce((a, c) => a + wide(c), 0), size = Math.min(r.size ?? 170, 984 / sum);
  return { size, width: sum * size };
};

const SAIL = "linear-gradient(177deg, #ffffff 10%, #fbf8f0 46%, #ddd6c6 60%, #f6f1e6 74%, #cdc4b1 96%)";
const BRASS = "linear-gradient(177deg, #fff2bd 6%, #fbd558 42%, #d89f1e 58%, #f7cf50 73%, #b0750f 97%)";

/** One row. The north-easter brings every letter from the top right and lets it settle; later it takes them along to the bottom left. */
const Line: React.FC<{ row: Row; t: number; hook: HookSpec }> = ({ row, t, hook }) => {
  const at = row.at ?? hook.from, { size, width } = widthOf(row), letters = [...row.text], n = letters.length, spread = Math.min(0.014 * n, 0.12);
  if (t < at) return <div style={{ height: size * 1.0 }} />;
  const last = t - at - spread, sway = Math.exp(-Math.max(0, last - 0.16) * 5) * Math.sin(Math.max(0, last - 0.16) * 17), cut = row.struck ? easeOut(t, row.struck, row.struck + 0.22, 2) * (1 - ramp(t, hook.to - 0.16, hook.to - 0.04)) : 0;
  return (
    <div style={{ position: "relative", height: size * 1.0, whiteSpace: "pre", fontFamily: montserrat, fontWeight: 900, fontSize: size, lineHeight: 1.06, letterSpacing: size * -0.012, rotate: `${(-0.7 * sway).toFixed(3)}deg`, filter: `drop-shadow(0 2px 0 ${row.gold ? "#7a4d08" : "#7d7566"}) drop-shadow(0 3px 0 ${row.gold ? "#4d2f04" : "#4a4438"}) drop-shadow(0 8px 12px rgba(0,0,0,.66)) drop-shadow(0 0 32px rgba(0,0,0,.5))` }}>
      {letters.map((c, i) => {
        const u = n > 1 ? i / (n - 1) : 0, k = easeOut(t, at + u * spread, at + u * spread + 0.26, 3), o = clamp((t - (hook.to - 0.21 + u * 0.05)) / 0.16) ** 2, far = 1 - k;
        return (
          <span key={i} style={{ display: "inline-block", opacity: clamp(k * 1.7) * (1 - o), transform: `translate(${(far * size * 0.95 - o * size * 1.1).toFixed(2)}px, ${(-far * size * 0.36 + o * size * 0.42).toFixed(2)}px) rotate(${(far * 20 - o * 16).toFixed(2)}deg) skewX(${(-far * 16 + o * 12).toFixed(2)}deg)`, background: row.gold ? BRASS : SAIL, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{c === " " ? "\u00a0" : c}</span>
        );
      })}
      {cut > 0 ? <div style={{ position: "absolute", left: -0.04 * width, top: size * 0.53, height: size * 0.085, width: `${108 * cut}%`, borderRadius: 99, background: BRASS, rotate: "-3deg", transformOrigin: "0 50%" }} /> : null}
    </div>
  );
};

/** Under a title: the course of a ship, drawn as on a chart. Or a tick: checked. */
const Course: React.FC<{ width: number; drawn: number; gone: number; tick?: boolean }> = ({ width, drawn, gone, tick }) => {
  const shade = "drop-shadow(0 3px 5px rgba(0,0,0,.7))";
  if (tick)
    return (
      <svg width={150} height={112} viewBox="0 0 150 112" style={{ marginTop: 10, opacity: 1 - gone, overflow: "visible", filter: shade }}>
        <path d="M14 58 L56 98 L138 10" fill="none" stroke="#ffffff" strokeWidth={21} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - drawn} />
      </svg>
    );
  const w = width - 40, x = w * drawn;
  return (
    <svg width={width} height={36} viewBox={`0 0 ${width} 36`} style={{ marginTop: 10, opacity: 1 - gone, overflow: "visible", filter: shade }}>
      <defs>
        <clipPath id="course"><rect x={-8} y={0} width={x + 8} height={36} /></clipPath>
      </defs>
      <line x1={4} y1={18} x2={w - 12} y2={18} stroke={GOLD} strokeWidth={6} strokeLinecap="round" strokeDasharray="24 17" clipPath="url(#course)" />
      <g opacity={clamp((drawn - 0.86) / 0.14)} transform={`translate(${w + 12} 18) scale(${lerp(0.4, 1, clamp((drawn - 0.86) / 0.14))})`}>
        <circle r={13} fill="none" stroke={GOLD} strokeWidth={5.5} />
        <circle r={4.5} fill={GOLD} />
      </g>
    </svg>
  );
};

const Hook: React.FC = () => {
  const t = useTime(), h = HOOKS.find((x) => t >= x.from && t < x.to);
  if (!h) return null;
  const sub = h.subAt ?? h.from + 0.2, last = h.rows[h.rows.length - 1], at = last.at ?? h.from, wideRow = Math.max(...h.rows.map((r) => widthOf(r).width));
  return (
    <div style={{ position: "absolute", top: h.top ?? 170, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      {h.rows.map((r) => <Line key={r.text} row={r} t={t} hook={h} />)}
      <Course width={Math.min(wideRow * 0.82, 660)} drawn={h.tick ? easeOut(t, at + 0.2, at + 0.42, 2) : easeOut(t, at + 0.2, at + 0.66, 2)} gone={ramp(t, h.to - 0.15, h.to - 0.01)} tick={h.tick} />
      {h.sub ? <div style={{ fontFamily: inter, fontWeight: 750, fontSize: 48, marginTop: 4, color: IVORY, textShadow: SHADOW, whiteSpace: "nowrap", opacity: ramp(t, sub, sub + 0.18) * (1 - ramp(t, h.to - 0.14, h.to - 0.02)) }}>{h.sub}</div> : null}
    </div>
  );
};

/** A caption leaves before a title arrives, and waits until one has gone: never two texts at once. */
export const CARDS = captions
  .map((c) => {
    const from = Math.max(c.from, ...HOOKS.filter((h) => h.from < c.from && h.to > c.from).map((h) => h.to));
    return { from, to: Math.min(c.to, ...HOOKS.filter((h) => h.from > c.from).map((h) => h.from - 0.04)), words: c.words.map((w) => ({ ...w, at: Math.max(w.at, from) })) };
  });

/** The narration, a card at a time and a word at a time. Times come from audio/voice.py. */
const Captions: React.FC = () => {
  const t = useTime(), card = CARDS.find((c) => t >= c.from - 0.03 && t < c.to);
  if (!card) return null;
  return (
    <AbsoluteFill style={{ top: 1330, height: 260, alignItems: "center", justifyContent: "center", opacity: 1 - ramp(t, card.to - 0.1, card.to) }}>
      <div style={{ width: 920, textAlign: "center", textWrap: "balance", fontFamily: montserrat, fontWeight: 850, fontSize: 92, lineHeight: 1.08, letterSpacing: -2, color: "white", textShadow: SHADOW }}>
        {card.words.map((w, i) => {
          const k = easeOut(t, w.at - 0.03, w.at + 0.17);
          return (
            <React.Fragment key={i}>
              {i ? " " : null}
              <span style={{ display: "inline-block", color: w.gold ? GOLD : undefined, opacity: clamp(k * 1.6), translate: `${(1 - k) * 26}px ${(1 - k) * -10}px` }}>{w.text}</span>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Bright scenes: a dark band behind the caption would be seen there. */
const BRIGHT = [[M.hook, M.here], [M.bible, M.people], [M.name, M.tunisia], [M.stone, M.dark], [M.answer, M.felt], [M.check, M.writer]];

/** Darkens the picture just enough behind the words. */
const Veil: React.FC = () => {
  const t = useTime(), bright = Math.max(...BRIGHT.map(([a, b]) => during(t, a, b, 0.1, 0.1))), low = Math.max(0, ...CARDS.map((c) => during(t, c.from - 0.05, c.to, 0.2, 0.2))) * (1 - 0.35 * bright), h = HOOKS.find((x) => t >= x.from - 0.1 && t < x.to), k = h ? ramp(t, h.from - 0.1, h.from + 0.25) * (1 - ramp(t, h.to - 0.2, h.to)) * (1 - 0.2 * bright) : 0, mid = h ? (((h.top ?? 170) + 90 * h.rows.length + 60) / 1920) * 100 : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(8,8,10,0) 58%, rgba(8,8,10,${0.4 * low}) 70%, rgba(8,8,10,${0.46 * low}) 80%, rgba(8,8,10,${0.1 * low}) 94%, rgba(8,8,10,0) 100%)` }} />
      {h ? <AbsoluteFill style={{ background: `radial-gradient(130% 21% at 50% ${mid}%, rgba(8,8,10,${0.52 * k}) 0%, rgba(8,8,10,${0.38 * k}) 45%, rgba(8,8,10,0) 100%)` }} /> : null}
    </AbsoluteFill>
  );
};

export const Words: React.FC = () => (
  <AbsoluteFill>
    <Veil />
    <Hook />
    <Captions />
  </AbsoluteFill>
);
