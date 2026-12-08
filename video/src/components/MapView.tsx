import React from "react";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { geoMercator, geoPath } from "d3-geo";
import type { FeatureCollection } from "geojson";
import geo from "../data/geo/neareast.json";
import relief from "../data/relief.json";
import { C, F } from "../theme";
import { clamp, CreditScrim, easeOut } from "./primitives";

// Base projection: the whole Near East window (lon 24–56, lat 20–42) fitted to 1920x1080 at zoom 1.
const layers = geo as unknown as Record<"land" | "countries" | "lakes" | "rivers", FeatureCollection>;
// (fit to the two corners: a Polygon here would need clockwise winding or d3 fits the whole globe)
const projection = geoMercator().fitSize([1920, 1080], {
  type: "Feature",
  properties: {},
  geometry: { type: "MultiPoint", coordinates: [[24, 20], [56, 42]] },
});
const path = geoPath(projection);
const P = {
  land: layers.land.features.map((f) => path(f) ?? "").join(" "),
  borders: layers.countries.features.map((f) => path(f) ?? "").join(" "),
  lakes: layers.lakes.features.map((f) => path(f) ?? "").join(" "),
  rivers: layers.rivers.features.map((f) => path(f) ?? "").join(" "),
};
const proj = (lon: number, lat: number) => projection([lon, lat]) as [number, number];

export type Cam = { f: number; lon: number; lat: number; zoom: number };
export type MapLabel = {
  text: string;
  lon: number;
  lat: number;
  kind: "region" | "city" | "water" | "modern";
  inF: number;
  outF?: number;
  dx?: number;
  dy?: number;
};
export type MapGlow = { lon: number; lat: number; r: number; color: string; inF: number; outF?: number };
export type MapRoute = { pts: Array<[number, number]>; inF: number; dur?: number; color?: string };

const cameraAt = (cams: Cam[], f: number) => {
  if (f <= cams[0].f) return cams[0];
  for (let i = 0; i < cams.length - 1; i++) {
    const a = cams[i];
    const b = cams[i + 1];
    if (f <= b.f) {
      const p = interpolate(f, [a.f, b.f], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
      return {
        f,
        lon: a.lon + (b.lon - a.lon) * p,
        lat: a.lat + (b.lat - a.lat) * p,
        zoom: Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * p),
      };
    }
  }
  return cams[cams.length - 1];
};

export const MapView: React.FC<{ cams: Cam[]; labels?: MapLabel[]; glows?: MapGlow[]; routes?: MapRoute[]; caption?: string }> = ({
  cams,
  labels = [],
  glows = [],
  routes = [],
  caption = "Map: Natural Earth relief & vectors (public domain) · modern borders dashed",
}) => {
  const frame = useCurrentFrame();
  const cam = cameraAt(cams, frame);
  const [cx, cy] = proj(cam.lon, cam.lat);
  const z = cam.zoom;
  const toScreen = (lon: number, lat: number) => {
    const [x, y] = proj(lon, lat);
    return [960 + (x - cx) * z, 540 + (y - cy) * z];
  };
  const vis = (inF: number, outF?: number) =>
    Math.min(
      interpolate(frame, [inF, inF + 14], [0, 1], { ...clamp, easing: easeOut }),
      outF === undefined ? 1 : interpolate(frame, [outF, outF + 12], [1, 0], clamp),
    );
  return (
    <AbsoluteFill style={{ background: "#090f12" }}>
      <svg width={1920} height={1080}>
        <g transform={`translate(960 540) scale(${z}) translate(${-cx} ${-cy})`}>
          {/* Natural Earth I shaded relief (public domain), reprojected to this exact projection by tools/make_relief.py */}
          <image href={staticFile("map/relief.jpg")} x={relief.x} y={relief.y} width={relief.width} height={relief.height} preserveAspectRatio="none" />
          <path d={P.land} fill="none" stroke="rgba(237,230,216,0.32)" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
          <path d={P.borders} fill="none" stroke="rgba(237,230,216,0.17)" strokeWidth={1} strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
          <path d={P.rivers} fill="none" stroke="#3b6673" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
          <path d={P.lakes} fill="#1b323a" stroke="rgba(143,179,196,0.55)" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
        </g>
        {glows.map((g, i) => {
          const [x, y] = toScreen(g.lon, g.lat);
          const o = vis(g.inF, g.outF);
          return (
            <g key={i} opacity={o}>
              <defs>
                <radialGradient id={`glow${i}`}>
                  <stop offset="0%" stopColor={g.color} stopOpacity={0.42} />
                  <stop offset="70%" stopColor={g.color} stopOpacity={0.12} />
                  <stop offset="100%" stopColor={g.color} stopOpacity={0} />
                </radialGradient>
              </defs>
              <circle cx={x} cy={y} r={g.r * z} fill={`url(#glow${i})`} />
            </g>
          );
        })}
        {routes.map((r, i) => {
          const d = r.pts.map((p, k) => `${k ? "L" : "M"}${toScreen(p[0], p[1]).join(" ")}`).join(" ");
          const prog = interpolate(frame, [r.inF, r.inF + (r.dur ?? 60)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
          return (
            <g key={`r${i}`} opacity={prog > 0 ? 1 : 0}>
              <path d={d} fill="none" stroke="rgba(0,0,0,0.6)" strokeWidth={7} pathLength={1} strokeDasharray={`${prog} 1`} strokeLinecap="round" />
              <path d={d} fill="none" stroke={r.color ?? C.brass} strokeWidth={3.5} pathLength={1} strokeDasharray={`${prog} 1`} strokeLinecap="round" />
            </g>
          );
        })}
      </svg>
      {labels.map((l, i) => {
        const [x, y] = toScreen(l.lon, l.lat);
        const o = vis(l.inF, l.outF);
        if (o <= 0.001) return null;
        const isCity = l.kind === "city";
        const style: React.CSSProperties =
          l.kind === "region"
            ? { fontFamily: F.serif, fontWeight: 600, fontSize: 46, letterSpacing: 14, color: C.brass, textTransform: "uppercase", textShadow: "0 2px 10px rgba(0,0,0,0.95)" }
            : l.kind === "water"
              ? { fontFamily: F.serifItalic, fontStyle: "italic", fontSize: 34, color: "#9cc0cc", textShadow: "0 2px 8px rgba(0,0,0,0.95)" }
              : l.kind === "modern"
                ? { fontFamily: F.sans, fontWeight: 500, fontSize: 22, letterSpacing: 4, color: "rgba(237,230,216,0.55)", textTransform: "uppercase", textShadow: "0 1px 6px rgba(0,0,0,0.95)" }
                : { fontFamily: F.sans, fontWeight: 600, fontSize: 30, color: C.ink };
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, opacity: o }}>
            {isCity ? (
              <>
                <div
                  style={{
                    position: "absolute",
                    left: -9,
                    top: -9,
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    background: C.ink,
                    boxShadow: `0 0 0 ${6 + 4 * Math.sin(frame / 8)}px rgba(237,230,216,0.15)`,
                  }}
                />
                <div style={{ position: "absolute", left: 20 + (l.dx ?? 0), top: -20 + (l.dy ?? 0), whiteSpace: "nowrap", textShadow: "0 2px 6px #000", ...style }}>
                  {l.text}
                </div>
              </>
            ) : (
              <div style={{ position: "absolute", translate: "-50% -50%", left: l.dx ?? 0, top: l.dy ?? 0, whiteSpace: "nowrap", ...style }}>
                {l.text}
              </div>
            )}
          </div>
        );
      })}
      <CreditScrim />
      <div style={{ position: "absolute", right: 40, bottom: 34, fontFamily: F.sans, fontSize: 19, color: "rgba(237,230,216,0.8)" }}>{caption}</div>
    </AbsoluteFill>
  );
};

/** Places used across the film (lon, lat). */
export const PLACES = {
  dhiban: [35.776, 31.501],
  samaria: [35.195, 32.276],
  jerusalem: [35.235, 31.778],
  deadSea: [35.49, 31.52],
  moab: [35.98, 31.3],
  israel: [35.3, 32.55],
  judah: [34.98, 31.55],
} as const;

export const P2 = {
  samaria: [35.195, 32.276],
  jerusalem: [35.235, 31.778],
  nimrud: [43.33, 36.1],
  nineveh: [43.152, 36.359],
  damascus: [36.291, 33.513],
  dan: [35.652, 33.249],
  hermon: [35.857, 33.416],
  galilee: [35.59, 32.82],
  lachish: [34.849, 31.565],
  azekah: [34.937, 31.701],
  babylon: [44.421, 32.536],
  qumran: [35.459, 31.741],
  caesarea: [34.892, 32.5],
  delphi: [22.501, 38.482],
  corinth: [22.933, 37.906],
} as const satisfies Record<string, readonly [number, number]>;
