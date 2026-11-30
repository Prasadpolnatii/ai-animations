import React from "react";
import { AbsoluteFill } from "remotion";
import { GLOBE_CX, GLOBE_CY, Globe, projectionForView } from "./components/Globe";
import { P, View } from "./data";
import { heavy } from "./fonts";
import { SCHEDULE, TIMELINE_FRAMES, journeyColor } from "./timeline";

// Covers in the channel's best-performing style: black background, one clean satellite globe with
// a blue atmosphere rim, a short two-line hook at the top (white, then gold), a small scripture
// pill, the vertical "calledtoserve" mark. On the globe: Paul's whole route at the end of the
// video, colour-coded by journey, glowing, from Jerusalem to Rome.
// Hook and globe sit inside the middle 3:4 band, so the Instagram grid tile shows them whole.
//   npx remotion still ThumbnailGlobe  out/thumbnail-4k-globe.png        --scale=2
//   npx remotion still ThumbnailGlobeS out/thumbnail-4k-globe-scars.png  --scale=2

const GOLD = "#F5C736";
const R = 470;
const VIEW: View = { lon: 24, lat: 36.5, radius: R }; // the whole Earth, Paul's Mediterranean at its centre
const TEXT_TOP = 300;
const END = TIMELINE_FRAMES - 1; // the globe as the video ends: every journey drawn

const ArcGlow: React.FC<{ view?: View }> = ({ view = VIEW }) => {
  const proj = projectionForView(view);
  return (
    <>
      {SCHEDULE.flatMap((b) =>
        b.arcs.map((a, k) => {
          const p = proj(a.a);
          const q = proj(a.b);
          if (!p || !q) return null;
          return (
            <g key={`${b.index}-${k}`}>
              <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={journeyColor(a.j)} strokeOpacity={0.85} strokeWidth={13} strokeLinecap="round" filter="url(#routeGlow)" />
              <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={journeyColor(a.j)} strokeWidth={5} strokeLinecap="round" />
              <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke="#fffaf0" strokeOpacity={0.7} strokeWidth={1.6} strokeLinecap="round" />
            </g>
          );
        }),
      )}
    </>
  );
};

const Cover: React.FC<{ lines: [string, string]; pill: string }> = ({ lines, pill }) => {
  const proj = projectionForView(VIEW);
  const start = proj(P.jerusalem as [number, number]);
  const end = proj(P.rome as [number, number]);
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
      <Globe frame={END} view={VIEW} showLabels={false} />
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
        <ArcGlow />
        {start ? <circle cx={start[0]} cy={start[1]} r={6} fill="#fff" stroke="#000" strokeOpacity={0.5} strokeWidth={2} /> : null}
        {end ? <circle cx={end[0]} cy={end[1]} r={7} fill={GOLD} stroke="#000" strokeOpacity={0.5} strokeWidth={2} /> : null}
      </svg>

      {/* the hook: two short lines, white then gold */}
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

// Recommended: the title's promise
export const ThumbnailGlobe: React.FC = () => <Cover lines={["One man.", "Over 14,000 km."]} pill="Acts 9–28" />;

// Alternative: the cold open's scars
export const ThumbnailGlobeS: React.FC = () => <Cover lines={["Whipped. Stoned.", "Shipwrecked."]} pill="2 Corinthians 11:25" />;

// ---------- 16:9 (YouTube) thumbnail ----------
// The same cover, laid out wide: the hook and pill on the left, the globe on the right with the
// whole route glowing. Render it in the wide format (the globe engine is sized per format):
//   REMOTION_FORMAT=wide npx remotion still ThumbnailWide out/thumbnail-16x9.png
const W_R = 430;
const W_VIEW: View = { lon: 24, lat: 36.5, radius: W_R };
const W_CX = 1460; // where the globe sits in the 1920x1080 frame
const W_CY = 545;

export const ThumbnailWide: React.FC = () => {
  const proj = projectionForView(W_VIEW);
  const start = proj(P.jerusalem as [number, number]);
  const end = proj(P.rome as [number, number]);
  // the globe engine draws around (GLOBE_CX, GLOBE_CY): move that to (W_CX, W_CY)
  const shift = `translate(${W_CX - GLOBE_CX}px, ${W_CY - GLOBE_CY}px)`;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at ${W_CX}px ${W_CY}px, #0b0f1c 0%, #030407 45%, #000000 100%)` }}>
      <AbsoluteFill style={{ transform: shift }}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            <radialGradient id="atmoW" cx={GLOBE_CX} cy={GLOBE_CY} r={W_R * 1.22} gradientUnits="userSpaceOnUse">
              <stop offset={0.78} stopColor="#3f86ff" stopOpacity={0.55} />
              <stop offset={0.86} stopColor="#2a62d6" stopOpacity={0.22} />
              <stop offset={1} stopColor="#1a3a8a" stopOpacity={0} />
            </radialGradient>
          </defs>
          <circle cx={GLOBE_CX} cy={GLOBE_CY} r={W_R * 1.22} fill="url(#atmoW)" />
        </svg>
        <Globe frame={END} view={W_VIEW} showLabels={false} veil={false} />
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            <filter id="rimGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={7} />
            </filter>
            <filter id="routeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={4} />
            </filter>
          </defs>
          <circle cx={GLOBE_CX} cy={GLOBE_CY} r={W_R + 2} fill="none" stroke="#5c9dff" strokeWidth={12} opacity={0.75} filter="url(#rimGlow)" />
          <circle cx={GLOBE_CX} cy={GLOBE_CY} r={W_R + 1} fill="none" stroke="#9cc4ff" strokeWidth={2.5} opacity={0.8} />
          <ArcGlow view={W_VIEW} />
          {start ? <circle cx={start[0]} cy={start[1]} r={6} fill="#fff" stroke="#000" strokeOpacity={0.5} strokeWidth={2} /> : null}
          {end ? <circle cx={end[0]} cy={end[1]} r={7} fill={GOLD} stroke="#000" strokeOpacity={0.5} strokeWidth={2} /> : null}
        </svg>
      </AbsoluteFill>

      {/* the hook, left-aligned, white then gold, and the scripture pill */}
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 400,
          fontFamily: heavy,
          fontWeight: 900,
          fontSize: 88,
          lineHeight: 1.1,
          letterSpacing: 1,
          textTransform: "uppercase",
          textShadow: "0 4px 18px rgba(0,0,0,0.9)",
        }}
      >
        <div style={{ color: "#ffffff" }}>One man.</div>
        <div style={{ color: GOLD }}>Over 14,000 km.</div>
        <div style={{ display: "flex", marginTop: 30 }}>
          <div
            style={{
              fontWeight: 700,
              fontSize: 30,
              letterSpacing: 2,
              color: "rgba(255,255,255,0.85)",
              border: "2px solid rgba(255,255,255,0.45)",
              borderRadius: 34,
              padding: "7px 26px",
              textShadow: "none",
            }}
          >
            Acts 9–28
          </div>
        </div>
      </div>

      {/* the channel mark, as on every cover */}
      <div
        style={{
          position: "absolute",
          left: 44,
          top: 540,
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
