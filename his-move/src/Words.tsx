import React from "react";
import { AbsoluteFill } from "remotion";
import captions from "./captions.json";
import { inter, montserrat, oswald } from "./fonts";
import { clamp, during, easeOut, lerp, M, ramp, useTime } from "./time";

const GOLD = "#F5C736";
const IVORY = "#fff3df";
const SHADOW = "0 4px 20px rgba(0,0,0,.85), 0 2px 5px rgba(0,0,0,.75), 0 0 54px rgba(0,0,0,.55)";

/** One row of stones. `at`: when it turns over (default: with the hook); before zero: it already lies there.
 *  `each`: when every single stone turns; `count`: the row counts up to its number. */
type Tone = "ivory" | "gold" | "black";                        // ivory and gold are the other Player's stones, black is the enemy's side
type Row = { text: string; tone?: Tone; size?: number; at?: number; each?: number[]; count?: boolean };
type HookSpec = { from: number; to: number; top?: number; rows: Row[]; sub?: string; subAt?: number; stay?: boolean };

/** A new reason to keep watching, at least every five seconds. Never two at once. INDIA and ETHIOPIA stand on the map itself (lens/play.h). */
export const HOOKS: HookSpec[] = [
  { from: -1, to: 1.16, top: 120, rows: [{ text: "HE ROLLED", size: 150 }, { text: "DICE", tone: "gold", size: 210 }] },
  { from: 1.88, to: 3.3, top: 150, rows: [{ text: "A NATION", size: 150, at: 1.96 }, { text: "WOULD DIE", tone: "black", size: 156, at: 2.36 }] },
  { from: 4.15, to: 5.3, rows: [{ text: "THIS IS IN", size: 140 }, { text: "THE BIBLE", tone: "gold", size: 156, at: 4.55 }] },
  { from: 6.92, to: 8.02, rows: [{ text: "0", tone: "gold", size: 300 }, { text: "TIMES", size: 190, at: 7.18 }], sub: "God, in the Book of Esther", subAt: 7.2 },
  { from: 9.46, to: 11.12, top: 150, rows: [{ text: "127", tone: "gold", size: 270, count: true }, { text: "PROVINCES", size: 140, at: 9.9 }], sub: "Esther 1:1", subAt: 10.1 },
  { from: 15.42, to: 17.86, rows: [{ text: "ONE DAY", size: 176 }, { text: "EVERY JEW", tone: "black", size: 156, at: 16.3 }, { text: "YOUNG AND OLD", tone: "black", size: 120, at: 17.08 }] },
  { from: 17.88, to: 18.78, rows: [{ text: "MUST DIE", tone: "black", size: 160 }], sub: "Esther 3:13" },
  { from: 18.95, to: 20.7, top: 1210, rows: [{ text: "SOMEONE", size: 156 }, { text: "ELSE IS", size: 156, at: 19.3 }, { text: "PLAYING", tone: "gold", size: 170, at: 19.6 }] },
  { from: 20.84, to: 21.6, rows: [{ text: "MOVE", size: 190 }, { text: "1", tone: "gold", size: 320, at: 21.02 }], sub: "Esther 2:17" },
  { from: 23.18, to: 23.82, top: 1180, rows: [{ text: "NOBODY", size: 176 }, { text: "KNOWS", tone: "black", size: 200, at: 23.4 }] },
  { from: 26.1, to: 27.56, top: 1150, rows: [{ text: "UNINVITED", size: 142 }, { text: "= DEATH", tone: "black", size: 178, at: 26.92 }], sub: "Esther 4:11", subAt: 27.0 },
  { from: 27.72, to: 29.6, top: 1130, rows: [{ text: "SHE", size: 190 }, { text: "WALKS IN", tone: "gold", size: 158, at: 27.9 }], sub: "\u201cIf I perish, I perish.\u201d Esther 4:16", subAt: 28.3 },
  { from: 30.24, to: 30.96, rows: [{ text: "MOVE", size: 190 }, { text: "2", tone: "gold", size: 320, at: 30.42 }], sub: "Esther 6:1" },
  { from: 33.44, to: 34.2, rows: [{ text: "MOVE", size: 190 }, { text: "3", tone: "gold", size: 320, at: 33.62 }], sub: "Esther 6:2" },
  { from: 37.72, to: 39.0, rows: [{ text: "A JEW", tone: "gold", size: 230 }], sub: "Mordecai, Esther 6:2", subAt: 37.95 },
  { from: 39.44, to: 40.1, rows: [{ text: "MOVE", size: 190 }, { text: "4", tone: "gold", size: 320, at: 39.62 }], sub: "Esther 6:4" },
  { from: 41.94, to: 43.7, top: 100, rows: [{ text: "THE MAN WITH", size: 120 }, { text: "THE DICE", tone: "black", size: 150, at: 42.3 }] },
  { from: 46.24, to: 48.4, top: 300, rows: [{ text: "CHECKMATE", tone: "gold", size: 158 }], sub: "from Persian: \u201cthe king is helpless\u201d", subAt: 46.7 },
  { from: 48.62, to: 49.45, rows: [{ text: "4", tone: "gold", size: 320 }, { text: "MOVES", size: 190, at: 48.8 }] },
  { from: 50.68, to: 52.3, top: 96, rows: [{ text: "LOOK FROM", size: 140 }, { text: "ABOVE", tone: "gold", size: 190, at: 51.05 }] },
  { from: 55.64, to: 57.8, top: 110, rows: [{ text: "YHWH", tone: "gold", size: 250, each: [0, 1, 2, 3].map((n) => M.name + n * 0.33) }], sub: "the name of God, hidden in Esther 5:4", subAt: 56.6 },
  { from: 57.94, to: 58.76, top: 110, rows: [{ text: "NEVER", size: 180 }, { text: "MENTIONED", size: 146, at: 58.2 }], stay: true },
  { from: 58.76, to: 59.9, top: 110, rows: [{ text: "NEVER", size: 180, at: -1 }, { text: "MISSING", tone: "gold", size: 180, at: 58.8 }] },
  { from: 63.5, to: M.end, top: 1180, rows: [{ text: "COMMENT:", size: 92 }, { text: "YOUR MOVE", tone: "gold", size: 146, at: 63.72 }, { text: "LORD", tone: "gold", size: 200, at: 64.05 }] },
];

/** How wide a stone has to be for its letter, in letter heights. */
const wide = (c: string) => (c === " " ? 0.34 : "I1:.,".includes(c) ? 0.56 : "MW".includes(c) ? 1.06 : 0.86);
const GAP = 0.055, AWAY = 1100;

/** A stone of the board: it turns over, and the letter comes up. */
const Stone: React.FC<{ c: string; size: number; tone?: Tone; since: number; gone: number; x: number }> = ({ c, size, tone = "ivory", since, gone, x }) => {
  const gold = tone === "gold", black = tone === "black";
  if (c === " ") return <div style={{ width: size * wide(c) }} />;
  const k = clamp(since / 0.3), turn = 1 - (1 - k) ** 3, bounce = k < 1 ? 0 : Math.exp(-(since - 0.3) * 13) * Math.sin((since - 0.3) * 38) * 9;
  const angle = -180 * (1 - turn) + bounce + 176 * gone;
  // The turn as we see it from AWAY pixels in front of the middle of the row, written as a flat matrix. Real 3D boxes would each get
  // a layer of their own, and at 4K Chrome sometimes takes the picture before all of those layers are there.
  const sin = Math.sin((angle * Math.PI) / 180), cos = Math.cos((angle * Math.PI) / 180), lift = -size * 0.32 * Math.sin(Math.PI * clamp(since / 0.34));
  const lean = (x * sin) / AWAY, tall = cos + (lift * sin) / AWAY;
  const lit = Math.max(0, cos), shine = lerp(-70, 190, clamp((since - 0.1) / 0.7));
  const face: React.CSSProperties = { position: "absolute", inset: 0, borderRadius: size * 0.09, display: "flex", alignItems: "center", justifyContent: "center" };
  return (
    <div style={{ position: "relative", width: size * wide(c), height: size * 1.12, transform: `matrix(1, 0, ${lean.toFixed(5)}, ${tall.toFixed(5)}, 0, ${lift.toFixed(3)})`, opacity: since < 0 ? 0 : clamp(since / 0.05) * (1 - clamp((gone - 0.55) / 0.35)) }}>
      <div
        style={{
          ...face,
          background: gold ? `linear-gradient(112deg, transparent ${shine - 20}%, rgba(255,255,255,.85) ${shine}%, transparent ${shine + 20}%), linear-gradient(176deg, #ffe89c 0%, #f4c63b 48%, #cf9413 100%)` : black ? "linear-gradient(174deg, #262d47 0%, #0f1322 60%, #080a13 100%)" : "linear-gradient(174deg, #fffdf6 0%, #f2e9d6 55%, #dccfb3 100%)",
          boxShadow: `0 ${size * 0.055}px 0 ${gold ? "#8f6208" : black ? "#04050a" : "#a8987a"}, 0 ${size * 0.12}px ${size * 0.2}px rgba(0,0,0,.62), inset 0 0 0 ${size * 0.018}px ${gold ? "rgba(255,247,210,.75)" : black ? "#c8952f" : "rgba(190,146,60,.65)"}`,
          filter: `brightness(${0.45 + 0.55 * lit})`,
          fontFamily: montserrat, fontWeight: 900, fontSize: size * 0.94, lineHeight: 1, letterSpacing: 0, color: gold ? "#1d1503" : black ? GOLD : "#141a30",
        }}
      >
        <span style={{ transform: `translateY(${size * 0.01}px)` }}>{c}</span>
      </div>
    </div>
  );
};

const Stones: React.FC<{ row: Row; t: number; hook: HookSpec }> = ({ row, t, hook }) => {
  const at = row.at ?? hook.from, still = at < 0, room = 984;
  const text = row.count ? String(Math.round(lerp(0, Number(row.text), easeOut(t, at + 0.1, at + 1.25, 2)))).padStart(row.text.length, "0") : row.text;
  const letters = [...text], sum = letters.reduce((a, c) => a + wide(c), 0) + GAP * (letters.length - 1), size = Math.min(row.size ?? 150, room / sum);
  return (
    <div style={{ display: "flex", gap: size * GAP }}>
      {letters.map((c, i) => {
        const since = still ? 9 : t - (row.each?.[i] ?? at + i * 0.028);
        const gone = hook.stay && row.tone !== "gold" && at === hook.from ? 0 : ramp(t, hook.to - 0.2 + i * 0.008, hook.to - 0.02);
        const x = size * (letters.slice(0, i).reduce((a, l) => a + wide(l) + GAP, 0) + wide(c) / 2 - sum / 2);   // its middle, seen from the middle of the row
        return <Stone key={i} c={c} size={size} tone={row.tone} since={since} gone={gone} x={x} />;
      })}
    </div>
  );
};

const Hook: React.FC = () => {
  const t = useTime(), h = HOOKS.find((x) => t >= x.from && t < x.to);
  if (!h) return null;
  const sub = h.subAt ?? h.from + 0.2;
  return (
    <div style={{ position: "absolute", top: h.top ?? 190, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
      {h.rows.map((r) => (
        <Stones key={r.text} row={r} t={t} hook={h} />
      ))}
      {h.sub ? <div style={{ fontFamily: inter, fontWeight: 750, fontSize: 50, marginTop: 12, color: IVORY, textShadow: SHADOW, whiteSpace: "nowrap", opacity: ramp(t, sub, sub + 0.18) * (1 - ramp(t, h.to - 0.14, h.to)) }}>{h.sub}</div> : null}
    </div>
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

/** Darkens the picture just enough behind the captions; the stones bring their own ground. */
const Veil: React.FC = () => {
  const t = useTime(), low = Math.max(0, ...CARDS.map((c) => during(t, c.from - 0.05, c.to, 0.2, 0.2))), sub = Math.max(0, ...HOOKS.filter((h) => h.sub).map((h) => during(t, h.from, h.to, 0.3, 0.2)));
  return <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(6,8,14,${0.4 * sub}) 0%, rgba(6,8,14,${0.34 * sub}) 26%, rgba(6,8,14,0) 40%, rgba(6,8,14,0) 58%, rgba(6,8,14,${0.4 * low}) 70%, rgba(6,8,14,${0.46 * low}) 80%, rgba(6,8,14,${0.1 * low}) 94%, rgba(6,8,14,0) 100%)` }} />;
};

/** Channel mark, bottom right. */
const Watermark: React.FC = () => <div style={{ position: "absolute", right: 56, bottom: 62, fontFamily: oswald, fontWeight: 500, fontSize: 34, color: "#fff6e4", opacity: 0.6, textShadow: "0 2px 10px rgba(0,0,0,.6)" }}>@CalledtoServe</div>;

export const Words: React.FC = () => (
  <AbsoluteFill>
    <Veil />
    <Hook />
    <Captions />
    <Watermark />
  </AbsoluteFill>
);
