import { geoDistance, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import React from "react";
import { AbsoluteFill } from "remotion";
import { SatelliteGlobe } from "./components/SatelliteGlobe";
import { LonLat, P, View, at } from "./data";
import { heavy } from "./fonts";

// The 16:9 YouTube cover, in the channel's cover style (paul/src/ThumbnailGlobe.tsx): black
// background, one whole-Earth satellite globe with a blue rim on the right, a two-line Montserrat
// hook on the left (white, then gold), a small scripture pill, the vertical "calledtoserve" mark.
// On the globe: the film's promise, gold light spreading from Jerusalem to the places the film goes.
//   npx remotion still Thumbnail out/thumbnail-4k.png --scale=2
//   ffmpeg -i out/thumbnail-4k.png -q:v 3 out/thumbnail-4k.jpg   (under 2 MB)

const GOLD = "#F5C736";
const R = 440;
const CX = 1430;
const CY = 545;
const VIEW: View = { lon: 30, lat: 22, radius: R };
const ENDS = ["rome", "ireland", "canterbury", "kyiv", "aksum", "kongo", "victoriafalls", "serampore", "xian", "seoul", "manila", "iceland", "capetown", "goa", "malacca"] as const;

export const Thumbnail: React.FC = () => {
  const proj = geoOrthographic().translate([CX, CY]).scale(R).rotate([-VIEW.lon, -VIEW.lat]).clipAngle(90).precision(0.5);
  const path = geoPath(proj);
  const centre: LonLat = [VIEW.lon, VIEW.lat];
  const jer = at("jerusalem");
  const J = proj(jer) ?? [CX, CY];
  const ends = ENDS.filter((s) => s in P && geoDistance(at(s as never), centre) < Math.PI / 2 - 0.08).map((s) => at(s as never));
  const arc = (b: LonLat) => {
    const f = geoInterpolate(jer, b);
    return path({ type: "LineString", coordinates: Array.from({ length: 41 }, (_, i) => f(i / 40)) } as never) ?? "";
  };
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at ${CX}px ${CY}px, #0b0f1c 0%, #030407 45%, #000000 100%)` }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="atmo" cx={CX} cy={CY} r={R * 1.22} gradientUnits="userSpaceOnUse">
            <stop offset={0.78} stopColor="#3f86ff" stopOpacity={0.55} />
            <stop offset={0.86} stopColor="#2a62d6" stopOpacity={0.22} />
            <stop offset={1} stopColor="#1a3a8a" stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={CX} cy={CY} r={R * 1.22} fill="url(#atmo)" />
      </svg>
      <SatelliteGlobe view={VIEW} cx={CX} cy={CY} width={1920} height={1080} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="rimGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={7} />
          </filter>
          <filter id="lightGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={5} />
          </filter>
          <radialGradient id="jer" cx={J[0]} cy={J[1]} r={120} gradientUnits="userSpaceOnUse">
            <stop offset={0} stopColor="#fff3c4" stopOpacity={0.95} />
            <stop offset={0.3} stopColor="#ffd25a" stopOpacity={0.45} />
            <stop offset={1} stopColor="#ffc93c" stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={CX} cy={CY} r={R + 2} fill="none" stroke="#5c9dff" strokeWidth={12} opacity={0.75} filter="url(#rimGlow)" />
        <circle cx={CX} cy={CY} r={R + 1} fill="none" stroke="#9cc4ff" strokeWidth={2.5} opacity={0.8} />
        {ends.map((b, i) => (
          <g key={i}>
            <path d={arc(b)} fill="none" stroke={GOLD} strokeOpacity={0.55} strokeWidth={8} strokeLinecap="round" filter="url(#lightGlow)" />
            <path d={arc(b)} fill="none" stroke="#ffe6a0" strokeWidth={2.4} strokeLinecap="round" />
          </g>
        ))}
        {ends.map((b, i) => {
          const p = proj(b);
          return p ? (
            <g key={`e${i}`}>
              <circle cx={p[0]} cy={p[1]} r={11} fill={GOLD} opacity={0.5} filter="url(#lightGlow)" />
              <circle cx={p[0]} cy={p[1]} r={4.5} fill="#fff6dc" stroke={GOLD} strokeWidth={1.5} />
            </g>
          ) : null;
        })}
        <circle cx={J[0]} cy={J[1]} r={120} fill="url(#jer)" />
        <circle cx={J[0]} cy={J[1]} r={7} fill="#ffffff" stroke="#000" strokeOpacity={0.4} strokeWidth={2} />
      </svg>

      {/* the hook, white then gold, and the scripture pill */}
      <div style={{ position: "absolute", left: 110, top: 330, fontFamily: heavy, fontWeight: 900, fontSize: 104, lineHeight: 1.08, letterSpacing: 1, textTransform: "uppercase", textShadow: "0 4px 18px rgba(0,0,0,0.9)" }}>
        <div style={{ color: "#ffffff" }}>One city.</div>
        <div style={{ color: GOLD }}>2.3 billion.</div>
        <div style={{ display: "flex", marginTop: 34 }}>
          <div style={{ fontWeight: 700, fontSize: 32, letterSpacing: 2, color: "rgba(255,255,255,0.85)", border: "2px solid rgba(255,255,255,0.45)", borderRadius: 34, padding: "7px 26px", textShadow: "none" }}>Acts 1:8</div>
        </div>
      </div>

      {/* the channel mark, as on every cover */}
      <div style={{ position: "absolute", left: 44, top: 540, transform: "translate(-50%, -50%) rotate(-90deg)", fontFamily: heavy, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: "rgba(255,255,255,0.42)", whiteSpace: "nowrap" }}>
        calledtoserve
      </div>
    </AbsoluteFill>
  );
};
