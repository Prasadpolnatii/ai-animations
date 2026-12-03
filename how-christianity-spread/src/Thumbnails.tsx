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
const Globe: React.FC<{ view: View; cx: number; cy: number; dark?: boolean; lit?: number; burst?: boolean; id: string }> = ({ view, cx, cy, dark, lit = 0, burst, id }) => {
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
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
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
        <SatelliteGlobe view={view} cx={cx} cy={cy} width={1920} height={1080} />
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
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

// A · the before and after: a dark Earth with one point of light (AD 30, 120 people) -> the whole
// Earth glowing gold (today, 2.3 billion). The jump itself is the curiosity gap.
export const ThumbA: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 70% 50%, #1a1206 0%, #050403 50%, #000 100%)" }}>
    <Globe id="a1" view={{ lon: 35, lat: 28, radius: 250 }} cx={330} cy={560} dark />
    <Globe id="a2" view={{ lon: 30, lat: 18, radius: 455 }} cx={1420} cy={575} lit={1} />
    {/* the arrow between them */}
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <path d="M640 600 C 760 560, 820 560, 900 585" fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" />
      <path d="M872 548 L 935 592 L 866 628 Z" fill="#fff" />
    </svg>
    <div style={{ position: "absolute", left: 30, top: 850, textAlign: "center", width: 600, whiteSpace: "nowrap" }}>
      <T size={44} color="rgba(255,255,255,0.9)">AD 30</T>
      <T size={96} color="#fff">120 people</T>
    </div>
    <div style={{ position: "absolute", left: 1060, top: 34, width: 720, textAlign: "center" }}>
      <T size={60} color="#fff">Today</T>
    </div>
    <div style={{ position: "absolute", left: 960, top: 905, width: 920, textAlign: "center" }}>
      <T size={150} color={GOLD}>2.3 Billion</T>
    </div>
    <div style={{ position: "absolute", left: 80, top: 70 }}>
      <T size={150} color="#fff">How?</T>
    </div>
    <Mark />
  </AbsoluteFill>
);

// B · the red circle: Jerusalem ringed on a huge globe, light pouring out of it
export const ThumbB: React.FC = () => {
  const view: View = { lon: 40, lat: 26, radius: 620 };
  const cx = 1340;
  const cy = 600;
  const J = projFor(view, cx, cy)(at("jerusalem")) ?? [cx, cy];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Globe id="b" view={view} cx={cx} cy={cy} burst />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <circle cx={J[0]} cy={J[1]} r={62} fill="none" stroke="#000" strokeOpacity={0.6} strokeWidth={18} />
        <circle cx={J[0]} cy={J[1]} r={62} fill="none" stroke={RED} strokeWidth={10} />
        <path d={`M ${J[0] - 330} ${J[1] - 210} Q ${J[0] - 200} ${J[1] - 160} ${J[0] - 82} ${J[1] - 50}`} fill="none" stroke="#000" strokeOpacity={0.6} strokeWidth={22} strokeLinecap="round" />
        <path d={`M ${J[0] - 330} ${J[1] - 210} Q ${J[0] - 200} ${J[1] - 160} ${J[0] - 82} ${J[1] - 50}`} fill="none" stroke={RED} strokeWidth={13} strokeLinecap="round" />
        <path d={`M ${J[0] - 62} ${J[1] - 32} L ${J[0] - 128} ${J[1] - 48} L ${J[0] - 82} ${J[1] - 98} Z`} fill={RED} />
      </svg>
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.7) 34%, rgba(0,0,0,0) 56%)" }} />
      <div style={{ position: "absolute", left: 90, top: 250 }}>
        <T size={128} color="#fff">It started</T>
        <T size={128} color="#fff">with 120</T>
        <T size={128} color={GOLD} style={{ marginTop: 24 }}>Now 2.3</T>
        <T size={128} color={GOLD}>billion</T>
      </div>
      <Mark />
    </AbsoluteFill>
  );
};

// C · the blaze: the whole Earth lit gold, light bursting from one bright point, three words
export const ThumbC: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 62% 52%, #241605 0%, #070502 45%, #000 100%)" }}>
    <Globe id="c" view={{ lon: 34, lat: 20, radius: 560 }} cx={1250} cy={560} lit={0.75} burst />
    <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.5) 26%, rgba(0,0,0,0) 44%)" }} />
    <div style={{ position: "absolute", left: 80, top: 300 }}>
      <T size={150} color="#fff">One city</T>
      <T size={60} color="#fff" style={{ margin: "18px 0 18px 6px", letterSpacing: 2 }}>to the</T>
      <T size={150} color={GOLD}>Whole world</T>
    </div>
    <Mark />
  </AbsoluteFill>
);
