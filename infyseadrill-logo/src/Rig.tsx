import { C, PIPE_X, SEABED, SEA_LEVEL, T, bitY, k, out } from "./timeline";

const L1 = 1704.7;
const L2 = 1797;
const W = 48.3;

const lattice = (x0: number, x1: number, top: number, bottom: number, step: number) => {
  let d = "";
  for (let y = top; y < bottom; y += step) d += `M${x0} ${y}L${x1} ${y + step}M${x1} ${y}L${x0} ${y + step}`;
  return d;
};
const LEG_LATTICE = lattice(L1 + 8, L1 + W - 8, 540, 1340, 40) + lattice(L2 + 8, L2 + W - 8, 540, 1340, 40);

/** Derrick stands exactly over the "i"; its sides taper from the drill floor to the crown. */
const side = (y: number) => 20 + ((y - 390) / 300) * 42;
const derrick = (() => {
  let d = `M${PIPE_X - side(690)} 690L${PIPE_X - side(390)} 390H${PIPE_X + side(390)}L${PIPE_X + side(690)} 690`;
  for (let i = 0; i < 6; i++) {
    const a = 690 - i * 50;
    const b = a - 50;
    d += `M${PIPE_X - side(a)} ${a}L${PIPE_X + side(b)} ${b}M${PIPE_X + side(a)} ${a}L${PIPE_X - side(b)} ${b}M${PIPE_X - side(b)} ${b}H${PIPE_X + side(b)}`;
  }
  return d;
})();

export const RigAboveWater: React.FC<{ f: number }> = ({ f }) => {
  const b = T.rigBuild;
  const legs = k(f, [b, b + 24], [540, 1420], out);
  const deck = k(f, [b + 10, b + 30], [0, 1], out);
  const tower = k(f, [b + 16, b + 48], [0, 1]);
  const kit = k(f, [b + 26, b + 44], [0, 1], out);
  const on = k(f, [T.powerOn, T.powerOn + 8], [0, 1]);
  const block = 440 + ((k(f, [T.drill, T.seabed], [0, 5]) % 1) * 190);
  return (
    <g>
      {/* The two "l" bars are the rig's legs, the "i" bar is the conductor pipe. */}
      <g fill={C.navy}>
        <rect x={L1} y={540} width={W} height={Math.max(0, legs - 540)} />
        <rect x={L2} y={540} width={W} height={Math.max(0, legs - 540)} />
        <rect x={1612.2} y={760} width={W} height={Math.max(0, legs - 760)} opacity={deck} />
      </g>
      <clipPath id="legs"><rect x={L1} y={540} width={200} height={Math.max(0, legs - 540)} /></clipPath>
      <path d={LEG_LATTICE} clipPath="url(#legs)" stroke="#5F9CC6" strokeOpacity={0.55} strokeWidth={3} fill="none" />
      <clipPath id="tower"><rect x={1560} y={700 - 330 * tower} width={152} height={330 * tower} /></clipPath>
      <path d={derrick} clipPath="url(#tower)" fill="none" stroke={C.navy} strokeWidth={7} strokeLinejoin="round" />
      <g opacity={tower > 0.98 ? 1 : 0}>
        <path d={`M${PIPE_X} 390V${block}`} stroke={C.navy} strokeWidth={4} />
        <rect x={PIPE_X - 15} y={block} width={30} height={28} rx={5} fill={C.infy} />
        <path d={`M${PIPE_X} ${block + 28}V700`} stroke={C.navy} strokeWidth={9} />
        <circle cx={PIPE_X} cy={378} r={9} fill={C.cyan} opacity={0.25 + 0.75 * on} />
        <circle cx={PIPE_X} cy={378} r={9 + ((f - T.powerOn + 200) % 20) * 2.6} fill="none" stroke={C.cyan} strokeWidth={4}
          opacity={on * (1 - ((f - T.powerOn + 200) % 20) / 20)} />
      </g>
      {/* Crane and living quarters */}
      <g transform={`translate(0 ${(1 - kit) * 60})`} opacity={kit}>
        <path d="M1512 690V600L1440 500M1512 600L1530 570L1440 500V590" stroke={C.navy} strokeWidth={8} fill="none" strokeLinejoin="round" />
        <rect x={1862} y={580} width={92} height={114} fill={C.navy} />
        <path d="M1850 572H1998L1980 586H1850Z" fill={C.infy} />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={1874 + (i % 3) * 25} y={602 + Math.floor(i / 3) * 28} width={16} height={14}
            fill={on > (i % 5) / 6 ? "#8FE0FF" : "#24507D"} />
        ))}
      </g>
      <g transform={`translate(${1730 * (1 - deck)} 0) scale(${deck} 1)`}>
        <path d="M1490 690H1970L1945 768H1525Z" fill={C.navy} />
        <path d="M1503 708H1964" stroke={C.infy} strokeWidth={7} />
        <path d="M1503 708H1964" stroke={C.cyan} strokeWidth={7} pathLength={1} strokeDasharray="0.12 0.21"
          strokeDashoffset={-f * 0.03} opacity={on} />
      </g>
    </g>
  );
};

export const LegsUnderWater: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.rigBuild + 14 || f > 346) return null;
  const bottom = k(f, [T.rigBuild + 14, T.rigBuild + 44], [SEA_LEVEL, SEABED + 40]);
  const top = f < 285 ? SEA_LEVEL + 14 : 930;
  const y0 = 1240;
  let d = "";
  for (let y = y0; y < bottom; y += 56)
    for (const x of [L1, L2]) d += `M${x + 7} ${y}L${x + W - 7} ${y + 56}M${x + W - 7} ${y}L${x + 7} ${y + 56}`;
  return (
    <g opacity={k(f, [T.launch, 326], [1, 0])}>
      <clipPath id="deepLegs"><rect x={L1} y={top} width={200} height={Math.max(0, bottom - top)} /></clipPath>
      <g clipPath="url(#deepLegs)">
        <rect x={L1} y={top} width={W} height={3000} fill="url(#legFill)" />
        <rect x={L2} y={top} width={W} height={3000} fill="url(#legFill)" />
        <path d={d} stroke="#4C87B4" strokeOpacity={0.5} strokeWidth={3} fill="none" />
      </g>
      <rect x={1612.2} y={top} width={W} height={Math.max(0, Math.min(1480, bottom) - top)} fill="url(#legFill)" />
    </g>
  );
};

export const DrillString: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.drill || f > 325) return null;
  const y = bitY(f);
  const spin = f * 13;
  const top = 1470;
  const joints = [];
  for (let j = y - 130; j > Math.max(top, y - 1500); j -= 150) joints.push(j);
  const gone = k(f, [T.launch, T.launch + 14], [1, 0]);
  return (
    <g opacity={gone}>
      {y - 60 > top && (
        <>
          <rect x={PIPE_X - 10} y={top} width={20} height={y - 60 - top} fill="url(#steel)" />
          {joints.map((j) => <rect key={Math.round(y - j)} x={PIPE_X - 16} y={j} width={32} height={26} rx={4} fill="url(#steel)" />)}
          {/* Data pulses: Infy's technology steering the bit */}
          <path d={`M${PIPE_X} ${top}V${y - 60}`} stroke={C.cyan} strokeWidth={8} strokeLinecap="round"
            strokeDasharray="46 260" strokeDashoffset={-f * 62} />
        </>
      )}
      {y > top && (
        <g transform={`translate(${PIPE_X} ${y})`}>
          <clipPath id="bit"><path d="M-20 -86H20V-60L56 -34V18Q50 44 30 40L15 62L0 44L-15 62L-30 40Q-50 44 -56 18V-34L-20 -60Z" /></clipPath>
          <g clipPath="url(#bit)">
            <rect x={-60} y={-90} width={120} height={160} fill="url(#bitSteel)" />
            {[-3, -2, -1, 0, 1, 2, 3].map((i) => {
              const x = i * 44 + (spin % 44);
              return <path key={i} d={`M${x} -60L${x + 18} -60L${x - 22} 70L${x - 42} 70Z`} fill={C.navy} opacity={0.72} />;
            })}
          </g>
        </g>
      )}
    </g>
  );
};
