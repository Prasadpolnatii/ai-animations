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

/** One row of a title. `at`: when it is sewn (default: with the hook); before zero: it already stands there. */
type Row = { text: string; gold?: boolean; size?: number; at?: number };
type HookSpec = { from: number; to: number; top?: number; rows: Row[]; sub?: string; subAt?: number };

/** A new reason to keep watching, at least every five seconds. Never two at once. */
export const HOOKS: HookSpec[] = [
  { from: -1, to: 2.4, top: 1236, rows: [{ text: "THIS FLOWER", gold: true, size: 158 }, { text: "GROWS BESIDE", size: 126 }, { text: "EVEREST", size: 200 }] },
  { from: 3.08, to: 4.6, top: 150, rows: [{ text: "IT\u2019S IN", size: 176 }, { text: "YOUR BIBLE", gold: true, size: 170, at: 3.5 }], sub: "John 12:3", subAt: 3.8 },
  { from: 5.12, to: 6.22, top: 1350, rows: [{ text: "NARD", gold: true, size: 290 }], sub: "from Sanskrit: nalada", subAt: 5.3 },
  { from: 6.32, to: 8.62, top: 1330, rows: [{ text: "1 JAR =", size: 176 }, { text: "1 YEAR OF WORK", gold: true, size: 130, at: 7.06 }], sub: "300 silver coins \u00b7 Mark 14:5", subAt: 7.5 },
  { from: 11.28, to: 12.86, top: 96, rows: [{ text: "5,000 KM", gold: true, size: 196 }, { text: "APART", size: 150, at: 11.56 }] },
  { from: 13.06, to: 14.52, top: 150, rows: [{ text: "FOLLOW THE", size: 150 }, { text: "GOLDEN THREAD", gold: true, size: 140, at: 13.36 }] },
  { from: 17.26, to: 18.4, top: 150, rows: [{ text: "KERALA", gold: true, size: 230 }], sub: "the harbour of Muziris", subAt: 17.46 },
  { from: 21.42, to: 23.02, top: 1330, rows: [{ text: "40 DAYS", gold: true, size: 214 }, { text: "OF OPEN SEA", size: 146, at: 21.8 }] },
  { from: 26.04, to: 27.3, top: 150, rows: [{ text: "60 BOXES", gold: true, size: 196 }, { text: "OF NARD", size: 180, at: 26.4 }], sub: "a real cargo list, about AD 150", subAt: 26.6 },
  { from: 31.02, to: 32.2, top: 170, rows: [{ text: "BETHANY", gold: true, size: 206 }], sub: "3 km from Jerusalem", subAt: 31.24 },
  { from: 34.92, to: 36.42, top: 150, rows: [{ text: "SHE", size: 176 }, { text: "BROKE IT", gold: true, size: 216, at: 35.1 }], sub: "Mark 14:3", subAt: 35.4 },
  { from: 37.0, to: 38.26, top: 190, rows: [{ text: "ALL OF IT", gold: true, size: 214 }] },
  { from: 38.92, to: 40.96, top: 150, rows: [{ text: "THE WHOLE", size: 166 }, { text: "HOUSE", gold: true, size: 250, at: 39.16 }], sub: "was filled with the smell \u00b7 John 12:3", subAt: 39.6 },
  { from: 43.78, to: 45.02, top: 1190, rows: [{ text: "SILVER COINS", size: 150 }], sub: "the price of the jar", subAt: 43.98 },
  { from: 46.64, to: 47.6, top: 1190, rows: [{ text: "FOR JESUS", gold: true, size: 190 }], sub: "Matthew 26:15", subAt: 46.8 },
  { from: 50.24, to: 51.14, top: 120, rows: [{ text: "WHOLE WORLD", gold: true, size: 158 }], sub: "Mark 14:9", subAt: 50.4 },
  { from: 53.02, to: 54.5, top: 120, rows: [{ text: "YOU JUST", size: 190 }, { text: "HEARD IT", gold: true, size: 206, at: 53.4 }] },
  { from: 54.86, to: 56.6, top: 1250, rows: [{ text: "COMMENT:", size: 122 }, { text: "MY WHOLE JAR", gold: true, size: 150, at: 55.1 }] },
  { from: 56.7, to: 59.24, top: 1236, rows: [{ text: "LIKE & SHARE", size: 146 }, { text: "SUBSCRIBE", gold: true, size: 176, at: 57.5 }], sub: "please \u00b7 it helps this story travel", subAt: 57.9 },
];

const wide = (c: string) => ((widths as Record<string, number>)[c] ?? 0.7) - 0.012;
/** Satin stitches: fine slanting threads, light on one side and dark on the other. */
const THREADS = "repeating-linear-gradient(118deg, rgba(255,255,255,.26) 0 1.7px, rgba(255,255,255,0) 1.7px 3.4px, rgba(70,38,0,.20) 3.4px 5.1px, rgba(70,38,0,0) 5.1px 6.8px)";

/** The needle, `x` pixels along its way, and the golden running stitch it leaves behind. */
const Seam: React.FC<{ width: number; sewn: number; gone: number; away: number }> = ({ width, sewn, gone, away }) => {
  const x = sewn * (width + 40), y = 20 - 13 * Math.sin(x / 26), tilt = -26 * Math.cos(x / 26);
  return (
    <svg width={width + 260} height={64} viewBox={`-40 0 ${width + 260} 64`} style={{ marginLeft: 180, marginTop: -2, overflow: "visible", filter: "drop-shadow(0 3px 5px rgba(0,0,0,.6))" }}>
      <defs>
        <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".5" stopColor="#c7d0dc" /><stop offset="1" stopColor="#7f8b9c" /></linearGradient>
        <clipPath id="sewn"><rect x={gone * (width + 60) - 20} y={-20} width={Math.max(0, Math.min(x, width) - gone * (width + 60) + 20)} height={110} /></clipPath>
      </defs>
      <g clipPath="url(#sewn)">
        <line x1={0} y1={25} x2={width} y2={25} stroke="#8a5a08" strokeWidth={11} strokeDasharray="30 19" strokeLinecap="round" opacity={0.75} />
        <line x1={0} y1={23} x2={width} y2={23} stroke="#f7c948" strokeWidth={8.5} strokeDasharray="30 19" strokeLinecap="round" />
        <line x1={0} y1={21} x2={width} y2={21} stroke="#fff0b4" strokeWidth={2.4} strokeDasharray="26 23" strokeDashoffset={-2} strokeLinecap="round" opacity={0.85} />
      </g>
      {away < 1 ? (
        <g opacity={1 - away} transform={`translate(${x + away * 160} ${y}) rotate(${tilt})`}>
          <path d="M0 -5.5 Q 8 -7 22 -5 L 122 -0.6 Q 126 0 122 0.6 L 22 5 Q 8 7 0 5.5 Q -5 0 0 -5.5 Z M6 -2 Q 13 -3.4 20 -1.6 Q 22 0 20 1.6 Q 13 3.4 6 2 Q 4 0 6 -2 Z" fillRule="evenodd" fill="url(#steel)" stroke="rgba(20,26,36,.55)" strokeWidth={1} />
        </g>
      ) : null}
    </svg>
  );
};

/** One row: the letters come up in silk, from left to right, and are drawn out again the same way. */
const Line: React.FC<{ row: Row; t: number; hook: HookSpec }> = ({ row, t, hook }) => {
  const at = row.at ?? hook.from, still = at < 0, sum = [...row.text].reduce((a, c) => a + wide(c), 0), size = Math.min(row.size ?? 170, 984 / sum);
  const lit = still ? 1.3 : 1.3 * easeOut(t, at - 0.02, at + 0.42, 1.9), out = 1.3 * ramp(t, hook.to - 0.2, hook.to - 0.01), pop = still ? 1 : lerp(0.95, 1, easeOut(t, at, at + 0.4));
  const face = row.gold ? "linear-gradient(176deg, #fff0b0 8%, #f7cd49 46%, #d89a14 92%)" : "linear-gradient(176deg, #ffffff 10%, #f6f1e6 52%, #cdbfa4 94%)";
  const edge = (x: number) => `${(x * 100 - 13).toFixed(1)}%`, soft = (x: number) => `${(x * 100).toFixed(1)}%`;
  const mask = out > 0 ? `linear-gradient(100deg, transparent ${edge(out)}, #000 ${soft(out)})` : `linear-gradient(100deg, #000 ${edge(lit)}, transparent ${soft(lit)})`;
  return (
    <div style={{ scale: String(pop), filter: "drop-shadow(0 2px 0 rgba(70,40,0,.55)) drop-shadow(0 6px 9px rgba(0,0,0,.62)) drop-shadow(0 0 30px rgba(0,0,0,.5))" }}>
      <div style={{ whiteSpace: "pre", fontFamily: montserrat, fontWeight: 900, fontSize: size, lineHeight: 1.06, height: size * 0.98, letterSpacing: size * -0.012, background: `${THREADS}, ${face}`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextStroke: row.gold ? "1.5px rgba(150,96,8,.55)" : "1.5px rgba(120,104,78,.45)", maskImage: mask, WebkitMaskImage: mask }}>{row.text}</div>
    </div>
  );
};

const Hook: React.FC = () => {
  const t = useTime(), h = HOOKS.find((x) => t >= x.from && t < x.to);
  if (!h) return null;
  const sub = h.subAt ?? h.from + 0.2, last = h.rows[h.rows.length - 1], at = last.at ?? h.from, still = at < 0, sum = [...last.text].reduce((a, c) => a + wide(c), 0), width = Math.min(960, sum * Math.min(last.size ?? 170, 984 / sum) * 0.97);
  return (
    <div style={{ position: "absolute", top: h.top ?? 150, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      {h.rows.map((r) => <Line key={r.text} row={r} t={t} hook={h} />)}
      <Seam width={width} sewn={still ? 1 : easeOut(t, at, at + 0.55, 1.5)} gone={ramp(t, h.to - 0.2, h.to - 0.01)} away={still ? 1 : ramp(t, at + 0.42, at + 0.72)} />
      {h.sub ? <div style={{ fontFamily: inter, fontWeight: 750, fontSize: 48, marginTop: -8, color: IVORY, textShadow: SHADOW, whiteSpace: "nowrap", opacity: ramp(t, sub, sub + 0.18) * (1 - ramp(t, h.to - 0.16, h.to - 0.02)) }}>{h.sub}</div> : null}
    </div>
  );
};

/** Names on the map: they hang on their places while the camera moves (labels.json is written by `lens sound`). */
type Spots = Record<string, { from: number; at: number[][] }>;
const NAMES: { key: string; text: string; from: number; to: number; size: number; dy: number }[] = [
  { key: "everest", text: "EVEREST", from: 10.1, to: 12.86, size: 50, dy: -120 },
  { key: "jerusalem", text: "JERUSALEM", from: 11.3, to: 12.86, size: 50, dy: 92 },
];
const MapNames: React.FC = () => {
  const frame = useCurrentFrame(), t = useTime();
  return (
    <AbsoluteFill>
      {NAMES.map((n) => {
        const s = (labels as Spots)[n.key], p = s?.at[Math.round(frame) - s.from], o = during(t, n.from, n.to, 0.22, 0.14);
        if (!p || o <= 0) return null;
        const x = p[0] * 1080, y = p[1] * 1920, up = -n.dy * easeOut(t, n.from, n.from + 0.35), left = clamp(x, 236, 860);
        return (
          <React.Fragment key={n.key}>
            <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o }}><line x1={x} y1={y} x2={x} y2={y - up - 34 * Math.sign(n.dy)} stroke="#fff6de" strokeWidth={4} /><circle cx={x} cy={y} r={9} fill={GOLD} stroke="#4a3006" strokeWidth={3} /></svg>
            <div style={{ position: "absolute", left, top: y - up, translate: "-50% -50%", opacity: o, fontFamily: montserrat, fontWeight: 850, fontSize: n.size, letterSpacing: n.size * lerp(0.4, 0.12, easeOut(t, n.from, n.from + 0.6)), color: "#fff8e6", textShadow: "0 2px 10px rgba(20,12,0,.95), 0 0 26px rgba(20,12,0,.8)", whiteSpace: "nowrap" }}>{n.text}</div>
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
  })
  .reduce<{ from: number; to: number; words: { text: string; at: number }[] }[]>((all, c) => {        // where he speaks fast, the last word of a card still gets a fifth of a second
    const last = all[all.length - 1];
    if (last && c.from - last.to < 0.1) last.to = Math.max(last.to, last.words[last.words.length - 1].at + 0.2);
    const from = last ? Math.max(c.from, last.to + 0.03) : c.from;
    return [...all, { ...c, from, words: c.words.map((w) => ({ ...w, at: Math.max(w.at, from) })) }];
  }, []);

/** The narration, a card at a time and a word at a time. Times come from audio/voice.py. */
const Captions: React.FC = () => {
  const t = useTime(), card = CARDS.find((c) => t >= c.from - 0.03 && t < c.to);
  if (!card) return null;
  return (
    <AbsoluteFill style={{ top: 1318, height: 260, alignItems: "center", justifyContent: "center", opacity: 1 - ramp(t, card.to - 0.1, card.to) }}>
      <div style={{ width: 920, textAlign: "center", textWrap: "balance", fontFamily: montserrat, fontWeight: 850, fontSize: 92, lineHeight: 1.08, letterSpacing: -2, color: "white", textShadow: SHADOW }}>
        {card.words.map((w, i) => {
          const k = easeOut(t, w.at - 0.03, w.at + 0.17);
          return (
            <React.Fragment key={i}>
              {i ? " " : null}
              <span style={{ display: "inline-block", color: (w as { gold?: boolean }).gold ? GOLD : undefined, opacity: clamp(k * 1.6), translate: `0 ${(1 - k) * 20}px`, scale: String(lerp(0.88, 1, k)) }}>{w.text}</span>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Bright scenes: a dark band behind the caption would be seen there. */
const BRIGHT = [[M.peak, M.page], [M.ship + 0.4, M.hold], [M.sands, M.bethany]];

/** Darkens the picture just enough behind the words. */
const Veil: React.FC = () => {
  const t = useTime(), bright = Math.max(...BRIGHT.map(([a, b]) => during(t, a, b, 0.1, 0.1))), low = Math.max(0, ...CARDS.map((c) => during(t, c.from - 0.05, c.to, 0.2, 0.2))) * (1 - 0.6 * bright), h = HOOKS.find((x) => t >= x.from - 0.1 && t < x.to), k = h ? (h.from < 0 ? 1 : ramp(t, h.from - 0.1, h.from + 0.25)) * (1 - ramp(t, h.to - 0.2, h.to)) : 0, mid = h ? (((h.top ?? 150) + 90 * h.rows.length + 60) / 1920) * 100 : 0;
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
