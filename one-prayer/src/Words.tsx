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
  { from: -1, to: M.light - 0.1, lines: [{ text: "185,000", gold: true, size: 236 }, { text: "SOLDIERS", size: 158 }] },
  { from: M.light, to: M.map - 0.12, lines: [{ text: "VS", size: 128 }, { text: "ONE PRAYER", gold: true, size: 138, at: 2.72 }] },
  { from: M.ram + 0.12, to: M.breach - 0.12, lines: [{ text: "LACHISH", size: 186 }], sub: "the siege ramp still stands" },
  { from: 11.66, to: M.king - 0.1, lines: [{ text: "NEXT:", size: 142 }, { text: "JERUSALEM", gold: true, size: 158, at: 12.1 }] },
  { from: 14.32, to: M.spring - 0.12, lines: [{ text: "KING", size: 142 }, { text: "HEZEKIAH", gold: true, size: 174, at: 14.82 }], sub: "his seal was found in 2009" },
  { from: 17.55, to: M.glass - 0.12, lines: [{ text: "THE WATER", size: 148 }, { text: "IS OUTSIDE", gold: true, size: 154, at: 18.12 }] },
  { from: 20.26, to: 22.62, lines: [{ text: "533 METRES", gold: true, size: 148 }, { text: "OF ROCK", size: 168, at: 20.7 }] },
  { from: 22.8, to: M.voice - 0.4, lines: [{ text: "FROM", size: 142, at: 22.8 }, { text: "BOTH ENDS", gold: true, size: 160, at: 23.55 }] },
  { from: M.listen + 0.02, to: 28.02, lines: [{ text: "LISTEN", size: 206 }] },
  { from: 28.16, to: M.break - 0.06, lines: [{ text: "THEY HEARD", size: 138 }, { text: "A VOICE", gold: true, size: 200, at: 28.5 }] },
  { from: 31.02, to: M.fill + 0.05, lines: [{ text: "THE WATER", size: 146 }, { text: "CAME IN", gold: true, size: 196, at: 31.36 }] },
  { from: 34.42, to: 36.56, lines: [{ text: "SURROUNDED", gold: true, size: 124 }] },
  { from: 36.76, to: M.pray - 0.05, lines: [{ text: "“YOUR GOD", size: 146 }, { text: "CAN'T", gold: true, size: 214, at: 37.18 }, { text: "SAVE YOU”", size: 146, at: 37.6 }] },
  { from: 41.72, to: 43.95, lines: [{ text: "HE PRAYED", gold: true, size: 158 }] },
  { from: M.night + 0.12, to: M.morning - 0.28, lines: [{ text: "ONE", size: 178 }, { text: "NIGHT", gold: true, size: 236, at: 44.8 }] },
  { from: 50.55, to: 52.28, lines: [{ text: "HE WENT", size: 158 }, { text: "HOME", gold: true, size: 230, at: 51.05 }] },
  { from: 53.78, to: 55.62, lines: [{ text: "THE ENEMY'S", size: 126 }, { text: "OWN RECORD", gold: true, size: 134, at: 54.15 }], sub: "now in the British Museum" },
  { from: 57.5, to: M.today - 0.15, lines: [{ text: "LIKE A", size: 142 }, { text: "CAGED BIRD", gold: true, size: 142, at: 57.8 }], sub: "his own words about Hezekiah" },
  { from: 60.55, to: M.pool - 0.14, lines: [{ text: "YOU CAN", size: 146 }, { text: "WALK IT", size: 156, at: 61.62 }, { text: "TODAY", gold: true, size: 214, at: 61.98 }] },
  { from: 63.36, to: 65.72, lines: [{ text: "700 YEARS", gold: true, size: 158 }, { text: "LATER", size: 184, at: 63.95 }] },
  { from: 67.54, to: M.end - 0.12, lines: [{ text: "HE COULD", size: 152 }, { text: "SEE", gold: true, size: 330, at: 67.98 }] },
  { from: 69.94, to: 72.32, lines: [{ text: "SURROUNDED", size: 126 }, { text: "TONIGHT?", gold: true, size: 176, at: 70.42 }] },
  { from: 72.5, to: 99, lines: [{ text: "COMMENT:", size: 118 }, { text: "ONE NIGHT", gold: true, size: 168, at: 72.72 }] },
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
  { from: 48.6, to: M.home - 0.2, text: "2 Kings 19:35", gold: true },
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

/** The towns of Judah, counted as each one lights up on the map (lens/shots.h, townOn). */
const TOWNS = Array.from({ length: 46 }, (_, i) => M.count + 2.35 * (i / 45) ** 0.72);
const COUNTED = M.count + 0.57; // JUDAH stands on the map until then: one text at a time
const Cities: React.FC = () => {
  const t = useTime();
  const show = during(t, COUNTED, M.ram - 0.1, 0.05, 0.16);
  if (show <= 0) return null;
  const n = Math.max(1, TOWNS.filter((x) => t >= x - 1e-4).length);
  const beat = t - TOWNS[n - 1];
  return (
    <div style={{ position: "absolute", top: 176, left: 0, right: 0, textAlign: "center", opacity: show }}>
      <div style={{ fontFamily: montserrat, fontWeight: 900, fontSize: 290, lineHeight: 0.92, letterSpacing: -12, filter: LIFT, scale: String(lerp(n === 46 ? 1.22 : 1.03, 1, easeOut(beat, 0, n === 46 ? 0.22 : 0.05))), fontVariantNumeric: "tabular-nums" }}>
        <span style={{ padding: "0 30px", ...goldFace(n === 46 ? beat : 9) }}>{n}</span>
      </div>
      <div style={{ fontFamily: montserrat, fontWeight: 900, fontSize: 100, letterSpacing: -3, lineHeight: 1, marginTop: 6, color: "white", textShadow: SHADOW }}>CITIES TAKEN</div>
    </div>
  );
};

/** His eyelids: shut under the water, a first blink of light, then open. */
const Lids: React.FC = () => {
  const t = useTime() - M.see;
  if (t < M.wash - M.see || t > 1.3) return null;
  const open = 0.42 * ramp(t, -0.02, 0.2) - 0.34 * ramp(t, 0.26, 0.4) + 0.92 * ramp(t, 0.46, 1.15);
  const half = 1500 * Math.max(0, open);
  const lid = (up: boolean) => {
    const y = (k: number) => 960 + (up ? -1 : 1) * half * k;
    return `M-400,${up ? -600 : 2520} H1480 V${y(0.3)} Q540,${y(1.15)} -400,${y(0.3)} Z`;
  };
  return (
    <svg width={1880} height={2720} viewBox="-400 -400 1880 2720" style={{ position: "absolute", left: -400, top: -400, filter: `blur(${lerp(10, 46, clamp(open))}px)` }}>
      <path d={lid(true)} fill="#050303" />
      <path d={lid(false)} fill="#050303" />
    </svg>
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
  const top = Math.max(busy(HOOKS), busy(TAGS), during(t, COUNTED, M.ram, 0.2));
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
    <Lids />
    <Veil />
    <Cities />
    <Tag />
    <Hook />
    <Captions />
    <Watermark />
  </AbsoluteFill>
);
