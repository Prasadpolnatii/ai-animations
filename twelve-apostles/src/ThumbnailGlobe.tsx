import React from "react";
import { AbsoluteFill } from "remotion";
import { GLOBE_CX, GLOBE_CY, Globe } from "./components/Globe";
import { heavy } from "./fonts";
import { SCHEDULE, viewAt } from "./timeline";

// Thumbnail in the channel's best-performing cover style: black background, one clean satellite
// globe with a blue atmosphere rim, and a short two-line hook at the top (white, then gold),
// a small scripture pill, and the vertical "calledtoserve" mark on the left edge.
// Here the globe carries the twelve gold routes fanning out from Jerusalem (the commission).
//   npx remotion still ThumbnailGlobe  out/thumbnail-4k-globe.png  --scale=2
//   npx remotion still ThumbnailGlobeQ out/thumbnail-4k-globe-question.png --scale=2

const GOLD = "#F5C736";
const FREEZE = SCHEDULE[0].birth + 50; // map frame: all twelve routes drawn, before the first flags
const CAMERA = 0; // the opening's whole-Earth framing
// Proportions measured from the channel's covers. Instagram's grid shows only the middle 3:4 of a
// 9:16 cover (about y 240-1680), so the hook and the globe both sit inside that band.
const R = 440; // globe radius: ~80% of the frame's width across
const CY = 1180;
const TEXT_TOP = 300;

const Cover: React.FC<{ lines: [string, string]; pill: string }> = ({ lines, pill }) => {
  const k = R / viewAt(CAMERA).radius; // the frozen globe, scaled down to R
  const r = R;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 63%, #0b0f1c 0%, #030407 55%, #000000 100%)" }}>
      {/* Atmosphere: a soft blue glow around the limb, then the globe, then a crisp rim on top */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="atmo" cx={GLOBE_CX} cy={CY} r={r * 1.22} gradientUnits="userSpaceOnUse">
            <stop offset={0.78} stopColor="#3f86ff" stopOpacity={0.55} />
            <stop offset={0.86} stopColor="#2a62d6" stopOpacity={0.22} />
            <stop offset={1} stopColor="#1a3a8a" stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={GLOBE_CX} cy={CY} r={r * 1.22} fill="url(#atmo)" />
      </svg>
      <AbsoluteFill
        style={{ transformOrigin: `${GLOBE_CX}px ${GLOBE_CY}px`, translate: `0px ${CY - GLOBE_CY}px`, scale: String(k) }}
      >
        <Globe frame={FREEZE} camera={CAMERA} showLabels={false} />
      </AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="rim-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={7} />
          </filter>
        </defs>
        <circle cx={GLOBE_CX} cy={CY} r={r + 2} fill="none" stroke="#5c9dff" strokeWidth={12} opacity={0.75} filter="url(#rim-glow)" />
        <circle cx={GLOBE_CX} cy={CY} r={r + 1} fill="none" stroke="#9cc4ff" strokeWidth={2.5} opacity={0.8} />
      </svg>

      {/* The hook: two short lines, white then gold */}
      <div
        style={{
          position: "absolute",
          top: TEXT_TOP,
          left: 60,
          right: 60,
          textAlign: "center",
          fontFamily: heavy,
          fontWeight: 900,
          fontSize: 80,
          lineHeight: 1.08,
          letterSpacing: 1,
          textTransform: "uppercase",
          textShadow: "0 4px 18px rgba(0,0,0,0.9)",
        }}
      >
        <div style={{ color: "#ffffff" }}>{lines[0]}</div>
        <div style={{ color: GOLD }}>{lines[1]}</div>
      </div>
      <div style={{ position: "absolute", top: TEXT_TOP + 206, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            fontFamily: heavy,
            fontWeight: 700,
            fontSize: 26,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.85)",
            border: "2px solid rgba(255,255,255,0.45)",
            borderRadius: 30,
            padding: "6px 22px",
          }}
        >
          {pill}
        </div>
      </div>

      {/* The channel mark, as on every cover */}
      <div
        style={{
          position: "absolute",
          left: 26,
          top: CY,
          transform: "translate(-50%, -50%) rotate(-90deg)",
          transformOrigin: "center",
          marginLeft: 14,
          fontFamily: heavy,
          fontWeight: 700,
          fontSize: 24,
          letterSpacing: 3,
          color: "rgba(255,255,255,0.42)",
          whiteSpace: "nowrap",
        }}
      >
        calledtoserve
      </div>
    </AbsoluteFill>
  );
};

// Recommended: a fact pair, like the channel's top cover ("9 months pregnant. 150 km. on foot.")
export const ThumbnailGlobe: React.FC = () => <Cover lines={["12 ordinary men.", "3 continents."]} pill="Matthew 28:19" />;

// Alternative: the video's opening question
export const ThumbnailGlobeQ: React.FC = () => <Cover lines={["Where did they", "actually go?"]} pill="The 12 apostles" />;
