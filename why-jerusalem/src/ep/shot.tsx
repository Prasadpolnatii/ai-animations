import React, { createContext, useContext } from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { Sfx, SfxName } from "../components/Sfx";
import { F, FPS, prog } from "./time";

/** Each shot knows when (chapter seconds) its Sequence starts. */
export const ShotCtx = createContext({ start: 0, end: 0 });

/** Current time in CHAPTER seconds (not frames, not shot-relative). */
export const useT = () => {
  const frame = useCurrentFrame();
  const { start } = useContext(ShotCtx);
  return start + frame / FPS;
};
export const useShot = () => useContext(ShotCtx);

/** Frame (relative to the current shot's Sequence) for a chapter time. */
export const useLocalFrame = () => {
  const { start } = useContext(ShotCtx);
  return (sec: number) => F(sec - start);
};

/** Sound effect at a chapter time. */
export const Cue: React.FC<{ at: number; sfx: SfxName; vol?: number }> = ({ at, sfx, vol = 1 }) => {
  const { start } = useContext(ShotCtx);
  const fr = F(at - start);
  if (fr < 0) return null;
  return <Sfx name={sfx} at={fr} volume={vol} />;
};

/** Typewriter clicks for `chars` characters typed from `at` at `cps` chars/s. */
export const TypeCues: React.FC<{ at: number; chars: number; cps?: number; vol?: number }> = ({ at, chars, cps = 40, vol = 0.28 }) => {
  const dur = Math.min(2.4, chars / cps);
  const n = Math.max(1, Math.floor(dur / 0.075));
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <Cue key={i} at={at + i * 0.075 + (random(`tc${at}${i}`) - 0.5) * 0.02} sfx="type" vol={vol * (0.7 + random(`tv${at}${i}`) * 0.5)} />
      ))}
    </>
  );
};

export type Enter = "cut" | "fade" | "whip" | "whipL" | "flash" | "zoom" | "tear" | "burn" | "blur" | "drop";

export const ENTER_SFX: Partial<Record<Enter, { sfx: SfxName; vol: number; lead: number }>> = {
  whip: { sfx: "rm_whip", vol: 0.55, lead: 0.12 },
  whipL: { sfx: "rm_whip", vol: 0.55, lead: 0.12 },
  flash: { sfx: "rm_shutter-old", vol: 0.5, lead: 0 },
  zoom: { sfx: "whoosh_long", vol: 0.4, lead: 0.15 },
  tear: { sfx: "paper", vol: 0.6, lead: 0 },
  burn: { sfx: "projector", vol: 0.25, lead: 0 },
  drop: { sfx: "thud", vol: 0.45, lead: 0.1 },
  blur: { sfx: "whoosh_short", vol: 0.3, lead: 0.05 },
};
export const ENTER_DUR: Record<Enter, number> = {
  cut: 0, fade: 0.5, whip: 0.42, whipL: 0.42, flash: 0.35, zoom: 0.55, tear: 0.5, burn: 0.8, blur: 0.5, drop: 0.45,
};

/** Wraps a shot so it arrives with a transition over the outgoing one. */
export const ShotEnter: React.FC<{ kind: Enter; children: React.ReactNode; seed: string }> = ({ kind, children, seed }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const d = ENTER_DUR[kind];
  const p = d ? prog(t, 0, d) : 1;
  let style: React.CSSProperties = {};
  let over: React.ReactNode = null;
  switch (kind) {
    case "fade":
      style = { opacity: p };
      break;
    case "whip":
    case "whipL": {
      const dir = kind === "whip" ? 1 : -1;
      const e = Easing.out(Easing.cubic)(Math.min(1, t / d));
      style = { translate: `${(1 - e) * 1920 * dir}px 0`, filter: e < 0.98 ? `blur(${(1 - e) * 26}px)` : undefined };
      break;
    }
    case "flash":
      over = <AbsoluteFill style={{ background: "#fff8ea", opacity: interpolate(t, [0, 0.06, d], [0.95, 0.9, 0], { extrapolateRight: "clamp" }) }} />;
      break;
    case "zoom":
      style = { scale: String(interpolate(p, [0, 1], [1.25, 1])), opacity: Math.min(1, p * 2.5), filter: p < 0.98 ? `blur(${(1 - p) * 18}px)` : undefined };
      break;
    case "blur":
      style = { opacity: p, filter: p < 0.98 ? `blur(${(1 - p) * 24}px)` : undefined };
      break;
    case "drop":
      style = { translate: `0 ${(1 - Easing.out(Easing.back(1.4))(Math.min(1, t / d))) * -1100}px` };
      break;
    case "tear": {
      // Ragged diagonal edge sweeping across: the new shot is revealed like paper torn away.
      const x = interpolate(p, [0, 1], [-25, 125]);
      const pts: string[] = [];
      for (let i = 0; i <= 18; i++) {
        const y = (i / 18) * 100;
        pts.push(`${x - y * 0.25 + (random(`${seed}${i}`) - 0.5) * 6}% ${y}%`);
      }
      style = { clipPath: `polygon(0% 0%, ${pts.join(",")}, 0% 100%)` };
      break;
    }
    case "burn":
      style = { opacity: Math.min(1, p * 1.6) };
      over = (
        <AbsoluteFill
          style={{
            background: "radial-gradient(ellipse at 70% 40%, rgba(255,190,90,0.95), rgba(255,120,40,0.5) 40%, rgba(0,0,0,0) 75%)",
            mixBlendMode: "screen",
            opacity: interpolate(t, [0, d * 0.4, d], [0, 0.95, 0], { extrapolateRight: "clamp" }),
          }}
        />
      );
      break;
    default:
      break;
  }
  return (
    <AbsoluteFill>
      <AbsoluteFill style={style}>{children}</AbsoluteFill>
      {over}
    </AbsoluteFill>
  );
};
