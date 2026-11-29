import { geoArea, geoCentroid, geoContains, geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry, Polygon } from "geojson";
import React, { useEffect, useState } from "react";
import { Img, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-50m.json";
import type { LonLat, View } from "../data";
import flagCodes from "../flagCodes.json";
import { display } from "../fonts";
import {
  GOLD,
  HEIGHT,
  SCHEDULE,
  ScheduledBeat,
  WIDTH,
  countryState,
  liftAt,
  segmentEndFrame,
  segmentProgress,
  viewAt,
} from "../timeline";
import { SatelliteGlobe } from "./SatelliteGlobe";

const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const COUNTRIES = (feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>)
  .features as Feature<Geometry, { name: string }>[];
const GRATICULE = geoGraticule10();

// Flags (flag-icons, MIT) for every country the story lights up, keyed by Natural Earth name.
const FLAGS = flagCodes as Record<string, string>;
const flagUrl = (code: string) => staticFile(`flags/${code}.svg`);
const FLAGGED = COUNTRIES.filter((c) => FLAGS[c.properties.name]);
const patternId = (name: string) => `flag-${FLAGS[name]}-${name.replace(/[^a-z]/gi, "")}`;
const FLAG_OPACITY = 0.84; // lets coastlines and terrain read through the flag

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

export const GLOBE_CX = WIDTH / 2;
export const GLOBE_CY = 1210;
const VIEW_TOP = 660;
const SAFE_X = 36; // labels stay this far from the frame edges

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const arcLine = (a: LonLat, b: LonLat, t: number) => {
  const f = geoInterpolate(a, b);
  const n = Math.max(2, Math.round(48 * t));
  const coords = Array.from({ length: n + 1 }, (_, i) => f((i / n) * t));
  return { type: "LineString" as const, coordinates: coords };
};

// Label geometry (Oswald 600 caps at 34px, 1px tracking)
const LABEL_SIZE = 34;
const PILL_H = 50;
const PILL_PAD = 16;
const labelWidth = (text: string) => text.length * LABEL_SIZE * 0.53 + text.length * 1 + PILL_PAD * 2;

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

// ---------- Arrival: the apostle's sticker pops beside his destination ----------
const STICKER_H = 172; // px at 1080 wide: the 340 px cut-outs are always shown downscaled, never upscaled
const STICKER_ASPECT: Record<string, number> = {
  andrew: 0.985, bartholomew: 1.088, "james-alphaeus": 1.062, "james-zebedee": 1.088, john: 1.062, matthew: 1.051,
  matthias: 1.017, peter: 1.065, philip: 1.067, simon: 1.141, thaddeus: 1.097, thomas: 1.062,
};
const STICKER_TOP = 700; // below the beat card
const STICKER_BOTTOM = 1750;

// Where a beat's sticker sits relative to its destination dot. Chosen once per beat (not per frame,
// so it never jumps): the first spot that stays inside the frame, below the card and clear of the
// destination's label for the whole time the sticker is on screen while the camera glides.
const STICKER_OFFSETS = new Map<number, { dx: number; dy: number }>();
SCHEDULE.forEach((b) => {
  if (!b.sticker || !b.places?.length) return;
  const dest = b.places[b.places.length - 1];
  const w = STICKER_H * (STICKER_ASPECT[b.sticker] ?? 1.06);
  const h = STICKER_H;
  // Per sample frame: the destination dot, and the label pill of every place in this beat.
  const samples: { x: number; y: number; pills: { x: number; y: number; w: number }[] }[] = [];
  for (let f = b.arrive; f <= b.next - 6; f += 3) {
    const proj = projectionFor(f);
    const xy = proj(dest.at);
    if (!xy) continue;
    const pills = b.places.flatMap((p) => {
      const pxy = proj(p.at);
      if (!pxy) return [];
      const lw = labelWidth(p.name.toUpperCase());
      const right = p.side ? p.side === "right" : pxy[0] + 20 + lw <= WIDTH - SAFE_X;
      return [{ x: right ? pxy[0] + 20 : pxy[0] - 20 - lw, y: pxy[1] - PILL_H / 2, w: lw }];
    });
    samples.push({ x: xy[0], y: xy[1], pills });
  }
  if (!samples.length) return;
  // Candidate spots around the dot (above, beside and below, on either side).
  const candidates = [-w - 30, -w + 34, -w / 2, -34, 30].flatMap((dx) =>
    [-h - 26, -h / 2 - 10, 36].map((dy) => ({ dx, dy })),
  );
  const fits = (c: { dx: number; dy: number }) =>
    samples.filter(({ x, y, pills }) => {
      const sx = x + c.dx;
      const sy = y + c.dy;
      const inFrame = sx >= SAFE_X && sx + w <= WIDTH - SAFE_X && sy >= STICKER_TOP && sy + h <= STICKER_BOTTOM;
      const clear = pills.every((l) => sx + w < l.x - 6 || l.x + l.w < sx - 6 || sy + h < l.y - 6 || l.y + PILL_H < sy - 6);
      return inFrame && clear;
    }).length;
  // How much of the lifted country a spot would hide, when the lift peaks.
  const peak = projectionFor(Math.min(b.arrive + 14, b.next - 6));
  const country = b.pop ? COUNTRY_BY_NAME.get(b.pop) : undefined;
  const dot = peak(dest.at);
  const covers = (c: { dx: number; dy: number }) => {
    if (!country || !dot) return 0;
    let n = 0;
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 7; j++) {
        const ll = peak.invert?.([dot[0] + c.dx + (w * (i + 0.5)) / 7, dot[1] + c.dy + (h * (j + 0.5)) / 7]);
        if (ll && geoContains(country, ll)) n++;
      }
    return n / 49;
  };
  // Best: stays clear and in frame the whole time, hides the least of the country, sits closest.
  const ranked = candidates
    .map((c) => ({ c, fit: fits(c), cover: covers(c), dist: Math.hypot(c.dx + w / 2, c.dy + h / 2) }))
    .sort((p, q) => q.fit - p.fit || p.cover - q.cover || p.dist - q.dist);
  const best = ranked[0].c;
  const bestScore = ranked[0].fit;
  if (bestScore < samples.length) {
    console.warn(`STICKER_FIT beat=${b.index} ${b.sticker} fits ${bestScore}/${samples.length} samples`);
  }
  STICKER_OFFSETS.set(b.index, best);
});

const Sticker: React.FC<{ b: ScheduledBeat; frame: number }> = ({ b, frame }) => {
  const dest = b.places![b.places!.length - 1];
  const xy = projectionFor(frame)(dest.at);
  const off = STICKER_OFFSETS.get(b.index);
  if (!xy || !off) return null;
  const s = liftAt(b, frame); // overshoots a little on the way in, then settles
  if (s <= 0.002) return null;
  const w = STICKER_H * (STICKER_ASPECT[b.sticker!] ?? 1.06);
  const settle = Math.min(1, s);
  return (
    <Img
      src={staticFile(`stickers/${b.sticker}.png`)}
      style={{
        position: "absolute",
        left: xy[0] + off.dx,
        top: xy[1] + off.dy,
        width: w,
        height: STICKER_H,
        opacity: Math.min(1, s * 1.6),
        transformOrigin: `${-off.dx}px ${-off.dy}px`, // grows out of the destination dot
        transform: `scale(${0.35 + 0.65 * s}) rotate(${(off.dx < -w / 2 ? 3 : -3) * settle}deg)`,
        filter: "drop-shadow(0 10px 14px rgba(0,0,0,0.55)) drop-shadow(0 0 2px rgba(0,0,0,0.35))",
      }}
    />
  );
};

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
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + PILL_H + gap && b.y < a.y + PILL_H + gap;

// Place each label beside its dot: try the preferred side, then the other, at a few vertical
// offsets, and take the first spot that is inside the frame and clear of every placed label.
const layoutLabels = (labels: Omit<Label, "x" | "y">[], frame: number): Label[] => {
  const placed: Label[] = [];
  for (const l of labels) {
    const right = l.dotX + 20;
    const left = l.dotX - 20 - l.w;
    const preferRight = l.side ? l.side === "right" : right + l.w <= WIDTH - SAFE_X;
    const xs = preferRight ? [right, left] : [left, right];
    const centreY = l.dotY - PILL_H / 2;
    const offsets = [0, -(PILL_H + 8), PILL_H + 8, -2 * (PILL_H + 8), 2 * (PILL_H + 8)];
    let spot: { x: number; y: number } | null = null;
    for (const dy of offsets) {
      for (const x of xs) {
        const cand = { x, y: centreY + dy, w: l.w };
        const inFrame = x >= SAFE_X && x + l.w <= WIDTH - SAFE_X;
        if (inFrame && !placed.some((p) => p.opacity > 0.05 && overlaps(cand, p))) {
          spot = cand;
          break;
        }
      }
      if (spot) break;
    }
    let opacity = l.opacity;
    if (!spot) {
      // No clean spot (only happens while a label is leaving the frame): fade it out instead.
      const x = Math.min(Math.max(xs[0], SAFE_X), WIDTH - SAFE_X - l.w);
      spot = { x, y: centreY };
      opacity *= interpolate(Math.abs(xs[0] - x), [0, 30], [1, 0], clamp);
    }
    placed.push({ ...l, ...spot, opacity });
  }
  // Verification hook: any visible collision or clipping is logged (grep render logs).
  placed.forEach((a, i) => {
    if (a.opacity < 0.3) return;
    if (a.x < 0 || a.x + a.w > WIDTH) console.warn(`LABEL_CLIP frame=${frame} ${a.text}`);
    placed.slice(i + 1).forEach((b) => {
      if (b.opacity >= 0.3 && overlaps(a, b, 0)) console.warn(`LABEL_OVERLAP frame=${frame} ${a.text} / ${b.text}`);
    });
  });
  return placed;
};

// `frame` (map-scene frame) lets the opening dive render this same globe before the map scene
// starts (negative frames), so the hand-over is seamless.
// `camera` (map frame) holds the camera on another frame's framing (thumbnails: routes drawn,
// whole Earth in view); `showLabels` hides the place pills.
export const Globe: React.FC<{ frame?: number; camera?: number; view?: View; showLabels?: boolean }> = ({
  frame: at,
  camera,
  view: fixedView,
  showLabels = true,
}) => {
  useFlagsLoaded();
  const current = useCurrentFrame();
  const frame = at ?? current;
  // a fixed view (covers), another frame's camera, or this frame's
  const view = fixedView ?? viewAt(camera ?? frame);
  const projection = projectionForView(view);
  const path = geoPath(projection);
  const center: LonLat = [view.lon, view.lat];
  const visible = (p: LonLat) => geoDistance(p, center) < Math.PI / 2 - 0.02;
  const currentIndex = SCHEDULE.findIndex((s) => s.next > frame);

  // Flag groups for every country currently showing its flag
  const groups = new Map<string, FlagGroup[]>();
  for (const c of FLAGGED) {
    const { lit, faded } = countryState(c.properties.name, frame);
    if (lit > 0 || faded > 0) groups.set(c.properties.name, flagGroups(c.properties.name, path));
  }

  // Dots + label candidates
  const dots: { key: string; x: number; y: number; pop: number; ring: number; opacity: number }[] = [];
  const labelCandidates: Omit<Label, "x" | "y">[] = [];
  SCHEDULE.forEach((b, j) =>
    (b.places ?? []).forEach((p, k) => {
      const start = b.journey ? segmentEndFrame(b, k) : b.birth + (b.path ? k * 18 : 2 + k * 6);
      if (frame < start || !visible(p.at)) return;
      const xy = projection(p.at);
      if (!xy) return;
      const key = `${j}-${k}`;
      const pop = interpolate(frame, [start, start + 10], [0, 1], clamp);
      const ring = interpolate(frame, [start + 4, start + 34], [0, 1], clamp);
      dots.push({ key, x: xy[0], y: xy[1], pop, ring, opacity: j === currentIndex || b.path ? 1 : 0.6 });
      // Labels leave as the camera starts its next flight, so they never slide off-frame.
      const leave = b.path ? Infinity : b.next - 20;
      const opacity = b.path ? pop : interpolate(frame, [start + 4, start + 12, leave - 8, leave], [0, 1, 1, 0], clamp);
      if (opacity > 0.01) {
        const text = p.name.toUpperCase();
        labelCandidates.push({ key, dotX: xy[0], dotY: xy[1], w: labelWidth(text), text, opacity, side: p.side });
      }
    }),
  );
  const labels = layoutLabels(labelCandidates, frame);

  // The arrival country, lifted off the globe
  const liftBeat = liftBeatAt(frame);
  const lift = liftBeat ? liftAt(liftBeat, frame) : 0;
  const liftCountry = liftBeat ? COUNTRY_BY_NAME.get(liftBeat.pop!) : undefined;
  const liftD = liftCountry && lift > 0.002 ? path(liftCountry) : null;
  const stickerBeat = SCHEDULE.find((b) => b.sticker && frame >= b.arrive && frame < b.next);

  return (
    <>
    <div
      style={{
        position: "absolute",
        inset: 0,
        // a light veil under the header (the globe shows through), nothing at the bottom: the map
        // runs to the bottom edge
        maskImage: `linear-gradient(to bottom, rgba(0,0,0,0.3) 0px, rgba(0,0,0,0.55) ${VIEW_TOP - 360}px, black ${VIEW_TOP - 60}px, black 100%)`,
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

      <SatelliteGlobe view={view} cx={GLOBE_CX} cy={GLOBE_CY} width={WIDTH} height={HEIGHT} />

      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <defs>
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

        {COUNTRIES.map((c) => {
          const d = path(c);
          if (!d) return null;
          const name = c.properties.name;
          const { lit, faded, flash } = countryState(name, frame);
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
                strokeOpacity={flash > 0 ? Math.max(0.3, flash) : lit > 0 ? 0.45 : 0.18}
                strokeWidth={flash > 0 ? 3 : lit > 0 ? 1.2 : 0.7}
                strokeLinejoin="round"
              />
            </g>
          );
        })}

      </svg>

      {liftD && liftCountry ? <LiftedCountry name={liftCountry.properties.name} d={liftD} path={path} lift={lift} /> : null}

      {/* Routes, dots and city pills always sit above the lifted country (z 2 over z 1). */}
      <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0, zIndex: 2 }}>
        {/* Route arcs, shown during their own beat */}
        {SCHEDULE.map((b) =>
          (b.arcs ?? []).map(([a, z], k) => {
            // A journey draws its route in step with the riding camera; others draw on their own.
            const start = b.birth - 8 + k * (b.arcStagger ?? 10);
            const t = b.journey ? segmentProgress(b, frame)[k] : frame < start ? 0 : interpolate(frame, [start, start + 22], [0, 1], clamp);
            if (t <= 0) return null;
            const opacity = interpolate(frame, [b.next - 10, b.next + 4], [1, 0], clamp);
            if (opacity <= 0) return null;
            const d = path(arcLine(a, z, t)) ?? "";
            return (
              <g key={`${b.index}-${k}`} opacity={opacity} strokeDasharray={b.dashed ? "1 17" : undefined}>
                <path d={d} fill="none" stroke="#0b0d17" strokeOpacity={0.55} strokeWidth={11} strokeLinecap="round" />
                <path d={d} fill="none" stroke={GOLD} strokeOpacity={0.45} strokeWidth={b.dashed ? 13 : 16} strokeLinecap="round" />
                <path d={d} fill="none" stroke="#fff3c4" strokeWidth={b.dashed ? 7 : 4.5} strokeLinecap="round" />
              </g>
            );
          }),
        )}

        {/* Centre-of-gravity path */}
        {SCHEDULE.filter((b) => b.path && b.places).map((b) => {
          const pts = b.places!.map((p) => p.at);
          return pts.slice(1).map((p, k) => {
            const start = b.birth + 6 + k * 18;
            const t = interpolate(frame, [start, start + 18], [0, 1], clamp);
            const d = frame < start ? "" : path(arcLine(pts[k], p, t)) ?? "";
            return (
              <g key={`cog-${k}`}>
                <path d={d} fill="none" stroke="#0b0d17" strokeOpacity={0.6} strokeWidth={9} strokeDasharray="2 14" strokeLinecap="round" />
                <path d={d} fill="none" stroke="#ffffff" strokeWidth={5} strokeDasharray="2 14" strokeLinecap="round" />
              </g>
            );
          });
        })}

        {/* Place dots */}
        {dots.map((d) => (
          <g key={d.key}>
            {d.ring > 0 && d.ring < 1 ? (
              <circle cx={d.x} cy={d.y} r={10 + d.ring * 46} fill="none" stroke="#ffffff" strokeWidth={3} opacity={1 - d.ring} />
            ) : null}
            <circle cx={d.x} cy={d.y} r={10 * d.pop} fill="#ffffff" stroke={GOLD} strokeWidth={4} opacity={d.opacity} />
          </g>
        ))}

        {/* Labels on navy pills, so they never blend into a bright flag */}
        {(showLabels ? labels : []).map((l) => (
          <g key={l.key} opacity={l.opacity}>
            <rect
              x={l.x}
              y={l.y}
              width={l.w}
              height={PILL_H}
              rx={PILL_H / 2}
              fill="#0b1026"
              fillOpacity={0.95}
              stroke={GOLD}
              strokeOpacity={0.55}
              strokeWidth={1.5}
            />
            <text
              x={l.x + l.w / 2}
              y={l.y + PILL_H / 2 + 12}
              textAnchor="middle"
              fill="#ffffff"
              fontFamily={display}
              fontWeight={600}
              fontSize={LABEL_SIZE}
              letterSpacing={1}
            >
              {l.text}
            </text>
          </g>
        ))}
      </svg>
    </div>
    {stickerBeat ? <Sticker b={stickerBeat} frame={frame} /> : null}
    </>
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
