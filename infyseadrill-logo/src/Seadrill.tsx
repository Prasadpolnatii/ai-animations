import { random } from "remotion";
import { GLYPHS } from "./logo";
import { wave } from "./Ocean";
import { C, T, k } from "./timeline";

const LETTERS = ["S", "e", "a", "d", "r", "l1", "l2"] as const;
/** The "i" as a plain pipe. The landing star punches the diagonal notch the logo has. */
const I_WHOLE = "M1612.2 976L1660 960V1194L1612.5 1193.5Z";
const DRIP_X = [760, 850, 985, 1040, 1165, 1262, 1360, 1430, 1505, 1636, 1728, 1821];

/** Seadrill's letters are the part of the sea that stays behind when the water drains. */
export const Seadrill: React.FC<{ f: number }> = ({ f }) => {
  if (f < 330) return null;
  const inner = k(f, [T.drain + 14, 424], [900, 1215]);
  const slosh = wave(f * 2.4, inner, 700, 1870, k(f, [370, 424], [26, 6]), 1, 1300);
  return (
    <g>
      <clipPath id="letters">
        {LETTERS.map((l) => <path key={l} d={GLYPHS[l]} clipRule="evenodd" />)}
        <path d={f < T.land ? I_WHOLE : GLYPHS.i} />
      </clipPath>
      {LETTERS.map((l) => <path key={l} d={GLYPHS[l]} fill={C.navy} fillRule="evenodd" />)}
      <path d={f < T.land ? I_WHOLE : GLYPHS.i} fill={C.navy} />
      {f < 426 && (
        <g clipPath="url(#letters)">
          <path d={slosh.body} fill="#1587C6" />
          <path d={slosh.line} fill="none" stroke="#BDE9FF" strokeWidth={6} />
        </g>
      )}
      {DRIP_X.map((x, i) => {
        const t = f - 386 - random(`dr${i}`) * 20;
        return t > 0 && t < 26 ? (
          <path key={x} transform={`translate(${x} ${1200 + t * t * 0.7})`} d="M0 -13C5 -3 7 1 7 5A7 7 0 0 1 -7 5C-7 1 -5 -3 0 -13Z" fill="#1587C6" opacity={k(t, [14, 26], [1, 0])} />
        ) : null;
      })}
    </g>
  );
};
