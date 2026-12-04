import { geoDistance, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import React from "react";
import { AbsoluteFill } from "remotion";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-50m.json";
import { SatelliteGlobe } from "./components/SatelliteGlobe";
import { LonLat, P, View, at } from "./data";
import { heavy } from "./fonts";

// Click-first YouTube covers for A/B testing (YouTube Studio "Test & Compare" takes three).
// Rules: read in one second on a phone (3-5 words, huge), one focal point, high contrast, a
// curiosity gap, and every claim true (120 believers: Acts 1:15; 2.3 billion today: Pew).
//   npx remotion still ThumbA out/thumb-A.png --scale=2   (and ThumbB, ThumbC)

const GOLD = "#FFCC1F";
const RED = "#FF2D2D";
const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const COUNTRIES = (feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>).features as Feature<Geometry, { name: string }>[];
const ENDS = ["rome", "ireland", "canterbury", "kyiv", "aksum", "kongo", "victoriafalls", "serampore", "xian", "seoul", "manila", "iceland", "capetown", "goa", "malacca", "uppsala"] as const;

const projFor = (view: View, cx: number, cy: number) => geoOrthographic().translate([cx, cy]).scale(view.radius).rotate([-view.lon, -view.lat]).clipAngle(90).precision(0.5);

// a satellite globe with its blue rim; options: dark (a night Earth), lit (every country glowing
// gold), burst (gold light from Jerusalem to the film's places)
const Globe: React.FC<{ view: View; cx: number; cy: number; dark?: boolean; lit?: number; burst?: boolean; id: string; W?: number; H?: number }> = ({ view, cx, cy, dark, lit = 0, burst, id, W = 1920, H = 1080 }) => {
  const R = view.radius;
  const proj = projFor(view, cx, cy);
  const path = geoPath(proj);
  const centre: LonLat = [view.lon, view.lat];
  const jer = at("jerusalem");
  const J = proj(jer) ?? [cx, cy];
  const ends = ENDS.filter((s) => s in P && geoDistance(at(s as never), centre) < Math.PI / 2 - 0.1).map((s) => at(s as never));
  const arc = (b: LonLat) => {
    const f = geoInterpolate(jer, b);
    return path({ type: "LineString", coordinates: Array.from({ length: 41 }, (_, i) => f(i / 40)) } as never) ?? "";
  };
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <radialGradient id={`atmo-${id}`} cx={cx} cy={cy} r={R * 1.25} gradientUnits="userSpaceOnUse">
            <stop offset={0.76} stopColor={lit ? "#ffb52e" : "#3f86ff"} stopOpacity={lit ? 0.5 : 0.6} />
            <stop offset={0.86} stopColor={lit ? "#ff8a1e" : "#2a62d6"} stopOpacity={0.22} />
            <stop offset={1} stopColor="#1a3a8a" stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r={R * 1.25} fill={`url(#atmo-${id})`} />
      </svg>
      <div style={{ position: "absolute", inset: 0, filter: dark ? "brightness(0.28) saturate(0.6)" : "saturate(1.15) contrast(1.08)" }}>
        <SatelliteGlobe view={view} cx={cx} cy={cy} width={W} height={H} />
      </div>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <filter id={`glow-${id}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={6} />
          </filter>
          <radialGradient id={`jer-${id}`} cx={J[0]} cy={J[1]} r={R * 0.4} gradientUnits="userSpaceOnUse">
            <stop offset={0} stopColor="#fffbe6" stopOpacity={1} />
            <stop offset={0.18} stopColor="#ffe07a" stopOpacity={0.75} />
            <stop offset={0.5} stopColor="#ffc93c" stopOpacity={0.22} />
            <stop offset={1} stopColor="#ffc93c" stopOpacity={0} />
          </radialGradient>
        </defs>
        {lit
          ? COUNTRIES.map((c, i) => {
              const d = path(c);
              return d ? <path key={i} d={d} fill={GOLD} fillOpacity={0.42 * lit} stroke="#fff0b0" strokeOpacity={0.75 * lit} strokeWidth={0.9} /> : null;
            })
          : null}
        <circle cx={cx} cy={cy} r={R + 2} fill="none" stroke={lit ? "#ffc24a" : "#5c9dff"} strokeWidth={14} opacity={0.75} filter={`url(#glow-${id})`} />
        <circle cx={cx} cy={cy} r={R + 1} fill="none" stroke={lit ? "#ffe3a0" : "#9cc4ff"} strokeWidth={3} opacity={0.85} />
        {burst
          ? ends.map((b, i) => (
              <g key={i}>
                <path d={arc(b)} fill="none" stroke={GOLD} strokeOpacity={0.7} strokeWidth={10} strokeLinecap="round" filter={`url(#glow-${id})`} />
                <path d={arc(b)} fill="none" stroke="#fff1bf" strokeWidth={3} strokeLinecap="round" />
              </g>
            ))
          : null}
        {burst
          ? ends.map((b, i) => {
              const p = proj(b);
              return p ? (
                <g key={`e${i}`}>
                  <circle cx={p[0]} cy={p[1]} r={14} fill={GOLD} opacity={0.6} filter={`url(#glow-${id})`} />
                  <circle cx={p[0]} cy={p[1]} r={5.5} fill="#fffbe6" />
                </g>
              ) : null;
            })
          : null}
        <circle cx={J[0]} cy={J[1]} r={R * 0.4} fill={`url(#jer-${id})`} />
        <circle cx={J[0]} cy={J[1]} r={7} fill="#ffffff" />
      </svg>
    </>
  );
};

const Mark: React.FC = () => (
  <div style={{ position: "absolute", left: 40, top: 540, transform: "translate(-50%, -50%) rotate(-90deg)", fontFamily: heavy, fontWeight: 700, fontSize: 22, letterSpacing: 3, color: "rgba(255,255,255,0.4)", whiteSpace: "nowrap" }}>
    calledtoserve
  </div>
);

const T: React.FC<{ children: React.ReactNode; size: number; color?: string; style?: React.CSSProperties }> = ({ children, size, color = "#ffffff", style }) => (
  <div
    style={{
      fontFamily: heavy,
      fontWeight: 900,
      fontSize: size,
      lineHeight: 0.98,
      letterSpacing: -1,
      textTransform: "uppercase",
      color,
      WebkitTextStroke: `${Math.round(size / 26)}px #000`,
      paintOrder: "stroke fill",
      textShadow: "0 8px 30px rgba(0,0,0,0.95), 0 0 2px #000",
      ...style,
    }}
  >
    {children}
  </div>
);


// The "4K" corner badge as YouTubers use it: a white rounded block, heavy black "4K", a black
// keyline so it holds on any background. Top corner only: YouTube puts the duration bottom-right.
const Badge4K: React.FC<{ left?: number; right?: number; top?: number }> = ({ left, right = 36, top = 34 }) => (
  <div
    style={{
      position: "absolute",
      top,
      ...(left !== undefined ? { left } : { right }),
      background: "#ffffff",
      color: "#000000",
      fontFamily: heavy,
      fontWeight: 900,
      fontSize: 88,
      lineHeight: 1,
      letterSpacing: -3,
      padding: "8px 22px 6px 18px",
      borderRadius: 18,
      boxShadow: "0 0 0 5px #000, 0 10px 30px rgba(0,0,0,0.8)",
    }}
  >
    4K
  </div>
);

// the arrow between the two Earths
const Arrow: React.FC<{ x: number; y: number; w?: number }> = ({ x, y, w = 260 }) => (
  <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
    <path d={`M${x} ${y + 15} C ${x + w * 0.45} ${y - 25}, ${x + w * 0.7} ${y - 25}, ${x + w - 35} ${y}`} fill="none" stroke="#000" strokeOpacity={0.7} strokeWidth={30} strokeLinecap="round" />
    <path d={`M${x} ${y + 15} C ${x + w * 0.45} ${y - 25}, ${x + w * 0.7} ${y - 25}, ${x + w - 35} ${y}`} fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" />
    <path d={`M${x + w - 63} ${y - 37} L ${x + w} ${y + 7} L ${x + w - 69} ${y + 43} Z`} fill="#fff" stroke="#000" strokeOpacity={0.7} strokeWidth={5} strokeLinejoin="round" />
  </svg>
);

const BG = "radial-gradient(circle at 70% 50%, #1a1206 0%, #050403 50%, #000 100%)";

// A · the one the channel liked: a dark Earth (AD 30, 120 people) -> the whole Earth glowing gold
// (today, 2.3 billion), "HOW?" asked over it. 2.3 BILLION sits clear of the duration stamp.
export const ThumbA: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Globe id="a1" view={{ lon: 35, lat: 28, radius: 250 }} cx={330} cy={560} dark />
    <Globe id="a2" view={{ lon: 30, lat: 18, radius: 455 }} cx={1400} cy={560} lit={1} />
    <Arrow x={640} y={585} w={300} />
    <div style={{ position: "absolute", left: 30, top: 850, textAlign: "center", width: 600, whiteSpace: "nowrap" }}>
      <T size={44} color="rgba(255,255,255,0.9)">AD 30</T>
      <T size={96} color="#fff">120 people</T>
    </div>
    <div style={{ position: "absolute", left: 1040, top: 40, width: 720, textAlign: "center" }}>
      <T size={60} color="#fff">Today</T>
    </div>
    <div style={{ position: "absolute", left: 920, top: 862, width: 920, textAlign: "center", whiteSpace: "nowrap" }}>
      <T size={150} color={GOLD}>2.3 Billion</T>
    </div>
    <div style={{ position: "absolute", left: 80, top: 70 }}>
      <T size={150} color="#fff">How?</T>
    </div>
    <Badge4K />
    <Mark />
  </AbsoluteFill>
);

// B · the number: the same jump said as digits. "120" against "2,300,000,000" (nine zeros read
// before the brain counts them), a rising gold Earth below, one question.
export const ThumbB: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 100%, #2a1a04 0%, #0a0703 45%, #000 80%)" }}>
    <Globe id="b" view={{ lon: 30, lat: -4, radius: 760 }} cx={960} cy={1300} lit={1} burst />
    <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center", alignItems: "center", gap: 34, whiteSpace: "nowrap" }}>
      <div style={{ textAlign: "center" }}>
        <T size={46} color="rgba(255,255,255,0.9)">AD 30</T>
        <T size={170} color="#fff">120</T>
      </div>
      <svg width={130} height={90} style={{ marginTop: 60, overflow: "visible" }}>
        <path d="M8 45 H 80" stroke="#000" strokeOpacity={0.75} strokeWidth={34} strokeLinecap="round" />
        <path d="M8 45 H 80" stroke="#fff" strokeWidth={20} strokeLinecap="round" />
        <path d="M70 8 L 126 45 L 70 82 Z" fill="#fff" stroke="#000" strokeOpacity={0.75} strokeWidth={6} strokeLinejoin="round" />
      </svg>
      <div style={{ textAlign: "center" }}>
        <T size={46} color="rgba(255,255,255,0.9)">Today</T>
        <T size={170} color={GOLD}>2,300,000,000</T>
      </div>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 425, textAlign: "center" }}>
      <T size={120} color="#fff">What happened?</T>
    </div>
    <Badge4K />
    <Mark />
  </AbsoluteFill>
);

// C · the impossible odds: 120 people with no army -> 2.3 billion. The missing step is the hook.
export const ThumbC: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Globe id="c1" view={{ lon: 35, lat: 28, radius: 230 }} cx={330} cy={610} dark />
    <Globe id="c2" view={{ lon: 30, lat: 18, radius: 455 }} cx={1400} cy={560} lit={1} burst />
    <Arrow x={620} y={625} w={300} />
    <div style={{ position: "absolute", left: 30, top: 870, textAlign: "center", width: 600, whiteSpace: "nowrap" }}>
      <T size={96} color="#fff">120 people</T>
    </div>
    <div style={{ position: "absolute", left: 70, top: 64, whiteSpace: "nowrap" }}>
      <T size={150} color="#fff">No army.</T>
      <T size={150} color={RED} style={{ marginTop: 6 }}>No money.</T>
    </div>
    <div style={{ position: "absolute", left: 920, top: 862, width: 920, textAlign: "center", whiteSpace: "nowrap" }}>
      <T size={150} color={GOLD}>2.3 Billion</T>
    </div>
    <Badge4K />
    <Mark />
  </AbsoluteFill>
);

// The 9:16 cover for the Short / Reel: the same before-and-after as A, stacked. Everything sits in
// the middle 3:4 band (y 240-1680), so Instagram's grid crop keeps it whole.
const VW = 1080;
const VH = 1920;
export const ShortCover: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 66%, #1f1506 0%, #070503 45%, #000 100%)" }}>
    <Globe id="s1" view={{ lon: 35, lat: 28, radius: 150 }} cx={270} cy={640} dark W={VW} H={VH} />
    <Globe id="s2" view={{ lon: 30, lat: 16, radius: 385 }} cx={540} cy={1245} lit={1} burst W={VW} H={VH} />
    <svg width={VW} height={VH} style={{ position: "absolute", inset: 0 }}>
      <path d="M330 815 C 360 880, 380 900, 420 930" fill="none" stroke="#000" strokeOpacity={0.7} strokeWidth={30} strokeLinecap="round" />
      <path d="M330 815 C 360 880, 380 900, 420 930" fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" />
      <path d="M392 900 L 462 958 L 378 966 Z" fill="#fff" stroke="#000" strokeOpacity={0.7} strokeWidth={5} strokeLinejoin="round" />
    </svg>
    <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center" }}>
      <T size={200} color="#fff">How?</T>
    </div>
    <div style={{ position: "absolute", left: 470, top: 560, whiteSpace: "nowrap" }}>
      <T size={56} color="rgba(255,255,255,0.9)">AD 30</T>
      <T size={104} color="#fff">120</T>
      <T size={70} color="#fff">people</T>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1450, textAlign: "center", whiteSpace: "nowrap" }}>
      <T size={64} color="#fff">Today</T>
      <T size={142} color={GOLD} style={{ letterSpacing: -3 }}>2.3 Billion</T>
    </div>
    <Mark />
  </AbsoluteFill>
);
