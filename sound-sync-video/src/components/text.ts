import { measureText } from "@remotion/layout-utils";
import { FONT } from "../theme";

export const WEIGHT = 600;
export const TRACKING = -0.045; // em

// Where things sit inside a line-height: 1 box, as a fraction of font size.
export const BASELINE = 0.855;
const CAP_TOP = 0.145;
const X_TOP = 0.32;

export type PlacedWord = {
  text: string;
  at: number;
  x: number;
  width: number;
  /** Center of the word, and the height at which the ball touches it. */
  cx: number;
  top: number;
};

const widthOf = (text: string, fontSize: number) =>
  measureText({
    text,
    fontFamily: FONT,
    fontSize,
    fontWeight: WEIGHT,
    letterSpacing: `${TRACKING}em`,
  }).width;

/** Lay out a centered line of words and work out where each one sits. */
export const layoutLine = (
  words: { text: string; at: number }[],
  { fontSize, cx, y }: { fontSize: number; cx: number; y: number },
): PlacedWord[] => {
  const space = fontSize * 0.23;
  const widths = words.map((w) => widthOf(w.text, fontSize));
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
  let x = cx - total / 2;
  return words.map((w, i) => {
    const middle = w.text[Math.floor(w.text.length / 2)] ?? "";
    const tall = /[A-Zbdfhklt]/.test(middle);
    const placed = {
      ...w,
      x,
      width: widths[i],
      cx: x + widths[i] / 2,
      top: y + fontSize * (tall ? CAP_TOP : X_TOP),
    };
    x += widths[i] + space;
    return placed;
  });
};

/** The word is knocked down by the ball and springs back. */
export const knock = (since: number, strength = 20) =>
  since < 0 ? 0 : strength * Math.exp(-since * 0.28) * Math.cos(since * 0.75);
