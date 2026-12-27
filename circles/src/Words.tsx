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

/** One row of a title. `at`: when it is written (default: with the hook). */
type Row = { text: string; gold?: boolean; size?: number; at?: number };
const { A1, B1, C1, C2, D1, D2, E1, F1, F2, G1, H1, I1, J1, J2, K1 } = score.said;
type HookSpec = { from: number; to: number; top?: number; rows: Row[]; sub?: string; subAt?: number };

/** A new reason to keep watching, at least every five seconds. Never two at once.
 *  A1[4] is the moment at which the narrator says word 4 of passage A1: every title belongs to a word, so it moves with him. */
export const HOOKS: HookSpec[] = [
  { from: 0.1, to: A1[6] - 0.06, top: 1240, rows: [{ text: "THIS SHIP WEIGHS", size: 100 }, { text: "100 TONS", gold: true, size: 204, at: A1[4] - 0.1 }] },
  { from: A1[6] - 0.02, to: A1[11] - 0.05, top: 1240, rows: [{ text: "ONE OLD MAN", gold: true, size: 146 }, { text: "LIFTED IT", size: 176, at: A1[9] - 0.05 }] },
  { from: A1[15] - 0.04, to: B1[0] - 0.12, top: 1320, rows: [{ text: "WITH A DRAWING", size: 116 }, { text: "IN THE SAND", gold: true, size: 156, at: A1[18] - 0.05 }] },
  { from: B1[3] - 0.06, to: B1[4] - 0.08, top: 1390, rows: [{ text: "ARCHIMEDES", gold: true, size: 142 }], sub: "Syracuse, Sicily \u00b7 287 to 212 BC", subAt: B1[3] + 0.22 },
  { from: B1[8] - 0.05, to: M.map - 0.12, top: 190, rows: [{ text: "EUREKA!", gold: true, size: 224 }], sub: "a gold crown \u00b7 a bowl of water", subAt: B1[8] + 0.42 },
  { from: C1[0] - 0.05, to: C1[6] - 0.12, top: 170, rows: [{ text: "213 BC", gold: true, size: 250 }] },
  { from: C1[12] - 0.05, to: C2[0] - 0.22, top: 170, rows: [{ text: "60", gold: true, size: 300 }, { text: "WARSHIPS", size: 168, at: C1[13] - 0.06 }], sub: "Polybius, Histories 8", subAt: C1[13] + 0.3 },
  { from: C2[3] - 0.05, to: C2[5] - 0.12, top: 170, rows: [{ text: "5 DAYS", gold: true, size: 250 }], sub: "that was the Roman plan", subAt: C2[4] + 0.25 },
  { from: C2[8] - 0.05, to: D1[0] - 0.14, top: 170, rows: [{ text: "READY", size: 220 }, { text: "FOR YEARS", gold: true, size: 172, at: C2[9] - 0.03 }] },
  { from: D1[9] - 0.05, to: D2[0] - 0.08, top: 1410, rows: [{ text: "A HAND", size: 178 }, { text: "OF IRON", gold: true, size: 200, at: D1[11] - 0.04 }] },
  { from: D2[14] - 0.05, to: M.rope - 0.5, top: 170, rows: [{ text: "IT LET GO", gold: true, size: 178 }] },
  { from: E1[5] - 0.05, to: E1[8] - 0.1, top: 170, rows: [{ text: "AFRAID OF", size: 156 }, { text: "EVERYTHING", gold: true, size: 146, at: E1[7] - 0.05 }] },
  { from: E1[8] - 0.05, to: E1[11] - 0.05, top: 1420, rows: [{ text: "ONE LITTLE ROPE", gold: true, size: 112 }], sub: "Plutarch, Marcellus 17", subAt: E1[10] - 0.05 },
  { from: F1[3] - 0.05, to: M.count - 0.06, top: 170, rows: [{ text: "8 MONTHS", gold: true, size: 196 }] },
  { from: F2[8] - 0.05, to: F2[11] - 0.1, top: 170, rows: [{ text: "HE COUNTED", size: 140 }, { text: "THE STONES", gold: true, size: 146, at: F2[10] - 0.08 }], sub: "Livy 25.23", subAt: F2[10] + 0.25 },
  { from: G1[14] - 0.05, to: M.order - 0.1, top: 170, rows: [{ text: "THE LADDERS", size: 130 }, { text: "FITTED EXACTLY", gold: true, size: 116, at: G1[15] - 0.04 }] },
  { from: H1[5] - 0.05, to: M.circles - 0.16, top: 1330, rows: [{ text: "NOBODY HURTS", size: 124 }, { text: "THE OLD MAN", gold: true, size: 138, at: H1[7] - 0.04 }] },
  { from: I1[17] - 0.05, to: M.foot + 0.1, top: 1330, rows: [{ text: "DON\u2019T TOUCH", size: 146 }, { text: "MY CIRCLES", gold: true, size: 156, at: I1[19] - 0.05 }] },
  { from: J1[0] - 0.06, to: J1[6] - 0.1, top: 170, rows: [{ text: "137 YEARS", gold: true, size: 180 }, { text: "LATER", size: 190, at: J1[5] - 0.08 }] },
  { from: J1[13] - 0.05, to: J2[0] - 0.14, top: 170, rows: [{ text: "HIS CITY", size: 170 }, { text: "FORGOT HIM", gold: true, size: 142, at: J1[17] - 0.05 }], sub: "found by Cicero, 75 BC", subAt: J1[18] + 0.2 },
  { from: J2[7] - 0.05, to: K1[0] - 0.24, top: 150, rows: [{ text: "A BALL", size: 170 }, { text: "IN A CYLINDER", gold: true, size: 122, at: J2[9] - 0.04 }], sub: "it fills exactly two thirds of it", subAt: J2[11] + 0.3 },
  { from: K1[10] - 0.05, to: M.end - 0.42, top: 1400, rows: [{ text: "ONE FINGER", gold: true, size: 156 }, { text: "AND SOME SAND", size: 116, at: K1[14] - 0.05 }] },
];

const wide = (c: string) => ((widths as Record<string, number>)[c] ?? 0.7) - 0.012;
const widthOf = (r: Row) => { const sum = [...r.text].reduce((a, c) => a + wide(c), 0), size = Math.min(r.size ?? 170, 984 / sum); return { size, width: sum * size }; };

/** One row: a finger of light writes it; where it has just been, the letters still glow. */
const Line: React.FC<{ row: Row; t: number; hook: HookSpec }> = ({ row, t, hook }) => {
  const at = row.at ?? hook.from, { size } = widthOf(row), k = 1.25 * easeOut(t, at - 0.02, at + 0.46, 1.8), out = ramp(t, hook.to - 0.18, hook.to - 0.01), hot = Math.exp(-Math.max(0, t - at) * 4.2) * ramp(t, at - 0.02, at + 0.05);
  const face = row.gold ? "linear-gradient(176deg, #fff1b8 6%, #f7cd49 46%, #d3930f 94%)" : "linear-gradient(176deg, #ffffff 10%, #f7f2e8 52%, #d3c6ad 94%)", mask = `linear-gradient(97deg, #000 ${(k * 100 - 12).toFixed(1)}%, transparent ${(k * 100).toFixed(1)}%)`;
  const text: React.CSSProperties = { whiteSpace: "pre", fontFamily: montserrat, fontWeight: 900, fontSize: size, lineHeight: 1.06, height: size * 0.98, letterSpacing: size * -0.012 };
  return (
    <div style={{ opacity: 1 - out, translate: `0 ${-14 * out}px`, filter: "drop-shadow(0 0 1px rgba(60,36,4,.8)) drop-shadow(0 3px 0 rgba(50,30,4,.55)) drop-shadow(0 7px 10px rgba(0,0,0,.62)) drop-shadow(0 0 30px rgba(0,0,0,.5))" }}>
      {/* the mask lies inside, the shadow outside: so the shadow belongs to the letters and is not cut off in a box */}
      <div style={{ position: "relative", maskImage: mask, WebkitMaskImage: mask }}>
        <div style={{ ...text, background: face, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{row.text}</div>
        <div style={{ ...text, position: "absolute", left: 0, top: 0, color: "#fff8e0", opacity: hot }}>{row.text}</div>
      </div>
    </div>
  );
};

/** The line under a title: a furrow, drawn by a finger in the sand. */
const Stroke: React.FC<{ width: number; drawn: number; gone: number }> = ({ width, drawn, gone }) => {
  if (drawn < 0.004) return <div style={{ height: 34 }} />;          // a line of no length would already show a dot
  const way = (y: number) => `M 6 ${15 + y} C ${width * 0.25} ${6 + y}, ${width * 0.42} ${20 + y}, ${width * 0.62} ${12 + y} S ${width * 0.9} ${10 + y}, ${width - 6} ${16 + y}`, line = { fill: "none", strokeLinecap: "round" as const, pathLength: 1, strokeDasharray: `${drawn} 2` };
  return (
    <svg width={width} height={30} viewBox={`0 0 ${width} 30`} style={{ marginTop: 4, overflow: "visible", opacity: 1 - gone, filter: "drop-shadow(0 3px 6px rgba(0,0,0,.55))" }}>
      <path d={way(0)} {...line} stroke="#f3dcab" strokeWidth={17} />
      <path d={way(0.6)} {...line} stroke="#b98c4c" strokeWidth={9.5} />
      <path d={way(-1.8)} {...line} stroke="#6d4a20" strokeWidth={4.5} opacity={0.85} />
    </svg>
  );
};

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

/** A caption leaves before a title arrives, and waits until one has gone: never two texts at once. */
const CARDS = captions
  .map((c) => {
    const from = Math.max(c.from, ...HOOKS.filter((h) => h.from < c.from && h.to > c.from).map((h) => h.to));
    return { from, to: Math.min(c.to, ...HOOKS.filter((h) => h.from > c.from).map((h) => h.from - 0.04)), words: c.words.map((w) => ({ ...w, at: Math.max(w.at, from) })) };
  });

/** Where the captions stand: low, but never on what they speak of. */
const captionTop = (t: number) => (t > M.eureka - 0.6 && t < M.map ? 1340 : t > M.like && t < M.sand ? 1300 : t > M.map && t < M.fleet ? 120 : 1330);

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
const BRIGHT = [[M.finger, M.name], [M.map, M.fleet], [M.wait, M.count], [M.like, M.end]];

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

export const Words: React.FC = () => (
  <AbsoluteFill>
    <Veil />
    <Hook />
    <Captions />
  </AbsoluteFill>
);
