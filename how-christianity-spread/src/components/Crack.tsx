import { geoInterpolate } from "d3-geo";
import React from "react";
import { interpolate } from "remotion";
import { LonLat } from "../data";

// A break, not a line (the 1054 schism): a lightning crack strikes down the seam in ~10 frames with
// a white flash and forked branches, re-strikes twice, then stays as a glowing jagged fracture.
// The jag is fixed to the geography (samples along the seam, offsets from a seeded random), so it
// holds still as the camera moves.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const rng = (seed: number) => {
  let x = seed;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
};

type Proj = (p: LonLat) => [number, number] | null;

const samples = (pts: LonLat[], n: number): LonLat[] => {
  const out: LonLat[] = [];
  const per = Math.max(1, Math.round(n / (pts.length - 1)));
  for (let k = 0; k < pts.length - 1; k++) {
    const f = geoInterpolate(pts[k], pts[k + 1]);
    for (let i = 0; i < per; i++) out.push(f(i / per) as LonLat);
  }
  out.push(pts[pts.length - 1]);
  return out;
};

export const Crack: React.FC<{ pts: LonLat[]; from: number; to: number; frame: number; proj: Proj; restrikes?: number[] }> = ({ pts, from, to, frame, proj, restrikes = [] }) => {
  const t = frame - from;
  if (t < 0 || frame > to + 16) return null;
  const op = interpolate(frame, [to, to + 16], [1, 0], clamp);
  const reveal = interpolate(t, [0, 10], [0, 1], clamp);
  // the main bolt, on screen
  const geo = samples(pts, 15);
  const xy = geo.map((p) => proj(p));
  if (xy.some((p) => !p)) return null;
  const P = xy as [number, number][];
  const r = rng(1054);
  let off = 0;
  const jag: [number, number][] = P.map((p, i) => {
    const a = P[Math.max(0, i - 1)];
    const b = P[Math.min(P.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L = Math.hypot(dx, dy) || 1;
    off = off * 0.35 + (r() * 2 - 1) * 34; // a random walk with sharp kinks: lightning, not a spring
    const amp = off;
    return i === 0 || i === P.length - 1 ? p : [p[0] + (-dy / L) * amp, p[1] + (dx / L) * amp];
  });
  const n = Math.max(2, Math.ceil(jag.length * reveal));
  const main = jag.slice(0, n);
  const d = "M" + main.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L");
  // forks: short jagged branches off the bolt
  const fr = rng(7);
  const forks = Array.from({ length: 8 }, (_, k) => {
    const at = Math.floor(((k + 0.5) / 8) * (jag.length - 4)) + 2;
    if (at >= n) return null;
    const [x0, y0] = jag[at];
    const side = k % 2 ? 1 : -1;
    const base = Math.atan2(jag[at + 1][1] - jag[at - 1][1], jag[at + 1][0] - jag[at - 1][0]);
    const ang = base + side * (0.6 + fr() * 0.6);
    const len = 55 + fr() * 85;
    const grow = interpolate(t, [at / jag.length * 10, at / jag.length * 10 + 6], [0, 1], clamp);
    const segs = 5;
    let x = x0;
    let y = y0;
    let path = `M${x0.toFixed(1)} ${y0.toFixed(1)}`;
    for (let j = 1; j <= segs; j++) {
      const a = ang + (fr() * 2 - 1) * 0.7;
      const step = ((len / segs) * grow);
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
      path += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return path;
  }).filter(Boolean) as string[];
  // the strike flashes: the first, then the re-strikes
  const strikes = [0, 4, 9, ...restrikes.map((f) => f - from)];
  const flash = Math.max(...strikes.map((s) => interpolate(t, [s, s + 2, s + 14], [0, 1, 0], clamp)));
  const flicker = 0.85 + 0.15 * Math.sin(frame * 1.7) * Math.sin(frame * 0.53);
  return (
    <g opacity={op}>
      {/* the light of the strike over the whole map */}
      {flash > 0.02 ? <rect x={-200} y={-200} width={2400} height={1500} fill="#dfe9ff" opacity={0.32 * flash} /> : null}
      {/* glow */}
      <path d={d} fill="none" stroke="#9fc3ff" strokeOpacity={0.45 + 0.4 * flash} strokeWidth={26 + 30 * flash} strokeLinejoin="round" strokeLinecap="round" filter="url(#softGlow)" />
      {forks.map((f, k) => (
        <path key={`fg${k}`} d={f} fill="none" stroke="#9fc3ff" strokeOpacity={0.35 + 0.5 * flash} strokeWidth={9} strokeLinecap="round" filter="url(#softGlow)" />
      ))}
      {/* the fracture: a dark gap with bright edges */}
      <path d={d} fill="none" stroke="#05060b" strokeOpacity={0.85} strokeWidth={12} strokeLinejoin="round" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#ffffff" strokeOpacity={(0.75 + 0.25 * flash) * flicker} strokeWidth={4 + 4 * flash} strokeLinejoin="round" strokeLinecap="round" />
      {forks.map((f, k) => (
        <g key={`f${k}`}>
          <path d={f} fill="none" stroke="#05060b" strokeOpacity={0.7} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <path d={f} fill="none" stroke="#eaf2ff" strokeOpacity={(0.55 + 0.45 * flash) * flicker} strokeWidth={1.8 + 1.2 * flash} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      {/* the bolt's head while it strikes */}
      {reveal < 1 ? <circle cx={main[main.length - 1][0]} cy={main[main.length - 1][1]} r={10} fill="#ffffff" filter="url(#softGlow)" /> : null}
    </g>
  );
};
