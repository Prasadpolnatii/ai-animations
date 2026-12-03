import React from "react";
import { Easing, interpolate } from "remotion";
import { Crown } from "../scenes";

// A ruler on the map: a gold crown that drops onto his city on the spoken word (14 frames, an
// overshoot under 10%), lands with a ring on the ground and a glint, floats gently while he is
// talked about, and leaves rising. fall: a deposed or captured ruler; after landing the crown tips
// over, slides off and greys.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const land = Easing.bezier(0.16, 1, 0.3, 1);

// the crown, its base centre at (0, 0), about 64 px wide
const CROWN_PATH = "M-30 -6 L-34 -40 L-17 -22 L0 -48 L17 -22 L34 -40 L30 -6 Z";

const Sparkle: React.FC<{ x: number; y: number; s: number; o: number }> = ({ x, y, s, o }) =>
  o > 0.01 ? (
    <path d={`M${x} ${y - 9 * s} Q${x} ${y} ${x + 9 * s} ${y} Q${x} ${y} ${x} ${y + 9 * s} Q${x} ${y} ${x - 9 * s} ${y} Q${x} ${y} ${x} ${y - 9 * s} Z`} fill="#fffbe6" opacity={o} />
  ) : null;

export const CrownMark: React.FC<{ c: Crown; i: number; frame: number; xy: [number, number] }> = ({ c, i, frame, xy }) => {
  const t = frame - c.f;
  const inK = interpolate(t, [0, 14], [0, 1], { ...clamp, easing: land });
  const over = interpolate(t, [6, 11, 16], [0, 1, 0], clamp) * 0.08; // ≤ 10% overshoot on landing
  const outK = interpolate(frame, [c.to - 10, c.to], [1, 0], clamp);
  // the fall: tips over and slides off, greying
  const fallK = c.fall ? interpolate(t, [34, 58], [0, 1], { ...clamp, easing: Easing.bezier(0.55, 0, 0.85, 0.4) }) : 0;
  const op = Math.min(inK * 1.4, 1) * outK * (1 - fallK * 0.55);
  if (op <= 0.01) return null;
  const drop = (1 - inK) * -70 - (1 - outK) * 24;
  const float = Math.sin((frame + i * 17) / 14) * 2.2 * inK * (1 - fallK);
  const scale = (0.6 + 0.4 * inK + over) * 1.5;
  const tilt = fallK * -62;
  const slide = fallK * -26;
  const grey = fallK;
  const [x, y] = xy;
  const id = `cr${i}`;
  // the glint: a light band sweeping across after landing, then again every ~3 s
  const sweepT = ((t - 12) % 90) / 26;
  const sweep = t > 12 && sweepT >= 0 && sweepT <= 1 ? sweepT : -1;
  const ring = interpolate(t, [10, 34], [0, 1], clamp);
  const sparkle = (k: number) => {
    const p = (t - 14 - k * 9) / 22;
    return p > 0 && p < 1 ? Math.sin(Math.PI * p) * (1 - grey) : 0;
  };
  return (
    <g opacity={op}>
      {/* the landing ring on the ground */}
      {ring > 0 && ring < 1 ? <ellipse cx={x} cy={y} rx={14 + 46 * ring} ry={(14 + 46 * ring) * 0.38} fill="none" stroke="#ffd65c" strokeWidth={3 * (1 - ring) + 0.6} opacity={(1 - ring) * 0.9} /> : null}
      <ellipse cx={x} cy={y + 2} rx={38} ry={10} fill="#000" opacity={0.35 * inK * (1 - fallK)} />
      <g transform={`translate(${x + slide} ${y - 10 + drop + float + fallK * 14}) rotate(${tilt}) scale(${scale})`} style={{ filter: grey ? `grayscale(${grey})` : undefined }}>
        <defs>
          <linearGradient id={`${id}-g`} x1="0" y1="-48" x2="0" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#fff6c8" />
            <stop offset="0.35" stopColor="#ffd34d" />
            <stop offset="0.75" stopColor="#e9a412" />
            <stop offset="1" stopColor="#a86a05" />
          </linearGradient>
          <clipPath id={`${id}-c`}>
            <path d={CROWN_PATH} />
            <rect x={-32} y={-8} width={64} height={14} rx={3} />
          </clipPath>
        </defs>
        <ellipse cx={0} cy={-20} rx={52} ry={40} fill="#ffc93c" opacity={0.42} filter="url(#softGlow)" />
        {/* points and their pearls */}
        <path d={CROWN_PATH} fill={`url(#${id}-g)`} stroke="#5a3a02" strokeWidth={2} strokeLinejoin="round" />
        {[
          [-34, -40],
          [0, -48],
          [34, -40],
        ].map(([px, py], k) => (
          <circle key={k} cx={px} cy={py - 3} r={4.6} fill="#fff8de" stroke="#5a3a02" strokeWidth={1.4} />
        ))}
        {/* the band with its jewels */}
        <rect x={-32} y={-8} width={64} height={14} rx={3} fill={`url(#${id}-g)`} stroke="#5a3a02" strokeWidth={2} />
        <circle cx={0} cy={-1} r={4.2} fill="#e0213b" stroke="#5a0a14" strokeWidth={1} />
        <circle cx={-17} cy={-1} r={3.3} fill="#2a7bff" stroke="#0a2a5a" strokeWidth={1} />
        <circle cx={17} cy={-1} r={3.3} fill="#22c38a" stroke="#0a4a32" strokeWidth={1} />
        <circle cx={-1} cy={-28} r={2.6} fill="#e0213b" stroke="#5a0a14" strokeWidth={0.8} />
        {/* the glint */}
        {sweep >= 0 ? (
          <g clipPath={`url(#${id}-c)`}>
            <rect x={-70 + sweep * 140} y={-60} width={16} height={80} fill="#ffffff" opacity={0.75} transform={`skewX(-22)`} />
          </g>
        ) : null}
        <Sparkle x={-26} y={-50} s={0.9} o={sparkle(0)} />
        <Sparkle x={30} y={-56} s={1.1} o={sparkle(1)} />
        <Sparkle x={4} y={-64} s={0.7} o={sparkle(2)} />
      </g>
    </g>
  );
};
