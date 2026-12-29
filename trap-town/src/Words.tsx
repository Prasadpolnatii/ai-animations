import React from "react";
import { AbsoluteFill } from "remotion";
import { inter } from "./fonts";
import score from "./score.json";
import { clamp, easeOut, M, ramp, useTime } from "./time";

const GOLD = "#F5C736";
const WHITE = "#FFFFFF";
const INK = "#0A0F1B";

/** When he says word i of a line; the last number of a line is its end. The times come from audio/score.py: with a new recording everything here moves along. */
const S = score.said as Record<string, number[]>;
const end = (line: string) => S[line][S[line].length - 1];

/** Large words. While one stands, there is no caption. */
type Row = { text: string; gold?: boolean; size: number; at?: number; count?: number };
type Title = { from: number; to: number; top: number; rows: Row[] };
export const TITLES: Title[] = [
  { from: 0, to: end("exist") + 0.2, top: 178, rows: [{ text: "THIS TOWN", size: 150 }, { text: "DOES NOT EXIST", gold: true, size: 112, at: S.exist[2] - 0.05 }] },
  { from: S.billions[0] - 0.04, to: end("billions") + 0.24, top: 205, rows: [{ text: "BILLIONS", gold: true, size: 196 }, { text: "OF ROAD MAPS", size: 118, at: S.billions[1] }] },
  { from: S.names[1] - 0.05, to: S.names[2] + 0.86, top: 205, rows: [{ text: "AROUND", size: 118 }, { text: "1930", gold: true, size: 300, at: S.names[2] - 0.04 }] },
  { from: S.houses[0] - 0.05, to: S.people[0] - 0.08, top: 205, rows: [{ text: "0", gold: true, size: 310 }, { text: "HOUSES", size: 150, at: S.houses[1] - 0.05 }] },
  { from: S.people[0] - 0.05, to: end("people") + 0.26, top: 205, rows: [{ text: "0", gold: true, size: 310 }, { text: "PEOPLE", size: 150, at: S.people[1] - 0.05 }] },
  { from: M.snap, to: S.rival[0] - 0.1, top: 205, rows: [{ text: "CAUGHT!", gold: true, size: 196 }] },
  { from: S.dollar[0] - 0.04, to: end("dollar") + 0.3, top: 205, rows: [{ text: "$1", gold: true, size: 360 }] },
  { from: S.never[2] - 0.05, to: end("never") + 0.42, top: 205, rows: [{ text: "NEVER", size: 176 }, { text: "PROVED", gold: true, size: 196, at: S.never[3] - 0.05 }] },
  { from: S.deleted[3] - 0.03, to: M.atlas - 0.1, top: 205, rows: [{ text: "DELETED", gold: true, size: 206 }] },
  { from: S.london[7] - 0.04, to: end("london") + 0.16, top: 205, rows: [{ text: "ABOUT", size: 118 }, { text: "100", gold: true, size: 290, at: S.london[9] - 0.2, count: 100 }, { text: "TRAPS", size: 150, at: S.london[11] - 0.05 }] },
];

/** The narration in cards. "|" begins a new card, "/" a new row, a star makes a word yellow. `skip`: words of the line that a title or the picture itself says; `stop`: the next scene has letters of its own. */
const LINES: { line: string; text: string; skip?: number; soft?: boolean; until?: number; stop?: number }[] = [
  { line: "put", text: "Somebody put it / on the *map…" },
  { line: "thief", text: "to catch / a *thief." },
  { line: "gas", text: "American / gas stations | once gave / road maps | away for *free." },
  { line: "prove", text: "But how do / you *prove | that a rival / *copied yours?" },
  { line: "honest", text: "Every / *honest map | shows the / *same world.", stop: M.names },
  { line: "names", skip: 3, text: "two *mapmakers | mixed up / their *initials." },
  { line: "set", text: "They set it on | an *empty / *crossroads." },
  { line: "showed", text: "If another map / ever showed it, | it was a *copy." },
  { line: "waited", text: "Then they / *waited." },
  { line: "oneday", text: "And one day, / there it was, | on a famous / *rival’s map." },
  { line: "rival", text: "But the / *rival said:" },
  { line: "nothing", text: "we copied / *nothing." },
  { line: "real", text: "That town / is *real." },
  { line: "look", text: "Go and *look." },
  { line: "andat", text: "And at the / empty crossroads…" },
  { line: "stood", text: "stood a / *building." },
  { line: "itsname", text: "Its *name:" },
  { line: "usual", text: "The usual / *story:" },
  { line: "owners", text: "its owners saw | the *name / on a map, | and *believed it." },
  { line: "become", text: "The fake town | had become / *real." },
  { line: "family", text: "But the *family / who sold the land | suspects / *something else." },
  { line: "price", text: "The *price:" },
  { line: "buyer", text: "The buyer, / they believe, | was the / *rival itself, | building a town | to escape / the *trap." },
  { line: "stayed", text: "The name stayed / on maps | for *decades, | even on / *Google’s." },
  { line: "deleted", text: "In *2014, | somebody", until: 3 },
  { line: "london", text: "London’s / street atlas | was said / to hide", until: 7 },
  { line: "subscribe", text: "If this was / informative, | then *subscribe.", soft: true },
  { line: "because", text: "Because on / your map, too, | there may be / a *name…" },
  { line: "only", text: "and only the / *mapmaker knows:" },
];

type Card = { from: number; to: number; words: { text: string; at: number; gold: boolean }[]; breaks: number[]; soft?: boolean };
export const CARDS: Card[] = (() => {
  const all: Card[] = [];
  for (const { line, text, skip = 0, soft, until, stop = 1e9 } of LINES) {
    let i = skip;
    const said = S[line], cards = text.split(" | ").map((part) => {
      const words: Card["words"] = [], breaks: number[] = [];
      for (const w of part.split(" ")) { if (w === "/") breaks.push(words.length); else words.push({ text: w.replace("*", ""), gold: w.startsWith("*"), at: said[i++] }); }
      return { from: words[0].at, to: 0, words, breaks, soft };
    });
    if (i !== (until ?? said.length - 1)) throw new Error(`the captions of "${line}" have ${i} words, he says ${said.length - 1}`);
    const last = said[i]; cards.forEach((c, k) => { c.to = k + 1 < cards.length ? cards[k + 1].from - 0.05 : Math.min(last, end(line)) + (until ? -0.05 : 0.36); c.to = Math.min(c.to, stop); }); all.push(...cards);
  }
  // a caption waits until a title has gone, and leaves before the next text comes
  return all.map((c, k) => ({ ...c, to: Math.min(c.to, all[k + 1] ? all[k + 1].from - 0.05 : score.duration + 1, ...TITLES.filter((t) => t.from > c.from).map((t) => t.from - 0.03)) }));
})();

/** A round, even outline: the letter in ink, moved a little into every direction. A large letter needs more of them, or its corners become stairs in 4K. */
const ring = (r: number) => [[1, r < 7 ? 32 : Math.ceil(r * 5.2)], [0.62, 16], [0.3, 8]].flatMap(([k, n]) => Array.from({ length: n }, (_, i) => `${(r * k * Math.cos((i * 2 * Math.PI) / n)).toFixed(2)}px ${(r * k * Math.sin((i * 2 * Math.PI) / n)).toFixed(2)}px 0 ${INK}`)).join(", ");
const thick = (size: number): React.CSSProperties => ({ fontFamily: inter, fontWeight: 900, fontSize: size, lineHeight: 1, letterSpacing: size * -0.004, wordSpacing: size * 0.05, whiteSpace: "pre", textShadow: ring(size * 0.075) });

/** Every letter is a piece of card that lies flat, springs up on its lower edge, and falls flat again when it is no longer needed: like the town itself. */
export const Cards: React.FC<{ row: Row; at: number; to: number; t: number; first?: boolean }> = ({ row, at, to, t, first }) => {
  const text = row.count ? String(Math.round(row.count * easeOut(t, at, at + 0.62, 2.2))).padStart(1) : row.text, letters = [...text], n = letters.length;
  const pose = letters.map((_, i) => {
    const u = n > 1 ? i / (n - 1) : 0, a = t - at - u * Math.min(0.018 * n, 0.13), b = t - (to - 0.24) - u * 0.07;
    const up = first ? 1 : a <= 0 ? 0 : 1 - Math.exp(-a * 15) * Math.cos(a * 21), down = to >= score.duration || b <= 0 ? 0 : clamp(b / 0.16) ** 2;
    return (1 - up) * 92 - down * 90;
  });
  // first all outlines, then all faces: no letter bites into its neighbour
  return (
    <div style={{ position: "relative", alignSelf: "stretch", height: row.size * 1.02, filter: `drop-shadow(0 ${(row.size * 0.04).toFixed(1)}px ${(row.size * 0.08).toFixed(1)}px rgba(0,0,0,.5))` }}>
      {[INK, row.gold ? GOLD : WHITE].map((color, face) => (
        <div key={face} style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "center", perspective: 1500, perspectiveOrigin: "50% 80%", fontVariantNumeric: "tabular-nums" }}>
          {letters.map((c, i) => (
            <span key={i} style={{ ...thick(row.size), ...(face ? { textShadow: "none" } : null), color, display: "inline-block", minWidth: c === " " ? row.size * 0.29 : undefined, transformOrigin: "50% 88%", transform: `rotateX(${pose[i].toFixed(2)}deg)`, opacity: Math.abs(pose[i]) > 88 ? 0 : 1 }}>{c}</span>
          ))}
        </div>
      ))}
    </div>
  );
};

const Big: React.FC<{ title: Title; t: number }> = ({ title, t }) => (
  <div style={{ position: "absolute", top: title.top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
    {title.rows.map((r) => <Cards key={r.text} row={r} at={r.at ?? title.from} to={title.to} t={t} first={title.from === 0 && !r.at} />)}
  </div>
);

const Caption: React.FC<{ c: Card; t: number }> = ({ c, t }) => {
  const size = c.soft ? 66 : 84, out = c.to >= score.duration ? 0 : ramp(t, c.to - 0.09, c.to - 0.01);
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: c.soft ? 1500 : 1385, translate: "0 -50%", display: "flex", flexDirection: "column", alignItems: "center", rowGap: size * 0.14, opacity: (1 - out) * (c.soft ? 0.96 : 1), filter: `drop-shadow(0 ${(size * 0.05).toFixed(1)}px ${(size * 0.1).toFixed(1)}px rgba(0,0,0,.55))` }}>
      {[0, ...c.breaks].map((from, row, all) => (
        <div key={row} style={{ display: "flex", columnGap: size * 0.26 }}>
          {c.words.slice(from, all[row + 1] ?? c.words.length).map((w, i) => { const k = ramp(t, w.at - 0.05, w.at + 0.07); return <span key={i} style={{ ...thick(size), fontWeight: c.soft ? 700 : 900, color: w.gold ? GOLD : WHITE, opacity: k, translate: `0 ${(1 - k) * 20}px` }}>{w.text}</span>; })}
        </div>
      ))}
    </div>
  );
};

/** Everything that is written on the film. One text at a time. */
export const Words: React.FC = () => {
  const t = useTime(), title = TITLES.find((x) => t >= x.from && t < x.to), c = title ? undefined : CARDS.find((x) => t >= x.from - 0.05 && t < x.to);
  return (
    <AbsoluteFill>
      {title ? <Big title={title} t={t} /> : null}
      {c ? <Caption c={c} t={t} /> : null}
    </AbsoluteFill>
  );
};
