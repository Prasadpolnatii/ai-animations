import React from "react";
import { AbsoluteFill } from "remotion";
import captions from "./captions.json";
import { inter, montserrat, oswald } from "./fonts";
import { clamp, during, easeOut, lerp, M, ramp, useTime } from "./time";

const GOLD = "#F5C736";
const IVORY = "#fff3df";
const SHADOW = "0 4px 20px rgba(0,0,0,.85), 0 2px 5px rgba(0,0,0,.75), 0 0 54px rgba(0,0,0,.55)";
const LIFT = "drop-shadow(0 5px 8px rgba(0,0,0,.75)) drop-shadow(0 0 34px rgba(0,0,0,.6))";

type Line = { text: string; gold?: boolean; size?: number; at?: number };
type HookSpec = { from: number; to: number; top?: number; lines: Line[] };

/** A new reason to keep watching, at least every five seconds. Never two at once. */
const HOOKS: HookSpec[] = [
  { from: -1, to: 1.92, lines: [{ text: "12 SKELETONS", gold: true, size: 124 }, { text: "UNDER THIS", size: 148 }] },
  { from: M.cup + 0.12, to: M.cup + 1.18, lines: [{ text: "THE HOLY", size: 132 }, { text: "GRAIL?", gold: true, size: 176 }] },
  { from: M.carve + 0.1, to: M.carve + 1.58, lines: [{ text: "NOBODY", gold: true, size: 178 }, { text: "BUILT THIS", size: 142 }] },
  { from: M.map + 0.12, to: M.map + 1.2, lines: [{ text: "THE WAY IN?", gold: true, size: 134 }] },
  { from: M.reveal + 0.72, to: M.coin - 0.03, lines: [{ text: "WHO WAS", size: 142 }, { text: "IT FOR?", gold: true, size: 178 }] },
  { from: 31.7, to: 33.95, lines: [{ text: "HUNTING", size: 150, at: 31.7 }, { text: "ONE MAN", gold: true, size: 168, at: 32.2 }] },
  { from: M.city + 0.14, to: M.gate + 0.3, lines: [{ text: "EVERY GATE", size: 134 }, { text: "GUARDED", gold: true, size: 162, at: 35.0 }] },
  { from: M.window + 0.18, to: M.window + 1.95, lines: [{ text: "ONLY ONE", size: 140 }, { text: "WAY OUT", gold: true, size: 168, at: 39.45 }] },
  { from: M.basket + 0.1, to: M.basket + 1.4, lines: [{ text: "THE", size: 110 }, { text: "ESCAPE", gold: true, size: 186 }] },
  { from: 48.32, to: M.letters - 0.02, lines: [{ text: "THAT MAN WAS", size: 100 }, { text: "PAUL", gold: true, size: 268, at: 48.98 }] },
  { from: 58.72, to: M.ask - 0.12, top: 300, lines: [{ text: "THE MAN HE", size: 128 }, { text: "COULDN'T", gold: true, size: 158, at: 59.18 }, { text: "CATCH", gold: true, size: 200, at: 59.48 }] },
  { from: M.ask + 0.3, to: M.ask + 3.4, lines: [{ text: "WOULD YOU", size: 142 }, { text: "GET IN?", gold: true, size: 190, at: 61.45 }] },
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
      <span style={{ padding: "0 14px", ...(line.gold ? goldFace(since) : { color: "white" }) }}>{line.text}</span>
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
    </div>
  );
};

type TagSpec = { from: number; to: number; top?: number; text: string; sub?: string; gold?: boolean };
/** Small facts. Each has the top of the picture to itself. */
const TAGS: TagSpec[] = [
  { from: M.cup + 1.24, to: M.grail - 0.02, text: "Really a broken jug", gold: true },
  { from: M.grail + 0.5, to: M.carve - 0.12, text: "The Last Crusade", sub: "1989 film, shot right here" },
  { from: 13.62, to: M.map - 0.05, text: "39 metres tall", sub: "cut from one cliff", gold: true },
  { from: M.run + 0.3, to: M.reveal - 0.15, text: "1.2 km long", sub: "as narrow as 3 metres", gold: true },
  { from: 23.32, to: M.verse - 0.18, text: "King Aretas IV", sub: "9 BC – AD 40", gold: true },
  { from: M.north + 0.15, to: 31.6, text: "364 km", sub: "Petra to Damascus", gold: true },
  { from: M.gate + 0.42, to: M.window - 0.1, text: "Acts 9:24", gold: true },
  { from: M.moon + 0.66, to: M.down + 0.62, text: "Acts 9:25", gold: true },
  { from: M.king + 0.3, to: 58.6, text: "So who won?", gold: true },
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

/** Twelve, counted in pairs as each pair of lamps comes on. */
const Count: React.FC = () => {
  const t = useTime();
  const first = M.dive + 0.2;
  const show = during(t, first, M.cup - 0.42, 0.05, 0.16);
  if (show <= 0) return null;
  const n = Math.min(6, 1 + Math.floor((t - first) / 0.2 + 1e-4));
  const beat = t - first - (n - 1) * 0.2;
  const k = easeOut(beat, 0, 0.16);
  return (
    <div style={{ position: "absolute", top: 640, left: 0, right: 0, textAlign: "center", opacity: show }}>
      <div style={{ fontFamily: montserrat, fontWeight: 900, fontSize: n === 6 ? 440 : 330, lineHeight: 0.9, letterSpacing: -16, filter: LIFT, scale: String(lerp(n === 6 ? 1.45 : 1.22, 1, k)), fontVariantNumeric: "tabular-nums" }}>
        <span style={{ padding: "0 30px", ...goldFace(n === 6 ? beat : 9) }}>{n * 2}</span>
      </div>
      <div style={{ fontFamily: inter, fontWeight: 750, fontSize: 52, marginTop: 22, color: "white", textShadow: SHADOW, opacity: ramp(t, first + 1.15, first + 1.35) }}>found in 2024</div>
    </div>
  );
};

/** Thirteen letters, counted as they land. */
const Letters: React.FC = () => {
  const t = useTime();
  const first = M.letters + 0.75 + 0.75;
  const show = during(t, first - 0.05, M.king - 0.05, 0.08, 0.16);
  if (show <= 0) return null;
  const landed = clamp(Math.floor((t - first) / 0.155 + 1), 1, 13);
  const beat = t - (first + (landed - 1) * 0.155);
  return (
    <div style={{ position: "absolute", top: 196, left: 0, right: 0, textAlign: "center", opacity: show, textShadow: SHADOW }}>
      <div style={{ fontFamily: montserrat, fontWeight: 900, fontSize: 210, lineHeight: 0.92, letterSpacing: -8, color: GOLD, fontVariantNumeric: "tabular-nums", scale: String(lerp(1.12, 1, easeOut(beat, 0, 0.14))) }}>{landed}</div>
      <div style={{ fontFamily: inter, fontWeight: 750, fontSize: 46, marginTop: 8, color: "white" }}>of the 27 New Testament books</div>
    </div>
  );
};

/** Where to find it, in the channel's gold pill. */
const Pill: React.FC<{ from: number; to: number; top: number; children: string }> = ({ from, to, top, children }) => {
  const t = useTime();
  const show = during(t, from, to, 0.25, 0.18);
  if (show <= 0) return null;
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: show, translate: `0 ${(1 - show) * 16}px` }}>
      <div style={{ fontFamily: inter, fontWeight: 800, fontSize: 46, color: "#1b0d08", background: GOLD, padding: "16px 40px", borderRadius: 60, boxShadow: "0 8px 30px rgba(0,0,0,.45)" }}>{children}</div>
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
  const top = Math.max(busy(HOOKS), busy(TAGS), during(t, M.letters + 1.3, M.king, 0.3));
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
    <Count />
    <Letters />
    <Tag />
    <Hook />
    <Pill from={28.02} to={M.north - 0.08} top={1400}>2 Corinthians 11:32</Pill>
    <Pill from={M.ask + 1.9} to={M.ask + 3.4} top={1430}>Yes or no? Tell me.</Pill>
    <Captions />
    <Watermark />
  </AbsoluteFill>
);
