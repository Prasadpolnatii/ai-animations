import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { LonLat, P } from "../data";
import {
  FIRE_FROM,
  FIRE_TO,
  MALTA_SHORE,
  VIPER_FRAME,
  WRECK_SPLASH,
  blindAt,
  fireAt,
  globeFlashAt,
  lightAt,
  shipAt,
  stormAt,
  stormCentre,
} from "../story";
import { HEIGHT, WIDTH, viewAt } from "../timeline";
import { projectionFor } from "./Globe";

// Everything that happens on the map, drawn over the satellite globe (map-scene frames): the
// grain ship and its wake, the storm, the light on the Damascus road and the three days blind,
// the wreck's foam and the fire on Malta. All placed through the globe's own projection.

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const FPS = 30;

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

type XY = [number, number];
const project = (frame: number, at: LonLat): XY | null => (projectionFor(frame)(at) as XY | null) ?? null;
// Screen heading (radians) of travel from a to b, as seen this frame
const headingOf = (frame: number, a: LonLat, b: LonLat) => {
  const p = project(frame, a);
  const q = project(frame, b);
  if (!p || !q) return 0;
  return Math.atan2(q[1] - p[1], q[0] - p[0]);
};
// Size of things on the sea grows gently with the zoom (never to true scale: a ship would be a dot)
const shipScale = (frame: number) => interpolate(viewAt(frame).radius, [2400, 5600], [0.85, 1.5], clamp);

// ---------- The ship, from above ----------
// An Alexandrian grain ship in plan: planked hull (pointed bow, round stern with the curled post),
// deck hatch, mast, the yard with its billowing weathered sail, two steering oars, rigging.
const ShipTop: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame / FPS;
  const pitch = 1 + 0.025 * Math.sin(t * 2.1);
  const roll = 1 + 0.05 * Math.sin(t * 1.6 + 1);
  return (
    <g transform={`scale(${pitch}, ${roll}) rotate(${2.2 * Math.sin(t * 1.3)})`}>
      <defs>
        <linearGradient id="hull" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a5534" />
          <stop offset="0.5" stopColor="#a87a4c" />
          <stop offset="1" stopColor="#6b4a2c" />
        </linearGradient>
        <linearGradient id="sail" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#bba679" />
          <stop offset="0.55" stopColor="#efe2bf" />
          <stop offset="1" stopColor="#d8c79c" />
        </linearGradient>
        <filter id="shipShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      {/* shadow on the water */}
      <path d="M-46,4 Q-40,-13 0,-14 Q40,-13 52,4 Q40,17 0,16 Q-40,16 -46,4Z" fill="#021018" opacity={0.45} filter="url(#shipShadow)" transform="translate(5,7)" />
      {/* hull */}
      <path d="M-44,0 Q-42,-13 -10,-14 Q26,-13 50,0 Q26,13 -10,14 Q-42,13 -44,0Z" fill="url(#hull)" stroke="#2c1c0e" strokeWidth={1.6} />
      {/* planking */}
      {[-9, -4.5, 4.5, 9].map((y) => (
        <path key={y} d={`M-40,${y * 0.85} Q0,${y * 1.06} 44,${y * 0.25}`} fill="none" stroke="#5a3d22" strokeWidth={0.7} opacity={0.8} />
      ))}
      {/* deck, hatch and cargo */}
      <path d="M-34,0 Q-32,-9 -8,-10 Q20,-9 38,0 Q20,9 -8,10 Q-32,9 -34,0Z" fill="#5c3f25" opacity={0.85} />
      <rect x={-18} y={-5} width={14} height={10} rx={1.5} fill="#3d2915" stroke="#24170b" strokeWidth={0.8} />
      <rect x={8} y={-4} width={9} height={8} rx={1} fill="#8a6a45" />
      {/* the curled stern post and the steering oars */}
      <path d="M-44,0 q-8,-2 -9,-6 q-1,-4 3,-4" fill="none" stroke="#3a2614" strokeWidth={2.6} strokeLinecap="round" />
      <line x1={-36} y1={-12} x2={-50} y2={-18} stroke="#3a2614" strokeWidth={1.8} strokeLinecap="round" />
      <line x1={-36} y1={12} x2={-50} y2={18} stroke="#3a2614" strokeWidth={1.8} strokeLinecap="round" />
      {/* rigging */}
      {[[-40, 0], [46, 0], [2, -13], [2, 13]].map(([x, y], i) => (
        <line key={i} x1={2} y1={0} x2={x} y2={y} stroke="#1c120a" strokeWidth={0.5} opacity={0.8} />
      ))}
      {/* the yard and the sail, bellied forward by the wind, with its own shadow */}
      <path d="M8,-27 Q19,0 8,27 L5,27 Q13,0 5,-27Z" fill="#000" opacity={0.25} transform="translate(4,5)" />
      <path d="M2,-27 Q17 0 2,27 L-1,27 Q11,0 -1,-27Z" fill="url(#sail)" stroke="#8d7a52" strokeWidth={0.6} />
      {[-17, -8, 8, 17].map((y) => (
        <path key={y} d={`M${-0.5 + Math.abs(y) * 0.02},${y} L${2 + 14 * (1 - (y / 27) ** 2)},${y}`} stroke="#8a2a1c" strokeWidth={2.2} opacity={0.8} />
      ))}
      <line x1={0} y1={-28} x2={0} y2={28} stroke="#3a2614" strokeWidth={1.8} strokeLinecap="round" />
      <circle cx={1} cy={0} r={2.2} fill="#2a1a0c" />
    </g>
  );
};

// Foam V-wake: particles laid along the ship's real past track, spreading with age
const Wake: React.FC<{ frame: number; scale: number }> = ({ frame, scale }) => {
  const r = rng(11);
  const dots: React.ReactNode[] = [];
  const N = 170;
  for (let k = 0; k < N; k++) {
    const age = (k / N) * 3.2; // seconds behind the ship
    const side = k % 2 === 0 ? 1 : -1;
    const f0 = frame - age * FPS;
    const s0 = shipAt(f0);
    if (s0.visible <= 0.01) continue;
    const p = project(frame, s0.at);
    const ahead = project(frame, shipAt(f0 + 2).at);
    if (!p || !ahead) continue;
    let hx = ahead[0] - p[0];
    let hy = ahead[1] - p[1];
    const hl = Math.hypot(hx, hy);
    if (hl < 0.05) continue; // not moving: no wake
    hx /= hl;
    hy /= hl;
    const spread = (6 + age * 22) * scale;
    const jitter = (r() - 0.5) * 5 * scale;
    const x = p[0] - hx * 40 * scale + -hy * side * spread + hx * jitter;
    const y = p[1] - hy * 40 * scale + hx * side * spread + hy * jitter;
    const o = (1 - age / 3.2) * 0.85 * s0.visible;
    dots.push(<circle key={k} cx={x} cy={y} r={(1.4 + r() * 2.4 + age * 1.2) * scale} fill="#ffffff" opacity={o} />);
    // the churned centre line behind the stern
    if (k % 3 === 0) {
      dots.push(
        <circle key={`c${k}`} cx={p[0] - hx * (40 + age * 18) * scale} cy={p[1] - hy * (40 + age * 18) * scale} r={(2.5 + age * 2) * scale} fill="#dfeef2" opacity={o * 0.45} />,
      );
    }
  }
  return <g filter="url(#foamBlur)">{dots}</g>;
};

const ShipOnSea: React.FC<{ frame: number }> = ({ frame }) => {
  const s = shipAt(frame);
  if (s.visible <= 0.01) return null;
  const p = project(frame, s.at);
  if (!p) return null;
  const scale = shipScale(frame);
  // heading: towards where it will be a moment later (or west, when it is stopped)
  const nxt = shipAt(frame + 3).at;
  const moved = Math.hypot(nxt[0] - s.at[0], nxt[1] - s.at[1]) > 1e-5;
  const h = moved ? headingOf(frame, s.at, nxt) : headingOf(frame, P.fairHavens as LonLat, P.malta as LonLat);
  return (
    <g opacity={s.visible}>
      <Wake frame={frame} scale={scale} />
      <g transform={`translate(${p[0]},${p[1]}) rotate(${(h * 180) / Math.PI}) scale(${scale})`}>
        <ShipTop frame={frame} />
      </g>
    </g>
  );
};

// ---------- The storm ----------
const CLOUDS = ["clouds/cloud-1.png", "clouds/cloud-2.png", "clouds/cloud-3.png"];

const StormOnGlobe: React.FC<{ frame: number }> = ({ frame }) => {
  const st = stormAt(frame);
  const flash = globeFlashAt(frame);
  if (st.cover <= 0.005 && st.clearing <= 0) return null;
  const p = project(frame, stormCentre(frame));
  if (!p) return null;
  const t = frame / FPS;
  const R = 560 * (0.6 + 0.4 * st.cover) * (1 + st.clearing * 0.8) * (1 + st.diving * 2.2);
  const r = rng(5);
  const rain = Array.from({ length: 260 }, (_, i) => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * R * 0.85;
    const fall = ((t * 1.6 + r()) % 1) * 46;
    const x = p[0] + Math.cos(a) * d + fall * 0.45;
    const y = p[1] + Math.sin(a) * d * 0.8 + fall;
    return <line key={i} x1={x} y1={y} x2={x - 7} y2={y - 16} stroke="#d6e2ee" strokeWidth={1.1} opacity={0.35 * st.cover} />;
  });
  // a branching bolt seen from above, inside the cloud deck
  const bolt = (() => {
    if (flash <= 0) return null;
    const rb = rng(Math.floor(frame / 3) + 3);
    const pts: XY[] = [[p[0] - 60, p[1] - 90]];
    for (let i = 0; i < 9; i++) pts.push([pts[i][0] + 10 + rb() * 22, pts[i][1] + 14 + (rb() - 0.5) * 30]);
    return (
      <g opacity={flash}>
        <polyline points={pts.map((q) => q.join(",")).join(" ")} fill="none" stroke="#c9d6ff" strokeWidth={9} opacity={0.35} filter="url(#foamBlur)" />
        <polyline points={pts.map((q) => q.join(",")).join(" ")} fill="none" stroke="#ffffff" strokeWidth={2.4} />
      </g>
    );
  })();
  return (
    <>
      {/* the storm darkens the sea beneath it */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at ${p[0]}px ${p[1]}px, rgba(6,10,18,${0.6 * st.cover}) 0px, rgba(6,10,18,${0.32 * st.cover}) ${R}px, rgba(6,10,18,0) ${R * 1.6}px)`,
        }}
      />
      {/* layered cloud decks, turning slowly against each other */}
      {CLOUDS.map((src, i) => {
        const size = R * (2.2 + i * 0.35);
        const rot = (i % 2 === 0 ? 1 : -1) * (t * (5 + i * 3)) + i * 70;
        return (
          <Img
            key={src}
            src={staticFile(src)}
            style={{
              position: "absolute",
              left: p[0] - size / 2 + (i - 1) * 30,
              top: p[1] - size / 2,
              width: size,
              height: size,
              objectFit: "cover",
              borderRadius: "50%",
              opacity: st.cover * (0.95 - i * 0.12),
              rotate: `${rot}deg`,
              filter: `brightness(${0.34 + flash * 0.9 + i * 0.05}) contrast(1.25) saturate(0.55)`,
              maskImage: "radial-gradient(circle, black 35%, transparent 70%)",
            }}
          />
        );
      })}
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        {rain}
        {bolt}
      </svg>
      {/* the dive into the clouds: they rush past white just before the cut to the 3D storm */}
      <div style={{ position: "absolute", inset: 0, background: "#dfe6ef", opacity: st.diving ** 2 * 0.9 }} />
    </>
  );
};

// ---------- Splash and rings ----------
const Splash: React.FC<{ frame: number; at: LonLat; start: number; size: number; seed: number }> = ({ frame, at, start, size, seed }) => {
  const i = frame - start;
  if (i < 0 || i > 110) return null;
  const p = project(frame, at);
  if (!p) return null;
  const r = rng(seed);
  const rings = [0, 14, 30].map((d, k) => {
    const a = (i - d) / 80;
    if (a <= 0 || a >= 1) return null;
    return <ellipse key={k} cx={p[0]} cy={p[1]} rx={a * 170 * size} ry={a * 130 * size} fill="none" stroke="#ffffff" strokeWidth={(3.2 - a * 2.4) * size} opacity={(1 - a) * 0.85} />;
  });
  const drops = Array.from({ length: 46 }, (_, k) => {
    const ang = r() * Math.PI * 2;
    const v = (40 + r() * 70) * size;
    const tt = i / FPS;
    if (tt > 0.9) return null;
    const x = p[0] + Math.cos(ang) * v * tt;
    const y = p[1] + Math.sin(ang) * v * tt * 0.75 - (60 * tt - 70 * tt * tt) * size;
    return <circle key={k} cx={x} cy={y} r={(1.5 + r() * 2.5) * size} fill="#ffffff" opacity={(1 - tt / 0.9) * 0.95} />;
  });
  const foam = interpolate(i, [0, 4, 60], [0, 1, 0], clamp);
  return (
    <g>
      <ellipse cx={p[0]} cy={p[1]} rx={26 * size * (1 + i / 40)} ry={20 * size * (1 + i / 40)} fill="#ffffff" opacity={foam * 0.75} filter="url(#foamBlur)" />
      {rings}
      {drops}
    </g>
  );
};

// ---------- The Damascus road: a light from heaven, then three days blind ----------
const DamascusLight: React.FC<{ frame: number }> = ({ frame }) => {
  const l = lightAt(frame);
  const blind = blindAt(frame);
  if (l <= 0.005 && blind <= 0.005) return null;
  const p = project(frame, P.damascus as LonLat) ?? [WIDTH / 2, HEIGHT / 2];
  const rays = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + frame * 0.004;
    const len = 1400;
    return (
      <polygon
        key={i}
        points={`${p[0]},${p[1]} ${p[0] + Math.cos(a - 0.05) * len},${p[1] + Math.sin(a - 0.05) * len} ${p[0] + Math.cos(a + 0.05) * len},${p[1] + Math.sin(a + 0.05) * len}`}
        fill="#fff8e6"
        opacity={0.22}
      />
    );
  });
  return (
    <>
      {/* blind: the world goes dark and soft for three days */}
      <div style={{ position: "absolute", inset: 0, background: "#020308", opacity: 0.86 * blind, backdropFilter: `blur(${10 * blind}px)` }} />
      {l > 0.005 ? (
        <>
          <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0, opacity: l, mixBlendMode: "screen" }}>
            {rays}
          </svg>
          <div
            style={{
              position: "absolute",
              inset: 0,
              opacity: l,
              background: `radial-gradient(circle at ${p[0]}px ${p[1]}px, rgba(255,255,255,1) 0px, rgba(255,246,220,0.9) 160px, rgba(255,240,200,0.35) 520px, rgba(255,240,200,0) 1100px)`,
            }}
          />
        </>
      ) : null}
    </>
  );
};

// ---------- Malta: the fire on the beach, and the viper ----------
const Fire: React.FC<{ frame: number }> = ({ frame }) => {
  const v = fireAt(frame);
  if (v <= 0.005) return null;
  const p = project(frame, MALTA_SHORE);
  if (!p) return null;
  const t = frame / FPS;
  const flicker = 0.85 + 0.1 * Math.sin(t * 17) + 0.05 * Math.sin(t * 31 + 1);
  const r = rng(9);
  const sparks = Array.from({ length: 22 }, (_, i) => {
    const life = (t * (0.6 + r() * 0.5) + r()) % 1;
    const x = p[0] + (r() - 0.5) * 50 + Math.sin(t * 3 + i) * 10 * life;
    const y = p[1] - 10 - life * (90 + r() * 60);
    return <circle key={i} cx={x} cy={y} r={1.6 + r() * 2} fill="#ffcf7a" opacity={(1 - life) * 0.9 * v} />;
  });
  // the viper strikes: a quick red pulse on the bite
  const bite = interpolate(frame - VIPER_FRAME, [0, 3, 24], [0, 1, 0], clamp);
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: v * flicker,
          background: `radial-gradient(circle at ${p[0]}px ${p[1]}px, rgba(255,170,70,0.85) 0px, rgba(255,120,40,0.45) 40px, rgba(255,100,30,0.12) 130px, rgba(255,90,20,0) 220px)`,
          mixBlendMode: "screen",
        }}
      />
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        {sparks}
        {bite > 0.01 ? <circle cx={p[0] + 18} cy={p[1] + 8} r={24 + 30 * (1 - bite)} fill="none" stroke="#ff4d3d" strokeWidth={5} opacity={bite} /> : null}
      </svg>
    </>
  );
};

export const StoryOverlays: React.FC = () => {
  const frame = useCurrentFrame();
  const calm = interpolate(frame, [FIRE_FROM - 60, FIRE_FROM, FIRE_TO], [0, 1, 0.5], clamp);
  return (
    <>
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="foamBlur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
        </defs>
        <ShipOnSea frame={frame} />
      </svg>
      {/* a grey Malta dawn after the wreck */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 60% 40%, rgba(255,226,170,0.14), transparent 60%)", opacity: calm, mixBlendMode: "screen" }} />
      <StormOnGlobe frame={frame} />
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <Splash frame={frame} at={MALTA_SHORE} start={WRECK_SPLASH} size={1.1} seed={4} />
      </svg>
      <Fire frame={frame} />
      <DamascusLight frame={frame} />
    </>
  );
};
