import React from "react";
import { random, useCurrentFrame } from "remotion";

const W = 250;
const H = 700;
const CX = W / 2;
const CY = 270;
const ARCH = `M 0 ${H} L 0 ${W * 0.62} Q 0 40 ${CX} 0 Q ${W} 40 ${W} ${W * 0.62} L ${W} ${H} Z`;
const PALETTE = [
  "#1f5fbf",
  "#7b2fa8",
  "#c22f4f",
  "#e08a1e",
  "#1d8f79",
  "#2b3fae",
  "#d9b02c",
];
const SPOKES = 14;
const RINGS = [46, 118, 205, 330, 560];

const point = (spoke: number, radius: number) => {
  const a = (spoke / SPOKES) * Math.PI * 2 + (radius % 2 ? 0 : 0.12);
  return `${CX + Math.cos(a) * radius},${CY + Math.sin(a) * radius}`;
};

const PANES = RINGS.slice(0, -1).flatMap((inner, ring) =>
  new Array(SPOKES).fill(0).map((_, s) => ({
    points: [
      point(s, inner),
      point(s + 1, inner),
      point(s + 1, RINGS[ring + 1]),
      point(s, RINGS[ring + 1]),
    ].join(" "),
    color: PALETTE[Math.floor(random(`pane-${ring}-${s}`) * PALETTE.length)],
    ring,
    phase: random(`phase-${ring}-${s}`) * 6.28,
  })),
);

const Cross: React.FC = () => (
  <path d="M -11 -74 H 11 V -26 H 48 V -4 H 11 V 92 H -11 V -4 H -48 V -26 H -11 Z" />
);

const Dove: React.FC = () => (
  <path d="M -62 6 C -40 2 -30 -6 -18 -18 C -30 -48 -22 -72 4 -88 C 4 -60 14 -44 26 -30 C 36 -42 52 -44 60 -32 L 74 -26 L 60 -20 C 56 8 32 28 4 24 C -14 40 -34 42 -54 36 C -42 30 -36 24 -32 16 C -44 16 -54 12 -62 6 Z" />
);

/** Arched window whose panes light up outward from the centre as he speaks. */
export const StainedGlass: React.FC<{
  id: string;
  motif: "cross" | "dove";
  levels: number[];
  style?: React.CSSProperties;
}> = ({ id, motif, levels, style }) => {
  const frame = useCurrentFrame();
  return (
    <svg
      width={W + 20}
      height={H + 20}
      viewBox={`-10 -10 ${W + 20} ${H + 20}`}
      style={{ position: "absolute", ...style }}
    >
      <defs>
        <clipPath id={`arch-${id}`}>
          <path d={ARCH} />
        </clipPath>
        <radialGradient id={`halo-${id}`}>
          <stop offset="0" stopColor="#fff3c9" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffd36b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath={`url(#arch-${id})`}>
        <rect width={W} height={H} fill="#0b0d1f" />
        {PANES.map((p, i) => (
          <polygon
            key={i}
            points={p.points}
            fill={p.color}
            stroke="#0a0b16"
            strokeWidth={5}
            fillOpacity={Math.min(
              1,
              0.3 +
                0.09 * Math.sin(frame / 30 + p.phase) +
                0.62 * levels[p.ring],
            )}
          />
        ))}
        <circle
          cx={CX}
          cy={CY}
          r={150}
          fill={`url(#halo-${id})`}
          opacity={0.35 + 0.5 * levels[0]}
        />
        <g
          transform={`translate(${CX} ${CY}) scale(${1 + 0.05 * levels[0]})`}
          fill="#ffe9ae"
          stroke="#0a0b16"
          strokeWidth={4}
          strokeLinejoin="round"
        >
          {motif === "cross" ? <Cross /> : <Dove />}
        </g>
      </g>
      <path d={ARCH} fill="none" stroke="#c9973f" strokeWidth={9} />
      <path d={ARCH} fill="none" stroke="#5c3c12" strokeWidth={2} />
    </svg>
  );
};
