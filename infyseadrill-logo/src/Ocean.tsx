import { random } from "remotion";
import { C, PIPE_X, POCKET, SEABED, SEA_LEVEL, T, bitY, k, out } from "./timeline";

export const wave = (f: number, level: number, x0: number, x1: number, amp: number, seed: number, bottom: number) => {
  let d = "";
  for (let x = Math.floor(x0 / 24) * 24; x <= x1 + 24; x += 24) {
    const y = level + amp * (Math.sin(x / 95 + f * 0.09 + seed) * 0.55 + Math.sin(x / 210 - f * 0.06 + seed * 2) * 0.8 + Math.sin(x / 41 + f * 0.13) * 0.16);
    d += `${d ? "L" : "M"}${x} ${y.toFixed(1)}`;
  }
  return { line: d, body: `${d}L${x1 + 24} ${bottom}L${x0 - 24} ${bottom}Z` };
};

const snow = Array.from({ length: 150 }, (_, i) => ({
  x: 700 + random(`sx${i}`) * 1800, y: 1500 + random(`sy${i}`) * 1750, r: 1.5 + random(`sr${i}`) * 3.5, p: random(`sp${i}`) * 6,
}));
const chips = Array.from({ length: 46 }, (_, i) => ({
  at: T.seabed + random(`ca${i}`) * 34, vx: (random(`cx${i}`) - 0.5) * 24, vy: -9 - random(`cy${i}`) * 13, r: 4 + random(`cr${i}`) * 9,
}));
const strata = [
  { y: 0, amp: 14, fill: "#2A6593" }, { y: 80, amp: 12, fill: "#1D4E7A" },
  { y: 175, amp: 16, fill: "#153C63" }, { y: 300, amp: 14, fill: "#0E2B4C" }, { y: 440, amp: 12, fill: "#091D36" },
];

type View = { x0: number; x1: number; bottom: number };

/** Lighter crests that sit behind the rig. */
export const BackWaves: React.FC<{ f: number; level: number; view: View }> = ({ f, level, view }) => (
  <>
    <path d={wave(f * 0.8, level - 30, view.x0, view.x1, 15, 2.1, view.bottom).body} fill="#A9D8F0" />
    <path d={wave(f, level - 13, view.x0, view.x1, 14, 4.4, view.bottom).body} fill="#4FAEDD" />
  </>
);

export const Sea: React.FC<{ f: number; level: number; view: View }> = ({ f, level, view }) => {
  const w = wave(f * 1.1, level, view.x0, view.x1, 13, 0, view.bottom);
  return (
    <>
      <linearGradient id="sea" gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={level} y2={level + 2300}>
        <stop offset="0" stopColor="#1587C6" />
        <stop offset="0.1" stopColor="#0E5C97" />
        <stop offset="0.28" stopColor={C.navy} />
        <stop offset="1" stopColor="#061528" />
      </linearGradient>
      <path d={w.body} fill="url(#sea)" />
      <path d={w.line} fill="none" stroke="#E9F8FF" strokeWidth={5} strokeOpacity={0.85} />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 500 + i * 330 + Math.sin(f * 0.02 + i) * 40;
        return <path key={i} d={`M${x} ${level + 24}L${x + 70 + i * 12} ${level + 24}L${x - 190} ${level + 1100}L${x - 420} ${level + 1100}Z`}
          fill="url(#ray)" opacity={0.5 + 0.3 * Math.sin(f * 0.05 + i * 2)} />;
      })}
    </>
  );
};

export const Deep: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.drill || f > 345) return null;
  const y = bitY(f);
  return (
    <g>
      {snow.map((s, i) => <circle key={i} cx={s.x + Math.sin(f * 0.03 + s.p) * 14} cy={s.y + f * 0.4} r={s.r} fill="#A9DCF5" opacity={0.35} />)}
      {strata.map((s, i) => (
        <path key={i} d={wave(0, SEABED + s.y, 200, 2900, s.amp, i * 1.7, 4400).body} fill={s.fill} />
      ))}
      {Array.from({ length: 60 }, (_, i) => (
        <ellipse key={i} cx={750 + random(`ex${i}`) * 1700} cy={SEABED + 40 + random(`ey${i}`) * 700} rx={5 + random(`er${i}`) * 14} ry={4} fill="#5E9CC5" opacity={0.22} />
      ))}
      {/* Bore hole */}
      {y > SEABED - 40 && <rect x={PIPE_X - 58} y={SEABED - 6} width={116} height={Math.max(0, y - SEABED + 20)} fill="#051224" />}
      {/* The find: a glow the ROV's scan picks up before the bit arrives */}
      <circle cx={PIPE_X} cy={POCKET} r={270} fill="url(#gold)" opacity={k(f, [T.seabed - 6, T.strike, T.launch, T.launch + 26], [0, 0.75, 1, 0]) * (0.85 + 0.15 * Math.sin(f * 0.5))} />
    </g>
  );
};

export const Chips: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {chips.map((c, i) => {
      const t = f - c.at;
      if (t < 0 || t > 26) return null;
      return <circle key={i} cx={PIPE_X + c.vx * t} cy={SEABED + c.vy * t + 0.55 * t * t} r={c.r * (1 - t / 30)} fill={i % 3 ? "#5E9CC5" : C.steel} opacity={0.9} />;
    })}
    {/* Bubbles venting up around the string */}
    {f > T.drill + 20 && f < 330 && Array.from({ length: 26 }, (_, i) => {
      const life = (f * (0.018 + random(`bs${i}`) * 0.012) + random(`bo${i}`)) % 1;
      const y = bitY(f) - 60 - life * 720;
      return y > SEA_LEVEL + 270 ? (
        <circle key={i} cx={PIPE_X + (random(`bx${i}`) - 0.5) * 130 + Math.sin(life * 14 + i) * 16} cy={y} r={3 + random(`br${i}`) * 9}
          fill="#CDEEFF" fillOpacity={0.18} stroke="#CDEEFF" strokeWidth={2.5} opacity={1 - life} />
      ) : null;
    })}
  </g>
);

/** Infy-blue ROV: technology working under the sea. */
export const Rov: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.drill || f > 335) return null;
  const y = k(f, [T.drill, T.seabed - 6], [1500, SEABED - 230]) + Math.sin(f * 0.11) * 12;
  const sunk = k(f, [T.seabed, T.strike], [0, 90]);
  const x = k(f, [T.drill, T.seabed], [1180, 1240], out);
  const scan = k(f, [T.seabed - 14, T.seabed], [0, 1]) * k(f, [T.strike, T.strike + 8], [1, 0]);
  return (
    <g clipPath="url(#belowSea)">
    <clipPath id="belowSea"><rect x={0} y={SEA_LEVEL + 12} width={3000} height={3500} /></clipPath>
    <g transform={`translate(${x} ${y + sunk}) rotate(${Math.sin(f * 0.09) * 3})`}>
      <path d={`M-20 -58C-60 -420 -260 -700 -320 -1300`} stroke={C.cyan} strokeWidth={4} fill="none" opacity={0.55} />
      <path d="M96 0L560 190L420 420Z" fill="url(#beam)" opacity={0.75} />
      <g fill="none" stroke={C.cyan} strokeWidth={6} strokeLinecap="round">
        {[0, 1, 2].map((i) => {
          const p = ((f * 0.045 + i / 3) % 1);
          const r = 60 + p * 480;
          return <path key={i} d={`M${100 + r * 0.95} ${r * 0.3}A${r} ${r} 0 0 1 ${100 + r * 0.62} ${r * 0.78}`} opacity={scan * (1 - p)} />;
        })}
      </g>
      <rect x={-92} y={-58} width={184} height={56} rx={20} fill={C.infy} />
      <path d="M-72 -40H40" stroke="#fff" strokeOpacity={0.55} strokeWidth={7} strokeLinecap="round" />
      <path d="M-78 -2V52H78V-2M-96 54H96" stroke={C.steel} strokeWidth={8} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <rect x={-50} y={4} width={64} height={32} rx={6} fill="#164A78" />
      <circle cx={62} cy={16} r={24} fill="#051224" stroke={C.steel} strokeWidth={6} />
      <circle cx={67} cy={16} r={10} fill={C.cyan} />
      <ellipse cx={-104} cy={-30} rx={7} ry={26 * Math.abs(Math.sin(f * 0.9)) + 4} fill={C.steel} />
    </g>
    </g>
  );
};
