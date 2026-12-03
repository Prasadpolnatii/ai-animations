import { geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-50m.json";
import { C, LonLat, REGION, View } from "../data";
import { display, ui } from "../fonts";
import { ARCS, CROWNS, DOTS, FIRES, GLOBE_SHIFTS, GLOWS, MarkerIcon, LIFTS, MAP_PILLS, OVERLAYS, PINS, PULSES, ROUTES, Route } from "../scenes";
import { GOLD, HEIGHT, WIDE, WIDTH, viewAt } from "../timeline";
import { FLAT, homography, stemFor, tiltAt, tiltProjection } from "../tilt";
import shores from "../shores.json";
import { Bird, BookOpen, Church, Coins, Crown, Cross, Droplets, Flame, Footprints, Landmark, Link, Mail, ScrollText, Ship, Sword, Users } from "lucide-react";
import { SatelliteGlobe } from "./SatelliteGlobe";
import { Journey, legsOf, MapCtx } from "./Travellers";
import { CrownMark } from "./Crowns";
import { Crack } from "./Crack";

// The film's map: the NASA Blue Marble satellite globe (SatelliteGlobe), tilted into 3D on a few
// beats (tilt.ts), and the story drawn on it as data from src/scenes.ts. Draw order: the S1 glow,
// territories, the shore glow, lifted regions, arcs, routes, church dots, pulses, pins, map pills.

const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const COUNTRIES = (feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>).features as Feature<
  Geometry,
  { name: string }
>[];
const GRATICULE = geoGraticule10();

// 16:9: the globe is centred; it slides right of centre only where a block of text sits on the
// left (the cold open's counter), as the scenes ask (GLOBE_SHIFTS)
export const GLOBE_CX = WIDTH / 2;
const cxAt = (frame: number) => {
  let cx = GLOBE_CX;
  for (const g of GLOBE_SHIFTS) {
    const k = interpolate(frame, [g.from - g.ease, g.from, g.to, g.to + g.ease], [0, 1, 1, 0], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
    cx += (g.cx - GLOBE_CX) * k;
  }
  return cx;
};
export const GLOBE_CY = WIDE ? 600 : 1210;
const SAFE_X = 36;
const SAFE_LEFT = WIDE ? 120 : 36;
const STEP_PX = 15; // one walked dash + gap, on screen
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const projectionForView = (view: View, cx = GLOBE_CX) =>
  geoOrthographic().translate([cx, GLOBE_CY]).scale(view.radius).rotate([-view.lon, -view.lat]).clipAngle(90).precision(0.5);

const arcLine = (a: LonLat, b: LonLat, t: number) => {
  const f = geoInterpolate(a, b);
  const n = Math.max(2, Math.round(48 * t));
  return { type: "LineString" as const, coordinates: Array.from({ length: n + 1 }, (_, i) => f((i / n) * t)) };
};


// A route's legs drawn up to a fraction t (by length on the globe)
const routeLegs = (r: Route, t: number) => {
  const lens = r.pts.slice(1).map((p, k) => geoDistance([r.pts[k][0], r.pts[k][1]], [p[0], p[1]]));
  const total = lens.reduce((a, c) => a + c, 0) || 1;
  let left = t * total;
  const out: { a: LonLat; b: LonLat; u: number; mode: string; len: number }[] = [];
  for (let k = 0; k < lens.length && left > 0; k++) {
    const u = Math.min(1, left / (lens[k] || 1e-9));
    out.push({ a: [r.pts[k][0], r.pts[k][1]], b: [r.pts[k + 1][0], r.pts[k + 1][1]], u, mode: r.pts[k + 1][2], len: lens[k] });
    left -= lens[k];
  }
  return out;
};

// a journey that runs straight on into another (Paul's legs): its traveller hands over on arrival
const CHAINED = new Set(
  ROUTES.filter((r) => {
    const end = r.pts[r.pts.length - 1];
    return ROUTES.some((o) => o !== r && Math.abs(o.from - (r.from + r.dur)) <= 2 && geoDistance([o.pts[0][0], o.pts[0][1]], [end[0], end[1]]) < 0.002);
  }).map((r) => r.id),
);

// ---------- Stem pins (as before-he-was-two): each label rides a stem above its dot ----------
type Label = { key: string; x: number; y: number; dotX: number; dotY: number; w: number; text: string; opacity: number; icon?: MarkerIcon; color?: string; from: number };
const PIN_H = 44;
const PIN_SIZE = 21;
const MEDAL = PIN_H; // the icon medallion at the pill's left end
const pinText = (text: string) => text.length * PIN_SIZE * 0.72 + text.length * 0.8;
const pinWidth = (text: string, icon?: MarkerIcon) => pinText(text) + (icon ? MEDAL + 18 : 30);
const overlaps = (a: { x: number; y: number; w: number }, b: { x: number; y: number; w: number }, gap = 6) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + PIN_H + gap && b.y < a.y + PIN_H + gap;
const layoutPins = (labels: Omit<Label, "x" | "y">[], stem: number, frame: number): Label[] => {
  const placed: Label[] = [];
  for (const l of [...labels].sort((a, b) => b.dotY - a.dotY)) {
    const w = pinWidth(l.text, l.icon);
    const x = Math.min(Math.max(l.dotX - w / 2, SAFE_LEFT), WIDTH - SAFE_X - w);
    let y = l.dotY - stem - PIN_H;
    for (let k = 0; k < 6; k++) {
      const cand = { x, y: l.dotY - stem - k * (PIN_H + 8) - PIN_H, w };
      y = cand.y;
      if (!placed.some((p) => p.opacity > 0.05 && overlaps(cand, p))) break;
    }
    placed.push({ ...l, w, x, y });
  }
  placed.forEach((a, i) =>
    placed.slice(i + 1).forEach((b) => {
      if (a.opacity >= 0.3 && b.opacity >= 0.3 && overlaps(a, b, 0)) console.warn(`LABEL_OVERLAP frame=${frame} ${a.text} / ${b.text}`);
    }),
  );
  return placed;
};

// ---------- Marker glyphs (Lucide icons, ISC licence; the stele is ours) ----------
const Stele: React.FC<{ x: number; y: number; size: number; color: string }> = ({ x, y, size, color }) => (
  <svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 22 V7 Q6 2 12 2 Q18 2 18 7 V22 Z" />
    <path d="M12 5 V10 M9.5 7.5 H14.5" />
    <path d="M9 13 H15 M9 16 H15 M9 19 H15" strokeOpacity={0.7} />
  </svg>
);
const GLYPH: Record<MarkerIcon, React.FC<{ x: number; y: number; width: number; height: number; color: string; strokeWidth: number }>> = {
  church: Church,
  flame: Flame,
  crown: Crown,
  cross: Cross,
  coin: Coins,
  scroll: ScrollText,
  ship: Ship,
  chain: Link,
  people: Users,
  temple: Landmark,
  sword: Sword,
  dove: Bird,
  walk: Footprints,
  book: BookOpen,
  stele: ({ x, y, width, color }) => <Stele x={x} y={y} size={width} color={color} />,
  letter: Mail,
  water: Droplets,
};
const Glyph: React.FC<{ icon: MarkerIcon; cx: number; cy: number; size: number; color?: string }> = ({ icon, cx, cy, size, color = "#ffffff" }) => {
  const G = GLYPH[icon];
  return <G x={cx - size / 2} y={cy - size / 2} width={size} height={size} color={color} strokeWidth={2.3} />;
};
// a marker pops in (10 frames, overshoot under 10%) and settles
const popAt = (frame: number, from: number) => interpolate(frame, [from, from + 7, from + 11], [0.55, 1.08, 1], clamp);

// Space: a fixed starfield (deterministic), seen only when the whole Earth is in view; it drifts
// a little against the globe's turn so space has depth
const STARS = (() => {
  let x = 7;
  const r = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  return Array.from({ length: 340 }, () => ({ x: r() * 2400 - 240, y: r() * HEIGHT, s: 0.5 + r() * r() * 2.2, a: 0.25 + r() * 0.75, tw: r() * 6.28 }));
})();
const Stars: React.FC<{ frame: number; view: View }> = ({ frame, view }) => {
  const show = interpolate(view.radius, [650, 1300], [1, 0], clamp);
  if (show <= 0) return null;
  const dx = -view.lon * 1.6;
  return (
    <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0, opacity: show }}>
      {STARS.map((st, i) => (
        <circle key={i} cx={(((st.x + dx) % 2400) + 2400) % 2400 - 240} cy={st.y} r={st.s} fill="#ffffff" opacity={st.a * (0.75 + 0.25 * Math.sin(frame / 14 + st.tw))} />
      ))}
    </svg>
  );
};

// A city on fire: a flickering orange glow and embers that rise and fade
const Fire: React.FC<{ x: number; y: number; frame: number; from: number; to: number }> = ({ x, y, frame, from, to }) => {
  const op = interpolate(frame, [from, from + 18, to - 14, to], [0, 1, 1, 0], clamp);
  if (op <= 0) return null;
  const grow = interpolate(frame, [from, from + 40], [0.4, 1], clamp);
  const flick = 0.85 + 0.15 * Math.sin(frame * 0.9) * Math.sin(frame * 0.37 + 1);
  const R = 150 * grow;
  return (
    <g opacity={op}>
      <defs>
        <radialGradient id="fire-g">
          <stop offset="0" stopColor="#fff1b0" stopOpacity={0.95} />
          <stop offset="0.25" stopColor="#ffb13b" stopOpacity={0.8} />
          <stop offset="0.6" stopColor="#ff5a1f" stopOpacity={0.35} />
          <stop offset="1" stopColor="#ff3a10" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={R * 1.9 * flick} fill="url(#fire-g)" opacity={0.45} style={{ mixBlendMode: "screen" }} />
      <circle cx={x} cy={y} r={R * 0.7 * flick} fill="url(#fire-g)" style={{ mixBlendMode: "screen" }} />
      {Array.from({ length: 46 }, (_, k) => {
        const seed = (k * 9301 + 49297) % 233280;
        const life = 40 + (seed % 30);
        const t = ((frame - from + (seed % life)) % life) / life;
        const ang = ((seed % 360) * Math.PI) / 180;
        const ex = x + Math.cos(ang) * R * 0.55 * ((seed % 100) / 100) + Math.sin(frame / 9 + k) * 6;
        const ey = y + Math.sin(ang) * R * 0.25 - t * 150 * grow;
        return <circle key={k} cx={ex} cy={ey} r={1.4 + ((seed >> 3) % 3) * 0.8} fill={t < 0.4 ? "#ffe08a" : "#ff7a2a"} opacity={(1 - t) * 0.9} />;
      })}
    </g>
  );
};

const fadeWin = (frame: number, from: number, to: number, inF = 12, outF = 12) => {
  // a short window shrinks its fades so the ranges stay increasing
  const k = Math.min(1, (to - from - 2) / (inF + outF));
  const i = Math.max(1, Math.floor(inF * k));
  const o = Math.max(1, Math.floor(outF * k));
  return interpolate(frame, [from, from + i, Math.max(from + i + 1, to - o), Math.max(from + i + 2, to)], [0, 1, 1, 0], clamp);
};

export const MapLayer: React.FC = () => {
  const frame = useCurrentFrame();
  const view = viewAt(frame);
  const tilt = tiltAt(frame);
  const CX = cxAt(frame);
  const H = homography(tilt, CX, GLOBE_CY);
  const projection = tiltProjection(projectionForView(view, CX), H);
  const path = geoPath(projection);
  const center: LonLat = [view.lon, view.lat];
  const visible = (p: LonLat) => geoDistance(p, center) < Math.PI / 2 - 0.02;
  const squash = Math.cos(tilt.pitch);
  // the shore glow is traced at Levant scale only: it shows on close views
  const shoreShow = interpolate(view.radius, [4500, 9000], [0, 1], clamp);

  const glow = Math.max(0, ...GLOWS.map((g) => fadeWin(frame, g.from, g.to, g.fadeIn, g.fadeOut)));

  // pins
  const stem = stemFor(tilt);
  const candidates: Omit<Label, "x" | "y">[] = [];
  PINS.forEach((p, i) => {
    if (frame < p.from || frame > p.to || !visible(p.at)) return;
    const xy = projection(p.at);
    if (!xy) return;
    candidates.push({ key: `pin-${i}`, dotX: xy[0], dotY: xy[1], w: 0, text: p.name, opacity: fadeWin(frame, p.from, p.to, 8, 9), icon: p.icon, color: p.color, from: p.from });
  });
  const pins = layoutPins(candidates, stem, frame);
  const ctx: MapCtx = { frame, radius: view.radius, projection: (p) => projection(p) as [number, number] | null, path: (g) => path(g), visible };

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Stars frame={frame} view={view} />
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="halo">
            <stop offset="80%" stopColor="#6f8dff" stopOpacity={0.32} />
            <stop offset="100%" stopColor="#6f8dff" stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={CX} cy={GLOBE_CY} r={view.radius * 1.12} fill="url(#halo)" />
      </svg>

      <SatelliteGlobe view={view} cx={CX} cy={GLOBE_CY} width={WIDTH} height={HEIGHT} tilt={tilt} />

      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="shoreGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={5} />
          </filter>
          <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={6} />
          </filter>
          <radialGradient id="mg-head" cx="0.35" cy="0.3" r="0.85">
            <stop offset="0" stopColor="#7fe9ff" />
            <stop offset="1" stopColor="#0d7fb0" />
          </radialGradient>
        </defs>
        <path d={path(GRATICULE) ?? ""} fill="none" stroke="#ffffff" strokeOpacity={0.05} strokeWidth={1} />

        {/* S1: Christians live in almost every country (Pew): every country lit faint gold */}
        {glow > 0.005
          ? COUNTRIES.map((c, i) => {
              const d = path(c);
              return d ? <path key={`glow-${i}`} d={d} fill={GOLD} fillOpacity={0.2 * glow} stroke="#ffe6a0" strokeOpacity={0.55 * glow} strokeWidth={0.8} /> : null;
            })
          : null}

        {/* territories: translucent fills with a dashed edge, and their label */}
        {OVERLAYS.map((o, i) => {
          const op = fadeWin(frame, o.from, o.to, 30, 24);
          if (op <= 0) return null;
          const d = path(REGION(o.region).geo as never);
          if (!d) return null;
          return (
            <g key={`ov-${i}`} opacity={op}>
              {/* a deep, saturated tint: a multiplied shade darkens the land beneath, the colour sits on top */}
              <path d={d} fill={shade(o.color, 0.62)} fillOpacity={Math.min(0.9, (o.fill ?? 0.18) * 2.6)} style={{ mixBlendMode: "multiply" }} />
              <path d={d} fill={o.color} fillOpacity={Math.min(0.6, (o.fill ?? 0.18) * 1.5)} />
              <path d={d} fill="none" stroke={o.stroke ?? tint(o.color, 0.35)} strokeOpacity={0.35} strokeWidth={6} strokeLinejoin="round" filter="url(#softGlow)" />
              <path d={d} fill="none" stroke={o.stroke ?? tint(o.color, 0.35)} strokeOpacity={0.95} strokeWidth={2.4} strokeDasharray="8 6" strokeLinejoin="round" />
              {(o.labels ?? []).map((l, k) => {
                const lo = fadeWin(frame, l.from, l.to, 10, 9);
                const lxy = lo > 0 && visible(l.at) ? projection(l.at) : null;
                return lxy ? (
                  <text key={k} x={lxy[0]} y={lxy[1]} textAnchor="middle" fill="#ffffff" fillOpacity={0.85 * lo} stroke={C.ink} strokeOpacity={0.6 * lo} strokeWidth={5} paintOrder="stroke" fontFamily={display} fontWeight={700} fontSize={22} letterSpacing={4}>
                    {o.label}
                  </text>
                ) : null;
              })}
            </g>
          );
        })}

        {/* the shore: a faint cyan-silver glow along the Levant coast, the Sea of Galilee and the Jordan */}
        {shoreShow > 0.01 ? (
          <g opacity={shoreShow * (0.7 + 0.3 * tilt.amount)}>
            {[
              { d: path(shores.coast as never), w: 1 },
              { d: path(shores.lakes as never), w: 1 },
              { d: path(shores.jordan as never), w: 0.7 },
            ].map(({ d, w }, i) =>
              d ? (
                <g key={`shore-${i}`}>
                  <path d={d} fill="none" stroke="#8fe6ff" strokeOpacity={0.32} strokeWidth={9 * w} strokeLinejoin="round" strokeLinecap="round" filter="url(#shoreGlow)" />
                  <path d={d} fill="none" stroke="#bff3ff" strokeOpacity={0.35} strokeWidth={3.2 * w} strokeLinejoin="round" strokeLinecap="round" />
                  <path d={d} fill="none" stroke="#f0fcff" strokeOpacity={0.6} strokeWidth={1.2 * w} strokeLinejoin="round" strokeLinecap="round" />
                </g>
              ) : null,
            )}
          </g>
        ) : null}

        {/* lifted regions: the signature pop-up, in their own colour */}
        {LIFTS.map((l, i) => {
          if (frame < l.from - 2 || frame > l.to + 20) return null;
          const up = interpolate(frame, [l.from, l.from + 16], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) * (1 - 1.7 * t) });
          const down = interpolate(frame, [l.to, l.to + 16], [0, 1], clamp);
          const lift = Math.max(0, up * (1 - down)) * (l.strength ?? 1);
          if (lift < 0.003) return null;
          const g = REGION(l.region).geo;
          const d = path(g as never);
          if (!d) return null;
          const [cx, cy] = path.centroid(g as never);
          const lxy = l.label && l.labelAt && visible(l.labelAt) ? projection(l.labelAt) : null;
          return (
            <g key={`lift-${i}`}>
              <LiftedRegion id={`${l.region}-${i}`} d={d} cx={cx} cy={cy} color={l.color} lift={lift} warm={!!l.warm} show={1} />
              {lxy ? (
                <text x={lxy[0]} y={lxy[1] - REGION_RISE * lift} textAnchor="middle" fill="#ffffff" fillOpacity={0.9 * Math.min(1, lift * 1.5)} stroke={C.ink} strokeOpacity={0.6} strokeWidth={5} paintOrder="stroke" fontFamily={display} fontWeight={800} fontSize={28} letterSpacing={5}>
                  {l.label}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* arcs: travellers between two places (a ship, a walker, a band), or light that spreads (a comet) */}
        {ARCS.map((a, i) => {
          const dur = a.dur ?? 22;
          const t = interpolate(frame, [a.from, a.from + dur], [0, 1], { ...clamp, easing: a.burst || a.thin ? (x) => 1 - Math.pow(1 - x, 3) : Easing.bezier(0.45, 0, 0.55, 1) });
          const op = fadeWin(frame, a.from, a.to, 6, 12);
          if (t <= 0 || op <= 0) return null;
          const legs = legsOf([[a.a[0], a.a[1], "land"], [a.b[0], a.b[1], a.vehicle === "ship" ? "sea" : "land"]]);
          const comet = a.burst || a.thin || a.vehicle === "comet";
          const end = t >= 1 && visible(a.b) ? projection(a.b) : null;
          const land = interpolate(frame, [a.from + dur, a.from + dur + 14], [0, 1], clamp);
          const vOp = comet ? (t < 1 ? 1 : 0) : interpolate(frame, [a.from + dur + 4, a.from + dur + 16], [1, 0], clamp);
          const tail = visible(a.a) && a.thin ? projection(a.a) : null;
          return (
            <g key={`arc-${i}`} opacity={op}>
              {tail ? <circle cx={tail[0]} cy={tail[1]} r={2.2} fill={a.color} fillOpacity={0.85} /> : null}
              <Journey ctx={ctx} legs={legs} t={t} color={a.color} vehicle={comet ? "comet" : a.vehicle ?? "walk"} scale={a.thin ? 0.45 : a.scale ?? 1} vOp={vOp} crumbs={!comet && (a.scale ?? 1) >= 0.7} tailPx={a.thin ? 60 : a.burst ? 220 : 110} />
              {end && (a.burst || a.vehicle === "comet") ? (
                <>
                  <circle cx={end[0]} cy={end[1]} r={3 + 12 * (1 - land)} fill="none" stroke="#fff6dc" strokeWidth={2} opacity={1 - land * 0.6} />
                  <circle cx={end[0]} cy={end[1]} r={9} fill={a.color} opacity={0.45} filter="url(#softGlow)" />
                  <circle cx={end[0]} cy={end[1]} r={3.4} fill={a.color} stroke="#fff6dc" strokeWidth={1} />
                </>
              ) : end && a.thin ? (
                <circle cx={end[0]} cy={end[1]} r={2.6} fill="#fff6dc" opacity={1 - land} />
              ) : null}
            </g>
          );
        })}

        {/* routes: a journey is its traveller (ship at sea, walker on land) and a dotted trail; a
            boundary (the 395 seam, the 1054 crack, the Tordesillas meridian) is still a line */}
        {ROUTES.filter((r) => !r.line).map((r) => {
          if (frame < r.from || frame > r.to + 16) return null;
          const t = interpolate(frame, [r.from, r.from + r.dur], [0, 1], { ...clamp, easing: (x) => x });
          const op = interpolate(frame, [r.to, r.to + 16], [1, 0], clamp);
          const arrive = r.from + r.dur;
          const vOp = CHAINED.has(r.id) ? (t < 1 ? 1 : 0) : interpolate(frame, [arrive + 8, arrive + 24], [1, 0], clamp);
          return <Journey key={r.id} ctx={ctx} legs={legsOf(r.pts)} t={t} color={r.color} vehicle={r.vehicle ?? "auto"} op={op} vOp={vOp} scale={r.width && r.width > 1 ? 1.1 : 1} />;
        })}
        {/* routes: walked legs as stitched dashes that advance a step at a time, sailed legs as a smooth line */}
        {ROUTES.filter((r) => r.crack).map((r) => (
          <Crack key={r.id} pts={r.pts.map((p) => [p[0], p[1]] as LonLat)} from={r.from} to={r.to} frame={frame} proj={(p) => (visible(p) ? (projection(p) as [number, number] | null) : null)} restrikes={r.crack} />
        ))}
        {ROUTES.filter((r) => r.line && !r.crack).map((r) => {
          if (frame < r.from || frame > r.to + 16) return null;
          const t = interpolate(frame, [r.from, r.from + r.dur], [0, 1], { ...clamp, easing: (x) => x });
          const op = interpolate(frame, [r.to, r.to + 16], [1, 0], clamp);
          const current = frame < r.from + r.dur + 20;
          const legs = routeLegs(r, t);
          const lastLeg = legs[legs.length - 1];
          const drawing = t > 0 && t < 1 && lastLeg;
          const headAt = drawing ? (geoInterpolate(lastLeg.a, lastLeg.b)(lastLeg.u) as LonLat) : null;
          const headXY = headAt && visible(headAt) ? projection(headAt) : null;
          const head = headXY ? (
            <g key={`${r.id}-head`}>
              <circle cx={headXY[0]} cy={headXY[1] - 26} r={17} fill={`url(#mg-head)`} stroke="#ffffff" strokeWidth={2} />
              <Glyph icon={lastLeg.mode === "sea" ? "ship" : "walk"} cx={headXY[0]} cy={headXY[1] - 26} size={18} />
              <line x1={headXY[0]} y1={headXY[1] - 9} x2={headXY[0]} y2={headXY[1]} stroke="#ffffff" strokeWidth={1.5} />
            </g>
          ) : null;
          return [...legs.map((leg, k) => {
            const walk = leg.mode === "land";
            let u = leg.u;
            if (walk && u < 1) {
              const steps = Math.max(1, Math.round((leg.len * view.radius) / STEP_PX));
              u = Math.floor(u * steps) / steps;
              if (u <= 0) return null;
            }
            const d = path(arcLine(leg.a, leg.b, u)) ?? "";
            const approx = r.style === "approx";
            const dash = approx ? "2 12" : walk ? "7 8" : undefined;
            const w = r.width ?? 1;
            return (
              <g key={`${r.id}-${k}`} opacity={op}>
                <path d={d} fill="none" stroke={C.ink} strokeOpacity={0.55} strokeWidth={(current ? 9 : 7) * w} strokeLinecap="round" />
                {walk || approx ? null : <path d={d} fill="none" stroke={r.color} strokeOpacity={current ? 0.35 : 0.22} strokeWidth={(current ? 11 : 7) * w} strokeLinecap="round" />}
                <path d={d} fill="none" stroke={r.color} strokeOpacity={approx ? 0.85 : 1} strokeWidth={(approx ? 3.4 : current ? 4.2 : 3.4) * w} strokeLinecap="round" strokeDasharray={dash} />
              </g>
            );
          }), head];
        })}

        {/* church dots (Pliny's towns, villages and farms) */}
        {DOTS.map((d, i) => {
          if (frame < d.from || frame > d.to + 14 || !visible(d.at)) return null;
          const xy = projection(d.at);
          if (!xy) return null;
          const pop = interpolate(frame, [d.from, d.from + 8, d.from + 12], [0, 1.25, 1], clamp);
          const op = interpolate(frame, [d.to, d.to + 14], [1, 0], clamp);
          const r = (d.size ?? 4) * pop;
          return (
            <g key={`dot-${i}`} opacity={op}>
              <ellipse cx={xy[0]} cy={xy[1]} rx={r * 2.4} ry={r * 2.4 * squash} fill={GOLD} opacity={0.18} filter="url(#softGlow)" />
              <ellipse cx={xy[0]} cy={xy[1]} rx={r} ry={r * squash} fill={GOLD} stroke="#fff6dc" strokeWidth={1.2} />
            </g>
          );
        })}

        {/* pulses: rings spreading from a place */}
        {PULSES.map((p, i) => {
          if (!visible(p.at)) return null;
          const xy = projection(p.at);
          if (!xy) return null;
          return Array.from({ length: p.rings ?? 1 }, (_, k) => {
            const t = (frame - p.from - k * 12) / 50;
            if (t <= 0 || t >= 1) return null;
            const r = 12 + t * 220;
            return <ellipse key={`pulse-${i}-${k}`} cx={xy[0]} cy={xy[1]} rx={r} ry={r * squash} fill="none" stroke={p.color} strokeWidth={3 * (1 - t) + 0.5} opacity={(1 - t) * 0.9} />;
          });
        })}

        {/* fires (Rome, AD 64) */}
        {FIRES.map((f, i) => {
          if (frame < f.from || frame > f.to || !visible(f.at)) return null;
          const xy = projection(f.at);
          return xy ? <Fire key={`fire-${i}`} x={xy[0]} y={xy[1]} frame={frame} from={f.from} to={f.to} /> : null;
        })}

        {/* crowns: a king or an emperor named on the word */}
        {CROWNS.map((c, i) => {
          if (frame < c.f || frame > c.to + 2 || !visible(c.at)) return null;
          const xy = projection(c.at);
          return xy ? <CrownMark key={`crown-${i}`} c={c} i={i} frame={frame} xy={xy as [number, number]} /> : null;
        })}

        {/* markers: a glowing dot on the ground, a stem, and a pill with the icon medallion at its left */}
        <defs>
          {[...new Set(pins.map((l) => l.color ?? GOLD))].map((c) => (
            <radialGradient key={c} id={`mg-${c.slice(1)}`} cx="0.35" cy="0.3" r="0.85">
              <stop offset="0" stopColor={tint(c, 0.45)} />
              <stop offset="0.6" stopColor={c} />
              <stop offset="1" stopColor={shade(c, 0.6)} />
            </radialGradient>
          ))}
        </defs>
        {pins.map((l) => {
          const c = l.color ?? GOLD;
          const pop = popAt(frame, l.from);
          const mx = l.x + MEDAL / 2;
          const my = l.y + PIN_H / 2;
          const textX = l.icon ? l.x + MEDAL + (l.w - MEDAL) / 2 - 2 : l.x + l.w / 2;
          return (
            <g key={l.key} opacity={l.opacity} transform={`translate(${l.dotX} ${l.dotY}) scale(${pop}) translate(${-l.dotX} ${-l.dotY})`}>
              <ellipse cx={l.dotX} cy={l.dotY} rx={16} ry={16 * squash} fill={c} opacity={0.35} filter="url(#softGlow)" />
              <ellipse cx={l.dotX} cy={l.dotY} rx={7} ry={7 * squash} fill={c} stroke="#ffffff" strokeWidth={2.2} />
              <line x1={l.dotX} y1={l.dotY - 4} x2={l.dotX} y2={l.y + PIN_H} stroke={C.ink} strokeOpacity={0.35} strokeWidth={3.5} />
              <line x1={l.dotX} y1={l.dotY - 4} x2={l.dotX} y2={l.y + PIN_H} stroke={tint(c, 0.5)} strokeWidth={1.6} />
              <rect x={l.x} y={l.y + 4} width={l.w} height={PIN_H} rx={PIN_H / 2} fill="#000" opacity={0.35} filter="url(#softGlow)" />
              <rect x={l.x} y={l.y} width={l.w} height={PIN_H} rx={PIN_H / 2} fill={C.navy} fillOpacity={0.88} stroke={c} strokeOpacity={0.85} strokeWidth={1.6} />
              {l.icon ? (
                <>
                  <circle cx={mx} cy={my} r={MEDAL / 2 + 1} fill={`url(#mg-${c.slice(1)})`} stroke="#ffffff" strokeOpacity={0.9} strokeWidth={2} />
                  <Glyph icon={l.icon} cx={mx} cy={my} size={24} />
                </>
              ) : null}
              <text x={textX} y={l.y + PIN_H / 2 + 7.5} textAnchor="middle" fill="#ffffff" fontFamily={ui} fontWeight={800} fontSize={PIN_SIZE} letterSpacing={0.8}>
                {l.text}
              </text>
            </g>
          );
        })}

        {/* pills placed on the map (a measured distance) */}
        {MAP_PILLS.map((p, i) => {
          const op = fadeWin(frame, p.from, p.to, 14, 9);
          if (op <= 0 || !visible(p.at)) return null;
          const xy = projection(p.at);
          if (!xy) return null;
          const w = Math.max(p.text.length * 22, (p.sub?.length ?? 0) * 10.5) + 48;
          const rise = (1 - Math.min(1, op)) * 16;
          return (
            <g key={`mp-${i}`} opacity={op} transform={`translate(${xy[0] - w / 2} ${xy[1] - 40 + rise})`}>
              <rect width={w} height={p.sub ? 80 : 56} rx={14} fill={C.navy} fillOpacity={0.88} stroke={GOLD} strokeOpacity={0.7} strokeWidth={1.5} />
              <text x={w / 2} y={42} textAnchor="middle" fill={GOLD} fontFamily={ui} fontWeight={800} fontSize={36} letterSpacing={0.5}>
                {p.text}
              </text>
              {p.sub ? (
                <text x={w / 2} y={66} textAnchor="middle" fill="#ffffff" fillOpacity={0.8} fontFamily={ui} fontWeight={700} fontSize={15} letterSpacing={2.5}>
                  {p.sub}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export { FLAT };

// ---------- An ancient region lifted off the map ----------
// The signature pop-up (as the countries in twelve-apostles, with no flag): a soft shadow stays on
// the ground, the region rises ~14 px and grows 4%, a thin extruded edge in a darker shade of its own
// colour shows its thickness, the face keeps the region's translucent colour (the satellite map
// shows through), and a luminous rim in its colour runs round it. `warm`: a gold glow on the rim.
const REGION_RISE = 14;
const REGION_DEPTH = 8;
const REGION_SCALE = 0.04;
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.round(v * k).toString(16).padStart(2, "0");
  return `#${c(n >> 16)}${c((n >> 8) & 255)}${c(n & 255)}`;
};
const tint = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.round(v + (255 - v) * k).toString(16).padStart(2, "0");
  return `#${c(n >> 16)}${c((n >> 8) & 255)}${c(n & 255)}`;
};
const LiftedRegion: React.FC<{ id: string; d: string; cx: number; cy: number; color: string; lift: number; warm: boolean; show: number }> = ({
  id,
  d,
  cx,
  cy,
  color,
  lift,
  warm,
  show,
}) => {
  const o = Math.min(1, lift) * show;
  const top = `translate(${cx} ${cy - REGION_RISE * lift}) scale(${1 + REGION_SCALE * lift}) translate(${-cx} ${-cy})`;
  const steps = Array.from({ length: REGION_DEPTH }, (_, i) => REGION_DEPTH - i);
  const key = id.replace(/\W/g, "");
  return (
    <g>
      <defs>
        <filter id={`rl-shadow-${key}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={6 + 6 * o} />
        </filter>
        <filter id={`rl-glow-${key}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={warm ? 9 : 5} />
        </filter>
        {/* the edge shows only outside the face, so the face stays see-through */}
        <mask id={`rl-edge-${key}`} maskUnits="userSpaceOnUse" x={-1e4} y={-1e4} width={2e4} height={2e4}>
          <rect x={-1e4} y={-1e4} width={2e4} height={2e4} fill="white" />
          <path d={d} fill="black" />
        </mask>
        <linearGradient id={`rl-sheen-${key}`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.22} />
          <stop offset="55%" stopColor="#ffffff" stopOpacity={0} />
          <stop offset="100%" stopColor="#000000" stopOpacity={0.12} />
        </linearGradient>
      </defs>
      {/* the shadow on the ground */}
      <path d={d} fill="#000000" opacity={0.45 * o} filter={`url(#rl-shadow-${key})`} transform={`translate(${4 * lift} ${12 * lift})`} />
      <g transform={top} opacity={o}>
        <g mask={`url(#rl-edge-${key})`}>
          {steps.map((k) => (
            <path key={k} d={d} transform={`translate(0 ${k * lift})`} fill={shade(color, k === 1 ? 0.62 : 0.34)} fillOpacity={0.92} />
          ))}
        </g>
        {/* a bright, luminous face: the colour itself, lit from above */}
        <path d={d} fill={color} fillOpacity={0.62} />
        <path d={d} fill={tint(color, 0.45)} fillOpacity={0.18} style={{ mixBlendMode: "screen" }} />
        <path d={d} fill={`url(#rl-sheen-${key})`} />
        {warm ? <path d={d} fill="none" stroke="#ffc93c" strokeWidth={12} strokeOpacity={0.55} strokeLinejoin="round" filter={`url(#rl-glow-${key})`} /> : null}
        <path d={d} fill="none" stroke={color} strokeWidth={14} strokeOpacity={0.55} strokeLinejoin="round" filter={`url(#rl-glow-${key})`} />
        <path d={d} fill="none" stroke={tint(color, 0.35)} strokeWidth={7} strokeOpacity={0.8} strokeLinejoin="round" filter={`url(#rl-glow-${key})`} />
        <path d={d} fill="none" stroke={tint(color, 0.7)} strokeWidth={2.2} strokeOpacity={0.95} strokeLinejoin="round" />
      </g>
    </g>
  );
};
