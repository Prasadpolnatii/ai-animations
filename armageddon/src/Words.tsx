import React from "react";
import { AbsoluteFill } from "remotion";
import captions from "./captions.json";
import { inter, montserrat, oswald } from "./fonts";
import { clamp, during, easeOut, lerp, M, ramp, useTime } from "./time";

const GOLD = "#F5C736";
const IVORY = "#fff3df";
const SHADOW = "0 4px 20px rgba(0,0,0,.85), 0 2px 5px rgba(0,0,0,.75), 0 0 54px rgba(0,0,0,.55)";
const LIFT = "drop-shadow(0 5px 8px rgba(0,0,0,.75)) drop-shadow(0 0 34px rgba(0,0,0,.6))";

type Line = { text: string; gold?: boolean; size?: number; at?: number; color?: string };
type HookSpec = { from: number; to: number; top?: number; lines: Line[]; sub?: string };

/** A new reason to keep watching, at least every five seconds. Never two at once. */
const HOOKS: HookSpec[] = [
  { from: -1, to: M.hill - 0.12, lines: [{ text: "ARMAGEDDON", gold: true, size: 122 }, { text: "IS A REAL PLACE", size: 102 }] },
  { from: M.hill + 0.1, to: M.count - 0.1, lines: [{ text: "THIS ISN'T", size: 134 }, { text: "A HILL", gold: true, size: 206 }] },
  { from: M.why + 0.1, to: M.sides - 0.15, top: 164, lines: [{ text: "WHY HERE?", gold: true, size: 150 }] },
  { from: 12.42, to: M.armies - 0.12, lines: [{ text: "ONE ROAD", size: 158 }, { text: "FOR EVERY ARMY", gold: true, size: 102, at: 12.95 }] },
  { from: 16.12, to: 16.92, lines: [{ text: "PHARAOH", gold: true, size: 172 }], sub: "about 1457 BC" },
  { from: 16.98, to: 17.96, lines: [{ text: "CRUSADERS", size: 142 }], sub: "AD 1183" },
  { from: 18.03, to: M.battle - 0.03, lines: [{ text: "NAPOLEON", color: "#a9d2ff", size: 158 }], sub: "1799" },
  { from: M.battle + 0.14, to: M.world - 0.22, lines: [{ text: "30+", gold: true, size: 300 }, { text: "BATTLES", size: 158, at: 19.5 }], sub: "in 4,000 years" },
  { from: M.world + 0.5, to: 24.15, lines: [{ text: "THE LAST", size: 146 }, { text: "BATTLE?", gold: true, size: 188, at: 22.6 }] },
  { from: M.up + 0.14, to: 28.3, lines: [{ text: "LOOK UP", gold: true, size: 196 }] },
  { from: 28.62, to: M.brow - 0.1, lines: [{ text: "JESUS'", size: 168 }, { text: "HOMETOWN", gold: true, size: 146, at: 28.86 }] },
  { from: 34.22, to: M.dig - 0.3, lines: [{ text: "THE PRINCE", size: 140 }, { text: "OF PEACE", gold: true, size: 178, at: 34.62 }] },
  { from: M.dig + 0.12, to: 39.62, lines: [{ text: "2005", gold: true, size: 330 }], sub: "a prison yard near Megiddo" },
  { from: 42.35, to: M.words - 0.35, lines: [{ text: "1,800", gold: true, size: 250 }, { text: "YEARS OLD", size: 146, at: 42.75 }] },
  { from: 46.35, to: 47.85, lines: [{ text: "WHAT DOES", size: 138 }, { text: "IT SAY?", gold: true, size: 184 }] },
  { from: 48.0, to: M.end - 0.1, top: 200, lines: [{ text: "GOD", gold: true, size: 210 }, { text: "JESUS", gold: true, size: 210, at: 48.84 }, { text: "CHRIST", gold: true, size: 210, at: 49.16 }] },
  { from: 51.4, to: 53.65, lines: [{ text: "SO WHO WINS", size: 124, at: 51.4 }, { text: "ARMAGEDDON?", gold: true, size: 114, at: 52.05 }] },
  { from: 56.05, to: 99, lines: [{ text: "SAY HIS NAME", gold: true, size: 124 }], sub: "in the comments" },
];

/** Gold that catches the light once as it lands. */
const goldFace = (since: number): React.CSSProperties => {
  const shine = lerp(-60, 160, clamp(since / 0.75));
  return {
    backgroundImage: `linear-gradient(105deg, transparent ${shine - 16}%, rgba(255,255,255,.95) ${shine}%, transparent ${shine + 16}%), linear-gradient(180deg, #ffe48a 0%, ${GOLD} 45%, #d99a16 100%)`,
    backgroundClip: "text",
    WebkitBackgroundClip: "text",
    color: "transparent",
  };
};

/** One line of a hook. It drops in from close to the lens, tilts flat and settles. */
const Slam: React.FC<{ line: Line; t: number; from: number }> = ({ line, t, from }) => {
  const at = line.at ?? from;
  const k = from < 0 ? 1 : easeOut(t, at - 0.02, at + 0.2);
  if (k <= 0) return null;
  const since = from < 0 ? t - 0.1 : t - at;
  const jolt = from < 0 ? 0 : Math.exp(-Math.max(0, since - 0.18) * 14) * Math.sin(since * 60) * 5 * (since > 0.18 ? 1 : 0);
  return (
    <div
      style={{
        fontFamily: montserrat,
        fontWeight: 900,
        fontSize: line.size ?? 150,
        lineHeight: 0.98,
        letterSpacing: -4,
        whiteSpace: "nowrap",
        opacity: clamp(k * 1.5),
        filter: `${LIFT} blur(${(1 - k) * 14}px)`,
        transform: `perspective(900px) translateY(${jolt}px) rotateX(${(1 - k) * 48}deg) scale(${lerp(1.65, 1, k)})`,
      }}
    >
      <span style={{ padding: "0 14px", ...(line.gold ? goldFace(since) : { color: line.color ?? "white" }) }}>{line.text}</span>
    </div>
  );
};

const Hook: React.FC = () => {
  const t = useTime();
  const h = HOOKS.find((x) => t >= x.from && t < x.to);
  if (!h) return null;
  const gone = ramp(t, h.to - 0.14, h.to);
  return (
    <div style={{ position: "absolute", top: h.top ?? 236, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, opacity: 1 - gone, transform: `scale(${lerp(1, 0.94, gone)}) translateY(${-18 * gone}px)` }}>
      {h.lines.map((l) => (
        <Slam key={l.text} line={l} t={t} from={h.from} />
      ))}
      {h.sub ? <div style={{ fontFamily: inter, fontWeight: 750, fontSize: 52, marginTop: 14, color: IVORY, textShadow: SHADOW, opacity: ramp(t, h.from + 0.18, h.from + 0.36) }}>{h.sub}</div> : null}
    </div>
  );
};

type TagSpec = { from: number; to: number; top?: number; text: string; sub?: string; gold?: boolean };
/** Small facts. Each has the top of the picture to itself. */
const TAGS: TagSpec[] = [
  { from: 24.45, to: M.up - 0.2, text: "Revelation 16:16", gold: true },
  { from: M.brow + 0.55, to: M.prince - 0.12, top: 216, text: "The real view", sub: "from the ridge above Nazareth", gold: true },
];
const Tag: React.FC = () => {
  const t = useTime();
  const g = TAGS.find((x) => t >= x.from && t < x.to);
  if (!g) return null;
  const show = during(t, g.from, g.to, 0.16, 0.14);
  return (
    <div style={{ position: "absolute", top: g.top ?? 262, left: 0, right: 0, textAlign: "center", opacity: show, translate: `0 ${(1 - show) * -18}px`, textShadow: SHADOW }}>
      <div style={{ fontFamily: montserrat, fontWeight: 900, fontSize: 92, letterSpacing: -2.5, lineHeight: 1.05, color: g.gold ? GOLD : "white", whiteSpace: "nowrap" }}>{g.text}</div>
      {g.sub ? <div style={{ fontFamily: inter, fontWeight: 700, fontSize: 46, letterSpacing: 0, marginTop: 10, color: IVORY }}>{g.sub}</div> : null}
    </div>
  );
};

/** Twenty towns, counted as their lamps come on. */
const Cities: React.FC = () => {
  const t = useTime();
  const show = during(t, M.count, M.why - 0.12, 0.05, 0.16);
  if (show <= 0) return null;
  const n = Math.min(20, 1 + Math.floor((t - M.count) / 0.098 + 1e-4));
  const beat = t - M.count - (n - 1) * 0.098;
  return (
    <div style={{ position: "absolute", top: 176, left: 0, right: 0, textAlign: "center", opacity: show }}>
      <div style={{ fontFamily: montserrat, fontWeight: 900, fontSize: 290, lineHeight: 0.92, letterSpacing: -12, filter: LIFT, scale: String(lerp(n === 20 ? 1.22 : 1.05, 1, easeOut(beat, 0, n === 20 ? 0.22 : 0.09))), fontVariantNumeric: "tabular-nums" }}>
        <span style={{ padding: "0 30px", ...goldFace(n === 20 ? beat : 9) }}>{n}</span>
      </div>
      <div style={{ fontFamily: montserrat, fontWeight: 900, fontSize: 104, letterSpacing: -3, lineHeight: 1, marginTop: 6, color: "white", textShadow: SHADOW }}>CITIES</div>
    </div>
  );
};

/** The narration, a card at a time and a word at a time. Times come from audio/voice.py. */
const Captions: React.FC = () => {
  const t = useTime();
  const card = captions.find((c) => t >= c.from - 0.03 && t < c.to);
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

/** Darkens the picture just enough for the words to read. */
const Veil: React.FC = () => {
  const t = useTime();
  const busy = (list: { from: number; to: number }[]) => Math.max(0, ...list.map((h) => (h.from < 0 ? 1 - ramp(t, h.to - 0.2, h.to) : during(t, h.from - 0.05, h.to, 0.25, 0.25))));
  const top = Math.max(busy(HOOKS), busy(TAGS), during(t, M.count, M.why, 0.2));
  const low = busy(captions);
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, rgba(6,8,14,${0.58 * top}) 0%, rgba(6,8,14,${0.42 * top}) 18%, rgba(6,8,14,${0.12 * top}) 32%, rgba(6,8,14,0) 42%, rgba(6,8,14,0) 56%, rgba(6,8,14,${0.34 * low}) 68%, rgba(6,8,14,${0.46 * low}) 78%, rgba(6,8,14,${0.2 + 0.3 * low}) 100%)`,
      }}
    />
  );
};

/** Channel mark, bottom right. */
const Watermark: React.FC = () => (
  <div style={{ position: "absolute", right: 56, bottom: 62, fontFamily: oswald, fontWeight: 500, fontSize: 34, color: "#fff6e4", opacity: 0.6, textShadow: "0 2px 10px rgba(0,0,0,.6)" }}>@CalledtoServe</div>
);

export const Words: React.FC = () => (
  <AbsoluteFill>
    <Veil />
    <Cities />
    <Tag />
    <Hook />
    <Captions />
    <Watermark />
  </AbsoluteFill>
);
