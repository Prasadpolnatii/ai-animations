import { random } from "remotion";
import { GLYPHS } from "./logo";
import { C, T, k, out } from "./timeline";

/** Circuit traces that feed the word: they come from off-screen and end inside a letter. */
const TRACES = [
  "M-140 930 H60 L110 980 H221",
  "M-140 1010 H30 L80 1060 H221",
  "M-140 1130 H70 L100 1160 H221",
  "M130 640 V800 L221 891 V920",
  "M292 640 V880 L330 918 V1000",
  "M400 640 V840 L425 865 V1100",
  "M560 640 V800 L540 820 V930",
  "M760 640 V810 L700 870 L660 990",
  "M1100 880 H860 L790 950 H700",
  "M1100 1090 H820 L760 1030 H660",
  "M1100 1190 H740 L700 1150 H620",
  "M330 1460 V1290 L292 1252 V1170",
  "M480 1460 V1300 L497 1283 V1170",
  "M200 1460 V1320 L221 1299 V1190",
  "M660 1460 V1330 L590 1260 V1240",
];
const PADS = [[60, 930], [30, 1010], [70, 1130], [130, 800], [292, 880], [400, 840], [560, 800], [760, 810], [860, 880], [820, 1090], [740, 1190], [330, 1290], [480, 1300], [200, 1320], [660, 1330]];

/** The signal that leaves the "y" and powers the rig. */
export const CABLE = "M690 985 H820 L900 905 H1180 L1290 795 H1420 L1470 725 H1530";

const CELL = 22;
const cells = Array.from({ length: 25 * 18 }, (_, i) => {
  const cx = i % 25;
  const cy = Math.floor(i / 25);
  return { x: 190 + cx * CELL, y: 890 + cy * CELL, at: 46 + cx * 1.1 + random(`c${i}`) * 20 };
});

export const Infy: React.FC<{ f: number }> = ({ f }) => {
  const fade = k(f, [98, 135], [1, 0]);
  const cable = k(f, [T.signal, T.powerOn], [0, 1]);
  const cableOut = k(f, [T.powerOn + 14, T.powerOn + 34], [1, 0]);
  return (
    <g>
      {fade > 0 && (
        <g opacity={fade} fill="none" strokeLinejoin="round">
          {TRACES.map((d, i) => {
            const start = i * 1.6;
            const draw = k(f, [start, start + 34], [0, 1], out);
            const pulse = ((f - start - 12) / 34) % 1;
            return (
              <g key={d}>
                <path d={d} pathLength={1} stroke={C.infy} strokeOpacity={0.4} strokeWidth={3}
                  strokeDasharray="1 2" strokeDashoffset={1 - draw} />
                {f > start + 12 && (
                  <path d={d} pathLength={1} stroke={C.cyan} strokeWidth={5} strokeLinecap="round"
                    strokeDasharray="0.08 3" strokeDashoffset={0.08 - pulse * 1.08} />
                )}
                <circle cx={PADS[i][0]} cy={PADS[i][1]} r={8 * k(f, [start + 8, start + 22], [0, 1], out)}
                  fill="#F7FBFE" stroke={C.infy} strokeWidth={3} strokeOpacity={draw ? 0.7 : 0} />
              </g>
            );
          })}
        </g>
      )}
      {f < 90 && <clipPath id="pixels">
        {cells.map((c, i) => {
          const s = k(f, [c.at, c.at + 9], [0, CELL + 0.6], out);
          return s > 0 ? <rect key={i} x={c.x + (CELL - s) / 2} y={c.y + (CELL - s) / 2} width={s} height={s} /> : null;
        })}
      </clipPath>}
      {(["I", "n", "fy"] as const).map((g, i) => (
        <g key={g}>
          <path d={GLYPHS[g]} fill="none" stroke={C.infy} strokeWidth={2.5} pathLength={1}
            strokeDasharray="1 2" strokeDashoffset={1 - k(f, [18 + i * 7, 58 + i * 7], [0, 1])}
            opacity={k(f, [18 + i * 7, 20 + i * 7, 84, 96], [0, 1, 1, 0])} />
          <path d={GLYPHS[g]} fill={C.infy} fillRule="evenodd" clipPath={f < 90 ? "url(#pixels)" : undefined} />
        </g>
      ))}
      {cable > 0 && cableOut > 0 && (
        <g fill="none" strokeLinejoin="round" opacity={cableOut}>
          <path d={CABLE} pathLength={1} stroke={C.infy} strokeWidth={5} strokeDasharray="1 2" strokeDashoffset={1 - cable} />
          <path d={CABLE} pathLength={1} stroke={C.cyan} strokeWidth={13} strokeLinecap="round"
            strokeDasharray="0.05 3" strokeDashoffset={0.05 - cable} opacity={cable < 1 ? 1 : 0} />
          {f > T.powerOn && (
            <path d={CABLE} pathLength={1} stroke={C.cyan} strokeWidth={8} strokeLinecap="round"
              strokeDasharray="0.05 0.2" strokeDashoffset={-(f - T.powerOn) * 0.025} />
          )}
        </g>
      )}
    </g>
  );
};
