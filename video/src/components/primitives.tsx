import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { assets } from "../data";
import { C, EASE_OUT, F } from "../theme";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.bezier(...EASE_OUT);

/**
 * A shot on a scene's timeline. It fades in over the previous shot (which stays opaque underneath),
 * so cross-dissolves never dip to black. `to` is the frame the next shot starts.
 */
export const Shot: React.FC<{
  from: number;
  to: number;
  name: string;
  fadeIn?: number;
  fadeOut?: number;
  children: React.ReactNode;
}> = ({ from, to, name, fadeIn = 15, fadeOut = 0, children }) => {
  const overlap = 15;
  const dur = Math.max(1, to - from + overlap);
  return (
    <Sequence from={from} durationInFrames={dur} name={name} layout="none">
      <ShotFade dur={dur} fadeIn={fadeIn} fadeOut={fadeOut}>
        {children}
      </ShotFade>
    </Sequence>
  );
};

const ShotFade: React.FC<{ dur: number; fadeIn: number; fadeOut: number; children: React.ReactNode }> = ({
  dur,
  fadeIn,
  fadeOut,
  children,
}) => {
  const f = useCurrentFrame();
  const a = fadeIn > 0 ? interpolate(f, [0, fadeIn], [0, 1], { ...clamp, easing: easeOut }) : 1;
  const b = fadeOut > 0 ? interpolate(f, [dur - fadeOut, dur], [1, 0], clamp) : 1;
  return <AbsoluteFill style={{ opacity: Math.min(a, b) }}>{children}</AbsoluteFill>;
};

/** Fade a block in at `inF` and out at `outF` (local frames), with a small rise. */
export const Reveal: React.FC<{
  inF: number;
  outF?: number;
  rise?: number;
  dur?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ inF, outF, rise = 14, dur = 12, style, children }) => {
  const f = useCurrentFrame();
  const a = interpolate(f, [inF, inF + dur], [0, 1], { ...clamp, easing: easeOut });
  const b = outF === undefined ? 1 : interpolate(f, [outF, outF + 10], [1, 0], clamp);
  return (
    <div style={{ ...style, opacity: Math.min(a, b), translate: `0px ${(1 - a) * rise}px` }}>{children}</div>
  );
};

type KB = { x: number; y: number; s: number };

const KIND_TAG: Record<string, string> = {
  replica: "Replica",
  drawing: "Drawing",
  transcription: "Transcription",
};

/** Soft dark corner behind credits, so they stay readable on bright stone or sky. */
export const CreditScrim: React.FC<{ align?: "right" | "left" }> = ({ align = "right" }) => (
  <div
    style={{
      position: "absolute",
      bottom: 0,
      [align]: 0,
      width: 1250,
      height: 170,
      pointerEvents: "none",
      background: `radial-gradient(ellipse 100% 100% at ${align === "right" ? "100%" : "0%"} 100%, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.38) 45%, rgba(0,0,0,0) 78%)`,
    }}
  />
);

/** Small rights + honesty line. Every frame that shows a third-party image carries one. */
export const CreditLine: React.FC<{ id: string; tag?: string; align?: "right" | "left"; style?: React.CSSProperties }> = ({
  id,
  tag,
  align = "right",
  style,
}) => {
  const a = assets[id];
  const t = tag ?? KIND_TAG[a.kind];
  return (
    <>
    <CreditScrim align={align} />
    <div
      style={{
        position: "absolute",
        bottom: 34,
        [align]: 40,
        display: "flex",
        gap: 12,
        alignItems: "center",
        fontFamily: F.mono,
        fontSize: 15,
        letterSpacing: "0.04em",
        color: "rgba(237,230,216,0.86)",
        textShadow: "0 1px 3px rgba(0,0,0,0.9)",
        ...style,
      }}
    >
      {t ? <Tag>{t}</Tag> : null}
      <span>{a.credit}</span>
    </div>
    </>
  );
};

export const Tag: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = C.brass }) => (
  <span
    style={{
      fontFamily: F.mono,
      fontWeight: 500,
      fontSize: 14,
      letterSpacing: "0.18em",
      textTransform: "uppercase",
      color,
      border: `1.5px solid ${color}`,
      borderRadius: 3,
      padding: "3px 9px 2px",
      background: "rgba(11,10,9,0.55)",
    }}
  >
    {children}
  </span>
);

/**
 * Full-frame photo with a slow Ken Burns move between two focal points
 * (x/y in % of the image, s = zoom over "cover"). Duration = the enclosing Sequence.
 */
export const Photo: React.FC<{
  id: string;
  from?: KB;
  to?: KB;
  grade?: "none" | "night" | "dim";
  credit?: boolean;
  tag?: string;
}> = ({ id, from = { x: 50, y: 50, s: 1.04 }, to = { x: 50, y: 50, s: 1.12 }, grade = "none", credit = true, tag }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = interpolate(f, [0, durationInFrames], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const x = from.x + (to.x - from.x) * p;
  const y = from.y + (to.y - from.y) * p;
  const s = from.s + (to.s - from.s) * p;
  const filter =
    grade === "night"
      ? "brightness(0.42) contrast(1.15) saturate(0.55) sepia(0.25) hue-rotate(185deg)"
      : grade === "dim"
        ? "brightness(0.55) saturate(0.8)"
        : "contrast(1.04) saturate(0.92)";
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, overflow: "hidden" }}>
      <Img
        src={staticFile(assets[id].src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: `${x}% ${y}%`,
          scale: String(s),
          transformOrigin: `${x}% ${y}%`,
          filter,
        }}
      />
      <Vignette strength={0.55} />
      {credit ? <CreditLine id={id} tag={tag} /> : null}
    </AbsoluteFill>
  );
};

/** An object shown whole, like a museum plate: contained, lit from behind, never cropped. */
export const Plate: React.FC<{
  id: string;
  box: { left: number; top: number; width: number; height: number };
  zoom?: [number, number];
  credit?: boolean;
  tag?: string;
  imgStyle?: React.CSSProperties;
}> = ({ id, box, zoom = [1, 1.05], credit = true, tag, imgStyle }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const s = interpolate(f, [0, durationInFrames], zoom, { ...clamp, easing: Easing.inOut(Easing.sin) });
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <div
        style={{
          position: "absolute",
          left: box.left - 200,
          top: box.top - 120,
          width: box.width + 400,
          height: box.height + 240,
          background: "radial-gradient(closest-side, rgba(201,164,92,0.16), rgba(201,164,92,0) 75%)",
        }}
      />
      <Img
        src={staticFile(assets[id].src)}
        style={{
          position: "absolute",
          ...box,
          objectFit: "contain",
          scale: String(s),
          filter: "drop-shadow(0 30px 50px rgba(0,0,0,0.7))",
          ...imgStyle,
        }}
      />
      {credit ? <CreditLine id={id} tag={tag} /> : null}
    </AbsoluteFill>
  );
};

export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.6 }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${strength}) 100%)`,
      pointerEvents: "none",
    }}
  />
);

/** Kicker in small caps with tracking: museum-label style. */
export const Kicker: React.FC<{ children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties }> = ({
  children,
  color = C.brass,
  size = 24,
  style,
}) => (
  <div
    style={{
      fontFamily: F.sans,
      fontWeight: 600,
      fontSize: size,
      letterSpacing: size * 0.22,
      textTransform: "uppercase",
      color,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Horizontal rule that draws itself. */
export const Rule: React.FC<{ inF: number; width?: number; color?: string; style?: React.CSSProperties }> = ({
  inF,
  width = 120,
  color = C.brass,
  style,
}) => {
  const f = useCurrentFrame();
  const w = interpolate(f, [inF, inF + 18], [0, width], { ...clamp, easing: easeOut });
  return <div style={{ height: 2, width: w, background: color, ...style }} />;
};

/** Fine film grain over the whole film (procedural tiles, cycled every 2 frames). Texture, not clutter. */
export const FilmGrain: React.FC<{ opacity?: number }> = ({ opacity = 0.07 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity }}>
      <Img src={staticFile(`fx/grain_${Math.floor(f / 2) % 4}.jpg`)} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
