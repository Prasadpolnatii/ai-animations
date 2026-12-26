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

/** One row of a title. `at`: when the light reaches it (default: with the hook); before zero: it already stands there. */
type Row = { text: string; gold?: boolean; size?: number; at?: number };
/** Every letter O of a title is the Moon, in the shape it has in that scene. */
type Phase = "full" | "half" | "dark" | "ring" | "eyes";
type HookSpec = { from: number; to: number; top?: number; moon?: Phase; rows: Row[]; sub?: string; subAt?: number };

/** A new reason to keep watching, at least every five seconds. Never two at once. */
export const HOOKS: HookSpec[] = [
  { from: -1, to: 1.62, top: 150, rows: [{ text: "12 MEN", gold: true, size: 236 }, { text: "WALKED ON ME", size: 150 }] },
  { from: 2.42, to: 3.88, top: 236, rows: [{ text: "1 MAN", gold: true, size: 230 }, { text: "WALKED ON WATER", size: 130, at: 2.96 }], sub: "Matthew 14:25", subAt: 3.2 },
  { from: 5.42, to: 6.86, top: 150, rows: [{ text: "THE FAITHFUL", size: 150 }, { text: "WITNESS", gold: true, size: 214, at: 5.62 }], sub: "the Moon \u00b7 Psalm 89:37", subAt: 5.9 },
  { from: 7.36, to: 8.5, top: 150, moon: "dark", rows: [{ text: "LIGHTS", size: 210 }, { text: "OFF", gold: true, size: 300, at: 7.6 }], sub: "over 3,000 years back", subAt: 7.8 },
  { from: 11.3, to: 13.05, top: 140, rows: [{ text: "OUT OF EGYPT", gold: true, size: 160 }, { text: "IN ONE NIGHT", size: 160, at: 12.0 }], sub: "Exodus 12:42", subAt: 12.2 },
  { from: 14.36, to: 15.3, top: 96, rows: [{ text: "FULL MOON", gold: true, size: 190 }], sub: "every Passover", subAt: 14.6 },
  { from: 16.3, to: 18.05, top: 1190, moon: "half", rows: [{ text: "THE SEA", size: 176 }, { text: "OPENED", gold: true, size: 210, at: 16.55 }], sub: "a few nights later \u00b7 Exodus 14:21", subAt: 16.9 },
  { from: 20.8, to: 21.72, top: 130, moon: "half", rows: [{ text: "STOP!", gold: true, size: 330 }], sub: "Joshua 10:12" },
  { from: 21.84, to: 23.2, top: 130, moon: "half", rows: [{ text: "SO I", size: 190 }, { text: "STOPPED", gold: true, size: 210, at: 22.1 }], sub: "Joshua 10:13", subAt: 22.3 },
  { from: 26.16, to: 27.84, top: 1220, moon: "dark", rows: [{ text: "NOT THE", size: 170 }, { text: "BRIGHTEST", gold: true, size: 176, at: 26.34 }], sub: "Luke 2:9", subAt: 26.6 },
  { from: 30.16, to: 31.62, top: 560, rows: [{ text: "FULL MOON", size: 170 }, { text: "AGAIN", gold: true, size: 236, at: 30.86 }], sub: "the night of Passover", subAt: 31.0 },
  { from: 33.46, to: 34.52, top: 150, rows: [{ text: "THEY", size: 200 }, { text: "SLEPT", gold: true, size: 236, at: 33.7 }], sub: "Matthew 26:40", subAt: 33.8 },
  { from: 34.62, to: 35.8, top: 420, rows: [{ text: "I DIDN\u2019T", gold: true, size: 230 }] },
  { from: 37.84, to: 39.5, top: 700, rows: [{ text: "THE SUN", size: 190 }, { text: "WENT DARK", gold: true, size: 168, at: 38.06 }], sub: "Luke 23:45", subAt: 38.4 },
  { from: 40.88, to: 41.52, top: 190, rows: [{ text: "ECLIPSE?", size: 200 }] },
  { from: 41.6, to: 42.42, top: 190, rows: [{ text: "IT WASN\u2019T", size: 176 }, { text: "ME", gold: true, size: 300, at: 41.84 }] },
  { from: 43.26, to: 45.24, top: 200, rows: [{ text: "OTHER SIDE", size: 172 }, { text: "OF THE EARTH", gold: true, size: 150, at: 43.7 }] },
  { from: 47.22, to: 48.86, top: 130, rows: [{ text: "HE WALKED", size: 172 }, { text: "OUT", gold: true, size: 330, at: 47.46 }], sub: "John 20", subAt: 47.9 },
  { from: 49.54, to: 50.3, top: 170, moon: "dark", rows: [{ text: "NOBODY", size: 206 }, { text: "SAW IT", size: 206, at: 49.72 }] },
  { from: 50.38, to: 51.5, top: 170, rows: [{ text: "I DID", gold: true, size: 330 }] },
  { from: 51.96, to: 53.3, top: 130, moon: "dark", rows: [{ text: "NO LIGHT", size: 190 }, { text: "OF MY OWN", size: 170, at: 52.5 }] },
  { from: 53.4, to: 54.96, top: 110, rows: [{ text: "I ONLY", size: 200 }, { text: "REFLECT", gold: true, size: 214, at: 53.7 }] },
  { from: 57.34, to: 58.1, top: 1370, moon: "eyes", rows: [{ text: "LOOK UP", gold: true, size: 230 }, { text: "TONIGHT", size: 190, at: 57.56 }] },
  { from: 59.34, to: 60.86, top: 150, rows: [{ text: "COMMENT:", size: 120 }, { text: "I\u2019M A WITNESS", gold: true, size: 150, at: 59.6 }] },
];

const wide = (c: string) => (c === "O" ? 0.80 : ((widths as Record<string, number>)[c] ?? 0.7) - 0.012);

/** The Moon as a letter: as high as a capital, with its seas; lit fully, half, or not at all. */
const MoonO: React.FC<{ size: number; phase: Phase; gold?: boolean; gaze: number; id: string }> = ({ size, phase, gold, gaze, id }) => {
  const d = size * 0.745, sea = gold ? "#b98a1c" : "#97a1b5", up = phase === "eyes" ? -15 * gaze : 0, dark = phase === "dark" || phase === "ring";
  return (
    <span style={{ display: "inline-block", width: size * wide("O"), height: d, verticalAlign: "baseline", position: "relative", top: size * 0.012 }}>
      <svg viewBox="-4 -4 108 108" style={{ position: "absolute", left: size * 0.012, top: 0, width: d * 1.04, height: d * 1.04 }}>
        <defs>
          <radialGradient id={`${id}g`} cx="38%" cy="34%" r="75%">{gold ? <><stop offset="0" stopColor="#fff3bf" /><stop offset=".5" stopColor="#f6cb45" /><stop offset="1" stopColor="#c98f12" /></> : <><stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#e9edf5" /><stop offset="1" stopColor="#aab4c8" /></>}</radialGradient>
          <clipPath id={`${id}c`}><path d={phase === "half" ? "M50 0 A50 50 0 0 0 50 100 A4 50 0 0 0 50 0 Z" : "M50 0 A50 50 0 1 0 50 100 A50 50 0 1 0 50 0 Z"} /></clipPath>
        </defs>
        <circle cx="50" cy="50" r="49" fill={dark ? "rgba(6,9,18,.92)" : "rgba(20,28,48,.72)"} stroke={dark ? (gold ? "#f6cb45" : "#f2f5fb") : "rgba(230,238,255,.45)"} strokeWidth={dark ? 5.5 : 1.6} />
        {dark ? null : (
          <g clipPath={`url(#${id}c)`}>
            <circle cx="50" cy="50" r="50" fill={`url(#${id}g)`} />
            <g fill={sea} opacity={phase === "eyes" ? 0.9 : 0.5} transform={`translate(0 ${up})`}>
              {phase === "eyes" ? <circle cx="50" cy="50" r="24" fill="#2a2412" /> : <><ellipse cx="33" cy="33" rx="15" ry="12" /><ellipse cx="55" cy="27" rx="10" ry="8" /><ellipse cx="68" cy="40" rx="9" ry="10" /><ellipse cx="25" cy="56" rx="11" ry="15" /><ellipse cx="46" cy="62" rx="9" ry="7" /><circle cx="60" cy="80" r="4" /></>}
              {phase === "eyes" ? <circle cx="58" cy="41" r="7" fill="#fff8dc" /> : null}
            </g>
          </g>
        )}
      </svg>
    </span>
  );
};

/** One row, lit from left to right, the way the sun comes up over the Moon; and it goes dark the same way. */
const Line: React.FC<{ row: Row; t: number; hook: HookSpec; n: number }> = ({ row, t, hook, n }) => {
  const at = row.at ?? hook.from, still = at < 0, letters = [...row.text], sum = letters.reduce((a, c) => a + wide(c), 0), size = Math.min(row.size ?? 170, 984 / sum);
  const lit = still ? 1.4 : 1.4 * easeOut(t, at - 0.02, at + 0.42, 2.2), out = 1.4 * ramp(t, hook.to - 0.2, hook.to - 0.01), pop = still ? 1 : lerp(0.94, 1, easeOut(t, at, at + 0.4)), dim = still ? 0 : ramp(t, at - 0.04, at + 0.05) * (1 - ramp(t, at + 0.2, at + 0.4));
  const face = row.gold ? "linear-gradient(176deg, #fff0b0 8%, #f7cd49 46%, #d89a14 92%)" : "linear-gradient(176deg, #ffffff 10%, #eef2f9 52%, #b7c1d6 94%)";
  const glyphs = (shade: boolean) => letters.map((c, i) => c === "O" ? <MoonO key={i} size={size} gold={row.gold} id={`m${n}${i}${shade ? "s" : ""}`} phase={shade ? "dark" : hook.moon ?? "full"} gaze={easeOut(t, 57.62, 57.9)} /> : (
    <span key={i} style={{ display: "inline-block", width: size * wide(c), textAlign: "center", ...(shade ? { color: "rgba(150,170,214,.35)" } : { background: face, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }) }}>{c === " " ? "\u00a0" : c}</span>
  ));
  const edge = (x: number) => `${(x * 100 - 20).toFixed(1)}%`, soft = (x: number) => `${(x * 100).toFixed(1)}%`;
  const mask = out > 0 ? `linear-gradient(100deg, transparent ${edge(out)}, #000 ${soft(out)})` : `linear-gradient(100deg, #000 ${edge(lit)}, transparent ${soft(lit)})`;
  const base: React.CSSProperties = { whiteSpace: "nowrap", fontFamily: montserrat, fontWeight: 900, fontSize: size, lineHeight: 1.06, height: size * 0.98 };
  return (
    <div style={{ position: "relative", scale: String(pop), filter: "drop-shadow(0 5px 9px rgba(0,0,0,.62)) drop-shadow(0 0 30px rgba(0,0,0,.5))" }}>
      {dim > 0 ? <div style={{ ...base, position: "absolute", inset: 0, opacity: dim }}>{glyphs(true)}</div> : null}
      <div style={{ ...base, maskImage: mask, WebkitMaskImage: mask }}>{glyphs(false)}</div>
    </div>
  );
};

const Hook: React.FC = () => {
  const t = useTime(), k = HOOKS.findIndex((x) => t >= x.from && t < x.to), h = HOOKS[k];
  if (!h) return null;
  const sub = h.subAt ?? h.from + 0.2;
  return (
    <div style={{ position: "absolute", top: h.top ?? 150, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      {h.rows.map((r, i) => <Line key={r.text} row={r} t={t} hook={h} n={k * 10 + i} />)}
      {h.sub ? <div style={{ fontFamily: inter, fontWeight: 750, fontSize: 48, marginTop: 14, color: IVORY, textShadow: SHADOW, whiteSpace: "nowrap", opacity: ramp(t, sub, sub + 0.18) * (1 - ramp(t, h.to - 0.16, h.to - 0.02)) }}>{h.sub}</div> : null}
    </div>
  );
};

/** Names on the map: they hang on their places while the camera moves (labels.json is written by `lens sound`). */
type Spots = Record<string, { from: number; at: number[][] }>;
const NAMES: { key: string; text: string; from: number; to: number; size?: number; gold?: boolean; dy?: number }[] = [
  { key: "egypt", text: "EGYPT", from: 9.45, to: 10.84, size: 50, gold: true },
  { key: "redsea", text: "RED SEA", from: 9.62, to: 10.84, size: 30 },
  { key: "sinai", text: "SINAI", from: 9.74, to: 10.84, size: 32 },
  { key: "canaan", text: "CANAAN", from: 9.86, to: 10.84, size: 36 },
  { key: "jerusalem", text: "JERUSALEM", from: 55.3, to: 56.94, size: 46, gold: true, dy: -58 },
];
const MapNames: React.FC = () => {
  const frame = useCurrentFrame(), t = useTime();
  return (
    <AbsoluteFill>
      {NAMES.map((n) => {
        const s = (labels as Spots)[n.key], p = s?.at[Math.round(frame) - s.from], o = during(t, n.from, n.to, 0.22, 0.14);
        if (!p || o <= 0) return null;
        return <div key={n.key} style={{ position: "absolute", left: p[0] * 1080, top: p[1] * 1920 + (n.dy ?? 0), translate: "-50% -50%", opacity: o, fontFamily: montserrat, fontWeight: 800, fontSize: n.size ?? 36, letterSpacing: (n.size ?? 36) * lerp(0.5, 0.26, easeOut(t, n.from, n.from + 0.7)), color: n.gold ? GOLD : "#f3f7ff", textShadow: "0 2px 10px rgba(0,8,30,.95), 0 0 26px rgba(0,8,30,.85)", whiteSpace: "nowrap" }}>{n.text}</div>;
      })}
    </AbsoluteFill>
  );
};

/** A caption leaves before a title arrives, and waits until one has gone: never two texts at once. */
const CARDS = captions.map((c) => {
  const from = Math.max(c.from, ...HOOKS.filter((h) => h.from < c.from && h.to > c.from).map((h) => h.to));
  return { from, to: Math.min(c.to, ...HOOKS.filter((h) => h.from > c.from).map((h) => h.from - 0.04)), words: c.words.map((w) => ({ ...w, at: Math.max(w.at, from) })) };
});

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
              <span style={{ display: "inline-block", color: w.gold ? GOLD : undefined, opacity: clamp(k * 1.6), translate: `0 ${(1 - k) * 20}px`, scale: String(lerp(0.88, 1, k)) }}>{w.text}</span>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Scenes by daylight, and the Moon close by: a dark band behind the caption would be seen there. */
const BRIGHT = [[M.disc, M.turn], [M.hail, M.night], [M.noon, M.dark + 0.4]];

/** Darkens the picture just enough behind the words. */
const Veil: React.FC = () => {
  const t = useTime(), bright = Math.max(...BRIGHT.map(([a, b]) => during(t, a, b, 0.1, 0.1))), low = Math.max(0, ...CARDS.map((c) => during(t, c.from - 0.05, c.to, 0.2, 0.2))) * (1 - 0.72 * bright), h = HOOKS.find((x) => t >= x.from - 0.1 && t < x.to), k = h ? (h.from < 0 ? 1 : ramp(t, h.from - 0.1, h.from + 0.25)) * (1 - ramp(t, h.to - 0.2, h.to)) : 0, mid = h ? (((h.top ?? 150) + 210) / 1920) * 100 : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(6,8,14,0) 58%, rgba(6,8,14,${0.4 * low}) 70%, rgba(6,8,14,${0.46 * low}) 80%, rgba(6,8,14,${0.1 * low}) 94%, rgba(6,8,14,0) 100%)` }} />
      {h ? <AbsoluteFill style={{ background: `radial-gradient(130% 21% at 50% ${mid}%, rgba(6,8,16,${0.5 * k}) 0%, rgba(6,8,16,${0.36 * k}) 45%, rgba(6,8,16,0) 100%)` }} /> : null}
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
