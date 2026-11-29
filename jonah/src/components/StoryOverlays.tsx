import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { LonLat, P } from "../data";
import {
  DAYS_END,
  DAYS_START,
  RELEASE_FRAME,
  SPLASH,
  STORM_AT,
  SWALLOW_FRAME,
  fishAt,
  globeFlashAt,
  shipAt,
  stormAt,
} from "../story";
import { HEIGHT, WIDTH, viewAt } from "../timeline";
import { projectionFor } from "./Globe";

// Everything that happens on the sea, drawn over the satellite globe from above (map-scene frames):
// the merchant ship and its wake, the storm, the splash, the great fish's shadow, three days and
// three nights. All of it is placed through the globe's own projection, so it sticks to the map.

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
const seaScale = (frame: number) => interpolate(viewAt(frame).radius, [1400, 5600], [0.62, 1.1], clamp);
const shipScale = (frame: number) => interpolate(viewAt(frame).radius, [1400, 5600], [0.7, 1.55], clamp);

// ---------- The ship, from above ----------
// A Phoenician merchantman in plan: planked hull (pointed bow, round stern with the curled post),
// deck hatch, mast, the yard with its billowing striped sail, two steering oars, rigging.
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
  const h = moved ? headingOf(frame, s.at, nxt) : headingOf(frame, P.joppa as LonLat, P.tarshish as LonLat);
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
  const p = project(frame, STORM_AT);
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

// ---------- The great fish, a shadow under the surface ----------
// Seen from above: a broad dark body, forked tail and fins, the tail beating from side to side,
// a faint ring of disturbed water around it; foam where it breaks the surface.
const FishShadow: React.FC<{ frame: number }> = ({ frame }) => {
  const fs = fishAt(frame);
  if (fs.visible <= 0.01) return null;
  const p = project(frame, fs.at);
  if (!p) return null;
  // heading: the direction it is actually moving (averaged over a few frames, so turns are smooth);
  // when it is nearly still, towards where it is going
  const back = project(frame, fishAt(frame - 6).at);
  const ahead = project(frame, fishAt(frame + 6).at);
  const moving = back && ahead && Math.hypot(ahead[0] - back[0], ahead[1] - back[1]) > 4;
  const h = moving ? Math.atan2(ahead![1] - back![1], ahead![0] - back![0]) : headingOf(frame, fs.at, fs.heading);
  const t = frame / FPS;
  const L = 230 * seaScale(frame);
  const N = 30;
  const shape = (s: number) => {
    const w = L * 0.15 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.08)), 0.75) * (1 - 0.72 * Math.max(0, (s - 0.62) / 0.38));
    const sway = L * 0.06 * Math.pow(s, 1.7) * Math.sin(Math.PI * 2 * (s * 1.05 - t * 0.8));
    return { w, sway };
  };
  const left: XY[] = [];
  const right: XY[] = [];
  for (let k = 0; k <= N; k++) {
    const s = k / N;
    const { w, sway } = shape(s);
    left.push([-s * L, sway - w]);
    right.push([-s * L, sway + w]);
  }
  const tl = shape(1);
  const beat = L * 0.06 * Math.sin(Math.PI * 2 * (1.05 - t * 0.8) + 0.6);
  const tail: XY[] = [
    [-L * 0.98, tl.sway],
    [-L * 1.22, tl.sway - L * 0.17 + beat],
    [-L * 1.12, tl.sway + beat * 0.6],
    [-L * 1.22, tl.sway + L * 0.17 + beat],
  ];
  const pec = shape(0.24);
  const fin = (sd: number) =>
    `${-L * 0.2},${pec.sway + sd * pec.w * 0.9} ${-L * 0.36},${pec.sway + sd * (pec.w + L * 0.13)} ${-L * 0.33},${pec.sway + sd * pec.w * 0.9}`;
  const body = [...left, ...[...right].reverse()].map((q) => q.join(",")).join(" ");
  const tailPts = tail.map((q) => q.join(",")).join(" ");
  const surf = fs.surface;
  return (
    <g opacity={fs.visible}>
      <g transform={`translate(${p[0]},${p[1]}) rotate(${(h * 180) / Math.PI})`}>
        {/* the water it pushes: a faint pale outline, a little larger than the body */}
        <polygon points={body} fill="none" stroke="#bfe3f2" strokeWidth={L * 0.05} opacity={0.18} filter="url(#deepBlur)" transform="scale(1.12)" />
        <g style={{ mixBlendMode: "multiply" }} filter="url(#fishBlur)" fill="#00060c" opacity={0.78 + 0.18 * surf}>
          <polygon points={body} />
          <polygon points={tailPts} />
          <polygon points={fin(1)} />
          <polygon points={fin(-1)} />
        </g>
      </g>
      {surf > 0.01 ? (
        <g opacity={surf}>
          <ellipse cx={p[0]} cy={p[1]} rx={L * 0.3} ry={L * 0.22} fill="none" stroke="#ffffff" strokeWidth={5} opacity={0.75} filter="url(#foamBlur)" />
          <ellipse cx={p[0]} cy={p[1]} rx={L * 0.18} ry={L * 0.13} fill="#ffffff" opacity={0.4} filter="url(#foamBlur)" />
        </g>
      ) : null}
    </g>
  );
};

// ---------- Three days and three nights ----------
const DayNight: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < DAYS_START - 6 || frame > DAYS_END + 10) return null;
  const u = interpolate(frame, [DAYS_START, DAYS_END], [0, 1], clamp);
  const night = 0.5 - 0.5 * Math.cos(u * Math.PI * 2 * 3); // three nights
  const fade = interpolate(frame, [DAYS_START - 6, DAYS_START, DAYS_END, DAYS_END + 10], [0, 1, 1, 0], clamp);
  const day = Math.min(3, Math.floor(u * 3) + 1);
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: "#030a1c", opacity: 0.62 * night * fade }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 690, display: "flex", justifyContent: "center", opacity: fade }}>
        <div
          style={{
            fontFamily: "Oswald",
            fontWeight: 600,
            fontSize: 40,
            letterSpacing: 4,
            color: "#ffffff",
            background: "rgba(11,16,38,0.82)",
            border: "2px solid #F5C736",
            borderRadius: 40,
            padding: "8px 28px",
          }}
        >
          {night > 0.5 ? "NIGHT" : "DAY"} {day} OF 3
        </div>
      </div>
    </>
  );
};

export const StoryOverlays: React.FC = () => {
  const frame = useCurrentFrame();
  const sunny = interpolate(frame, [SPLASH + 20, SPLASH + 70, SWALLOW_FRAME + 20], [0, 1, 0.4], clamp);
  return (
    <>
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="foamBlur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
          <filter id="deepBlur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id="fishBlur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
        </defs>
        <FishShadow frame={frame} />
        <ShipOnSea frame={frame} />
      </svg>
      {/* calm, sunlit sea once the storm has gone */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 60% 40%, rgba(255,226,170,0.16), transparent 60%)", opacity: sunny, mixBlendMode: "screen" }} />
      <StormOnGlobe frame={frame} />
      {/* splashes sit above the clearing clouds, so "...and the sea went calm" is seen */}
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <Splash frame={frame} at={STORM_AT} start={SPLASH} size={1.2} seed={4} />
        <Splash frame={frame} at={STORM_AT} start={SWALLOW_FRAME} size={0.8} seed={8} />
        <Splash frame={frame} at={P.shore as LonLat} start={RELEASE_FRAME} size={0.7} seed={12} />
      </svg>
      <DayNight frame={frame} />
    </>
  );
};
