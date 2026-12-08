import { FPS, words } from "../data";

/** Same normalisation as audio/tools/align.py `norm`. */
export const norm = (tok: string) =>
  tok.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9']/g, "").replace(/^'+|'+$/g, "");

/** Same split as align.py `tokenize` (tags removed, dashes/ellipses split). */
export const tokenize = (text: string) =>
  text
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/[—–…-]/g, " ")
    .split(/\s+/)
    .map(norm)
    .filter(Boolean);

const bySection = new Map<string, { list: typeof words; idx: number[] }>();
words.forEach((w, i) => {
  const e = bySection.get(w.s) ?? { list: [], idx: [] };
  e.list.push(w);
  e.idx.push(i);
  bySection.set(w.s, e);
});

/**
 * Master-clock time (s) of a spoken phrase inside a section.
 * `nth` picks a later occurrence; `edge: "end"` returns the end of the last word.
 * Throws at bundle time if the phrase isn't in the script, so a typo can't silently mis-cue.
 */
export function at(section: string, phrase: string, opts: { nth?: number; edge?: "start" | "end"; token?: number } = {}): number {
  const sec = bySection.get(section);
  if (!sec) throw new Error(`No words for section ${section}`);
  const toks = tokenize(phrase);
  let seen = 0;
  for (let i = 0; i + toks.length <= sec.list.length; i++) {
    if (toks.every((t, k) => sec.list[i + k].w === t)) {
      if (seen++ === (opts.nth ?? 0)) {
        if (opts.token !== undefined) return sec.list[i + opts.token].t0;
        return opts.edge === "end" ? sec.list[i + toks.length - 1].t1 : sec.list[i].t0;
      }
    }
  }
  throw new Error(`Phrase not found in ${section}: "${phrase}"`);
}

export const sec2f = (s: number) => Math.round(s * FPS);
/** Frame of a phrase, relative to a chapter start frame. */
export const fAt = (chapterFrame: number, section: string, phrase: string, opts?: Parameters<typeof at>[2]) =>
  sec2f(at(section, phrase, opts)) - chapterFrame;

/** Words spoken between two master times, for karaoke-style reveals. */
export const wordsBetween = (t0: number, t1: number) => words.filter((w) => w.t0 >= t0 - 0.05 && w.t0 <= t1 + 0.05);

/** Strip wrapping quotation marks (straight, curly, guillemets) and stray ellipsis padding. */
export const stripOuterQuotes = (s: string) =>
  s
    .trim()
    .replace(/^[\s"“”'‘’«»]+/, "")
    .replace(/[\s"“”'‘’«»]+$/, "")
    .trim();
