import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import captions from "./captions.json";
import { inter, montserrat, oswald } from "./fonts";
import labels from "./labels.json";
import score from "./score.json";
import { clamp, during, easeOut, lerp, M, ramp, useTime } from "./time";
import widths from "./widths.json";

const GOLD = "#F5C736";
const IVORY = "#fff3df";
const SHADOW = "0 4px 20px rgba(0,0,0,.85), 0 2px 5px rgba(0,0,0,.75), 0 0 54px rgba(0,0,0,.55)";

/** One row of a title. `at`: when it is written (default: with the hook). */
type Row = { text: string; gold?: boolean; size?: number; at?: number };
const { B, C, D, E } = score.said;
type HookSpec = { from: number; to: number; top?: number; rows: Row[]; sub?: string; subAt?: number };

/** A new reason to keep watching, at least every five seconds. Never two at once. The first and the last ones are painted on the wall itself (lens/street.h).
 *  B[4] is the moment at which the narrator says word 4 of passage B: every title belongs to a word, so it moves with him. */
export const HOOKS: HookSpec[] = [
  { from: B[0] - 0.04, to: B[5] - 0.2, top: 1170, rows: [{ text: "THE LAST NIGHT OF", size: 98 }, { text: "BABYLON", gold: true, size: 214, at: B[4] - 0.08 }], sub: "12 October 539 BC", subAt: B[4] + 0.2 },
  { from: B[5] - 0.16, to: B[8] - 0.02, top: 170, rows: [{ text: "1,000", gold: true, size: 260 }, { text: "GUESTS", size: 170, at: B[7] - 0.12 }], sub: "Daniel 5:1", subAt: B[7] - 0.04 },
  { from: B[12] - 0.04, to: B[16] - 0.07, top: 170, rows: [{ text: "STOLEN FROM", size: 134 }, { text: "GOD\u2019S TEMPLE", gold: true, size: 136, at: B[14] - 0.06 }], sub: "Daniel 5:3", subAt: B[14] + 0.24 },
  { from: B[27] - 0.08, to: B[31] - 0.04, top: 1230, rows: [{ text: "NOBODY", gold: true, size: 214 }, { text: "CAN READ THEM", size: 118, at: B[28] - 0.02 }], sub: "Daniel 5:8", subAt: B[29] - 0.06 },
  { from: B[47] - 0.06, to: B[48] - 0.08, top: 190, rows: [{ text: "THIRD?", gold: true, size: 268 }] },
  { from: B[48] - 0.04, to: M.dig + 0.18, top: 1240, rows: [{ text: "WHY NOT", size: 176 }, { text: "SECOND?", gold: true, size: 214, at: B[50] - 0.06 }] },
  { from: C[0] + 0.03, to: C[4] - 0.09, top: 190, rows: [{ text: "2,000", gold: true, size: 270 }, { text: "YEARS", size: 210, at: C[3] - 0.08 }] },
  { from: C[4] - 0.05, to: C[10] + 0.9, top: 190, rows: [{ text: "NOBODY", gold: true, size: 214 }, { text: "FOUND THIS KING", size: 112, at: C[5] - 0.01 }], sub: "outside the Bible", subAt: C[8] - 0.01 },
  { from: C[16] - 0.03, to: C[22] - 0.07, top: 190, rows: [{ text: "BELSHAZZAR", gold: true, size: 146 }], sub: "his name in clay \u00b7 found at Ur, 1854", subAt: C[19] - 0.02 },
  { from: D[8] - 0.06, to: D[9] - 0.08, top: 1352, rows: [{ text: "COUNTED", gold: true, size: 196 }], sub: "mene", subAt: D[8] + 0.08 },
  { from: D[9] - 0.06, to: D[10] - 0.08, top: 1352, rows: [{ text: "COUNTED", gold: true, size: 196 }], sub: "mene", subAt: D[9] + 0.08 },
  { from: D[10] - 0.06, to: D[11] - 0.08, top: 1352, rows: [{ text: "WEIGHED", gold: true, size: 196 }], sub: "tekel", subAt: D[10] + 0.08 },
  { from: D[11] - 0.06, to: D[12] - 0.06, top: 1352, rows: [{ text: "DIVIDED", gold: true, size: 206 }], sub: "upharsin \u00b7 Daniel 5:25", subAt: D[11] + 0.1 },
  { from: D[16] - 0.02, to: D[21] - 0.08, top: 1352, rows: [{ text: "TOO LIGHT", gold: true, size: 180, at: D[19] - 0.04 }], sub: "Daniel 5:27", subAt: D[20] + 0.11 },
  { from: D[21] - 0.04, to: D[25] + 0.04, top: 1290, rows: [{ text: "THAT SAME", size: 150 }, { text: "NIGHT", gold: true, size: 230, at: D[23] - 0.06 }] },
  { from: E[0] - 0.04, to: E[4] - 0.04, top: 190, rows: [{ text: "THEY FOUND", size: 146 }, { text: "THAT ROOM", gold: true, size: 156, at: E[2] - 0.06 }], sub: "17 \u00d7 52 metres, in Babylon", subAt: E[3] - 0.08 },
  { from: E[7] - 0.05, to: E[12] - 0.04, top: 1230, rows: [{ text: "JUST AS THE", size: 134 }, { text: "BIBLE SAYS", gold: true, size: 158, at: E[10] - 0.05 }], sub: "Daniel 5:5", subAt: E[11] + 0.09 },
  { from: E[15] - 0.04, to: M.like - 0.33, top: 84, rows: [{ text: "THE WORDS", size: 128 }, { text: "DID NOT", gold: true, size: 176, at: E[17] - 0.02 }] },
];

const wide = (c: string) => ((widths as Record<string, number>)[c] ?? 0.7) - 0.012;
const widthOf = (r: Row) => { const sum = [...r.text].reduce((a, c) => a + wide(c), 0), size = Math.min(r.size ?? 170, 984 / sum); return { size, width: sum * size }; };

/** One row: a finger of light writes it; where it has just been, the letters still glow. */
const Line: React.FC<{ row: Row; t: number; hook: HookSpec }> = ({ row, t, hook }) => {
  const at = row.at ?? hook.from, { size } = widthOf(row), k = 1.25 * easeOut(t, at - 0.02, at + 0.46, 1.8), out = ramp(t, hook.to - 0.18, hook.to - 0.01), hot = Math.exp(-Math.max(0, t - at) * 4.2) * ramp(t, at - 0.02, at + 0.05);
  const face = row.gold ? "linear-gradient(176deg, #fff1b8 6%, #f7cd49 46%, #d3930f 94%)" : "linear-gradient(176deg, #ffffff 10%, #f7f2e8 52%, #d3c6ad 94%)", mask = `linear-gradient(97deg, #000 ${(k * 100 - 12).toFixed(1)}%, transparent ${(k * 100).toFixed(1)}%)`;
  const text: React.CSSProperties = { whiteSpace: "pre", fontFamily: montserrat, fontWeight: 900, fontSize: size, lineHeight: 1.06, height: size * 0.98, letterSpacing: size * -0.012 };
  return (
    <div style={{ position: "relative", opacity: 1 - out, translate: `0 ${-14 * out}px`, filter: "drop-shadow(0 0 1px rgba(60,36,4,.8)) drop-shadow(0 3px 0 rgba(50,30,4,.55)) drop-shadow(0 7px 10px rgba(0,0,0,.62)) drop-shadow(0 0 30px rgba(0,0,0,.5))", maskImage: mask, WebkitMaskImage: mask }}>
      <div style={{ ...text, background: face, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{row.text}</div>
      <div style={{ ...text, position: "absolute", left: 0, top: 0, color: "#fff8e0", opacity: hot, textShadow: "0 0 18px #ffd765, 0 0 44px #ffae2b, 0 0 90px rgba(255,150,20,.8)" }}>{row.text}</div>
    </div>
  );
};

/** The line a finger draws under a title. */
const Stroke: React.FC<{ width: number; drawn: number; gone: number }> = ({ width, drawn, gone }) => (
  <svg width={width} height={26} viewBox={`0 0 ${width} 26`} style={{ marginTop: 2, overflow: "visible", opacity: 1 - gone, filter: "drop-shadow(0 3px 5px rgba(0,0,0,.6))" }}>
    <path d={`M 4 14 C ${width * 0.25} 5, ${width * 0.42} 19, ${width * 0.62} 11 S ${width * 0.9} 9, ${width - 4} 15`} fill="none" stroke="#7c4f06" strokeWidth={11} strokeLinecap="round" pathLength={1} strokeDasharray={`${drawn} 2`} opacity={0.7} />
    <path d={`M 4 12 C ${width * 0.25} 3, ${width * 0.42} 17, ${width * 0.62} 9 S ${width * 0.9} 7, ${width - 4} 13`} fill="none" stroke="#f7c948" strokeWidth={8} strokeLinecap="round" pathLength={1} strokeDasharray={`${drawn} 2`} />
  </svg>
);

const Hook: React.FC = () => {
  const t = useTime(), h = HOOKS.find((x) => t >= x.from && t < x.to);
  if (!h) return null;
  const sub = h.subAt ?? h.from + 0.2, last = h.rows[h.rows.length - 1], at = last.at ?? h.from;
  return (
    <div style={{ position: "absolute", top: h.top ?? 170, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      {h.rows.map((r) => <Line key={r.text} row={r} t={t} hook={h} />)}
      <Stroke width={widthOf(last).width * 0.97} drawn={easeOut(t, at + 0.1, at + 0.6, 1.6)} gone={ramp(t, h.to - 0.18, h.to - 0.01)} />
      {h.sub ? <div style={{ fontFamily: inter, fontWeight: 750, fontSize: 48, marginTop: 2, color: IVORY, textShadow: SHADOW, whiteSpace: "nowrap", opacity: ramp(t, sub, sub + 0.18) * (1 - ramp(t, h.to - 0.16, h.to - 0.02)) }}>{h.sub}</div> : null}
    </div>
  );
};

/** Names on the map: they hang on their places while the camera moves (labels.json is written by `lens sound`). */
type Spots = Record<string, { from: number; at: number[][] }>;
const NAMES: { key: string; text: string; size: number; dy: number }[] = [
  { key: "babylon", text: "BABYLON", size: 60, dy: 96 },
  { key: "tayma", text: "TAYMA", size: 60, dy: 100 },
  { key: "babylon2", text: "BABYLON", size: 54, dy: 84 },
];
const MapNames: React.FC = () => {
  const frame = useCurrentFrame(), t = useTime();
  return (
    <AbsoluteFill>
      {NAMES.map((n) => {
        const s = (labels as Spots)[n.key], p = s?.at[Math.round(frame) - s.from], from = s.from / 30 + 0.07, o = during(t, from, (s.from + s.at.length) / 30 - 0.08, 0.22, 0.14);
        if (!p || o <= 0) return null;
        const x = p[0] * 1080, y = p[1] * 1920, up = -n.dy * easeOut(t, from, from + 0.35), left = clamp(x, 210, 870);
        return (
          <React.Fragment key={n.key}>
            <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o }}><line x1={x} y1={y} x2={x} y2={y - up - 30 * Math.sign(n.dy)} stroke="#fff6de" strokeWidth={4} /></svg>
            <div style={{ position: "absolute", left, top: y - up, translate: "-50% -50%", opacity: o, fontFamily: montserrat, fontWeight: 850, fontSize: n.size, letterSpacing: n.size * lerp(0.4, 0.1, easeOut(t, from, from + 0.6)), color: "#fffaf0", textShadow: "0 2px 8px rgba(20,12,0,.95), 0 0 22px rgba(20,12,0,.9), 0 0 40px rgba(20,12,0,.7)", whiteSpace: "nowrap" }}>{n.text}</div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

/** A caption leaves before a title arrives, and waits until one has gone: never two texts at once. */
const CARDS = captions
  .map((c) => {
    const from = Math.max(c.from, ...HOOKS.filter((h) => h.from < c.from && h.to > c.from).map((h) => h.to));
    return { from, to: Math.min(c.to, ...HOOKS.filter((h) => h.from > c.from).map((h) => h.from - 0.04)), words: c.words.map((w) => ({ ...w, at: Math.max(w.at, from) })) };
  });

/** Where the captions stand. On the map they move up into the desert between the two lions, in the ruin into the sky, at the end below the painted words: they never cover what they speak of. */
const captionTop = (t: number) => (t > M.father - 0.2 && t < M.third - 0.1 ? 760 : t > M.fall - 0.8 && t < M.like ? 110 : t > M.like ? 1376 : 1318);

/** The narration, a card at a time and a word at a time. Times come from audio/voice.py. */
const Captions: React.FC = () => {
  const t = useTime(), card = CARDS.find((c) => t >= c.from - 0.03 && t < c.to);
  if (!card) return null;
  return (
    <AbsoluteFill style={{ top: captionTop(card.from), height: 260, alignItems: "center", justifyContent: "center", opacity: 1 - ramp(t, card.to - 0.1, card.to) }}>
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
const BRIGHT = [[M.dig, M.son], [M.son, M.daniel], [M.ruin, M.like]];

/** Darkens the picture just enough behind the words. */
const Veil: React.FC = () => {
  const t = useTime(), bright = Math.max(...BRIGHT.map(([a, b]) => during(t, a, b, 0.1, 0.1))), low = Math.max(0, ...CARDS.map((c) => during(t, c.from - 0.05, c.to, 0.2, 0.2))) * (1 - 0.45 * bright), h = HOOKS.find((x) => t >= x.from - 0.1 && t < x.to), k = h ? ramp(t, h.from - 0.1, h.from + 0.25) * (1 - ramp(t, h.to - 0.2, h.to)) * (1 - 0.25 * bright) : 0, mid = h ? (((h.top ?? 170) + 90 * h.rows.length + 60) / 1920) * 100 : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(10,8,6,0) 58%, rgba(10,8,6,${0.4 * low}) 70%, rgba(10,8,6,${0.46 * low}) 80%, rgba(10,8,6,${0.1 * low}) 94%, rgba(10,8,6,0) 100%)` }} />
      {h ? <AbsoluteFill style={{ background: `radial-gradient(130% 21% at 50% ${mid}%, rgba(10,8,6,${0.52 * k}) 0%, rgba(10,8,6,${0.38 * k}) 45%, rgba(10,8,6,0) 100%)` }} /> : null}
    </AbsoluteFill>
  );
};

/** Channel mark, bottom right. */
const Watermark: React.FC = () => <div style={{ position: "absolute", right: 56, bottom: 62, fontFamily: oswald, fontWeight: 500, fontSize: 34, color: "#fff6e4", opacity: 0.6, textShadow: "0 2px 10px rgba(0,0,0,.6)" }}>@CalledtoServe</div>;

export const Words: React.FC = () => (
  <AbsoluteFill>
    <Veil />
    <MapNames />
    <Hook />
    <Captions />
    <Watermark />
  </AbsoluteFill>
);
