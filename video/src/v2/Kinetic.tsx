/**
 * v2 kinetic type: heavy cream words that slam in and then shatter (slices tear sideways, a blurred
 * ghost lags behind) — after the "ATHEISTS" moment in The First 150 Years.
 */
import React from "react";
import { AbsoluteFill, interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { F2, T } from "./theme2";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Word lands letter by letter (blur → sharp, drop + scale), holds, then shatters into horizontal slices at `breakF`. */
export const ShatterWord: React.FC<{ text: string; inF?: number; breakF?: number; size?: number; color?: string; seed?: string }> = ({
  text,
  inF = 0,
  breakF,
  size = 210,
  color = T.cream,
  seed = "w",
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const letters = [...text];
  const word = (
    <div style={{ display: "flex", justifyContent: "center", whiteSpace: "pre" }}>
      {letters.map((ch, i) => {
        const s = spring({ frame: f - inF - i * 2, fps, config: { damping: 14, stiffness: 180, mass: 0.7 } });
        const blur = interpolate(s, [0, 1], [18, 0], clamp);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: interpolate(s, [0, 0.3], [0, 1], clamp),
              transform: `translateY(${(1 - s) * -60}px) scale(${1.4 - 0.4 * s})`,
              filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
  const base: React.CSSProperties = {
    fontFamily: F2.impact,
    fontWeight: 900,
    fontSize: size,
    lineHeight: 1,
    letterSpacing: "-0.01em",
    color,
    textShadow: "0 10px 40px rgba(0,0,0,0.45)",
  };
  if (breakF === undefined || f < breakF) {
    // a slow push while it holds
    const push = 1 + 0.03 * interpolate(f, [inF, inF + 120], [0, 1], clamp);
    return <div style={{ ...base, transform: `scale(${push})` }}>{word}</div>;
  }
  // shatter: 9 horizontal slices, each torn sideways by its own amount, with a ghost
  const t = f - breakF;
  const slices = 9;
  return (
    <div style={{ position: "relative", ...base }}>
      <div style={{ visibility: "hidden" }}>{word}</div>
      {Array.from({ length: slices }).map((_, i) => {
        const top = (i / slices) * 100;
        const bot = ((i + 1) / slices) * 100;
        const dir = random(`${seed}d${i}`) - 0.5;
        const jitter = t < 8 ? (random(`${seed}j${i}${Math.floor(t / 2)}`) - 0.5) * 60 : 0;
        const dx = dir * 900 * Math.pow(Math.max(0, t - 6) / 30, 2) + jitter;
        const o = interpolate(t, [10, 34], [1, 0], clamp);
        return (
          <div key={i} style={{ position: "absolute", inset: 0, clipPath: `inset(${top}% 0 ${100 - bot}% 0)`, transform: `translateX(${dx}px)`, opacity: o }}>
            {word}
          </div>
        );
      })}
      <div style={{ position: "absolute", inset: 0, filter: "blur(16px)", opacity: interpolate(t, [0, 6, 24], [0.9, 0.6, 0], clamp), transform: `scale(${1 + t * 0.012})` }}>{word}</div>
    </div>
  );
};

/** Words that resolve out of a blur one by one (used for small lines over kinetic type). */
export const BlurLine: React.FC<{ text: string; inF?: number; perWord?: number; style?: React.CSSProperties }> = ({ text, inF = 0, perWord = 4, style }) => {
  const f = useCurrentFrame();
  return (
    <div style={style}>
      {text.split(" ").map((w, i) => {
        const p = interpolate(f, [inF + i * perWord, inF + i * perWord + 12], [0, 1], clamp);
        return (
          <span key={i} style={{ display: "inline-block", marginRight: "0.28em", opacity: p, filter: p < 1 ? `blur(${(1 - p) * 10}px)` : undefined, transform: `translateY(${(1 - p) * 8}px)` }}>
            {w}
          </span>
        );
      })}
    </div>
  );
};

export const KineticCenter: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>{children}</AbsoluteFill>
);
