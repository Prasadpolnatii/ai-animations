import { geoInterpolate } from "d3-geo";
import React from "react";
import { AbsoluteFill } from "remotion";
import { GLOBE_CX, GLOBE_CY, Globe, projectionForView } from "./components/Globe";
import { View } from "./data";
import { heavy } from "./fonts";

// New cover for Part 1, "How 120 People Became 2.3 Billion: Christianity Across the Map", in the
// channel's globe style (black, one clean globe with a blue rim, a two-line hook, a scripture pill,
// the vertical "calledtoserve" mark). On the globe: Christianity's centre of gravity moving from
// Jerusalem (AD 33) to near Madrid (1910) to south of Timbuktu (2010), the video's finale.
// Built with the Jonah project's globe engine.
//   npx remotion still Part1Cover  out/part1-cover-4k.png   --scale=2
//   npx remotion still Part1CoverB out/part1-cover-b-4k.png --scale=2

const GOLD = "#F5C736";
const R = 440;
const VIEW: View = { lon: 14, lat: 24, radius: R }; // Europe, Africa and the Middle East in the middle
const TEXT_TOP = 300;

const STOPS: { at: [number, number]; label: string; side: "left" | "right" }[] = [
  { at: [35.23, 31.78], label: "AD 33", side: "right" }, // Jerusalem
  { at: [-3.7, 40.42], label: "1910", side: "left" }, // near Madrid
  { at: [-2.6, 14.6], label: "2010", side: "left" }, // south of Timbuktu
];

const CentrePath: React.FC = () => {
  const proj = projectionForView(VIEW);
  const pts: [number, number][] = [];
  for (let k = 1; k < STOPS.length; k++) {
    const along = geoInterpolate(STOPS[k - 1].at, STOPS[k].at);
    for (let i = k === 1 ? 0 : 1; i <= 40; i++) {
      const p = proj(along(i / 40) as [number, number]);
      if (p) pts.push(p as [number, number]);
    }
  }
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const [ex, ey] = pts[pts.length - 1];
  const [px, py] = pts[pts.length - 4];
  const a = Math.atan2(ey - py, ex - px);
  const head = `${ex + Math.cos(a) * 6},${ey + Math.sin(a) * 6} ${ex - Math.cos(a - 0.5) * 22},${ey - Math.sin(a - 0.5) * 22} ${ex - Math.cos(a + 0.5) * 22},${ey - Math.sin(a + 0.5) * 22}`;
  return (
    <g>
      <path d={d} fill="none" stroke="#000" strokeOpacity={0.55} strokeWidth={12} strokeLinecap="round" strokeDasharray="2 14" />
      <path d={d} fill="none" stroke={GOLD} strokeOpacity={0.45} strokeWidth={16} strokeLinecap="round" filter="url(#routeGlow)" />
      <path d={d} fill="none" stroke={GOLD} strokeWidth={7} strokeLinecap="round" strokeDasharray="2 14" />
      <polygon points={head} fill={GOLD} stroke="#000" strokeOpacity={0.4} strokeWidth={1.5} />
      {STOPS.map((s) => {
        const p = proj(s.at);
        if (!p) return null;
        const w = s.label.length * 15 + 26;
        const x = s.side === "right" ? p[0] + 14 : p[0] - 14 - w;
        return (
          <g key={s.label}>
            <circle cx={p[0]} cy={p[1]} r={8} fill="#fff" stroke={GOLD} strokeWidth={3} />
            <rect x={x} y={p[1] - 17} width={w} height={34} rx={17} fill="#0b1026" fillOpacity={0.88} stroke={GOLD} strokeOpacity={0.7} strokeWidth={1.5} />
            <text x={x + w / 2} y={p[1] + 8} textAnchor="middle" fill="#fff" fontFamily={heavy} fontWeight={800} fontSize={21} letterSpacing={1}>
              {s.label}
            </text>
          </g>
        );
      })}
    </g>
  );
};

const Cover: React.FC<{ lines: [string, string]; pill: string }> = ({ lines, pill }) => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 63%, #0b0f1c 0%, #030407 55%, #000000 100%)" }}>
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
      <CentrePath />
    </svg>
    <div
      style={{
        position: "absolute",
        top: TEXT_TOP,
        left: 50,
        right: 50,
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

// Recommended: the title's own fact pair
export const Part1Cover: React.FC = () => <Cover lines={["120 people.", "2.3 billion."]} pill="Acts 1:15" />;

// Alternative: the video's twist (the centre of Christianity moved to Africa)
export const Part1CoverB: React.FC = () => <Cover lines={["The centre", "moved to Africa."]} pill="AD 33 → 2010" />;
