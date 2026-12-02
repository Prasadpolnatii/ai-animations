import { geoArea, geoCentroid, geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry, Polygon } from "geojson";
import React, { useEffect, useState } from "react";
import { continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { feature, neighbors } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-50m.json";
import type { LonLat, View } from "../data";
import flagCodes from "../flagCodes.json";
import { display } from "../fonts";
import { MAGI_COLOR, P, REGIONS } from "../data";
import { paulAt, paulMode, paulVisible } from "../story";
import {
  GOLD,
  HEIGHT,
  OUTRO_START,
  SCHEDULE,
  WIDE,
  WIDTH,
  countryState,
  journeyColor,
  liftAt,
  markFrame,
  placeFrame,
  segmentProgress,
  viewAt,
  regionLiftAt,
} from "../timeline";
import { SatelliteGlobe } from "./SatelliteGlobe";
import { FLAT, homography, stemFor, tiltAt, tiltProjection } from "../tilt";
import shores from "../shores.json";
import { Ruler, RULERS } from "./Rulers";

const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const COUNTRIES = (feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>)
  .features as Feature<Geometry, { name: string }>[];
const GRATICULE = geoGraticule10();

// A political-map colouring (banners, covers): every country its own muted colour, and no two
// neighbours alike (greedy colouring over the atlas's shared borders).
const POLITICAL = ["#c9785b", "#d8b36a", "#7fa37a", "#6f93b8", "#a07cb0", "#c98f9f", "#8fb3a8"];
const POLITICAL_COLOR: string[] = (() => {
  const nb = neighbors(topo.objects.countries.geometries as never) as number[][];
  const out: number[] = [];
  nb.forEach((ns, i) => {
    const used = new Set(ns.filter((j) => j < i).map((j) => out[j]));
    let c = i % POLITICAL.length;
    for (let k = 0; k < POLITICAL.length && used.has(c); k++) c = (c + 1) % POLITICAL.length;
    out[i] = c;
  });
  return out.map((c) => POLITICAL[c]);
})();

// Flags (flag-icons, MIT) for every country the story lights up, keyed by Natural Earth name.
const FLAGS = flagCodes as Record<string, string>;
const flagUrl = (code: string) => staticFile(`flags/${code}.svg`);
const FLAGGED = COUNTRIES.filter((c) => FLAGS[c.properties.name]);
const patternId = (name: string) => `flag-${FLAGS[name]}-${name.replace(/[^a-z]/gi, "")}`;
const FLAG_OPACITY = 0.26; // light: the coloured routes must read on top of the flags

// ---------- Fitting each flag to its country ----------
// Landmasses that keep their satellite terrain instead of the flag (the border is still drawn):
// Svalbard, Norway's Arctic archipelago, would otherwise show a cropped sliver of flag.
const NO_FLAG: Record<string, (centroid: [number, number]) => boolean> = {
  Norway: ([, lat]) => lat > 74,
};

// Every landmass of a country that carries its flag, largest first.
type Part = { feature: Feature<Polygon>; area: number };
const PARTS = new Map<string, Part[]>(
  FLAGGED.map((c) => {
    const g = c.geometry;
    const polys: Polygon[] =
      g.type === "MultiPolygon" ? g.coordinates.map((coordinates) => ({ type: "Polygon", coordinates })) : [g as Polygon];
    const parts = polys
      .filter((geometry) => !NO_FLAG[c.properties.name]?.(geoCentroid(geometry) as [number, number]))
      .map((geometry) => ({ feature: { type: "Feature" as const, properties: {}, geometry }, area: geoArea(geometry) }))
      .sort((a, b) => b.area - a.area);
    return [c.properties.name, parts];
  }),
);

type Box = { x0: number; y0: number; x1: number; y1: number };
type FlagGroup = { id: string; d: string; fit: { x: number; y: number; w: number; h: number } };
const FLAG_ASPECT = 4 / 3; // flag-icons 4x3 artwork
const MAX_STRETCH = 1.8; // a flag may stretch this much to fit a country's shape; beyond that it is cropped

const toBox = ([[x0, y0], [x1, y1]]: [[number, number], [number, number]]): Box | null =>
  Number.isFinite(x0) && x1 - x0 > 0.5 && y1 - y0 > 0.5 ? { x0, y0, x1, y1 } : null;

// The flag's box: covers the shape, stretched by at most MAX_STRETCH, so the whole design shows.
const fitFlag = (b: Box) => {
  const w = b.x1 - b.x0;
  const h = b.y1 - b.y0;
  const aspect = Math.min(Math.max(w / h, FLAG_ASPECT / MAX_STRETCH), FLAG_ASPECT * MAX_STRETCH);
  const fw = w / h > aspect ? w : h * aspect;
  const fh = w / h > aspect ? w / aspect : h;
  return { x: b.x0 + (w - fw) / 2, y: b.y0 + (h - fh) / 2, w: fw, h: fh };
};

// Split a country into flag groups for this frame. Small landmasses next to the mainland
// (Sicily, Corsica, Crete, Kaliningrad) share the mainland's flag; separate or large ones
// (Alaska, Mindanao, Hawaii, French Guiana) get a complete flag of their own, so no island
// ever shows a stray stripe from a neighbouring tile.
const flagGroups = (name: string, path: ReturnType<typeof geoPath>): FlagGroup[] => {
  const parts = PARTS.get(name)!;
  const visible = parts
    .map((p, i) => ({ i, p, box: toBox(path.bounds(p.feature)) }))
    .filter((v): v is { i: number; p: Part; box: Box } => v.box !== null);
  if (visible.length === 0) return [];
  const main = visible[0];
  const reach = 0.25 * Math.max(main.box.x1 - main.box.x0, main.box.y1 - main.box.y0) + 12;
  const cluster = [main];
  const own: typeof visible = [];
  const union = { ...main.box };
  for (const v of visible.slice(1)) {
    const near =
      v.box.x1 >= main.box.x0 - reach &&
      v.box.x0 <= main.box.x1 + reach &&
      v.box.y1 >= main.box.y0 - reach &&
      v.box.y0 <= main.box.y1 + reach;
    const big = v.p.area >= 0.15 * main.p.area;
    const seen = Math.max(v.box.x1 - v.box.x0, v.box.y1 - v.box.y0) >= 6;
    if (near && !big) {
      cluster.push(v);
      union.x0 = Math.min(union.x0, v.box.x0);
      union.y0 = Math.min(union.y0, v.box.y0);
      union.x1 = Math.max(union.x1, v.box.x1);
      union.y1 = Math.max(union.y1, v.box.y1);
    } else if (seen) {
      own.push(v);
    } else {
      cluster.push(v); // too small to read a flag on: shares the mainland's
    }
  }
  const multi = { type: "MultiPolygon" as const, coordinates: cluster.map((v) => v.p.feature.geometry.coordinates) };
  const base = patternId(name);
  return [
    { id: `${base}-main`, d: path(multi) ?? "", fit: fitFlag(union) },
    ...own.map((v) => ({ id: `${base}-p${v.i}`, d: path(v.p.feature) ?? "", fit: fitFlag(v.box) })),
  ];
};

// 9:16: the globe sits low, under the header and cards. 16:9: right of centre, clear of the card
// column on the left.
export const GLOBE_CX = WIDE ? 1180 : WIDTH / 2;
export const GLOBE_CY = WIDE ? 610 : 1210;
const VIEW_TOP = WIDE ? 420 : 660;
const SAFE_X = 36; // labels stay this far from the frame edges
const STEP_PX = 15; // one walked dash + gap, on screen

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const arcLine = (a: LonLat, b: LonLat, t: number) => {
  const f = geoInterpolate(a, b);
  const n = Math.max(2, Math.round(48 * t));
  const coords = Array.from({ length: n + 1 }, (_, i) => f((i / n) * t));
  return { type: "LineString" as const, coordinates: coords };
};


// Decode every flag before the first frame, so none pops in late.
const useFlagsLoaded = () => {
  const [handle] = useState(() => delayRender("Loading flags"));
  useEffect(() => {
    const codes = [...new Set(Object.values(FLAGS))];
    Promise.all(
      codes.map(
        (code) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => img.decode().then(() => resolve(), () => resolve());
            img.onerror = () => resolve();
            img.src = flagUrl(code);
          }),
      ),
    ).then(() => continueRender(handle));
  }, [handle]);
};

export const projectionFor = (frame: number) => projectionForView(viewAt(frame));
export const projectionForView = (view: View) => {
  return geoOrthographic()
    .translate([GLOBE_CX, GLOBE_CY])
    .scale(view.radius)
    .rotate([-view.lon, -view.lat])
    .clipAngle(90)
    .precision(0.5);
};

// ---------- Arrival: the country lifts off the globe ----------
const COUNTRY_BY_NAME = new Map(COUNTRIES.map((c) => [c.properties.name, c]));
const LIFT_SCALE = 0.05; // 1.05x at full lift
const LIFT_RISE = 12; // px up off the globe
const LIFT_TILT = 12; // degrees of perspective tilt
const LIFT_DEPTH = 7; // px of extruded edge under the lifted country

const liftBeatAt = (frame: number) => SCHEDULE.find((b) => b.pop && frame >= b.arrive && frame < b.next);

type Label = {
  key: string;
  x: number;
  y: number;
  dotX: number;
  dotY: number;
  w: number;
  text: string;
  opacity: number;
  side?: "left" | "right";
};

const overlaps = (a: { x: number; y: number; w: number }, b: { x: number; y: number; w: number }, gap = 6) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + PIN_H + gap && b.y < a.y + PIN_H + gap;

// Stem pins: each label rides a vertical stem above its dot. The nearest (lowest) dots get the
// shortest stems; a pill that would overlap one already placed climbs a step higher. Pills stay
// inside the frame (the stem stays on its dot).
const PIN_H = 40;
const PIN_SIZE = 27;
const pinWidth = (text: string) => text.length * PIN_SIZE * 0.53 + text.length + 26;
const layoutPins = (labels: Omit<Label, "x" | "y">[], stem: number, frame: number): Label[] => {
  const placed: Label[] = [];
  for (const l of [...labels].sort((a, b) => b.dotY - a.dotY)) {
    const w = pinWidth(l.text);
    const x = Math.min(Math.max(l.dotX - w / 2, SAFE_X), WIDTH - SAFE_X - w);
    let y = l.dotY - stem - PIN_H;
    for (let k = 0; k < 5; k++) {
      const cand = { x, y: l.dotY - stem - k * (PIN_H + 10) - PIN_H, w };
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

// `frame` (map-scene frame) lets the opening dive render this same globe before the map scene
// starts (negative frames), so the hand-over is seamless.
// `camera` (map frame) holds the camera on another frame's framing (thumbnails: routes drawn,
// whole Earth in view); `showLabels` hides the place pills.
// `political`: fill every country with its political-map colour at this opacity (0 = off)
export const Globe: React.FC<{
  frame?: number;
  camera?: number;
  view?: View;
  showLabels?: boolean;
  veil?: boolean;
  flags?: boolean;
  political?: number;
  borders?: boolean; // the faint modern country outlines (off on the covers)
  overlays?: boolean; // routes, dots, pills, region names (off on the covers: they draw their own route)
}> = ({
  frame: at,
  camera,
  view: fixedView,
  showLabels = true,
  veil = true,
  flags = true,
  political = 0,
  borders = true,
  overlays = true,
}) => {
  useFlagsLoaded();
  const current = useCurrentFrame();
  const frame = at ?? current;
  // a fixed view (covers), another frame's camera, or this frame's
  const view = fixedView ?? viewAt(camera ?? frame);
  // the 3D camera: a tilt on a few beats (none on covers)
  const tilt = fixedView ? FLAT : tiltAt(camera ?? frame);
  const H = homography(tilt, GLOBE_CX, GLOBE_CY);
  const projection = tiltProjection(projectionForView(view), H);
  const path = geoPath(projection);
  const center: LonLat = [view.lon, view.lat];
  const visible = (p: LonLat) => geoDistance(p, center) < Math.PI / 2 - 0.02;
  const currentIndex = SCHEDULE.findIndex((s) => s.next > frame);

  // Flag groups for every country currently showing its flag
  const groups = new Map<string, FlagGroup[]>();
  for (const c of FLAGGED) {
    const { lit, faded } = flags ? countryState(c.properties.name, frame) : { lit: 0, faded: 0 };
    if (lit > 0 || faded > 0) groups.set(c.properties.name, flagGroups(c.properties.name, path));
  }

  // Dots + label candidates
  const dots: { key: string; x: number; y: number; pop: number; ring: number; opacity: number }[] = [];
  const labelCandidates: Omit<Label, "x" | "y">[] = [];
  SCHEDULE.forEach((b, j) =>
    (b.places ?? []).forEach((p, k) => {
      const start = b.arcs.length ? placeFrame(b, p.at) : b.birth + 2 + k * 6;
      if (frame < start || !visible(p.at)) return;
      const xy = projection(p.at);
      if (!xy) return;
      const key = `${j}-${k}`;
      const pop = interpolate(frame, [start, start + 10], [0, 1], clamp);
      const ring = interpolate(frame, [start + 4, start + 34], [0, 1], clamp);
      // a beat's dots stay while it is on screen (the route keeps every town it passed)
      if (frame > b.next + 10) return;
      dots.push({ key, x: xy[0], y: xy[1], pop, ring, opacity: j === currentIndex ? 1 : interpolate(frame, [b.next - 4, b.next + 10], [1, 0], clamp) });
      // Labels leave as the camera starts its next flight, so they never slide off-frame.
      const leave = b.next - 20;
      // a place reached too late in its beat to be read gets its dot, not a label
      const opacity = leave < start + 24 ? 0 : interpolate(frame, [start + 4, start + 12, leave - 8, leave], [0, 1, 1, 0], clamp);
      if (opacity > 0.01) {
        const text = p.name.toUpperCase();
        labelCandidates.push({ key, dotX: xy[0], dotY: xy[1], w: 0, text, opacity, side: p.side });
      }
    }),
  );
  const stem = stemFor(tilt);
  const pins = layoutPins(labelCandidates, stem, frame);

  const first = SCHEDULE[0];
  const ghost = interpolate(frame, [first.birth + 70, first.birth + 100, first.next - 16, first.next + 6], [0, 1, 1, 0], clamp);
  const finale = interpolate(frame, [OUTRO_START, OUTRO_START + 30], [0, 1], clamp);
  const regionShow = interpolate(frame, [first.birth + 60, first.birth + 100], [0, 1], clamp);
  // the head of the route: where Paul is, how he is travelling, which way he is heading
  const pAt = paulAt(frame);
  const hXY = projection(pAt) as [number, number] | null;
  const prev = projection(paulAt(frame - 3)) as [number, number] | null;
  const moving = hXY && prev ? Math.hypot(hXY[0] - prev[0], hXY[1] - prev[1]) : 0;
  const mode = paulMode();
  const head = {
    show: paulVisible(frame) * (1 - finale) * (visible(pAt) ? 1 : 0),
    xy: hXY,
    dir: hXY && prev && moving > 0.4 ? ([(hXY[0] - prev[0]) / moving, (hXY[1] - prev[1]) / moving] as [number, number]) : null,
    sea: mode === "sea" ? interpolate(moving, [0.4, 2], [0, 1], clamp) : 0,
    walking: mode === "land" && moving > 0.3,
  };

  // The arrival country, lifted off the globe
  const liftBeat = liftBeatAt(frame);
  const lift = liftBeat ? liftAt(liftBeat, frame) : 0;
  const liftCountry = liftBeat ? COUNTRY_BY_NAME.get(liftBeat.pop!) : undefined;
  const liftD = liftCountry && lift > 0.002 ? path(liftCountry) : null;

  return (
    <>
    <div
      style={{
        position: "absolute",
        inset: 0,
        // a light veil under the header (the globe shows through), nothing at the bottom: the map
        // runs to the bottom edge
        maskImage: veil
          ? `linear-gradient(to bottom, rgba(0,0,0,0.3) 0px, rgba(0,0,0,0.55) ${VIEW_TOP - 360}px, black ${VIEW_TOP - 60}px, black 100%)`
          : undefined,
      }}
    >
      {/* Atmosphere glow behind the globe */}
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
          <filter id="desaturate">
            <feColorMatrix type="saturate" values="0.1" />
          </filter>
          {[...groups.entries()].flatMap(([name, gs]) =>
            gs.map((g) => (
              <pattern key={g.id} id={g.id} patternUnits="userSpaceOnUse" x={g.fit.x} y={g.fit.y} width={g.fit.w} height={g.fit.h}>
                <image href={flagUrl(FLAGS[name])} width={g.fit.w} height={g.fit.h} preserveAspectRatio="none" />
              </pattern>
            )),
          )}
        </defs>

        <path d={path(GRATICULE) ?? ""} fill="none" stroke="#ffffff" strokeOpacity={0.05} strokeWidth={1} />

        {/* ancient regions (approximate, clipped to the coast), always faintly there; brighter while a beat names them */}
        {REGIONS.map((r) => {
          const d = path(r.geo as never);
          if (!d) return null;
          const on = SCHEDULE.some((b) => b.regions?.includes(r.name) && frame >= b.birth - 6 && frame < b.next);
          // its footprint stays on the ground, fainter, while the region is lifted (LiftedRegion)
          const under = 1 - 0.55 * Math.min(1, regionLiftAt(r.name, frame).lift);
          return (
            <path
              key={`region-${r.name}`}
              d={d}
              fill={r.color}
              fillOpacity={(on ? 0.3 : 0.14) * regionShow * under}
              stroke={r.color}
              strokeOpacity={(on ? 0.75 : 0.3) * regionShow * under}
              strokeWidth={on ? 2.4 : 1.2}
              strokeDasharray="6 6"
              strokeLinejoin="round"
            />
          );
        })}

        {/* The shore: a faint cyan-silver glow along the Mediterranean, the Sea of Galilee, the
            Jordan and the Dead Sea (traced from this same satellite picture: scripts/build-water.py) */}
        <g opacity={regionShow * (0.75 + 0.25 * tilt.amount)}>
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

        {/* the regions that are lifted off the map right now (over the shore glow, under the routes) */}
        {REGIONS.map((r) => {
          const { lift, warm } = regionLiftAt(r.name, frame);
          if (lift < 0.003 || regionShow <= 0) return null;
          const d = path(r.geo as never);
          if (!d) return null;
          const [cx, cy] = path.centroid(r.geo as never);
          return <LiftedRegion key={`lift-${r.name}`} id={r.name} d={d} cx={cx} cy={cy} color={r.color} lift={lift} warm={warm} show={regionShow} />;
        })}

        {political > 0
          ? COUNTRIES.map((c, i) => {
              const d = path(c);
              return d ? <path key={`pol-${i}`} d={d} fill={POLITICAL_COLOR[i]} opacity={political} /> : null;
            })
          : null}

        {COUNTRIES.map((c) => {
          if (!borders) return null;
          const d = path(c);
          if (!d) return null;
          const name = c.properties.name;
          const { lit, faded, flash } = flags ? countryState(name, frame) : { lit: 0, faded: 0, flash: 0 };
          const gs = groups.get(name) ?? [];
          return (
            <g key={name + (c.id ?? "")}>
              {lit > 0 && faded < 1
                ? gs.map((g) => <path key={g.id} d={g.d} fill={`url(#${g.id})`} opacity={FLAG_OPACITY * lit * (1 - faded)} />)
                : null}
              {faded > 0 ? (
                <>
                  {/* Dark, desaturated flag: once Christian, later Muslim-majority */}
                  {gs.map((g) => (
                    <path key={g.id} d={g.d} fill={`url(#${g.id})`} filter="url(#desaturate)" opacity={0.8 * faded} />
                  ))}
                  <path d={d} fill="#0b0d17" opacity={0.55 * faded} />
                </>
              ) : null}
              <path
                d={d}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={flash > 0 ? Math.max(0.3, flash) : lit > 0 ? 0.45 : political > 0 ? 0.55 : 0.18}
                strokeWidth={flash > 0 ? 3 : lit > 0 ? 1.2 : political > 0 ? 1.6 : 0.7}
                strokeLinejoin="round"
              />
            </g>
          );
        })}

      </svg>

      {liftD && liftCountry ? <LiftedCountry name={liftCountry.properties.name} d={liftD} path={path} lift={lift} /> : null}

      {/* Routes, dots and city pills always sit above the lifted country (z 2 over z 1). */}
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0, zIndex: 2, display: overlays ? undefined : "none" }}>
        {/* The overview: every leg of every journey, ghosted, while "over 14,000 km" is said */}
        {ghost > 0.01 ? (
          <g opacity={ghost}>
            {SCHEDULE.flatMap((b) =>
              b.arcs.map((arc, k) => {
                const d = path(arcLine(arc.a, arc.b, 1)) ?? "";
                return (
                  <g key={`ghost-${b.index}-${k}`}>
                    <path d={d} fill="none" stroke="#0b0d17" strokeOpacity={0.45} strokeWidth={6} strokeLinecap="round" />
                    <path d={d} fill="none" stroke={journeyColor(arc.j)} strokeOpacity={0.85} strokeWidth={2.6} strokeDasharray="2 9" strokeLinecap="round" />
                  </g>
                );
              }),
            )}
          </g>
        ) : null}

        {/* A route not travelled (the hunter's plan): dashed, during its own beat */}
        {SCHEDULE.filter((b) => b.intended).map((b) => {
          const [from, to] = b.intended!;
          const t = interpolate(frame, [b.birth - 8, b.birth + 22], [0, 1], clamp);
          const opacity = interpolate(frame, [b.next - 10, b.next + 4], [1, 0], clamp);
          if (t <= 0 || opacity <= 0) return null;
          const d = path(arcLine(P[from] as LonLat, P[to] as LonLat, t)) ?? "";
          return (
            <g key={`intended-${b.index}`} opacity={opacity} strokeDasharray="1 17">
              <path d={d} fill="none" stroke="#0b0d17" strokeOpacity={0.55} strokeWidth={11} strokeLinecap="round" />
              <path d={d} fill="none" stroke="#ff6b5a" strokeOpacity={0.5} strokeWidth={13} strokeLinecap="round" />
              <path d={d} fill="none" stroke="#ffd7cf" strokeWidth={7} strokeLinecap="round" />
            </g>
          );
        })}

        {/* Region names, on the beats that mention them */}
        {REGIONS.map((r) => {
          const b = SCHEDULE.find((s) => s.regions?.includes(r.name) && frame >= s.birth - 6 && frame < s.next);
          if (!b || !visible(r.label)) return null;
          const xy = projection(r.label);
          if (!xy) return null;
          const o = interpolate(frame, [b.birth, b.birth + 12, b.next - 14, b.next - 4], [0, 1, 1, 0], clamp) * regionShow;
          const rise = REGION_RISE * regionLiftAt(r.name, frame).lift;
          return (
            <text
              key={`rl-${r.name}`}
              x={xy[0]}
              y={xy[1] - rise}
              textAnchor="middle"
              fill="#ffffff"
              fillOpacity={0.85 * o}
              stroke="#0b0d17"
              strokeOpacity={0.6 * o}
              strokeWidth={5}
              paintOrder="stroke"
              fontFamily={display}
              fontWeight={500}
              fontSize={30}
              letterSpacing={6}
            >
              {r.name.toUpperCase()}
            </text>
          );
        })}

        {/* Possible routes (the Magi's: "from the east"), dashed, each as its name is said */}
        {SCHEDULE.filter((b) => b.options).flatMap((b) =>
          b.options!.map((o) => {
            const start = markFrame(b.line, o.mark) - 4;
            const t = interpolate(frame, [start, start + 34], [0, 1], clamp);
            const op = interpolate(frame, [b.next - 12, b.next + 4], [1, 0], clamp);
            if (t <= 0 || op <= 0) return null;
            const pts = o.stops.map((s) => P[s] as LonLat);
            const lens = pts.slice(1).map((p, k) => geoDistance(pts[k], p));
            const total = lens.reduce((a, c) => a + c, 0);
            let left = t * total;
            const segs = pts.slice(1).map((p, k) => {
              const u = Math.max(0, Math.min(1, left / lens[k]));
              left -= lens[k];
              return u > 0 ? path(arcLine(pts[k], p, u)) ?? "" : "";
            });
            const from = projection(pts[0]);
            return (
              <g key={`opt-${o.name}`} opacity={op}>
                {segs.map((d, k) => (
                  <g key={k}>
                    <path d={d} fill="none" stroke="#0b0d17" strokeOpacity={0.5} strokeWidth={8} strokeLinecap="round" />
                    <path d={d} fill="none" stroke={MAGI_COLOR} strokeWidth={4} strokeDasharray="3 12" strokeLinecap="round" />
                  </g>
                ))}
                {from ? (
                  <g opacity={Math.min(1, t * 3)}>
                    <circle cx={from[0]} cy={from[1]} r={9} fill={MAGI_COLOR} stroke="#ffffff" strokeWidth={3} />
                    <text
                      x={from[0] + (o.label === "left" ? -14 : o.label === "right" ? 14 : 0)}
                      y={from[1] - 22}
                      textAnchor={o.label === "left" ? "end" : o.label === "right" ? "start" : "middle"}
                      fill="#ffffff"
                      stroke="#0b0d17"
                      strokeWidth={6}
                      strokeOpacity={0.7}
                      paintOrder="stroke"
                      fontFamily={display}
                      fontWeight={600}
                      fontSize={38}
                      letterSpacing={2}
                    >
                      {o.name.toUpperCase()}
                    </text>
                  </g>
                ) : null}
              </g>
            );
          }),
        )}

        {/* The route so far: every journey stays on the map in its own colour. Walked legs are
            stitched dashes that advance a step at a time; sailed legs are one smooth line. */}
        {SCHEDULE.map((b) => {
          if (frame < b.birth - 8 || !b.arcs.length) return null;
          const current = frame < b.next;
          const seg = segmentProgress(b, frame);
          const dim = current ? 1 : interpolate(frame, [b.next, b.next + 16], [1, 0.62], clamp) + 0.38 * finale;
          return b.arcs.map((arc, k) => {
            let t = seg[k];
            if (t <= 0) return null;
            const walk = arc.mode === "land";
            if (walk && t < 1) {
              // a step at a time: whole dashes only
              const px = geoDistance(arc.a, arc.b) * view.radius;
              const steps = Math.max(1, Math.round(px / STEP_PX));
              t = Math.floor(t * steps) / steps;
              if (t <= 0) return null;
            }
            const d = path(arcLine(arc.a, arc.b, t)) ?? "";
            const c = journeyColor(arc.j);
            const dash = arc.drift ? "2 16" : walk ? "7 8" : undefined;
            return (
              <g key={`${b.index}-${k}`} opacity={Math.min(1, dim)}>
                <path d={d} fill="none" stroke="#0b0d17" strokeOpacity={walk ? 0.6 : 0.5} strokeWidth={current ? 10 : 8} strokeLinecap="round" />
                {walk ? null : (
                  <path d={d} fill="none" stroke={c} strokeOpacity={current ? 0.4 : 0.25} strokeWidth={current ? 13 : 8} strokeLinecap="round" strokeDasharray={dash} />
                )}
                <path d={d} fill="none" stroke={c} strokeWidth={arc.drift ? 5 : walk ? (current ? 5 : 4) : current ? 4 : 3.2} strokeLinecap="round" strokeDasharray={dash} />
                {current && !walk ? <path d={d} fill="none" stroke="#fffaf0" strokeWidth={1.6} strokeLinecap="round" opacity={0.85} strokeDasharray={dash} /> : null}
              </g>
            );
          });
        })}

        {/* At sea: a faint foam V spreading behind the head of the route */}
        {head.sea > 0.01 && head.xy && head.dir ? (
          <g opacity={head.sea * head.show}>
            {[-1, 1].map((side) => {
              const a = Math.atan2(-head.dir![1], -head.dir![0]) + side * 0.38;
              return (
                <line
                  key={side}
                  x1={head.xy![0] - head.dir![0] * 6}
                  y1={head.xy![1] - head.dir![1] * 6}
                  x2={head.xy![0] + Math.cos(a) * 46}
                  y2={head.xy![1] + Math.sin(a) * 46}
                  stroke="#ffffff"
                  strokeOpacity={0.5}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
              );
            })}
            {Array.from({ length: 10 }, (_, i) => {
              const back = 8 + i * 4.5;
              const spread = (i % 2 ? 1 : -1) * (2 + i * 1.6);
              return (
                <circle
                  key={i}
                  cx={head.xy![0] - head.dir![0] * back - head.dir![1] * spread}
                  cy={head.xy![1] - head.dir![1] * back + head.dir![0] * spread}
                  r={1.2 + (i % 3) * 0.5}
                  fill="#ffffff"
                  opacity={0.55 * (1 - i / 10)}
                />
              );
            })}
          </g>
        ) : null}

        {/* Distance rulers beside the routes, matching the counter */}
        {RULERS.map((r) => (
          <Ruler key={r.key} ruler={r} frame={frame} project={(p) => projection(p) as [number, number] | null} />
        ))}

        {/* Places: a warm-gold dot on the ground (flattened by the tilt), pulsing; a thin stem up
            to a compact pill */}
        {dots.map((d) => {
          const ph = ((frame + Number(d.key.split("-")[0]) * 11) % 48) / 48;
          const squash = Math.cos(tilt.pitch);
          return (
            <g key={d.key} opacity={d.opacity}>
              {d.ring > 0 && d.ring < 1 ? (
                <ellipse cx={d.x} cy={d.y} rx={10 + d.ring * 46} ry={(10 + d.ring * 46) * squash} fill="none" stroke="#ffffff" strokeWidth={3} opacity={1 - d.ring} />
              ) : null}
              <ellipse cx={d.x} cy={d.y} rx={9 + 20 * ph} ry={(9 + 20 * ph) * squash} fill="none" stroke={GOLD} strokeWidth={2} opacity={0.6 * (1 - ph) * d.pop} />
              <ellipse cx={d.x} cy={d.y} rx={8 * d.pop} ry={8 * d.pop * squash} fill={GOLD} stroke="#fff6dc" strokeWidth={2.5} />
            </g>
          );
        })}
        {(showLabels ? pins : []).map((l) => (
          <g key={l.key} opacity={l.opacity}>
            <line x1={l.dotX} y1={l.dotY - 4} x2={l.dotX} y2={l.y + PIN_H} stroke="#0b0d17" strokeOpacity={0.35} strokeWidth={3.5} />
            <line x1={l.dotX} y1={l.dotY - 4} x2={l.dotX} y2={l.y + PIN_H} stroke="#ffe7ad" strokeWidth={1.5} />
            <rect x={l.x} y={l.y} width={l.w} height={PIN_H} rx={PIN_H / 2} fill="#0b1026" fillOpacity={0.74} stroke={GOLD} strokeOpacity={0.5} strokeWidth={1.2} />
            <text x={l.x + l.w / 2} y={l.y + PIN_H / 2 + 9.5} textAnchor="middle" fill="#ffffff" fontFamily={display} fontWeight={600} fontSize={PIN_SIZE} letterSpacing={1}>
              {l.text}
            </text>
          </g>
        ))}
      </svg>
      {head.show > 0.01 && head.xy ? <Lantern x={head.xy[0]} y={head.xy[1]} frame={frame} walking={head.walking} show={head.show} /> : null}
    </div>
    </>
  );
};

// The head of the route: a small warm lantern, its light pooling on the terrain around it. It
// sways gently at a walking pace on land and burns steadily at sea.
const Lantern: React.FC<{ x: number; y: number; frame: number; walking: boolean; show: number }> = ({ x, y, frame, walking, show }) => {
  const t = frame / 30;
  const flick = 0.9 + 0.06 * Math.sin(t * 19) + 0.04 * Math.sin(t * 31 + 1);
  const step = walking ? 0.12 * Math.sin(t * Math.PI * 2 * 1.7) : 0;
  const k = (flick + step) * show;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 3, pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: x - 110,
          top: y - 110,
          width: 220,
          height: 220,
          borderRadius: "50%",
          mixBlendMode: "screen",
          opacity: 0.95 * k,
          background: "radial-gradient(circle, rgba(255,196,120,0.75) 0%, rgba(255,160,70,0.38) 22%, rgba(255,140,50,0.12) 48%, rgba(255,120,40,0) 70%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x - 6,
          top: y - 6 - (walking ? 1.5 * Math.abs(Math.sin(t * Math.PI * 1.7)) : 0),
          width: 12,
          height: 12,
          borderRadius: "50%",
          opacity: show,
          background: "radial-gradient(circle, #fffbe8 0%, #ffe0a0 45%, rgba(255,190,100,0) 100%)",
          boxShadow: `0 0 ${14 * k}px ${5 * k}px rgba(255,190,100,0.75)`,
        }}
      />
    </div>
  );
};

// The arrival country rises off the globe: a soft shadow stays on the surface, the country (its
// flag, a sheen, a thin extruded edge, a glowing gold border) lifts, tilts and grows ~5%.
const LiftedCountry: React.FC<{ name: string; d: string; path: ReturnType<typeof geoPath>; lift: number }> = ({
  name,
  d,
  path,
  lift,
}) => {
  const feat = COUNTRY_BY_NAME.get(name)!;
  // Pivot on the country's largest landmass, so islands don't pull the centre out to sea.
  const main = PARTS.get(name)?.[0]?.feature ?? feat;
  const [ox, oy] = path.centroid(main);
  const gs = FLAGS[name] ? flagGroups(name, path) : [];
  const shown = Math.min(1, lift);
  // The glow scales with the country's size on screen, so a small one (Greece, Armenia) keeps its flag readable.
  const size = Math.sqrt(Math.max(0, path.area(main)));
  const glow = Math.min(10, Math.max(4, size / 14));
  const steps = Array.from({ length: LIFT_DEPTH }, (_, i) => LIFT_DEPTH - i);
  return (
    <>
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0, zIndex: 1 }}>
        <defs>
          <filter id="lift-shadow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={8 + 6 * shown} />
          </filter>
        </defs>
        <path
          d={d}
          fill="#000000"
          opacity={0.62 * shown}
          filter="url(#lift-shadow)"
          transform={`translate(${5 * lift} ${18 * lift})`}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          transformOrigin: `${ox}px ${oy}px`,
          transform: `perspective(1600px) translateY(${-LIFT_RISE * lift}px) rotateX(${LIFT_TILT * lift}deg) scale(${1 + LIFT_SCALE * lift})`,
        }}
      >
        <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <defs>
            {gs.map((g) => (
              <pattern key={g.id} id={`lift-${g.id}`} patternUnits="userSpaceOnUse" x={g.fit.x} y={g.fit.y} width={g.fit.w} height={g.fit.h}>
                <image href={flagUrl(FLAGS[name])} width={g.fit.w} height={g.fit.h} preserveAspectRatio="none" />
              </pattern>
            ))}
            <linearGradient id="lift-sheen" x1="0" y1="0" x2="0.3" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity={0.26} />
              <stop offset="55%" stopColor="#ffffff" stopOpacity={0} />
              <stop offset="100%" stopColor="#000000" stopOpacity={0.18} />
            </linearGradient>
            <filter id="lift-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={glow / 2} />
            </filter>
          </defs>
          <g opacity={shown}>
            {/* Extruded edge: the country's thickness, shading darker towards the globe */}
            {steps.map((k) => (
              <path key={k} d={d} transform={`translate(0 ${k * lift})`} fill={k === 1 ? "#b8892a" : "#4a370f"} />
            ))}
            {gs.length ? gs.map((g) => <path key={g.id} d={g.d} fill={`url(#lift-${g.id})`} />) : <path d={d} fill={GOLD} fillOpacity={0.5} />}
            <path d={d} fill="url(#lift-sheen)" />
            <path d={d} fill="none" stroke={GOLD} strokeWidth={glow} strokeOpacity={0.75} strokeLinejoin="round" filter="url(#lift-glow)" />
            <path d={d} fill="none" stroke="#ffe7a0" strokeWidth={Math.min(3.2, glow / 2.5)} strokeLinejoin="round" />
          </g>
        </svg>
      </div>
    </>
  );
};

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
