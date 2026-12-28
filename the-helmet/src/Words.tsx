import React from "react";
import { AbsoluteFill } from "remotion";
import captions from "./captions.json";
import { inter, montserrat } from "./fonts";
import score from "./score.json";
import { clamp, during, easeOut, lerp, M, ramp, useTime } from "./time";
import widths from "./widths.json";

const GOLD = "#F5C736";
const IVORY = "#fff3df";
const SHADOW = "0 4px 20px rgba(0,0,0,.85), 0 2px 5px rgba(0,0,0,.75), 0 0 54px rgba(0,0,0,.55)";

/** One row of a title. `at`: when it is struck (default: with the title). */
type Row = { text: string; gold?: boolean; size?: number; at?: number };
type HookSpec = { from: number; to: number; top?: number; rows: Row[]; sub?: string; subAt?: number };
const { A1, A2, B1, C1, C2, D1, E1, F1, G1, H1, I1, I2, I3, J1, K1, K2 } = score.said;

/** A new reason to keep watching, at least every five seconds. Never two at once.
 *  A1[4] is the moment at which the narrator says word 4 of passage A1: every title belongs to a word, so it moves with him. */
export const HOOKS: HookSpec[] = [
  { from: 0.1, to: A1[5] - 0.06, top: 130, rows: [{ text: "THIS HELMET", size: 142 }, { text: "DESTROYED A CITY", gold: true, size: 112, at: A1[2] - 0.05 }] },
  { from: A1[12] + 0.1, to: A2[0] - 0.12, top: 150, rows: [{ text: "ONE VERSE", gold: true, size: 178 }, { text: "IN THE BIBLE", size: 138, at: A1[14] - 0.04 }] },
  { from: A2[3] - 0.05, to: A2[4] + 0.02, top: 170, rows: [{ text: "SARDIS", gold: true, size: 250 }], sub: "capital of Lydia \u00b7 today in Turkey", subAt: A2[3] + 0.2 },
  { from: A2[9] - 0.05, to: M.river - 0.04, top: 150, rows: [{ text: "THE RICHEST", size: 142 }, { text: "KING", gold: true, size: 236, at: A2[10] - 0.04 }] },
  { from: B1[0] - 0.04, to: B1[5] - 0.08, top: 170, rows: [{ text: "GOLD", gold: true, size: 292 }, { text: "IN THE RIVER", size: 132, at: B1[2] - 0.03 }] },
  { from: B1[11] - 0.05, to: M.more - 0.04, top: 130, rows: [{ text: "FIRST", size: 176 }, { text: "GOLD COINS", gold: true, size: 146, at: B1[13] - 0.05 }], sub: "of pure gold, about 550 BC", subAt: B1[14] + 0.24 },
  { from: C1[8] - 0.05, to: M.answer - 0.06, top: 150, rows: [{ text: "ATTACK", size: 190, at: C1[10] - 0.05 }, { text: "PERSIA?", gold: true, size: 204, at: C1[11] - 0.05 }] },
  { from: C2[4] - 0.05, to: M.attack - 0.06, top: 150, rows: [{ text: "A GREAT EMPIRE", size: 112 }, { text: "WILL FALL", gold: true, size: 178, at: C2[7] - 0.05 }], sub: "Herodotus 1.53", subAt: C2[8] + 0.3 },
  { from: D1[2] - 0.05, to: D1[6] - 0.08, top: 150, rows: [{ text: "A GREAT EMPIRE", size: 112 }, { text: "FELL", gold: true, size: 270, at: D1[5] - 0.05 }] },
  { from: D1[6] - 0.05, to: M.gates - 0.02, top: 150, rows: [{ text: "HIS OWN", gold: true, size: 214 }] },
  { from: E1[0] - 0.2, to: E1[3] - 0.03, top: 150, rows: [{ text: "547 BC", gold: true, size: 236 }], sub: "Cyrus of Persia", subAt: E1[1] },
  { from: E1[8] - 0.05, to: E1[15] - 0.08, top: 150, rows: [{ text: "ONE SIDE", size: 176 }, { text: "WAS A CLIFF", gold: true, size: 140, at: E1[12] - 0.04 }] },
  { from: E1[20] - 0.05, to: M.drop - 0.04, top: 150, rows: [{ text: "NOBODY", gold: true, size: 206 }, { text: "GUARDED IT", size: 144, at: E1[21] - 0.05 }] },
  { from: F1[3] + 0.05, to: F1[6] - 0.08, top: 150, rows: [{ text: "HE DROPPED", size: 146 }, { text: "HIS HELMET", gold: true, size: 154, at: F1[4] - 0.04 }], sub: "Herodotus 1.84", subAt: F1[5] + 0.3 },
  { from: F1[15] - 0.05, to: M.path - 0.04, top: 150, rows: [{ text: "SOMEONE", gold: true, size: 178 }, { text: "WAS WATCHING", size: 122, at: F1[16] - 0.04 }] },
  { from: G1[10] - 0.05, to: G1[12] - 0.06, top: 150, rows: [{ text: "SARDIS", size: 218 }, { text: "FELL", gold: true, size: 280, at: G1[11] - 0.05 }] },
  { from: G1[16] - 0.05, to: M.later - 0.06, top: 150, rows: [{ text: "NOBODY", gold: true, size: 206 }, { text: "WAS WATCHING", size: 122, at: G1[17] - 0.04 }] },
  { from: H1[0] - 0.05, to: H1[4] - 0.06, top: 130, rows: [{ text: "300 YEARS", gold: true, size: 178 }, { text: "LATER", size: 198, at: H1[3] - 0.05 }] },
  { from: H1[7] - 0.05, to: H1[9] - 0.06, top: 150, rows: [{ text: "SAME CITY", size: 178 }] },
  { from: H1[9] - 0.05, to: M.letter - 0.06, top: 150, rows: [{ text: "SAME", size: 216 }, { text: "MISTAKE", gold: true, size: 206, at: H1[10] - 0.05 }], sub: "Polybius 7.15", subAt: H1[10] + 0.34 },
  { from: I1[11] - 0.05, to: M.wake - 0.04, top: 150, rows: [{ text: "THE LAST BOOK", size: 122 }, { text: "OF THE BIBLE", gold: true, size: 134, at: I1[13] - 0.04 }], sub: "Revelation 3:1\u20136", subAt: I1[15] + 0.3 },
  { from: I2[0] - 0.05, to: I2[2] - 0.06, top: 1290, rows: [{ text: "WAKE UP", gold: true, size: 218 }], sub: "Revelation 3:2", subAt: I2[0] + 0.3 },
  { from: I2[11] + 0.07, to: M.read - 0.04, top: 150, rows: [{ text: "LIKE", size: 200 }, { text: "A THIEF", gold: true, size: 218, at: I2[12] - 0.04 }], sub: "Revelation 3:3", subAt: I2[13] + 0.3 },
  { from: I3[4] - 0.05, to: M.dig - 0.12, top: 1420, rows: [{ text: "IN SARDIS", gold: true, size: 178 }] },
  { from: J1[1] - 0.1, to: J1[3] - 0.05, top: 150, rows: [{ text: "1987", gold: true, size: 330 }], sub: "excavations at Sardis", subAt: J1[2] },
  { from: J1[9] - 0.05, to: J1[13] - 0.08, top: 130, rows: [{ text: "THEY FOUND", size: 144 }, { text: "A HELMET", gold: true, size: 180, at: J1[11] - 0.04 }] },
  { from: K1[4] - 0.05, to: M.eyes - 0.1, top: 210, rows: [{ text: "SUBSCRIBE", gold: true, size: 150, at: K1[5] - 0.06 }] },
  { from: K2[1] - 0.05, to: K2[5] - 0.06, top: 150, rows: [{ text: "KEEP YOUR", size: 158 }, { text: "EYES OPEN", gold: true, size: 162, at: K2[3] - 0.05 }] },
];

const wide = (c: string) => ((widths as Record<string, number>)[c] ?? 0.7) - 0.012;
const widthOf = (r: Row) => {
  const sum = [...r.text].reduce((a, c) => a + wide(c), 0), size = Math.min(r.size ?? 170, 984 / sum);
  return { size, width: sum * size };
};

const IRON = "linear-gradient(177deg, #ffffff 8%, #f8f5ee 44%, #cfc8ba 58%, #f1ece0 72%, #bdb4a2 96%)";
const BRONZE = "linear-gradient(177deg, #fff4c4 6%, #fbd65c 40%, #d39a1c 57%, #f6cd4c 72%, #a96f0c 97%)";

/** One row: struck like a coin. It comes down out of the lens, hits, glows for a blink, and a light runs over the metal. */
const Line: React.FC<{ row: Row; t: number; hook: HookSpec }> = ({ row, t, hook }) => {
  const at = row.at ?? hook.from, { size } = widthOf(row), HIT = 0.13, k = clamp((t - at) / HIT), after = t - at - HIT, out = ramp(t, hook.to - 0.15, hook.to - 0.01);
  if (t < at) return <div style={{ height: size * 1.0 }} />;
  const scale = after < 0 ? lerp(Math.min(1.5, 1064 / widthOf(row).width), 1, k * k) : 1 - 0.022 * Math.exp(-after * 13) * Math.cos(after * 46), hot = after < 0 ? 0 : Math.exp(-after * 6.5), run = clamp((after - 0.12) / 0.62) * 150 - 25;
  const text: React.CSSProperties = { whiteSpace: "pre", fontFamily: montserrat, fontWeight: 900, fontSize: size, lineHeight: 1.06, height: size * 1.0, letterSpacing: size * -0.012 }, over: React.CSSProperties = { ...text, position: "absolute", left: 0, top: 0 };
  const shine = `linear-gradient(105deg, transparent ${run - 11}%, #000 ${run}%, transparent ${run + 9}%)`;
  return (
    <div style={{ opacity: clamp(k * 1.7) * (1 - out), scale: String(scale * (1 - 0.03 * out)), filter: `${after < 0 ? `blur(${((1 - k) * 9).toFixed(1)}px) ` : ""}drop-shadow(0 2px 0 ${row.gold ? "#7a4d08" : "#7d7566"}) drop-shadow(0 3px 0 ${row.gold ? "#4d2f04" : "#4a4438"}) drop-shadow(0 8px 12px rgba(0,0,0,.66)) drop-shadow(0 0 32px rgba(0,0,0,.5))` }}>
      <div style={{ position: "relative" }}>
        <div style={{ ...text, background: row.gold ? BRONZE : IRON, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{row.text}</div>
        <div style={{ ...over, color: "#ffffff", maskImage: shine, WebkitMaskImage: shine, opacity: 0.95 }}>{row.text}</div>
        <div style={{ ...over, color: "#fffbe9", opacity: hot }}>{row.text}</div>
      </div>
    </div>
  );
};

/** The line under a title: the cord of beads and reels that runs along every seam of the helmet. */
const Cord: React.FC<{ width: number; drawn: number; gone: number }> = ({ width, drawn, gone }) => {
  const step = 25, n = Math.max(3, Math.round(width / step)), mid = (n - 1) / 2;
  return (
    <svg width={width} height={34} viewBox={`0 0 ${width} 34`} style={{ marginTop: 8, overflow: "visible", opacity: 1 - gone, filter: "drop-shadow(0 3px 5px rgba(0,0,0,.65))" }}>
      <defs>
        <linearGradient id="bead" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3bd" /><stop offset=".42" stopColor="#f2c343" /><stop offset="1" stopColor="#8c5a08" /></linearGradient>
      </defs>
      {Array.from({ length: n }, (_, i) => {
        const k = clamp((drawn * 1.25 * mid - Math.abs(i - mid)) / 1.6 + 0.2), x = width / 2 + (i - mid) * step;
        return k <= 0 ? null : (
          <g key={i} opacity={k} transform={`translate(${x} 17) scale(${lerp(0.3, 1, k)})`}>
            <ellipse rx={7.6} ry={6.6} fill="url(#bead)" />
            <rect x={9.4} y={-5.6} width={2.4} height={11.2} rx={1.2} fill="url(#bead)" />
            <rect x={13.2} y={-5.6} width={2.4} height={11.2} rx={1.2} fill="url(#bead)" />
          </g>
        );
      })}
    </svg>
  );
};

const Hook: React.FC = () => {
  const t = useTime(), h = HOOKS.find((x) => t >= x.from && t < x.to);
  if (!h) return null;
  const sub = h.subAt ?? h.from + 0.2, last = h.rows[h.rows.length - 1], at = last.at ?? h.from, wideRow = Math.max(...h.rows.map((r) => widthOf(r).width));
  const hit = Math.max(...h.rows.map((r) => { const a = t - (r.at ?? h.from) - 0.13; return a < 0 ? 0 : Math.exp(-a * 16) * Math.sin(a * 70); }));
  return (
    <div style={{ position: "absolute", top: h.top ?? 170, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, translate: `0 ${7 * hit}px` }}>
      {h.rows.map((r) => <Line key={r.text} row={r} t={t} hook={h} />)}
      <Cord width={Math.min(wideRow * 0.8, 640)} drawn={easeOut(t, at + 0.16, at + 0.62, 2)} gone={ramp(t, h.to - 0.15, h.to - 0.01)} />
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
              <span style={{ display: "inline-block", color: w.gold ? GOLD : undefined, opacity: clamp(k * 1.6), translate: `0 ${(1 - k) * 20}px`, scale: String(lerp(0.88, 1, k)) }}>{w.text}</span>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Bright scenes: a dark band behind the caption would be seen there. */
const BRIGHT = [[M.hook, M.coins], [M.drop, M.watch], [M.path, M.later], [M.read, M.whose]];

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
