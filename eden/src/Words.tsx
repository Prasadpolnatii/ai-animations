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

/** A new reason to keep watching, at least every five seconds. Never two at once. The phone's own search ("Garden of Eden"),
 *  the names on the map and the words on the Bible page stand in the pictures (lens/shots.h). */
const HOOKS: HookSpec[] = [
  { from: -1, to: 1.5, top: 190, lines: [{ text: "THE BIBLE", size: 156 }, { text: "GIVES", size: 128 }, { text: "DIRECTIONS", gold: true, size: 138 }] },
  { from: 3.62, to: 4.95, lines: [{ text: "4", gold: true, size: 330 }, { text: "RIVERS", size: 188, at: 4.02 }] },
  { from: 5.05, to: 6.36, lines: [{ text: "2 STILL", gold: true, size: 188 }, { text: "ON EVERY MAP", size: 122, at: 5.5 }] },
  { from: 9.3, to: 10.06, lines: [{ text: "RIVER 3?", gold: true, size: 176 }] },
  { from: 12.0, to: M.space - 0.12, lines: [{ text: "RIVER 4:", size: 158 }, { text: "NOT FOUND", gold: true, size: 146, at: 12.55 }] },
  { from: 16.36, to: M.dune - 0.12, lines: [{ text: "SEEN", size: 168 }, { text: "FROM SPACE", gold: true, size: 142, at: 16.62 }] },
  { from: 20.62, to: M.gold - 0.12, lines: [{ text: "5 KM", gold: true, size: 290 }, { text: "WIDE", size: 200, at: 21.3 }] },
  { from: 24.62, to: M.mine - 0.1, lines: [{ text: "A LAND", size: 172 }, { text: "OF GOLD", gold: true, size: 196, at: 24.98 }], sub: "Genesis 2:11" },
  { from: 29.36, to: M.meet - 0.12, lines: [{ text: "THE CRADLE", size: 142 }, { text: "OF GOLD", gold: true, size: 196, at: 29.78 }], sub: "a real mine in Arabia" },
  { from: 31.72, to: 33.3, lines: [{ text: "ALL 4 ON", size: 164 }, { text: "ONE MAP", gold: true, size: 184, at: 32.4 }] },
  { from: 33.5, to: 34.84, lines: [{ text: "THEY MEET", size: 148 }, { text: "HERE", gold: true, size: 268, at: M.pin }] },
  { from: 34.97, to: M.drain + 0.9, lines: [{ text: "UNDER", size: 178 }, { text: "THE SEA", gold: true, size: 206, at: 35.2 }] },
  { from: 37.72, to: 39.2, lines: [{ text: "THIS SEA", size: 172 }, { text: "WAS LAND", gold: true, size: 158, at: 38.1 }] },
  { from: 39.36, to: M.garden - 0.3, lines: [{ text: "A GREEN", size: 172 }, { text: "VALLEY", gold: true, size: 214, at: 39.72 }] },
  { from: 42.55, to: M.gate - 0.4, lines: [{ text: "WAS IT", size: 172 }, { text: "EDEN?", gold: true, size: 268, at: 42.84 }] },
  { from: 47.32, to: 48.96, lines: [{ text: "THE WAY", size: 178 }, { text: "WAS SHUT", gold: true, size: 162, at: 47.8 }], sub: "Genesis 3:24" },
  { from: M.sword + 0.03, to: M.page - 0.12, lines: [{ text: "A SWORD", size: 164 }, { text: "OF FIRE", gold: true, size: 206, at: 49.5 }] },
  { from: 53.02, to: M.tree - 0.12, lines: [{ text: "THE LAST", size: 158 }, { text: "PAGE", gold: true, size: 268, at: 53.28 }] },
  { from: 55.3, to: M.open - 0.16, lines: [{ text: "IT IS", size: 168 }, { text: "BACK", gold: true, size: 292, at: 55.44 }], sub: "Revelation 22:2" },
  { from: 57.42, to: M.way - 0.12, lines: [{ text: "THE GATES", size: 152 }, { text: "NEVER CLOSE", gold: true, size: 128, at: 57.86 }], sub: "Revelation 21:25" },
  { from: 60.72, to: 62.12, lines: [{ text: "WHO KNOWS", size: 142 }, { text: "THE WAY?", gold: true, size: 176, at: 61.18 }] },
  { from: M.iam, to: M.end - 0.1, lines: [{ text: "I AM", size: 208 }, { text: "THE WAY", gold: true, size: 200, at: 63.38 }], sub: "John 14:6" },
  { from: M.end + 0.1, to: 99, lines: [{ text: "COMMENT:", size: 124 }, { text: "THE WAY", gold: true, size: 200, at: 66.3 }] },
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
  const top = busy(HOOKS);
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
    <Hook />
    <Captions />
    <Watermark />
  </AbsoluteFill>
);
