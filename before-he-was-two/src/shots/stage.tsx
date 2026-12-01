import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Grain } from "../three/kit";
import { SHOTS, TIMELINE_OFFSET, lineStart, markOffset } from "../timeline";

// A painted 2D stage for the shots built as motion graphics (the Temple, Herod's order).
// Scene units: a 2400 x 1920 picture, x from -660 to 1740, drawn with "slice": 9:16 shows the
// middle 1080 columns (x 0..1080, 1:1), 16:9 shows the full width and rows ~285..1635.
// Keep what matters inside x 0..1080 and y 450..1620 (the header and card sit above 450 in 9:16).
export const VB = { x: -660, y: 0, w: 2400, h: 1920 };

// Seconds into a shot at which a narration line (or a word inside it) is spoken
export const shotTime = (shot: string, line: string, word?: string, fallback = 0) => {
  const s = SHOTS.find((x) => x.id === shot)!;
  return (lineStart(line) + (word ? markOffset(line, word, fallback) : 0) - TIMELINE_OFFSET - s.from) / 30;
};

export type Cam2D = { fx: number; fy: number; z: number };
// A layer's transform for a camera (depth 0 = fixed to the lens, 1 = moves fully with the camera)
export const camTransform = (c: Cam2D, depth = 1) => {
  const z = 1 + (c.z - 1) * depth;
  return `translate(${c.fx} ${c.fy}) scale(${z}) translate(${-c.fx} ${-c.fy})`;
};
export const camPoint = (c: Cam2D, x: number, y: number, depth = 1) => {
  const z = 1 + (c.z - 1) * depth;
  return { x: c.fx + (x - c.fx) * z, y: c.fy + (y - c.fy) * z };
};

export const useStage = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const s = Math.max(width / VB.w, height / VB.h);
  const cx = VB.x + VB.w / 2;
  const cy = VB.y + VB.h / 2;
  // scene units -> fractions of the frame (for PinLabel)
  const toFrac = (x: number, y: number) => ({ x: (width / 2 + (x - cx) * s) / width, y: (height / 2 + (y - cy) * s) / height });
  return { frame, t: frame / fps, wide: width > height, toFrac };
};

export const Stage: React.FC<{ children: React.ReactNode; background: string; grain?: number; vignette?: number; overlay?: React.ReactNode }> = ({
  children,
  background,
  grain = 0.16,
  vignette = 0.55,
  overlay,
}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background, overflow: "hidden" }}>
      <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} preserveAspectRatio="xMidYMid slice" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        {children}
      </svg>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 52%, transparent 48%, rgba(0,0,0,${vignette}) 100%)` }} />
      <Grain frame={frame} opacity={grain} />
      {overlay}
    </AbsoluteFill>
  );
};

// Points along a chain of cubic Béziers ([p0, c1, c2, p1, c1, c2, p2, ...]), u in 0..1, evened out
// by length so a walker keeps a steady pace
type Pt = [number, number];
export const pathOf = (pts: Pt[]) => {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i + 2 < pts.length; i += 3) d += ` C${pts[i][0]} ${pts[i][1]} ${pts[i + 1][0]} ${pts[i + 1][1]} ${pts[i + 2][0]} ${pts[i + 2][1]}`;
  return d;
};
export const bezierWalker = (pts: Pt[]) => {
  const raw = (u: number): Pt => {
    const n = Math.floor((pts.length - 1) / 3);
    const k = Math.min(n - 1, Math.floor(u * n));
    const t = u * n - k;
    const [a, b, c, e] = [pts[3 * k], pts[3 * k + 1], pts[3 * k + 2], pts[3 * k + 3]];
    const m = 1 - t;
    return [
      m * m * m * a[0] + 3 * m * m * t * b[0] + 3 * m * t * t * c[0] + t * t * t * e[0],
      m * m * m * a[1] + 3 * m * m * t * b[1] + 3 * m * t * t * c[1] + t * t * t * e[1],
    ];
  };
  const N = 400;
  const len: number[] = [0];
  let prev = raw(0);
  for (let i = 1; i <= N; i++) {
    const p = raw(i / N);
    len.push(len[i - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1]));
    prev = p;
  }
  const total = len[N];
  const at = (s: number): Pt => {
    const target = Math.min(1, Math.max(0, s)) * total;
    let i = 1;
    while (i < N && len[i] < target) i++;
    const f = (target - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]);
    return raw((i - 1 + f) / N);
  };
  return { at, total };
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
// 0..1 over [a, b] seconds with the channel's in-out curve
export const ramp = (t: number, a: number, b: number) => {
  const x = clamp01((t - a) / (b - a));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
