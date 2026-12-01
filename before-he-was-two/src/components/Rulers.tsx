import React from "react";
import { interpolate } from "remotion";
import type { LonLat } from "../data";
import { display } from "../fonts";
import { HEIGHT, OUTRO_START, WIDTH, beatById, journeyColor } from "../timeline";

// Distance rulers: a thin bracket beside a route, with ticks at both ends and faint leaders back to
// the route, and a compact pill with the distance. The numbers match the counter in the header:
// 112 km on the road to Bethlehem, 520 km so far on reaching the Nile Delta, 993 km home again.
// The dashed Coptic extension gets "~1,700 km by tradition" (the whole journey if it went that far).

export type RulerDef = {
  key: string;
  beat: string; // the beat whose route it measures (it appears as that route arrives)
  text: string;
  sub?: string;
  toward: LonLat; // the side of the route the bracket sits on
  dashed?: boolean;
  until?: "outro"; // stays up to the outro instead of leaving with its beat
};

export const RULERS: RulerDef[] = [
  { key: "road", beat: "road", text: "112 km", toward: [35.95, 32.2] },
  { key: "egypt", beat: "egypt", text: "520 km", sub: "so far", toward: [33.6, 30.1] },
  { key: "tradition", beat: "tradition", text: "~1,700 km", sub: "by tradition", toward: [32.7, 28.6], dashed: true, until: "outro" },
  { key: "home", beat: "home", text: "993 km", sub: "in all", toward: [34.4, 30.6], until: "outro" },
];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SAFE = 36;

type V = [number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1];

export const Ruler: React.FC<{ ruler: RulerDef; frame: number; project: (p: LonLat) => V | null }> = ({ ruler, frame, project }) => {
  const b = beatById(ruler.beat);
  const start = b.arrive - 4;
  const end = ruler.until === "outro" ? OUTRO_START + 20 : b.next - 2;
  const fadeOut = ruler.until === "outro" ? [OUTRO_START + 4, OUTRO_START + 20] : [b.next - 14, b.next - 2];
  if (frame < start || frame > end || !b.arcs.length) return null;
  const draw = interpolate(frame, [start, start + 24], [0, 1], { ...clamp, easing: (t) => 1 - (1 - t) ** 3 });
  const opacity = interpolate(frame, fadeOut, [1, 0], clamp);
  const labelIn = interpolate(frame, [start + 12, start + 26], [0, 1], clamp);

  const route = [b.arcs[0].a, ...b.arcs.map((a) => a.b)].map((p) => project(p as LonLat));
  if (route.some((p) => !p)) return null;
  const pts = route as V[];
  const A = pts[0];
  const B = pts[pts.length - 1];
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
  if (len < 30) return null;
  const d: V = [(B[0] - A[0]) / len, (B[1] - A[1]) / len];
  let n: V = [-d[1], d[0]];
  const T = project(ruler.toward);
  if (T && dot(sub(T, A), n) < 0) n = [-n[0], -n[1]];
  // clear the route's bulge on that side
  const o = Math.max(0, ...pts.map((p) => dot(sub(p, A), n))) + 58;
  const A1 = add(A, n, o);
  const B1 = add(A1, sub(add(B, n, o), A1), draw);
  const tick = (X: V) => [add(X, n, -12), add(X, n, 6)] as const;
  const leader = (X: V, X1: V) => [add(X, n, 12), add(X1, n, -14)] as const;
  const color = journeyColor(b.arcs[0].j);

  // the pill: centred beside the middle of the bracket, kept inside the frame
  const big = 28;
  const small = 15;
  const w = Math.max(ruler.text.length * big * 0.5 + 22, ruler.sub ? ruler.sub.length * small * 0.62 + 22 : 0) + 6;
  const h = ruler.sub ? 58 : 40;
  // wholly beyond the bracket (clear of the pins that rise from the route)
  const M = add(add(A1, sub(add(B, n, o), A1), 0.5), n, 14 + Math.abs(n[0]) * (w / 2) + Math.abs(n[1]) * (h / 2));
  const px = Math.min(Math.max(M[0] - w / 2, SAFE), WIDTH - SAFE - w);
  const py = Math.min(Math.max(M[1] - h / 2, SAFE), HEIGHT - SAFE - h);
  const dash = ruler.dashed ? "7 7" : undefined;
  const line = (p: readonly [V, V], k: string, extra: React.SVGProps<SVGLineElement> = {}) => (
    <g key={k}>
      <line x1={p[0][0]} y1={p[0][1]} x2={p[1][0]} y2={p[1][1]} stroke="#0b0d17" strokeOpacity={0.4} strokeWidth={3.6} strokeLinecap="round" {...extra} />
      <line x1={p[0][0]} y1={p[0][1]} x2={p[1][0]} y2={p[1][1]} stroke="#f6efdc" strokeWidth={1.6} strokeLinecap="round" {...extra} />
    </g>
  );

  return (
    <g opacity={opacity}>
      {line([A1, B1], "bar", { strokeDasharray: dash })}
      {line(tick(A1), "tickA")}
      {draw >= 1 ? line(tick(B1), "tickB") : null}
      <g opacity={0.45}>
        {line(leader(A, A1), "leadA", { strokeDasharray: "2 5" })}
        {draw >= 1 ? line(leader(B, add(B, n, o)), "leadB", { strokeDasharray: "2 5" }) : null}
      </g>
      <g opacity={labelIn}>
        <rect x={px} y={py} width={w} height={h} rx={h > 40 ? 14 : 20} fill="#0b1026" fillOpacity={0.78} stroke={color} strokeOpacity={0.75} strokeWidth={1.4} />
        <text x={px + w / 2} y={py + 30} textAnchor="middle" fill="#ffffff" fontFamily={display} fontWeight={600} fontSize={big} letterSpacing={1}>
          {ruler.text.toUpperCase()}
        </text>
        {ruler.sub ? (
          <text x={px + w / 2} y={py + 49} textAnchor="middle" fill={color} fontFamily={display} fontWeight={500} fontSize={small} letterSpacing={2.5}>
            {ruler.sub.toUpperCase()}
          </text>
        ) : null}
      </g>
    </g>
  );
};
