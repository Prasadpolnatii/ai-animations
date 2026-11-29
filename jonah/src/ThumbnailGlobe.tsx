import { geoInterpolate } from "d3-geo";
import React from "react";
import { AbsoluteFill } from "remotion";
import { GLOBE_CX, GLOBE_CY, Globe, projectionForView } from "./components/Globe";
import { P, View } from "./data";
import { heavy } from "./fonts";

// Covers in the channel's best-performing style: black background, one clean satellite globe with
// a blue atmosphere rim, a short two-line hook at the top (white, then gold), a small scripture
// pill, the vertical "calledtoserve" mark. On the globe, the whole story in two lines: solid gold
// EAST to Nineveh (where he was sent), dashed coral WEST to Tarshish (where he ran).
// Hook and globe sit inside the middle 3:4 band, so the Instagram grid tile shows them whole.
//   npx remotion still ThumbnailGlobe  out/thumbnail-4k-globe.png          --scale=2
//   npx remotion still ThumbnailGlobeQ out/thumbnail-4k-globe-question.png --scale=2

const GOLD = "#F5C736";
const CORAL = "#ff8a6e";
const R = 440;
const VIEW: View = { lon: 18, lat: 31, radius: R }; // the whole Earth, the Mediterranean in the middle
const TEXT_TOP = 300;

const Route: React.FC<{ from: [number, number]; to: [number, number]; color: string; dashed?: boolean }> = ({ from, to, color, dashed }) => {
  const proj = projectionForView(VIEW);
  const along = geoInterpolate(from, to);
  const pts = Array.from({ length: 49 }, (_, i) => along(i / 48) as [number, number])
    .map((p) => proj(p))
    .filter((p): p is [number, number] => !!p);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const [ex, ey] = pts[pts.length - 1];
  const [px, py] = pts[pts.length - 3];
  const a = Math.atan2(ey - py, ex - px);
  const head = (s: number) =>
    `${ex + Math.cos(a) * 4},${ey + Math.sin(a) * 4} ${ex - Math.cos(a - 0.5) * s},${ey - Math.sin(a - 0.5) * s} ${ex - Math.cos(a + 0.5) * s},${ey - Math.sin(a + 0.5) * s}`;
  return (
    <g>
      <path d={d} fill="none" stroke="#000" strokeOpacity={0.55} strokeWidth={12} strokeLinecap="round" strokeDasharray={dashed ? "2 13" : undefined} />
      <path d={d} fill="none" stroke={color} strokeOpacity={0.45} strokeWidth={16} strokeLinecap="round" filter="url(#routeGlow)" />
      <path d={d} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeDasharray={dashed ? "2 14" : undefined} />
      <polygon points={head(22)} fill={color} stroke="#000" strokeOpacity={0.4} strokeWidth={1.5} />
    </g>
  );
};

const Cover: React.FC<{ lines: [string, string]; pill: string }> = ({ lines, pill }) => {
  const start = projectionForView(VIEW)(P.joppa as [number, number]);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 63%, #0b0f1c 0%, #030407 55%, #000000 100%)" }}>
      {/* atmosphere: a soft blue glow around the limb */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="atmo" cx={GLOBE_CX} cy={GLOBE_CY} r={R * 1.22} gradientUnits="userSpaceOnUse">
            <stop offset={0.78} stopColor="#3f86ff" stopOpacity={0.55} />
            <stop offset={0.86} stopColor="#2a62d6" stopOpacity={0.22} />
            <stop offset={1} stopColor="#1a3a8a" stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={GLOBE_CX} cy={GLOBE_CY} r={R * 1.22} fill="url(#atmo)" />
      </svg>
      <Globe frame={0} view={VIEW} showLabels={false} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="rimGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={7} />
          </filter>
          <filter id="routeGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={4} />
          </filter>
        </defs>
        <circle cx={GLOBE_CX} cy={GLOBE_CY} r={R + 2} fill="none" stroke="#5c9dff" strokeWidth={12} opacity={0.75} filter="url(#rimGlow)" />
        <circle cx={GLOBE_CX} cy={GLOBE_CY} r={R + 1} fill="none" stroke="#9cc4ff" strokeWidth={2.5} opacity={0.8} />
        <Route from={P.joppa as [number, number]} to={P.tarshish as [number, number]} color={CORAL} dashed />
        <Route from={P.joppa as [number, number]} to={P.nineveh as [number, number]} color={GOLD} />
        {start ? <circle cx={start[0]} cy={start[1]} r={7} fill="#fff" stroke="#000" strokeOpacity={0.5} strokeWidth={2} /> : null}
      </svg>

      {/* the hook: two short lines, white then gold */}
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

      {/* the channel mark, as on every cover */}
      <div
        style={{
          position: "absolute",
          left: 40,
          top: GLOBE_CY,
          transform: "translate(-50%, -50%) rotate(-90deg)",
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

// Recommended: the story's contrast as a fact pair (like the channel's top cover)
export const ThumbnailGlobe: React.FC = () => <Cover lines={["Sent east.", "Ran west."]} pill="Jonah 1:3" />;

// Alternative: the video's opening question
export const ThumbnailGlobeQ: React.FC = () => <Cover lines={["Where did it", "actually happen?"]} pill="Jonah & the great fish" />;
