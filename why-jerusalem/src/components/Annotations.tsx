import React from "react";
import { Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts } from "../theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Shared SVG filter that makes strokes look hand-drawn with a felt marker. */
export const MarkerFilterDefs: React.FC = () => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 3) % 4; // boil the line at 10fps, like hand animation
  return (
    <defs>
      <filter id="marker" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={seed} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={4} />
      </filter>
      <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={seed} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={2.2} />
      </filter>
    </defs>
  );
};

const pathLen = (pts: [number, number][]) =>
  pts.reduce((acc, p, i) => (i === 0 ? 0 : acc + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])), 0);

const pointAt = (pts: [number, number][], dist: number): [number, number] => {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + seg >= dist) {
      const t = (dist - acc) / (seg || 1);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    }
    acc += seg;
  }
  return pts[pts.length - 1];
};

/** Smooth a polyline with Catmull-Rom so routes feel hand-drawn, not robotic. */
export const smooth = (pts: [number, number][], seg = 10): [number, number][] => {
  if (pts.length < 3) return pts;
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};

/** A route drawn on the map by a red marker, with a pen tip leading it. */
export const MarkerRoute: React.FC<{
  points: [number, number][];
  progress: number;
  color?: string;
  width?: number;
  dashed?: boolean;
  arrow?: boolean;
}> = ({ points, progress, color = colors.red, width = 7, dashed = false, arrow = true }) => {
  const { width: W, height: H } = useVideoConfig();
  const L = pathLen(points);
  const drawn = L * Math.max(0, Math.min(1, progress));
  const d = points.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
  const tip = pointAt(points, drawn);
  const before = pointAt(points, Math.max(0, drawn - 12));
  const ang = (Math.atan2(tip[1] - before[1], tip[0] - before[0]) * 180) / Math.PI;
  const id = `m${Math.round(points[0][0])}_${Math.round(points[0][1])}`;
  if (drawn <= 0.5 || points.length < 2) return null;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <MarkerFilterDefs />
      <mask id={id}>
        <path d={d} fill="none" stroke="#fff" strokeWidth={width * 3} strokeLinecap="round" strokeDasharray={`${drawn} ${L + 10}`} />
      </mask>
      <g filter="url(#marker)">
        {/* soft ink bleed under the line */}
        <path d={d} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={width * 2.1} strokeLinecap="round" mask={`url(#${id})`} />
        <path
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={dashed ? `${width * 2.6} ${width * 2.2}` : undefined}
          mask={`url(#${id})`}
        />
        {arrow && progress > 0.02 ? (
          <path
            d={`M${-width * 2.6},${-width * 2} L0,0 L${-width * 2.6},${width * 2}`}
            transform={`translate(${tip[0]},${tip[1]}) rotate(${ang})`}
            fill="none"
            stroke={color}
            strokeWidth={width * 0.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
      </g>
    </svg>
  );
};

/** City pin that pops in with a spring, pulses, and carries a label tag. */
export const CityPin: React.FC<{
  x: number;
  y: number;
  label: string;
  sub?: string;
  at: number; // frame (local) it appears
  side?: "right" | "left" | "top" | "bottom";
  color?: string;
  size?: number;
  pulse?: boolean;
}> = ({ x, y, label, sub, at, side = "right", color = colors.red, size = 1, pulse = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps, config: { damping: 11, stiffness: 180, mass: 0.6 } });
  const ringT = ((frame - at) % 45) / 45;
  const labelIn = spring({ frame: frame - at - 4, fps, config: { damping: 18, stiffness: 160 } });
  const off = 26 * size;
  const pos: Record<string, React.CSSProperties> = {
    right: { left: off, top: 0, translate: "0 -50%" },
    left: { right: off, top: 0, translate: "0 -50%" },
    top: { left: 0, bottom: off, translate: "-50% 0" },
    bottom: { left: 0, top: off, translate: "-50% 0" },
  };
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0 }}>
      {pulse ? (
        <div
          style={{
            position: "absolute", left: 0, top: 0, width: 70 * size, height: 70 * size, borderRadius: "50%",
            border: `3px solid ${color}`, translate: "-50% -50%", scale: String(0.2 + ringT * 1.2), opacity: (1 - ringT) * 0.8,
          }}
        />
      ) : null}
      <div
        style={{
          position: "absolute", left: 0, top: 0, width: 20 * size, height: 20 * size, borderRadius: "50%",
          background: color, border: `${3 * size}px solid ${colors.paper}`, boxShadow: "0 3px 8px rgba(0,0,0,0.45)",
          translate: "-50% -50%", scale: String(s),
        }}
      />
      <div
        style={{
          position: "absolute", ...pos[side], whiteSpace: "nowrap", opacity: labelIn,
          clipPath: `inset(0 ${(1 - labelIn) * 100}% 0 0)`,
        }}
      >
        <div
          style={{
            fontFamily: fonts.label, fontWeight: 700, fontSize: 40 * size, letterSpacing: 3, color: colors.ink,
            background: colors.paper, padding: `${4 * size}px ${14 * size}px`, boxShadow: "0 4px 14px rgba(0,0,0,0.35)",
            rotate: `${(random(label) - 0.5) * 3}deg`,
          }}
        >
          {label}
        </div>
        {sub ? (
          <div style={{ fontFamily: fonts.type, fontSize: 24 * size, color: colors.paper, background: colors.ink, padding: "3px 10px", marginTop: 6, display: "inline-block" }}>
            {sub}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** Hand-drawn ellipse that draws itself around a point. */
export const HandCircle: React.FC<{ x: number; y: number; rx: number; ry: number; progress: number; color?: string; width?: number }> = ({
  x, y, rx, ry, progress, color = colors.red, width = 6,
}) => {
  const { width: W, height: H } = useVideoConfig();
  // 1.15 turns with a little drift, like a real marker circle.
  const pts: [number, number][] = [];
  const N = 80;
  for (let i = 0; i <= N; i++) {
    const a = -Math.PI * 0.6 + (i / N) * Math.PI * 2 * 1.15;
    const drift = 1 + 0.06 * Math.sin(i * 0.21) + (i / N) * 0.08;
    pts.push([x + Math.cos(a) * rx * drift, y + Math.sin(a) * ry * drift]);
  }
  const L = pathLen(pts);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <MarkerFilterDefs />
      <path
        d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" filter="url(#marker)"
        strokeDasharray={`${L * progress} ${L + 10}`}
      />
    </svg>
  );
};

/** Handwritten note (Caveat) that writes on left-to-right. */
export const HandNote: React.FC<{ x: number; y: number; text: string; at: number; size?: number; color?: string; rotate?: number; dur?: number }> = ({
  x, y, text, at, size = 54, color = colors.red, rotate = -4, dur = 14,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, fontFamily: fonts.hand, fontSize: size, color, rotate: `${rotate}deg`,
        whiteSpace: "nowrap", clipPath: `inset(-20% ${(1 - p) * 100}% -20% -5%)`, textShadow: "0 1px 0 rgba(255,255,255,0.25)",
      }}
    >
      {text}
    </div>
  );
};

/** A number that counts up, with tabular digits. */
export const CountUp: React.FC<{ from: number; to: number; at: number; dur: number; format?: (n: number) => string; style?: React.CSSProperties }> = ({
  from, to, at, dur, format = (n) => Math.round(n).toLocaleString("en-US"), style,
}) => {
  const frame = useCurrentFrame();
  const v = interpolate(frame, [at, at + dur], [from, to], { ...clamp, easing: Easing.out(Easing.cubic) });
  return <span style={{ fontVariantNumeric: "tabular-nums", ...style }}>{format(v)}</span>;
};

/** Paper label for water bodies etc. (italic serif, letter-spaced). */
export const MapLabel: React.FC<{ x: number; y: number; text: string; opacity?: number; size?: number; color?: string; rotate?: number; italic?: boolean }> = ({
  x, y, text, opacity = 1, size = 30, color = "rgba(29,26,22,0.75)", rotate = 0, italic = true,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, translate: "-50% -50%", rotate: `${rotate}deg`, opacity,
      fontFamily: italic ? fonts.serifItalic : fonts.label, fontSize: size, letterSpacing: size * 0.25, color,
      whiteSpace: "nowrap", textTransform: italic ? "none" : "uppercase",
    }}
  >
    {text}
  </div>
);
