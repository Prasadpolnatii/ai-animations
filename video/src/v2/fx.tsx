/**
 * v2 motion vocabulary: nothing on screen is ever still.
 *  - TealGround: deep teal with a slow breathing glow and paper fibre
 *  - LightShafts: warm volumetric beams that drift across the frame
 *  - WindowShadow: the shadow of a barred window sliding over a surface (First 150 opener)
 *  - Dust: deterministic motes drifting through the light
 *  - TornReveal: a jagged torn-paper edge that wipes content on
 *  - Drift: a slow camera move (push + pan + tiny rotation) for any layer, with parallax depth
 */
import React from "react";
import { AbsoluteFill, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { T } from "./theme2";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Deep teal ground. Living by default: the glow wanders, the paper fibre drifts, and an optional faint
 * linocut/photo (`art`) sits behind everything with its own slow parallax move.
 */
export const TealGround: React.FC<{ glow?: [number, number]; art?: string; artOpacity?: number; seed?: string }> = ({ glow = [62, 38], art, artOpacity = 0.13, seed = "tg" }) => {
  const f = useCurrentFrame();
  const gx = glow[0] + 9 * Math.sin(f / 70);
  const gy = glow[1] + 6 * Math.cos(f / 85);
  const dir = random(seed) > 0.5 ? 1 : -1;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 80% at ${gx}% ${gy}%, ${T.tealLift} 0%, ${T.teal} 45%, ${T.tealDeep} 100%)`, overflow: "hidden" }}>
      {art ? (
        <Img
          src={staticFile(art)}
          style={{
            position: "absolute", left: -260, top: -160, width: 2440, height: 1400, objectFit: "cover", opacity: artOpacity,
            filter: art.endsWith(".png") ? undefined : "grayscale(1) contrast(1.25) brightness(1.15)", mixBlendMode: art.endsWith(".png") ? "normal" : "screen",
            transform: `translate(${dir * (-90 + f * 1.1) % 400}px, ${-20 + 12 * Math.sin(f / 120)}px) scale(${1.08 + f * 0.0006})`,
          }}
        />
      ) : null}
      <Img src={staticFile("fx/paper.jpg")} style={{ position: "absolute", inset: -80, width: "calc(100% + 160px)", height: "calc(100% + 160px)", mixBlendMode: "soft-light", opacity: 0.6, transform: `translate(${-40 * Math.sin(f / 90)}px, ${-30 * Math.cos(f / 110)}px)` }} />
    </AbsoluteFill>
  );
};

/** A slow warm light sweeping diagonally across a surface (used on parchment pages). */
export const LightSweep: React.FC<{ period?: number; strength?: number; seed?: string }> = ({ period = 240, strength = 0.16, seed = "sw" }) => {
  const f = useCurrentFrame();
  const ph = random(seed) * period;
  const p = ((f + ph) % period) / period;
  const x = -900 + p * 3700;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: x, top: -400, width: 760, height: 1900, transform: "rotate(18deg)", background: `linear-gradient(90deg, rgba(255,246,222,0) 0%, rgba(255,246,222,${strength}) 50%, rgba(255,246,222,0) 100%)`, mixBlendMode: "screen", filter: "blur(30px)" }} />
      <div style={{ position: "absolute", left: x - 1100, top: -400, width: 900, height: 1900, transform: "rotate(18deg)", background: `linear-gradient(90deg, rgba(60,44,26,0) 0%, rgba(60,44,26,${strength * 0.55}) 50%, rgba(60,44,26,0) 100%)`, mixBlendMode: "multiply", filter: "blur(40px)" }} />
    </AbsoluteFill>
  );
};

/** Parchment. Living by default: the fibre drifts and a slow light sweeps across the page. */
export const PaperGround: React.FC<{ still?: boolean; seed?: string }> = ({ still, seed = "pg" }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 90% at ${50 + (still ? 0 : 6 * Math.sin(f / 100))}% 40%, ${T.paper} 0%, ${T.paper} 55%, ${T.paperShade} 100%)`, overflow: "hidden" }}>
      <Img src={staticFile("fx/paper.jpg")} style={{ position: "absolute", inset: -80, width: "calc(100% + 160px)", height: "calc(100% + 160px)", mixBlendMode: "multiply", opacity: still ? 0.22 : 0.3, transform: still ? undefined : `translate(${-36 * Math.sin(f / 95)}px, ${-20 * Math.cos(f / 120)}px) scale(1.04)` }} />
      {still ? null : <LightSweep seed={seed} />}
    </AbsoluteFill>
  );
};

/** Warm beams. `angle` in degrees from vertical; they slide slowly sideways and breathe. */
export const LightShafts: React.FC<{ angle?: number; strength?: number; count?: number; seed?: string; color?: string }> = ({
  angle = 24,
  strength = 0.55,
  count = 4,
  seed = "shafts",
  color = "255, 214, 150",
}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: count }).map((_, i) => {
        const w = 120 + 260 * random(`${seed}w${i}`);
        const x0 = -300 + 2300 * random(`${seed}x${i}`);
        const x = x0 + (f * (0.35 + 0.4 * random(`${seed}v${i}`))) % 2600 - 300;
        const a = strength * (0.35 + 0.65 * random(`${seed}a${i}`)) * (0.75 + 0.25 * Math.sin(f / (40 + 30 * random(`${seed}p${i}`)) + i));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              top: -300,
              left: x,
              width: w,
              height: 1800,
              transform: `rotate(${angle}deg)`,
              transformOrigin: "50% 0%",
              background: `linear-gradient(90deg, rgba(${color},0) 0%, rgba(${color},${a}) 50%, rgba(${color},0) 100%)`,
              filter: "blur(28px)",
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** A barred-window shadow sliding across a lit surface. */
export const WindowShadow: React.FC<{ from?: number; to?: number; opacity?: number }> = ({ from = -500, to = 300, opacity = 0.6 }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const x = interpolate(f, [0, durationInFrames], [from, to]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "multiply", opacity }}>
      <div
        style={{
          position: "absolute",
          left: x,
          top: -200,
          width: 2600,
          height: 1600,
          transform: "rotate(-14deg) skewX(-18deg)",
          background:
            "radial-gradient(ellipse 22% 38% at 38% 46%, rgba(255,255,255,1) 0%, rgba(255,255,255,1) 60%, rgba(30,22,14,1) 100%)",
          filter: "blur(18px)",
        }}
      >
        {/* window bars */}
        {[0.31, 0.38, 0.45].map((p, i) => (
          <div key={i} style={{ position: "absolute", left: `${p * 100}%`, top: "10%", width: 26, height: "80%", background: "rgba(30,22,14,0.85)", filter: "blur(10px)" }} />
        ))}
        <div style={{ position: "absolute", left: "26%", top: "45%", width: "26%", height: 22, background: "rgba(30,22,14,0.8)", filter: "blur(10px)" }} />
      </div>
    </AbsoluteFill>
  );
};

export const Dust: React.FC<{ n?: number; seed?: string; color?: string; max?: number }> = ({ n = 90, seed = "dust", color = "255, 236, 200", max = 0.7 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: n }).map((_, i) => {
        const r = random(`${seed}${i}`);
        const z = 0.3 + 0.7 * random(`${seed}z${i}`); // depth: near motes are bigger, faster, blurrier
        const x = ((random(`${seed}x${i}`) * 2100 + f * (0.25 + 0.6 * z)) % 2100) - 90;
        const y = ((random(`${seed}y${i}`) * 1200 - f * (0.15 + 0.35 * z) + 40 * Math.sin(f / 60 + i)) % 1200 + 1200) % 1200 - 60;
        const s = 1.5 + 5 * z * z;
        const tw = 0.5 + 0.5 * Math.sin(f / (12 + 20 * r) + i);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: s,
              height: s,
              borderRadius: s,
              background: `rgba(${color},${max * z * (0.4 + 0.6 * tw)})`,
              filter: z > 0.8 ? `blur(${(z - 0.8) * 10}px)` : undefined,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Jagged offsets for a torn edge, stable per seed. */
export const tornOffsets = (seed: string, n: number, amp: number) =>
  Array.from({ length: n + 1 }).map((_, i) => {
    const a = random(`${seed}a${i}`) - 0.5;
    const b = Math.sin(i * 0.9 + random(seed) * 6) * 0.5;
    return amp * (0.65 * a + 0.35 * b);
  });

/**
 * Torn-paper wipe. `p` 0..1 is how far the edge has travelled; `dir` the travel direction.
 * Children are clipped to the torn region. Width/height are the wiped box.
 */
export const TornReveal: React.FC<{ p: number; seed?: string; dir?: "right" | "up" | "left"; w?: number; h?: number; amp?: number; children: React.ReactNode }> = ({
  p,
  seed = "torn",
  dir = "right",
  w = 1920,
  h = 1080,
  amp = 46,
  children,
}) => {
  const n = 48;
  const off = tornOffsets(seed, n, amp);
  const edge = -amp * 2 + p * ((dir === "up" ? h : w) + amp * 4);
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    if (dir === "up") pts.push(`${((i / n) * w).toFixed(1)},${(h - edge + off[i]).toFixed(1)}`);
    else if (dir === "right") pts.push(`${(edge + off[i]).toFixed(1)},${((i / n) * h).toFixed(1)}`);
    else pts.push(`${(w - edge + off[i]).toFixed(1)},${((i / n) * h).toFixed(1)}`);
  }
  const points =
    dir === "up" ? [`0,${h + 10}`, ...pts, `${w},${h + 10}`] : dir === "right" ? [`-10,0`, ...pts, `-10,${h}`] : [`${w + 10},0`, ...pts, `${w + 10},${h}`];
  return <ClipBox w={w} h={h} points={points}>{children}</ClipBox>;
};

const ClipBox: React.FC<{ w: number; h: number; points: string[]; children: React.ReactNode }> = ({ w, h, points, children }) => {
  const poly = points.map((pt) => {
    const [x, y] = pt.split(",").map(Number);
    return `${((x / w) * 100).toFixed(2)}% ${((y / h) * 100).toFixed(2)}%`;
  });
  return <div style={{ position: "absolute", inset: 0, clipPath: `polygon(${poly.join(",")})` }}>{children}</div>;
};

/** Slow camera move on a layer: push from z0→z1, pan by (dx,dy) px, tiny roll. `depth` scales it (parallax). */
export const Drift: React.FC<{ z0?: number; z1?: number; dx?: number; dy?: number; roll?: number; depth?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  z0 = 1.0,
  z1 = 1.08,
  dx = -40,
  dy = 0,
  roll = 0,
  depth = 1,
  children,
  style,
}) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(f, [0, durationInFrames], [0, 1], clamp);
  const s = 1 + (z0 - 1 + (z1 - z0) * t) * depth;
  return (
    <AbsoluteFill style={{ transform: `translate(${dx * t * depth}px, ${dy * t * depth}px) scale(${s}) rotate(${roll * t}deg)`, ...style }}>{children}</AbsoluteFill>
  );
};

export const Vignette2: React.FC<{ strength?: number }> = ({ strength = 0.6 }) => (
  <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,${strength}) 100%)` }} />
);
