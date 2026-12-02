import { geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-50m.json";
import { C, LonLat, REGION, View } from "../data";
import { display } from "../fonts";
import { ARCS, DOTS, GLOWS, LIFTS, MAP_PILLS, OVERLAYS, PINS, PULSES, ROUTES, Route } from "../scenes";
import { GOLD, HEIGHT, WIDE, WIDTH, viewAt } from "../timeline";
import { FLAT, homography, stemFor, tiltAt, tiltProjection } from "../tilt";
import shores from "../shores.json";
import { SatelliteGlobe } from "./SatelliteGlobe";

// The film's map: the NASA Blue Marble satellite globe (SatelliteGlobe), tilted into 3D on a few
// beats (tilt.ts), and the story drawn on it as data from src/scenes.ts. Draw order: the S1 glow,
// territories, the shore glow, lifted regions, arcs, routes, church dots, pulses, pins, map pills.

const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const COUNTRIES = (feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>).features as Feature<
  Geometry,
  { name: string }
>[];
const GRATICULE = geoGraticule10();

// 16:9: the globe sits right of centre, clear of the card column on the left
export const GLOBE_CX = WIDE ? 1180 : WIDTH / 2;
export const GLOBE_CY = WIDE ? 600 : 1210;
const SAFE_X = 36;
const SAFE_LEFT = WIDE ? 640 : 36; // pins stay clear of the card column
const STEP_PX = 15; // one walked dash + gap, on screen
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const projectionForView = (view: View) =>
  geoOrthographic().translate([GLOBE_CX, GLOBE_CY]).scale(view.radius).rotate([-view.lon, -view.lat]).clipAngle(90).precision(0.5);

const arcLine = (a: LonLat, b: LonLat, t: number) => {
  const f = geoInterpolate(a, b);
  const n = Math.max(2, Math.round(48 * t));
  return { type: "LineString" as const, coordinates: Array.from({ length: n + 1 }, (_, i) => f((i / n) * t)) };
};

const arcPoint = (a: LonLat, b: LonLat, t: number) => geoInterpolate(a, b)(t) as LonLat;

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

// ---------- Stem pins (as before-he-was-two): each label rides a stem above its dot ----------
type Label = { key: string; x: number; y: number; dotX: number; dotY: number; w: number; text: string; opacity: number };
const PIN_H = 38;
const PIN_SIZE = 25;
const pinWidth = (text: string) => text.length * PIN_SIZE * 0.53 + text.length + 26;
const overlaps = (a: { x: number; y: number; w: number }, b: { x: number; y: number; w: number }, gap = 6) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + PIN_H + gap && b.y < a.y + PIN_H + gap;
const layoutPins = (labels: Omit<Label, "x" | "y">[], stem: number, frame: number): Label[] => {
  const placed: Label[] = [];
  for (const l of [...labels].sort((a, b) => b.dotY - a.dotY)) {
    const w = pinWidth(l.text);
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

const fadeWin = (frame: number, from: number, to: number, inF = 12, outF = 12) =>
  interpolate(frame, [from, from + inF, to - outF, to], [0, 1, 1, 0], clamp);

export const MapLayer: React.FC = () => {
  const frame = useCurrentFrame();
  const view = viewAt(frame);
  const tilt = tiltAt(frame);
  const H = homography(tilt, GLOBE_CX, GLOBE_CY);
  const projection = tiltProjection(projectionForView(view), H);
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
    candidates.push({ key: `pin-${i}`, dotX: xy[0], dotY: xy[1], w: 0, text: p.name, opacity: fadeWin(frame, p.from, p.to, 8, 9) });
  });
  const pins = layoutPins(candidates, stem, frame);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="halo">
            <stop offset="80%" stopColor="#6f8dff" stopOpacity={0.32} />
            <stop offset="100%" stopColor="#6f8dff" stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle cx={GLOBE_CX} cy={GLOBE_CY} r={view.radius * 1.12} fill="url(#halo)" />
      </svg>

      <SatelliteGlobe view={view} cx={GLOBE_CX} cy={GLOBE_CY} width={WIDTH} height={HEIGHT} tilt={tilt} />

      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="shoreGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={5} />
          </filter>
          <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={6} />
          </filter>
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
              <path d={d} fill={o.color} fillOpacity={o.fill ?? 0.18} stroke={o.stroke ?? "#ff9a85"} strokeOpacity={0.8} strokeWidth={1.8} strokeDasharray="8 6" strokeLinejoin="round" />
              {(o.labels ?? []).map((l, k) => {
                const lo = fadeWin(frame, l.from, l.to, 10, 9);
                const lxy = lo > 0 && visible(l.at) ? projection(l.at) : null;
                return lxy ? (
                  <text key={k} x={lxy[0]} y={lxy[1]} textAnchor="middle" fill="#ffffff" fillOpacity={0.85 * lo} stroke={C.ink} strokeOpacity={0.6 * lo} strokeWidth={5} paintOrder="stroke" fontFamily={display} fontWeight={500} fontSize={22} letterSpacing={4}>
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
                <text x={lxy[0]} y={lxy[1] - REGION_RISE * lift} textAnchor="middle" fill="#ffffff" fillOpacity={0.9 * Math.min(1, lift * 1.5)} stroke={C.ink} strokeOpacity={0.6} strokeWidth={5} paintOrder="stroke" fontFamily={display} fontWeight={500} fontSize={28} letterSpacing={6}>
                  {l.label}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* thin arcs (the peoples of Acts 2 in Jerusalem) */}
        {ARCS.map((a, i) => {
          const t = interpolate(frame, [a.from, a.from + (a.dur ?? 22)], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
          const op = fadeWin(frame, a.from, a.to, 6, 12);
          if (t <= 0 || op <= 0) return null;
          const d = path(arcLine(a.a, a.b, t)) ?? "";
          if (a.thin) {
            // a crowd of lines (Nicaea): a hairline with a bright head, and a dot where it set out
            const head = t < 1 && visible(arcPoint(a.a, a.b, t)) ? projection(arcPoint(a.a, a.b, t)) : null;
            const tail = visible(a.a) ? projection(a.a) : null;
            return (
              <g key={`arc-${i}`} opacity={op}>
                <path d={d} fill="none" stroke={a.color} strokeOpacity={0.5} strokeWidth={1.1} strokeLinecap="round" />
                {tail ? <circle cx={tail[0]} cy={tail[1]} r={2.2} fill={a.color} fillOpacity={0.85} /> : null}
                {head ? <circle cx={head[0]} cy={head[1]} r={2.6} fill="#fff6dc" /> : null}
              </g>
            );
          }
          return (
            <g key={`arc-${i}`} opacity={op}>
              <path d={d} fill="none" stroke={C.ink} strokeOpacity={0.45} strokeWidth={6} strokeLinecap="round" />
              <path d={d} fill="none" stroke={a.color} strokeOpacity={0.9} strokeWidth={2.4} strokeDasharray="2 7" strokeLinecap="round" />
            </g>
          );
        })}

        {/* routes: walked legs as stitched dashes that advance a step at a time, sailed legs as a smooth line */}
        {ROUTES.map((r) => {
          if (frame < r.from || frame > r.to + 16) return null;
          const t = interpolate(frame, [r.from, r.from + r.dur], [0, 1], { ...clamp, easing: (x) => x });
          const op = interpolate(frame, [r.to, r.to + 16], [1, 0], clamp);
          const current = frame < r.from + r.dur + 20;
          return routeLegs(r, t).map((leg, k) => {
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
          });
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

        {/* pins: a gold dot on the ground and a stem up to a compact pill */}
        {pins.map((l) => (
          <g key={l.key} opacity={l.opacity}>
            <ellipse cx={l.dotX} cy={l.dotY} rx={7} ry={7 * squash} fill={GOLD} stroke="#fff6dc" strokeWidth={2.2} />
            <line x1={l.dotX} y1={l.dotY - 4} x2={l.dotX} y2={l.y + PIN_H} stroke={C.ink} strokeOpacity={0.35} strokeWidth={3.5} />
            <line x1={l.dotX} y1={l.dotY - 4} x2={l.dotX} y2={l.y + PIN_H} stroke="#ffe7ad" strokeWidth={1.5} />
            <rect x={l.x} y={l.y} width={l.w} height={PIN_H} rx={PIN_H / 2} fill={C.navy} fillOpacity={0.78} stroke={GOLD} strokeOpacity={0.55} strokeWidth={1.2} />
            <text x={l.x + l.w / 2} y={l.y + PIN_H / 2 + 8.8} textAnchor="middle" fill="#ffffff" fontFamily={display} fontWeight={600} fontSize={PIN_SIZE} letterSpacing={1}>
              {l.text}
            </text>
          </g>
        ))}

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
              <text x={w / 2} y={42} textAnchor="middle" fill={GOLD} fontFamily={display} fontWeight={600} fontSize={38} letterSpacing={1}>
                {p.text}
              </text>
              {p.sub ? (
                <text x={w / 2} y={66} textAnchor="middle" fill="#ffffff" fillOpacity={0.75} fontFamily={display} fontWeight={500} fontSize={17} letterSpacing={3}>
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
        <path d={d} fill={color} fillOpacity={0.34} />
        <path d={d} fill={`url(#rl-sheen-${key})`} />
        {warm ? <path d={d} fill="none" stroke="#ffc93c" strokeWidth={12} strokeOpacity={0.55} strokeLinejoin="round" filter={`url(#rl-glow-${key})`} /> : null}
        <path d={d} fill="none" stroke={tint(color, 0.35)} strokeWidth={7} strokeOpacity={0.7} strokeLinejoin="round" filter={`url(#rl-glow-${key})`} />
        <path d={d} fill="none" stroke={tint(color, 0.7)} strokeWidth={2.2} strokeOpacity={0.95} strokeLinejoin="round" />
      </g>
    </g>
  );
};
