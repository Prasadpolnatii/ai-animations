import { Audio } from "@remotion/media";
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Infy } from "./Infy";
import { BackWaves, Chips, Deep, Rov, Sea } from "./Ocean";
import { DrillString, LegsUnderWater, RigAboveWater } from "./Rig";
import { Seadrill } from "./Seadrill";
import { Star } from "./Star";
import { C, camera, k, waterLevel } from "./timeline";

const Defs = () => (
  <defs>
    <linearGradient id="steel"><stop offset="0" stopColor="#6E9FBD" /><stop offset="0.4" stopColor="#E6F5FC" /><stop offset="1" stopColor="#5686A6" /></linearGradient>
    <linearGradient id="bitSteel"><stop offset="0" stopColor="#7FB0CD" /><stop offset="0.45" stopColor="#F3FBFF" /><stop offset="1" stopColor="#6798B8" /></linearGradient>
    <linearGradient id="legFill" gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={1230} y2={2200}><stop offset="0" stopColor={C.navy} /><stop offset="1" stopColor="#1C4B77" /></linearGradient>
    <linearGradient id="ray" x1={0} x2={0} y1={0} y2={1}><stop offset="0" stopColor="#9BE0FF" stopOpacity={0} /><stop offset="0.18" stopColor="#9BE0FF" stopOpacity={0.26} /><stop offset="1" stopColor="#9BE0FF" stopOpacity={0} /></linearGradient>
    <linearGradient id="beam"><stop offset="0" stopColor="#BDEBFF" stopOpacity={0.55} /><stop offset="1" stopColor="#BDEBFF" stopOpacity={0} /></linearGradient>
    <linearGradient id="trail" x1={0} x2={0} y1={0} y2={1}><stop offset="0" stopColor="#FFD777" stopOpacity={0.95} /><stop offset="1" stopColor={C.gold} stopOpacity={0} /></linearGradient>
    <radialGradient id="gold"><stop offset="0" stopColor="#FFD56B" stopOpacity={0.85} /><stop offset="0.45" stopColor={C.gold} stopOpacity={0.3} /><stop offset="1" stopColor={C.gold} stopOpacity={0} /></radialGradient>
    <pattern id="dots" width={44} height={44} patternUnits="userSpaceOnUse"><circle cx={22} cy={22} r={2} fill={C.infy} fillOpacity={0.28} /></pattern>
  </defs>
);

export const InfySeadrillLogo = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { cx, cy, zoom } = camera(f);
  const w = width / zoom;
  const h = height / zoom;
  const view = { x0: cx - w / 2 - 40, x1: cx + w / 2 + 40, bottom: cy + h / 2 + 60 };
  const level = waterLevel(f);
  const wet = level - 60 < cy + h / 2;

  return (
    <AbsoluteFill style={{ background: "linear-gradient(#FFFFFF, #EAF4FA)" }}>
      <svg viewBox={`${cx - w / 2} ${cy - h / 2} ${w} ${h}`} width={width} height={height}>
        <Defs />
        {f < 150 && <rect x={-400} y={400} width={2900} height={1300} fill="url(#dots)" opacity={k(f, [0, 20, 100, 145], [0, 1, 1, 0])} />}
        {wet && <BackWaves f={f} level={level} view={view} />}
        <Infy f={f} />
        {f > 116 && f < 285 && <RigAboveWater f={f} />}
        <Seadrill f={f} />
        {wet && <Sea f={f} level={level} view={view} />}
        <Deep f={f} />
        <LegsUnderWater f={f} />
        <Rov f={f} />
        <DrillString f={f} />
        <Chips f={f} />
        <Star f={f} />
      </svg>
      <Audio src={staticFile("soundtrack.wav")} />
    </AbsoluteFill>
  );
};
