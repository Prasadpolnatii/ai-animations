/**
 * v2 map: a cream-on-teal relief chart under a steep, moving lens (after "The First 150 Years").
 *  - Natural Earth relief, graded cream land / deep teal sea (tools/make_relief.py … portolan)
 *  - exact Natural Earth coastlines/lakes/rivers and the same exact-edged territories as v1
 *  - portolan rhumb lines, a light beam sweeping across, labels laid ON the map plane
 *  - territories print in their own colour (multiplied into the relief) with a bright drawn edge
 * Geography is unchanged real data; only the look differs from MapView.
 */
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { geoMercator, geoPath } from "d3-geo";
import type { FeatureCollection } from "geojson";
import geo from "../data/geo/neareast.json";
import relief from "../data/relief.json";
import territoryGeo from "../data/territories.geo.json";
import { MODERN_COLORS, TERRITORIES, lighten } from "../data/territories";
import { F2, T } from "./theme2";
import { LightShafts, Vignette2 } from "./fx";

const layers = geo as unknown as Record<"land" | "countries" | "lakes" | "rivers", FeatureCollection>;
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
const COUNTRY: Record<string, string> = Object.fromEntries(
  layers.countries.features.map((f) => [String((f.properties as { NAME?: string })?.NAME), path(f) ?? ""]),
);
const TERR = territoryGeo as unknown as Record<string, GeoJSON.Feature>;
const REGION_D: Record<string, string> = Object.fromEntries(Object.keys(TERRITORIES).map((k) => [k, path(TERR[k]) ?? ""]));
const proj = (lon: number, lat: number) => projection([lon, lat]) as [number, number];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE = Easing.bezier(0.65, 0, 0.35, 1);

export type PCam = { f: number; lon: number; lat: number; zoom: number; tilt?: number; bearing?: number };
export type PRegion = { region?: keyof typeof TERRITORIES; name?: string; color?: string; inF: number };
export type PLabel = { text: string; lon: number; lat: number; inF: number; kind?: "region" | "city" | "water"; size?: number; rotate?: number };
export type PRoute = { pts: Array<[number, number]>; inF: number; dur?: number };

const camAt = (cams: PCam[], f: number) => {
  if (f <= cams[0].f) return cams[0];
  for (let i = 0; i < cams.length - 1; i++) {
    const a = cams[i];
    const b = cams[i + 1];
    if (f <= b.f) {
      const p = EASE(interpolate(f, [a.f, b.f], [0, 1], clamp));
      const L = (x?: number, y?: number, d = 0) => (x ?? d) + ((y ?? x ?? d) - (x ?? d)) * p;
      return { f, lon: L(a.lon, b.lon), lat: L(a.lat, b.lat), zoom: Math.exp(L(Math.log(a.zoom), Math.log(b.zoom))), tilt: L(a.tilt, b.tilt, 40), bearing: L(a.bearing, b.bearing, 0) };
    }
  }
  return cams[cams.length - 1];
};

/** Portolan wind rose: 32 rays from a centre, in plane units. */
const rose = (cx: number, cy: number, len: number) =>
  Array.from({ length: 32 })
    .map((_, i) => {
      const a = (i / 32) * Math.PI * 2;
      return `M${cx} ${cy}L${(cx + len * Math.cos(a)).toFixed(1)} ${(cy + len * Math.sin(a)).toFixed(1)}`;
    })
    .join("");

export const MapPortolan: React.FC<{
  cams: PCam[];
  regions?: PRegion[];
  labels?: PLabel[];
  routes?: PRoute[];
  roses?: Array<[number, number]>;
  caption?: string;
}> = ({ cams, regions = [], labels = [], routes = [], roses = [[30.5, 33.2], [41.5, 28.5]], caption = "Map: Natural Earth relief & vectors (public domain) · ancient territories: approximate extents" }) => {
  const frame = useCurrentFrame();
  const cam = camAt(cams, frame);
  const tilt = (cam.tilt ?? 40) + 1.5 * Math.sin(frame / 150);
  const bearing = (cam.bearing ?? 0) + 1.2 * Math.sin(frame / 210);
  const [cx, cy] = proj(cam.lon, cam.lat);
  const z = cam.zoom;
  const groupT = `translate(960 540) scale(${z}) translate(${-cx} ${-cy})`;
  const ink = (inF: number, d = 30) => interpolate(frame, [inF, inF + d], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

  return (
    <AbsoluteFill style={{ background: T.tealDeep, overflow: "hidden" }}>
      <AbsoluteFill style={{ perspective: 1500, perspectiveOrigin: "960px 380px" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 1920,
            height: 1080,
            transformOrigin: "960px 640px",
            transform: `rotateX(${tilt}deg) rotateZ(${bearing}deg) scale(1.75)`,
          }}
        >
          <Img
            src={staticFile("map/relief_portolan.jpg")}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: relief.width,
              height: relief.height,
              maxWidth: "none",
              transformOrigin: "0 0",
              transform: `translate(${960 + (relief.x - cx) * z}px, ${540 + (relief.y - cy) * z}px) scale(${z})`,
            }}
          />
          <svg width={3920} height={2680} viewBox="-1000 -800 3920 2680" style={{ position: "absolute", left: -1000, top: -800, overflow: "visible" }}>
            <g transform={groupT}>
              {/* rhumb lines over land and sea */}
              {roses.map(([lo, la], i) => {
                const [x, y] = proj(lo, la);
                return <path key={i} d={rose(x, y, 2600)} stroke="rgba(244, 238, 226, 0.32)" strokeWidth={0.9} vectorEffect="non-scaling-stroke" fill="none" />;
              })}
              <path d={P.borders} fill="none" stroke="rgba(60, 46, 30, 0.35)" strokeWidth={1} strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
              {/* territories: printed colour multiplied into the relief */}
              {regions.map((r, i) => {
                const d = r.region ? REGION_D[r.region] : r.name ? COUNTRY[r.name] : undefined;
                if (!d) return null;
                const col = r.color ?? (r.region ? TERRITORIES[r.region].color : r.name ? MODERN_COLORS[r.name] : undefined) ?? T.red;
                const fill = ink(r.inF + 16, 26);
                return <path key={`f${i}`} d={d} fill={col} fillOpacity={0.78 * fill} style={{ mixBlendMode: "multiply" }} />;
              })}
              <path d={P.lakes} fill="#0e3540" stroke="rgba(244,238,226,0.35)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
              <path d={P.rivers} fill="none" stroke="#2f6f78" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
              <path d={P.land} fill="none" stroke="rgba(30, 22, 14, 0.45)" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
              {regions.map((r, i) => {
                const d = r.region ? REGION_D[r.region] : r.name ? COUNTRY[r.name] : undefined;
                if (!d) return null;
                const col = r.color ?? (r.region ? TERRITORIES[r.region].color : r.name ? MODERN_COLORS[r.name] : undefined) ?? T.red;
                const draw = ink(r.inF, 34);
                const dash = { pathLength: 1, strokeDasharray: `${draw} 1`, fill: "none", vectorEffect: "non-scaling-stroke" as const, strokeLinejoin: "round" as const };
                return (
                  <g key={`e${i}`}>
                    <path d={d} {...dash} stroke={col} strokeOpacity={0.35} strokeWidth={12} />
                    <path d={d} {...dash} stroke={lighten(col, 0.7)} strokeWidth={2.4} />
                  </g>
                );
              })}
              {routes.map((rt, i) => {
                const pts = rt.pts.map(([lo, la]) => proj(lo, la));
                const d = pts.map((p, k) => `${k ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
                const p = ink(rt.inF, rt.dur ?? 50);
                return (
                  <g key={`r${i}`}>
                    <path d={d} pathLength={1} strokeDasharray={`${p} 1`} stroke="rgba(0,0,0,0.35)" strokeWidth={5} fill="none" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
                    <path d={d} pathLength={1} strokeDasharray={`${p} 1`} stroke="#ffffff" strokeWidth={2.6} fill="none" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                );
              })}
              {/* labels laid on the map plane */}
              {labels.map((l, i) => {
                const [x, y] = proj(l.lon, l.lat);
                const o = ink(l.inF, 14);
                if (o <= 0) return null;
                const size = (l.size ?? (l.kind === "city" ? 24 : l.kind === "water" ? 26 : 46)) / z;
                const rise = (1 - o) * 14 / z;
                return (
                  <g key={`l${i}`} transform={`translate(${x} ${y - rise}) rotate(${l.rotate ?? 0})`} opacity={o}>
                    {l.kind === "city" ? (
                      <>
                        <circle r={9 / z} fill="none" stroke="#ffffff" strokeWidth={2.5 / z} />
                        <circle r={3.5 / z} fill="#ffffff" />
                      </>
                    ) : null}
                    <text
                      x={l.kind === "city" ? 16 / z : 0}
                      y={l.kind === "city" ? size * 0.35 : 0}
                      textAnchor={l.kind === "city" ? "start" : "middle"}
                      dominantBaseline={l.kind === "city" ? "auto" : "middle"}
                      fontFamily={l.kind === "water" ? F2.body : F2.impact}
                      fontStyle={l.kind === "water" ? "italic" : "normal"}
                      fontWeight={l.kind === "water" ? 400 : l.kind === "city" ? 800 : 900}
                      fontSize={size}
                      letterSpacing={l.kind === "region" || !l.kind ? size * 0.08 : 0}
                      fill={l.kind === "water" ? "rgba(244,238,226,0.85)" : "#ffffff"}
                      stroke="rgba(20, 14, 8, 0.55)"
                      strokeWidth={size * 0.12}
                      paintOrder="stroke"
                      style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.45))" }}
                    >
                      {l.kind === "water" ? l.text : l.text.toUpperCase()}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </AbsoluteFill>
      {/* the light: a warm beam sweeping the chart, and shadow falling off at the edges */}
      <LightShafts angle={28} strength={0.32} count={3} seed="maplight" />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,14,18,0.85) 0%, rgba(4,14,18,0) 30%)" }} />
      <Vignette2 strength={0.55} />
      <div style={{ position: "absolute", right: 48, bottom: 34, fontFamily: F2.impact, fontWeight: 500, fontSize: 15, letterSpacing: "0.06em", color: "rgba(244,238,226,0.7)", textShadow: "0 1px 3px rgba(0,0,0,0.9)" }}>
        {caption}
      </div>
    </AbsoluteFill>
  );
};
