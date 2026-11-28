import { geoArea, geoCentroid, geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry, Polygon } from "geojson";
import React, { useEffect, useState } from "react";
import { continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-50m.json";
import type { LonLat } from "../data";
import flagCodes from "../flagCodes.json";
import { display } from "../fonts";
import { GOLD, HEIGHT, SCHEDULE, WIDTH, countryState, segmentEndFrame, segmentProgress, viewAt } from "../timeline";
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
const VIEW_BOTTOM = 1780;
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

export const Globe: React.FC = () => {
  useFlagsLoaded();
  const frame = useCurrentFrame();
  const view = viewAt(frame);
  const projection = geoOrthographic()
    .translate([GLOBE_CX, GLOBE_CY])
    .scale(view.radius)
    .rotate([-view.lon, -view.lat])
    .clipAngle(90)
    .precision(0.5);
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

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        maskImage: `linear-gradient(to bottom, transparent ${VIEW_TOP}px, black ${VIEW_TOP + 60}px, black ${VIEW_BOTTOM - 120}px, transparent ${VIEW_BOTTOM}px)`,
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
              <g key={`${b.index}-${k}`} opacity={opacity}>
                <path d={d} fill="none" stroke="#0b0d17" strokeOpacity={0.55} strokeWidth={11} strokeLinecap="round" />
                <path d={d} fill="none" stroke={GOLD} strokeOpacity={0.45} strokeWidth={16} strokeLinecap="round" />
                <path d={d} fill="none" stroke="#fff3c4" strokeWidth={4.5} strokeLinecap="round" />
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
        {labels.map((l) => (
          <g key={l.key} opacity={l.opacity}>
            <rect
              x={l.x}
              y={l.y}
              width={l.w}
              height={PILL_H}
              rx={PILL_H / 2}
              fill="#0b1026"
              fillOpacity={0.78}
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
  );
};
