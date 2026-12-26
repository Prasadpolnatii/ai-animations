import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import captions from "./captions.json";
import { inter, montserrat, oswald } from "./fonts";
import labels from "./labels.json";
import { clamp, during, easeOut, lerp, M, ramp, useTime } from "./time";
import widths from "./widths.json";

const GOLD = "#F5C736";
const IVORY = "#fff3df";
const SHADOW = "0 4px 20px rgba(0,0,0,.85), 0 2px 5px rgba(0,0,0,.75), 0 0 54px rgba(0,0,0,.55)";

/** One row of a title. `at`: when it is written (default: with the hook). */
type Row = { text: string; gold?: boolean; size?: number; at?: number };
type HookSpec = { from: number; to: number; top?: number; rows: Row[]; sub?: string; subAt?: number };

/** A new reason to keep watching, at least every five seconds. Never two at once. The first and the last ones are painted on the wall itself (lens/street.h). */
export const HOOKS: HookSpec[] = [
  { from: 8.32, to: 10.72, top: 1170, rows: [{ text: "THE LAST NIGHT OF", size: 98 }, { text: "BABYLON", gold: true, size: 214, at: 9.1 }], sub: "12 October 539 BC", subAt: 9.4 },
  { from: 10.9, to: 11.86, top: 170, rows: [{ text: "1,000", gold: true, size: 260 }, { text: "GUESTS", size: 170, at: 11.2 }], sub: "Daniel 5:1", subAt: 11.4 },
  { from: 13.24, to: 15.36, top: 170, rows: [{ text: "STOLEN FROM", size: 134 }, { text: "GOD\u2019S TEMPLE", gold: true, size: 136, at: 13.9 }], sub: "Daniel 5:3", subAt: 14.2 },
  { from: 19.46, to: 20.92, top: 1230, rows: [{ text: "NOBODY", gold: true, size: 214 }, { text: "CAN READ THEM", size: 118, at: 19.72 }], sub: "Daniel 5:8", subAt: 20.0 },
  { from: 26.92, to: 27.92, top: 190, rows: [{ text: "THIRD?", gold: true, size: 268 }] },
  { from: 27.98, to: 29.5, top: 1240, rows: [{ text: "WHY NOT", size: 176 }, { text: "SECOND?", gold: true, size: 214, at: 28.3 }] },
  { from: 30.3, to: 31.92, top: 190, rows: [{ text: "2,000", gold: true, size: 270 }, { text: "YEARS", size: 210, at: 30.75 }] },
  { from: 31.98, to: 33.2, top: 190, rows: [{ text: "NOBODY", gold: true, size: 214 }, { text: "FOUND THIS KING", size: 112, at: 32.3 }] },
  { from: 37.36, to: 39.12, top: 190, rows: [{ text: "BELSHAZZAR", gold: true, size: 146 }], sub: "his name in clay \u00b7 found at Ur, 1854", subAt: 37.7 },
  { from: 55.14, to: 56.2, top: 1352, rows: [{ text: "COUNTED", gold: true, size: 196 }], sub: "mene", subAt: 55.3 },
  { from: 56.24, to: 57.14, top: 1352, rows: [{ text: "COUNTED", gold: true, size: 196 }], sub: "mene", subAt: 56.4 },
  { from: 57.18, to: 58.04, top: 1352, rows: [{ text: "WEIGHED", gold: true, size: 196 }], sub: "tekel", subAt: 57.34 },
  { from: 58.08, to: 59.36, top: 1352, rows: [{ text: "DIVIDED", gold: true, size: 206 }], sub: "upharsin \u00b7 Daniel 5:25", subAt: 58.24 },
  { from: 60.42, to: 62.2, top: 1352, rows: [{ text: "TOO LIGHT", gold: true, size: 180, at: 60.8 }], sub: "Daniel 5:27", subAt: 61.2 },
  { from: 62.3, to: 63.14, top: 1290, rows: [{ text: "THAT SAME", size: 150 }, { text: "NIGHT", gold: true, size: 230, at: 62.6 }] },
  { from: 66.04, to: 67.62, top: 190, rows: [{ text: "THEY FOUND", size: 146 }, { text: "THAT ROOM", gold: true, size: 156, at: 66.4 }], sub: "17 \u00d7 52 metres, in Babylon", subAt: 66.7 },
  { from: 68.86, to: 70.7, top: 1230, rows: [{ text: "JUST AS THE", size: 134 }, { text: "BIBLE SAYS", gold: true, size: 158, at: 69.2 }], sub: "Daniel 5:5", subAt: 69.6 },
  { from: 72.56, to: 75.1, top: 84, rows: [{ text: "THE WORDS", size: 128 }, { text: "DID NOT", gold: true, size: 176, at: 72.95 }] },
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
const NAMES: { key: string; text: string; from: number; to: number; size: number; dy: number }[] = [
  { key: "babylon", text: "BABYLON", from: 41.5, to: 43.0, size: 60, dy: 96 },
  { key: "tayma", text: "TAYMA", from: 43.9, to: 48.9, size: 60, dy: 100 },
  { key: "babylon2", text: "BABYLON", from: 45.4, to: 48.9, size: 54, dy: 84 },
];
const MapNames: React.FC = () => {
  const frame = useCurrentFrame(), t = useTime();
  return (
    <AbsoluteFill>
      {NAMES.map((n) => {
        const s = (labels as Spots)[n.key], p = s?.at[Math.round(frame) - s.from], o = during(t, n.from, n.to, 0.22, 0.14);
        if (!p || o <= 0) return null;
        const x = p[0] * 1080, y = p[1] * 1920, up = -n.dy * easeOut(t, n.from, n.from + 0.35), left = clamp(x, 210, 870);
        return (
          <React.Fragment key={n.key}>
            <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o }}><line x1={x} y1={y} x2={x} y2={y - up - 30 * Math.sign(n.dy)} stroke="#fff6de" strokeWidth={4} /></svg>
            <div style={{ position: "absolute", left, top: y - up, translate: "-50% -50%", opacity: o, fontFamily: montserrat, fontWeight: 850, fontSize: n.size, letterSpacing: n.size * lerp(0.4, 0.1, easeOut(t, n.from, n.from + 0.6)), color: "#fffaf0", textShadow: "0 2px 8px rgba(20,12,0,.95), 0 0 22px rgba(20,12,0,.9), 0 0 40px rgba(20,12,0,.7)", whiteSpace: "nowrap" }}>{n.text}</div>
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

/** Where the captions stand. On the map they move up into the desert between the two lions, in the ruin into the sky: they never cover what they speak of. */
const captionTop = (t: number) => (t > M.father - 0.2 && t < M.third - 0.1 ? 760 : t > M.fall - 0.8 && t < M.like ? 110 : 1318);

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
