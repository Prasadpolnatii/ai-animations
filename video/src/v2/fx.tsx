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

/** Slug of an art path: "img/v2/lino/M0004432.png" -> "M0004432" (pre-baked as fx/bd/<slug>.jpg and fx/bg/<slug>.jpg). */
export const artSlug = (p: string) => p.split("/").pop()!.replace(/\.[a-z]+$/i, "");

/**
 * Deep teal ground (baked: tools/make_fx_textures.py). Only transform/opacity animate: the fibre-textured base
 * drifts, a soft glow wanders over it. With `art`, the base is the pre-baked backdrop (art already composited
 * at its faint opacity) and the whole plate drifts in parallax.
 */
export const TealGround: React.FC<{ glow?: [number, number]; art?: string; artOpacity?: number; seed?: string }> = ({ glow = [62, 38], art, seed = "tg" }) => {
  const f = useCurrentFrame();
  const dir = random(seed) > 0.5 ? 1 : -1;
  const src = art ? `fx/bd/${artSlug(art)}.jpg` : "fx/teal_base.jpg";
  const bx = art ? dir * (-110 + ((f * 1.1) % 160)) : -40 * Math.sin(f / 90) - 160;
  const by = art ? -80 + 12 * Math.sin(f / 120) : -30 * Math.cos(f / 110) - 100;
  const gx = (glow[0] / 100) * 1920 - 800 + 170 * Math.sin(f / 70);
  const gy = (glow[1] / 100) * 1080 - 700 + 65 * Math.cos(f / 85);
  return (
    <AbsoluteFill style={{ background: T.tealDeep, overflow: "hidden" }}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: 0, top: 0, width: 2304, height: 1296, maxWidth: "none", transform: `translate3d(${bx}px, ${by}px, 0) scale(${art ? 1 + f * 0.0005 : 1})`, transformOrigin: "50% 50%" }} />
      <Img src={staticFile("fx/teal_glow.png")} style={{ position: "absolute", left: 0, top: 0, width: 1600, height: 1400, maxWidth: "none", opacity: art ? 0.55 : 0.8, transform: `translate3d(${gx}px, ${gy}px, 0)` }} />
    </AbsoluteFill>
  );
};

/** A slow warm light sweeping diagonally across a surface (pre-blurred bands, transform only). */
export const LightSweep: React.FC<{ period?: number; strength?: number; seed?: string }> = ({ period = 240, strength = 0.16, seed = "sw" }) => {
  const f = useCurrentFrame();
  const ph = random(seed) * period;
  const p = ((f + ph) % period) / period;
  const x = -900 + p * 3700;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <Img src={staticFile("fx/sweep_light.png")} style={{ position: "absolute", left: 0, top: -400, width: 760, height: 1900, maxWidth: "none", opacity: strength * 1.6, transform: `translate3d(${x}px, 0, 0) rotate(18deg)` }} />
      <Img src={staticFile("fx/sweep_shadow.png")} style={{ position: "absolute", left: 0, top: -400, width: 900, height: 1900, maxWidth: "none", opacity: strength * 0.55, transform: `translate3d(${x - 1100}px, 0, 0) rotate(18deg)` }} />
    </AbsoluteFill>
  );
};

/** Parchment (baked fibre). The page drifts and a slow light sweeps across it. */
export const PaperGround: React.FC<{ still?: boolean; seed?: string }> = ({ still, seed = "pg" }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: T.paper, overflow: "hidden" }}>
      <Img src={staticFile("fx/paper_base.jpg")} style={{ position: "absolute", left: 0, top: 0, width: 2304, height: 1296, maxWidth: "none", transform: still ? "translate3d(-192px, -108px, 0)" : `translate3d(${-192 - 36 * Math.sin(f / 95)}px, ${-108 - 20 * Math.cos(f / 120)}px, 0)` }} />
      {still ? null : <LightSweep seed={seed} />}
    </AbsoluteFill>
  );
};

/** Normal-blend film grain (baked RGBA plates), swapped every 2 frames. */
export const FilmGrainLite: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity }}>
      <Img src={staticFile(`fx/grain_n${Math.floor(f / 2) % 4}.png`)} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};

/** Warm beams. `angle` in degrees from vertical; they slide slowly sideways and breathe. */
export const LightShafts: React.FC<{ angle?: number; strength?: number; count?: number; seed?: string; color?: string }> = ({
  angle = 24,
  strength = 0.55,
  count = 4,
  seed = "shafts",
}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: count }).map((_, i) => {
        const w = 120 + 260 * random(`${seed}w${i}`);
        const x0 = -300 + 2300 * random(`${seed}x${i}`);
        const x = x0 + (f * (0.35 + 0.4 * random(`${seed}v${i}`))) % 2600 - 300;
        const a = strength * (0.35 + 0.65 * random(`${seed}a${i}`)) * (0.75 + 0.25 * Math.sin(f / (40 + 30 * random(`${seed}p${i}`)) + i));
        // pre-blurred beam (fx/shaft.png), scaled to width w; only transform + opacity change per frame
        return (
          <Img
            key={i}
            src={staticFile("fx/shaft.png")}
            style={{ position: "absolute", left: 0, top: -300, width: 360, height: 1800, maxWidth: "none", opacity: Math.min(1, a * 0.75), transformOrigin: "50% 0%", transform: `translate3d(${x - 180 + w / 2}px, 0, 0) rotate(${angle}deg) scaleX(${(w + 110) / 360})` }}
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
    <AbsoluteFill style={{ pointerEvents: "none", opacity }}>
      <Img src={staticFile("fx/window_shadow.png")} style={{ position: "absolute", left: 0, top: -200, width: 2600, height: 1600, maxWidth: "none", transform: `translate3d(${x}px, 0, 0) rotate(-14deg) skewX(-18deg)` }} />
    </AbsoluteFill>
  );
};

export const Dust: React.FC<{ n?: number; seed?: string; color?: string; max?: number }> = ({ n = 90, seed = "dust", color = "255, 236, 200", max = 0.7 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: n }).map((_, i) => {
        const r = random(`${seed}${i}`);
        const z = 0.3 + 0.7 * random(`${seed}z${i}`); // depth: near motes are bigger, faster, softer
        const x = ((random(`${seed}x${i}`) * 2100 + f * (0.25 + 0.6 * z)) % 2100) - 90;
        const y = ((random(`${seed}y${i}`) * 1200 - f * (0.15 + 0.35 * z) + 40 * Math.sin(f / 60 + i)) % 1200 + 1200) % 1200 - 60;
        const s = 1.5 + 5 * z * z + (z > 0.8 ? 6 : 0);
        const tw = 0.5 + 0.5 * Math.sin(f / (12 + 20 * r) + i);
        // softness from a static radial gradient (no filter); motion is transform, twinkle is opacity
        return (
          <div
            key={i}
            style={{
              position: "absolute", left: 0, top: 0, width: s, height: s, borderRadius: s,
              background: `radial-gradient(circle, rgba(${color},1) 0%, rgba(${color},${z > 0.8 ? 0.35 : 1}) 45%, rgba(${color},0) 100%)`,
              opacity: max * z * (0.4 + 0.6 * tw),
              transform: `translate3d(${x}px, ${y}px, 0)`,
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
export const Drift: React.FC<{ z0?: number; z1?: number; dx?: number; dy?: number; roll?: number; depth?: number; origin?: string; children: React.ReactNode; style?: React.CSSProperties }> = ({
  z0 = 1.0,
  z1 = 1.08,
  dx = -40,
  dy = 0,
  roll = 0,
  depth = 1,
  origin,
  children,
  style,
}) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(f, [0, durationInFrames], [0, 1], clamp);
  const s = 1 + (z0 - 1 + (z1 - z0) * t) * depth;
  return (
    <AbsoluteFill style={{ transform: `translate3d(${dx * t * depth}px, ${dy * t * depth}px, 0) scale(${s}) rotate(${roll * t}deg)`, transformOrigin: origin, ...style }}>{children}</AbsoluteFill>
  );
};

export const Vignette2: React.FC<{ strength?: number }> = ({ strength = 0.6 }) => (
  <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,${strength}) 100%)` }} />
);
