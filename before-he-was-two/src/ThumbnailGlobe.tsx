import React from "react";
import { AbsoluteFill } from "remotion";
import { GLOBE_CX, GLOBE_CY, Globe, projectionForView } from "./components/Globe";
import { P, View } from "./data";
import { heavy } from "./fonts";
import { SCHEDULE, TIMELINE_FRAMES, journeyColor } from "./timeline";

// Covers in the channel's best-performing style: black background, one clean satellite globe with
// a blue atmosphere rim, a short two-line hook at the top (white, then gold), a small scripture
// pill, the vertical "calledtoserve" mark. On the globe: the family's whole route as the video
// ends (Nazareth, Bethlehem, Egypt and home), colour-coded like the map, glowing; the Coptic
// tradition's leg is left off (it is not in the Bible).
// Hook and globe sit inside the middle 3:4 band, so the Instagram grid tile shows them whole.
//   npx remotion still ThumbnailGlobe  out/thumbnail-4k-globe.png        --scale=2

const GOLD = "#F5C736";
const R = 470;
const VIEW: View = { lon: 33.5, lat: 29.5, radius: R }; // the whole Earth, the Holy Land and Egypt at its centre
const TEXT_TOP = 300;
const END = TIMELINE_FRAMES - 1; // the globe as the video ends: every journey drawn

const ArcGlow: React.FC<{ view?: View }> = ({ view = VIEW }) => {
  const proj = projectionForView(view);
  return (
    <>
      {SCHEDULE.flatMap((b) =>
        b.arcs.map((a, k) => {
          if (!a.counted) return null;
          const p = proj(a.a);
          const q = proj(a.b);
          if (!p || !q) return null;
          return (
            <g key={`${b.index}-${k}`}>
              <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={journeyColor(a.j)} strokeOpacity={0.9} strokeWidth={16} strokeLinecap="round" filter="url(#routeGlow)" />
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
  const start = proj(P.nazareth as [number, number]); // home, where it starts and ends
  const end = proj(P.bethlehem as [number, number]); // the birth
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
      <Globe frame={END} view={VIEW} showLabels={false} borders={false} overlays={false} />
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
          fontSize: 64,
          lineHeight: 1.1,
          letterSpacing: 1,
          textTransform: "uppercase",
          textShadow: "0 4px 18px rgba(0,0,0,0.9)",
        }}
      >
        <div style={{ color: "#ffffff" }}>{lines[0]}</div>
        <div style={{ color: GOLD }}>{lines[1]}</div>
      </div>
      <div style={{ position: "absolute", top: TEXT_TOP + 172, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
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

// The title's promise
export const ThumbnailGlobe: React.FC = () => <Cover lines={["Before He was two.", "About 1,000 km."]} pill="Matthew 2 · Luke 2" />;

// ---------- 16:9 (YouTube) thumbnail ----------
// The same cover, laid out wide: the hook and pill on the left, the globe on the right with the
// whole route glowing. Render it in the wide format (the globe engine is sized per format):
//   REMOTION_FORMAT=wide npx remotion still ThumbnailWide out/thumbnail-16x9.png
const W_R = 430;
const W_VIEW: View = { lon: 33.5, lat: 29.5, radius: W_R };
const W_CX = 1460; // where the globe sits in the 1920x1080 frame
const W_CY = 545;

export const ThumbnailWide: React.FC = () => {
  const proj = projectionForView(W_VIEW);
  const start = proj(P.nazareth as [number, number]); // home, where it starts and ends
  const end = proj(P.bethlehem as [number, number]); // the birth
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
        <Globe frame={END} view={W_VIEW} showLabels={false} veil={false} borders={false} overlays={false} />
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
        <div style={{ color: "#ffffff" }}>Before He was two.</div>
        <div style={{ color: GOLD }}>About 1,000 km.</div>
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
            Matthew 2 · Luke 2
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

// ---------- YouTube channel banner (2560x1440, render at --scale=1.3333 in the wide format) ----------
// A wide satellite strip of Paul's world with every journey glowing faintly, no flags; the channel
// name and line sit inside YouTube's safe area (the centre 1546x423 of 2560x1440 = 1160x317 here).
//   REMOTION_FORMAT=wide npx remotion still ChannelBanner out/channel-banner.png --scale=1.3333
// the camera itself aims so the Aegean sits at the frame centre (the globe engine draws around
// GLOBE_CX/GLOBE_CY, right of centre in the wide format), so the map fills the whole frame
const B_VIEW: View = { lon: 28.1, lat: 35.7, radius: 4300 };
export const ChannelBanner: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#03050a" }}>
      <AbsoluteFill style={{ filter: "saturate(0.9) brightness(0.92)" }}>
        <Globe frame={END} view={B_VIEW} showLabels={false} veil={false} flags={false} />
      </AbsoluteFill>
      {/* darken towards the edges, and a soft band behind the words */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 62% 70% at 50% 50%, rgba(3,5,10,0) 30%, rgba(3,5,10,0.55) 75%, rgba(3,5,10,0.9) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,5,10,0) 33%, rgba(3,5,10,0.62) 44%, rgba(3,5,10,0.62) 58%, rgba(3,5,10,0) 69%)" }} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", fontFamily: heavy, textTransform: "uppercase", textAlign: "center" }}>
        <svg width={50} height={68} viewBox="0 0 34 46" style={{ marginBottom: 16, filter: "drop-shadow(0 0 10px rgba(140,180,255,0.8))" }}>
          <rect x={14} y={0} width={6} height={46} rx={2} fill="#ffffff" />
          <rect x={2} y={12} width={30} height={6} rx={2} fill="#ffffff" />
        </svg>
        <div style={{ fontWeight: 900, fontSize: 92, lineHeight: 1, letterSpacing: 3, color: "#ffffff", textShadow: "0 4px 22px rgba(0,0,0,0.9)" }}>Called to Serve</div>
        <div style={{ fontWeight: 800, fontSize: 38, letterSpacing: 8, marginTop: 16, color: GOLD, textShadow: "0 3px 14px rgba(0,0,0,0.9)" }}>Bible stories on the map</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- Channel banner, "Light from Jerusalem" (the whole channel, not one story) ----------
// The Bible lands from Egypt and Sinai to Mesopotamia at night; the channel's cross stands on
// Jerusalem and its light spreads over them. Same name and line; cross placed so it has air above
// it in every crop.
//   REMOTION_FORMAT=wide npx remotion still ChannelBannerLight out/channel-banner-light.png --scale=1.3333
const L_VIEW: View = { lon: 39.6, lat: 29.4, radius: 3100 };
export const ChannelBannerLight: React.FC = () => {
  const proj = projectionForView(L_VIEW);
  const [jx, jy] = proj(P.jerusalem as [number, number]) ?? [960, 450];
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2 + 0.12;
    const len = 1500;
    const w = i % 2 ? 0.035 : 0.022;
    return `${jx},${jy} ${jx + Math.cos(a - w) * len},${jy + Math.sin(a - w) * len} ${jx + Math.cos(a + w) * len},${jy + Math.sin(a + w) * len}`;
  });
  return (
    <AbsoluteFill style={{ background: "#03050a" }}>
      <AbsoluteFill style={{ filter: "saturate(1.05) brightness(0.95)" }}>
        <Globe frame={0} view={L_VIEW} showLabels={false} veil={false} flags={false} political={0.68} />
      </AbsoluteFill>
      {/* the light: soft rays and a warm glow spreading from Jerusalem */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
        <defs>
          <radialGradient id="rayFade" cx={jx} cy={jy} r={1100} gradientUnits="userSpaceOnUse">
            <stop offset={0} stopColor="#ffe9b8" stopOpacity={0.4} />
            <stop offset={0.35} stopColor="#ffd27a" stopOpacity={0.1} />
            <stop offset={1} stopColor="#ffd27a" stopOpacity={0} />
          </radialGradient>
        </defs>
        {rays.map((r, i) => (
          <polygon key={i} points={r} fill="url(#rayFade)" />
        ))}
      </svg>
      <AbsoluteFill
        style={{
          mixBlendMode: "screen",
          background: `radial-gradient(circle at ${jx}px ${jy}px, rgba(255,236,190,0.9) 0px, rgba(255,205,120,0.45) 70px, rgba(255,190,100,0.16) 260px, rgba(255,180,90,0) 620px)`,
        }}
      />
      {/* edges fall to night; a soft band keeps the words clear */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 60% 72% at 50% 50%, rgba(3,5,10,0) 35%, rgba(3,5,10,0.55) 78%, rgba(3,5,10,0.92) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,5,10,0) 44%, rgba(3,5,10,0.5) 51%, rgba(3,5,10,0.5) 62%, rgba(3,5,10,0) 70%)" }} />
      {/* the cross, standing on Jerusalem */}
      <svg width={52} height={70} viewBox="0 0 34 46" style={{ position: "absolute", left: jx - 26, top: jy - 52, filter: "drop-shadow(0 0 12px rgba(255,230,170,0.95)) drop-shadow(0 0 26px rgba(140,180,255,0.6))" }}>
        <rect x={14} y={0} width={6} height={46} rx={2} fill="#ffffff" />
        <rect x={2} y={12} width={30} height={6} rx={2} fill="#ffffff" />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: jy + 40, textAlign: "center", fontFamily: heavy, textTransform: "uppercase" }}>
        <div style={{ fontWeight: 900, fontSize: 92, lineHeight: 1, letterSpacing: 3, color: "#ffffff", textShadow: "0 4px 22px rgba(0,0,0,0.9)" }}>Called to Serve</div>
        <div style={{ fontWeight: 800, fontSize: 38, letterSpacing: 8, marginTop: 16, color: GOLD, textShadow: "0 3px 14px rgba(0,0,0,0.9)" }}>Bible stories on the map</div>
      </div>
    </AbsoluteFill>
  );
};
