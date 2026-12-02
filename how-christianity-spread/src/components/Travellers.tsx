import { geoDistance, geoInterpolate } from "d3-geo";
import React from "react";
import { C, LonLat } from "../data";

// Journeys on the map: whoever travels is drawn travelling. A small ship sails the sea legs (its bow
// to the heading, rocking on the swell, a white wake behind); a robed traveller with a staff walks
// the land legs (legs swinging, a slight bounce); a band of three walks for a crowd. Behind them, no
// solid line: a short fading wake and a trail of small dots (where they have been). Light that
// spreads (the promise, the outro) is a comet with a fading tail.

export type Vehicle = "auto" | "ship" | "walk" | "group" | "comet";
export type Leg = { a: LonLat; b: LonLat; mode: string; len: number };
export type MapCtx = {
  frame: number;
  radius: number;
  projection: (p: LonLat) => [number, number] | null;
  path: (g: never) => string | null;
  visible: (p: LonLat) => boolean;
};

export const legsOf = (pts: [number, number, string][]): Leg[] =>
  pts.slice(1).map((p, k) => {
    const a: LonLat = [pts[k][0], pts[k][1]];
    const b: LonLat = [p[0], p[1]];
    return { a, b, mode: p[2], len: geoDistance(a, b) };
  });

const at = (legs: Leg[], total: number, u: number) => {
  let left = Math.min(1, Math.max(0, u)) * total;
  for (const l of legs) {
    if (left <= l.len || l === legs[legs.length - 1]) return { p: geoInterpolate(l.a, l.b)(Math.min(1, left / (l.len || 1e-9))) as LonLat, mode: l.mode };
    left -= l.len;
  }
  return { p: legs[0].a, mode: legs[0].mode };
};

const INK = C.ink;
const SAIL = "#fff4da";

// a ship, bow to the right, origin on the waterline
const ShipSprite: React.FC<{ color: string; frame: number }> = ({ color, frame }) => {
  const foam = 0.45 + 0.2 * Math.sin(frame * 0.5);
  return (
    <g>
      <ellipse cx={-4} cy={4} rx={34} ry={13} fill={color} opacity={0.38} filter="url(#softGlow)" />
      <path d="M-17 6 Q-32 2 -50 -2 M-17 8 Q-32 11 -50 15" fill="none" stroke="#ffffff" strokeOpacity={foam} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M18 7 Q22 9 26 8" fill="none" stroke="#ffffff" strokeOpacity={0.7} strokeWidth={1.8} strokeLinecap="round" />
      <path d="M-22 -1 H23 Q19 10 10 11 H-14 Q-20 9 -22 -1 Z" fill="#6b4423" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M-21 3 H21" stroke={color} strokeWidth={2.4} />
      <line x1={0} y1={-1} x2={0} y2={-36} stroke="#3b2412" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M-14 -31 Q0 -27 14 -31 Q18 -18 14 -6 Q0 -10 -14 -6 Q-10 -18 -14 -31 Z" fill={SAIL} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M0 -36 L12 -33 L0 -30 Z" fill={color} stroke={INK} strokeWidth={0.8} />
      <line x1={23} y1={-1} x2={30} y2={-7} stroke="#3b2412" strokeWidth={1.8} strokeLinecap="round" />
    </g>
  );
};

// a robed traveller with a staff, walking right, origin at the feet
const WalkerSprite: React.FC<{ color: string; phase: number; glow?: boolean }> = ({ color, phase, glow = true }) => {
  const sw = Math.sin(phase) * 0.5;
  const hip: [number, number] = [0, -13];
  const foot = (s: number): [number, number] => [hip[0] + Math.sin(s) * 12, hip[1] + Math.cos(s) * 12.5];
  const f1 = foot(sw);
  const f2 = foot(-sw);
  const bob = -Math.abs(Math.cos(phase)) * 1.6;
  const legs = `M${hip[0]} ${hip[1]} L${f1[0]} ${f1[1]} M${hip[0]} ${hip[1]} L${f2[0]} ${f2[1]}`;
  return (
    <g transform={`translate(0 ${bob})`}>
      {glow ? <ellipse cx={0} cy={-17} rx={19} ry={24} fill={color} opacity={0.35} filter="url(#softGlow)" /> : null}
      <ellipse cx={0} cy={-bob + 0.5} rx={10} ry={2.6} fill="#000000" opacity={0.4} />
      <path d={legs} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <path d={legs} stroke={SAIL} strokeWidth={2.8} strokeLinecap="round" />
      <line x1={8} y1={-38} x2={10 + Math.sin(phase) * 1.5} y2={0} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <line x1={8} y1={-38} x2={10 + Math.sin(phase) * 1.5} y2={0} stroke="#d9a866" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M-5 -28 L5 -28 L8.5 -11 L-8.5 -11 Z" fill={color} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M5 -25 L8 -22" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path d="M5 -25 L8 -22" stroke={SAIL} strokeWidth={2.2} strokeLinecap="round" />
      <circle cx={0.8} cy={-32.5} r={4.8} fill={SAIL} stroke={INK} strokeWidth={1.5} />
    </g>
  );
};

const GroupSprite: React.FC<{ color: string; phase: number }> = ({ color, phase }) => (
  <g>
    <ellipse cx={-14} cy={-16} rx={34} ry={24} fill={color} opacity={0.35} filter="url(#softGlow)" />
    <g transform="translate(-30 -3) scale(0.82)">
      <WalkerSprite color={color} phase={phase + 2.1} glow={false} />
    </g>
    <g transform="translate(-15 3) scale(0.9)">
      <WalkerSprite color={color} phase={phase + 1.0} glow={false} />
    </g>
    <WalkerSprite color={color} phase={phase} glow={false} />
  </g>
);

type JourneyProps = {
  ctx: MapCtx;
  legs: Leg[];
  t: number; // 0..1 of the journey travelled
  color: string;
  vehicle?: Vehicle;
  scale?: number;
  op?: number; // the whole journey's opacity
  vOp?: number; // the traveller's opacity (it leaves once arrived)
  crumbs?: boolean; // the dotted trail of where they have been
  tailPx?: number;
};

export const Journey: React.FC<JourneyProps> = ({ ctx, legs, t, color, vehicle = "auto", scale = 1, op = 1, vOp = 1, crumbs = true, tailPx = 150 }) => {
  if (t <= 0 || op <= 0 || !legs.length) return null;
  const { projection, visible, path, frame, radius } = ctx;
  const total = legs.reduce((a, l) => a + l.len, 0) || 1e-9;
  const px = total * radius;
  const comet = vehicle === "comet";
  const big = scale * 1.45; // the traveller itself, a little larger than the trail

  // the trail of dots
  const dots: React.ReactNode[] = [];
  if (crumbs) {
    const spacing = Math.max(14, px / 420);
    const n = Math.floor((t * px - (comet ? 0 : 26)) / spacing);
    for (let k = 1; k <= n; k++) {
      const { p } = at(legs, total, (k * spacing) / px);
      if (!visible(p)) continue;
      const xy = projection(p);
      if (!xy) continue;
      dots.push(<circle key={`d${k}`} cx={xy[0]} cy={xy[1]} r={2.4 * Math.min(1.2, scale)} fill={color} stroke={INK} strokeOpacity={0.55} strokeWidth={1} opacity={0.8} />);
    }
  }

  // the fading wake just behind the traveller
  const tail: React.ReactNode[] = [];
  const tu = Math.min(t, (comet ? tailPx : Math.min(tailPx, 95)) / px);
  const N = 12;
  if (tu > 0 && t < 1.0001) {
    for (let i = 0; i < N; i++) {
      const u0 = t - tu + (tu * i) / N;
      const u1 = t - tu + (tu * (i + 1)) / N;
      const coords = [0, 0.5, 1].map((k) => at(legs, total, u0 + (u1 - u0) * k).p);
      const d = path({ type: "LineString", coordinates: coords } as never) ?? "";
      const k = (i + 1) / N;
      tail.push(
        <path
          key={`t${i}`}
          d={d}
          fill="none"
          stroke={comet ? "#ffe6a0" : color}
          strokeOpacity={Math.pow(k, 1.4) * (comet ? 0.95 : 0.75)}
          strokeWidth={(comet ? 1 + 3.4 * k : 1.5 + 2.5 * k) * Math.min(1.2, scale)}
          strokeLinecap="round"
        />,
      );
    }
  }

  // the traveller
  let rider: React.ReactNode = null;
  const u = Math.min(t, 0.9995);
  const here = at(legs, total, u);
  if (vOp > 0 && visible(here.p)) {
    const xy = projection(here.p);
    const ahead = projection(at(legs, total, Math.min(1, u + 0.004)).p);
    const behind = projection(at(legs, total, Math.max(0, u - 0.004)).p);
    if (xy) {
      if (comet) {
        rider = (
          <g opacity={vOp}>
            <circle cx={xy[0]} cy={xy[1]} r={13 * scale} fill={color} opacity={0.5} filter="url(#softGlow)" />
            <circle cx={xy[0]} cy={xy[1]} r={4.4 * scale} fill="#ffffff" />
          </g>
        );
      } else {
        const a = ahead && behind ? [ahead[0] - behind[0], ahead[1] - behind[1]] : [1, 0];
        const flip = a[0] < -0.01 ? -1 : 1;
        const tiltDeg = Math.max(-22, Math.min(22, (Math.atan2(a[1], Math.abs(a[0]) + 1e-6) * 180) / Math.PI));
        const kind = vehicle === "auto" || vehicle === "group" ? (here.mode === "sea" ? "ship" : vehicle === "group" ? "group" : "walk") : vehicle;
        const rock = kind === "ship" ? Math.sin(frame * 0.21) * 3.5 : 0;
        const heave = kind === "ship" ? Math.sin(frame * 0.21 + 1.3) * 1.4 : 0;
        const phase = frame * 0.55;
        const lean = kind === "ship" ? tiltDeg * 0.6 : tiltDeg * 0.25;
        rider = (
          <g opacity={vOp} transform={`translate(${xy[0]} ${xy[1] + heave}) scale(${flip * big} ${big}) rotate(${lean + rock})`}>
            {kind === "ship" ? <ShipSprite color={color} frame={frame} /> : kind === "group" ? <GroupSprite color={color} phase={phase} /> : <WalkerSprite color={color} phase={phase} />}
          </g>
        );
      }
    }
  }

  return (
    <g opacity={op}>
      {dots}
      {tail}
      {rider}
    </g>
  );
};
