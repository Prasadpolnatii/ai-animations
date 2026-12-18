import React, { useMemo } from "react";
import { Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, fonts } from "../theme";

/** Deterministic torn-paper polygon (percent coordinates) for clip-path. */
export const tornClip = (seed: string, rough = 1.2, steps = 26) => {
  const pts: string[] = [];
  const j = (k: string) => (random(`${seed}${k}`) - 0.5) * rough;
  for (let i = 0; i <= steps; i++) pts.push(`${(i / steps) * 100}% ${Math.max(0, 0.6 + j(`t${i}`))}%`);
  for (let i = 0; i <= steps; i++) pts.push(`${Math.min(100, 99.4 + j(`r${i}`))}% ${(i / steps) * 100}%`);
  for (let i = steps; i >= 0; i--) pts.push(`${(i / steps) * 100}% ${Math.min(100, 99.4 + j(`b${i}`))}%`);
  for (let i = steps; i >= 0; i--) pts.push(`${Math.max(0, 0.6 + j(`l${i}`))}% ${(i / steps) * 100}%`);
  return `polygon(${pts.join(",")})`;
};

/**
 * A photo/painting printed on paper, torn out and laid on the desk:
 * paper border, torn edges, drop shadow, optional tape, stop-motion jitter.
 */
export const TornPhoto: React.FC<{
  src: string;
  width: number;
  height: number;
  x: number;
  y: number;
  rotate?: number;
  at?: number;
  seed?: string;
  border?: number;
  tape?: boolean;
  objectPosition?: string;
  imgStyle?: React.CSSProperties;
  children?: React.ReactNode;
  enter?: "drop" | "slide" | "none";
}> = ({ src, width, height, x, y, rotate = 0, at = 0, seed = src, border = 18, tape = true, objectPosition = "50% 50%", imgStyle, children, enter = "drop" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clip = useMemo(() => tornClip(seed), [seed]);
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps, config: { damping: 14, stiffness: 120, mass: 0.8 } });
  const step = Math.floor(frame / 3); // stop-motion jitter at 10fps
  const jx = (random(`${seed}jx${step}`) - 0.5) * 1.6;
  const jy = (random(`${seed}jy${step}`) - 0.5) * 1.6;
  const jr = (random(`${seed}jr${step}`) - 0.5) * 0.25;
  const enterScale = enter === "drop" ? interpolate(s, [0, 1], [1.25, 1]) : 1;
  const enterY = enter === "slide" ? interpolate(s, [0, 1], [900, 0]) : 0;
  return (
    <div
      style={{
        position: "absolute", left: x, top: y + enterY, width, height, translate: "-50% -50%",
        rotate: `${rotate + jr + (enter === "drop" ? (1 - s) * 6 : 0)}deg`, scale: String(enterScale), opacity: enter === "drop" ? Math.min(1, s * 2) : 1,
        filter: `drop-shadow(0 ${14 + (1 - s) * 30}px ${22 + (1 - s) * 30}px rgba(0,0,0,0.5))`,
      }}
    >
      <div style={{ position: "absolute", inset: 0, translate: `${jx}px ${jy}px` }}>
        <div style={{ position: "absolute", inset: 0, background: "#f3ecdc", clipPath: clip }}>
          <div style={{ position: "absolute", inset: border, overflow: "hidden", background: "#222" }}>
            <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition, ...imgStyle }} />
            {children}
          </div>
          <Img src={staticFile("tex/paper_grey.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "multiply", opacity: 0.35 }} />
        </div>
        {tape ? (
          <>
            <Tape x="12%" y="-2%" rotate={-38} seed={`${seed}a`} />
            <Tape x="88%" y="-2%" rotate={36} seed={`${seed}b`} />
          </>
        ) : null}
      </div>
    </div>
  );
};

export const Tape: React.FC<{ x: string; y: string; rotate: number; seed: string; w?: number }> = ({ x, y, rotate, seed, w = 150 }) => (
  <div
    style={{
      position: "absolute", left: x, top: y, width: w, height: 42, translate: "-50% -50%", rotate: `${rotate}deg`,
      background: "rgba(236, 226, 196, 0.78)", boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
      clipPath: tornClip(seed, 7, 8),
    }}
  />
);

/** Typewriter text with per-character reveal and a blinking caret. */
export const Typewriter: React.FC<{
  text: string;
  at: number;
  cps?: number;
  style?: React.CSSProperties;
  caret?: boolean;
}> = ({ text, at, cps = 22, style, caret = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = Math.max(0, Math.floor(((frame - at) / fps) * cps));
  if (frame < at) return null;
  const shown = text.slice(0, n);
  const typing = n < text.length;
  const blink = Math.floor(frame / 8) % 2 === 0;
  return (
    <div style={{ fontFamily: fonts.type, whiteSpace: "pre", ...style }}>
      {shown}
      {caret && (typing || blink) ? <span style={{ opacity: 0.9 }}>▌</span> : null}
    </div>
  );
};
/** Frames at which each character of a Typewriter appears (for click SFX). */
export const typeFrames = (text: string, at: number, fps: number, cps = 22) =>
  Array.from(text)
    .map((ch, i) => ({ ch, fr: at + Math.ceil(((i + 1) / cps) * fps) }))
    .filter((c) => c.ch.trim() !== "")
    .map((c) => c.fr);

/** Rubber-stamp style question card that slams onto the frame. */
export const Stamp: React.FC<{
  text: string;
  at: number;
  x: number;
  y: number;
  rotate?: number;
  size?: number;
  color?: string;
}> = ({ text, at, x, y, rotate = -6, size = 92, color = colors.red }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps, config: { damping: 13, stiffness: 300, mass: 0.5 } });
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, translate: "-50% -50%", rotate: `${rotate}deg`,
        scale: String(interpolate(s, [0, 1], [2.4, 1])), opacity: Math.min(1, s * 3),
      }}
    >
      <div
        style={{
          fontFamily: fonts.label, fontWeight: 700, fontSize: size, letterSpacing: 4, color,
          border: `8px solid ${color}`, padding: "4px 26px", textTransform: "uppercase", whiteSpace: "nowrap",
          background: "rgba(239,230,210,0.9)", boxShadow: "0 10px 30px rgba(0,0,0,0.45)", position: "relative", overflow: "hidden",
        }}
      >
        {text}
        <Img src={staticFile("tex/paper_grey.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", mixBlendMode: "screen", opacity: 0.28 }} />
      </div>
    </div>
  );
};
