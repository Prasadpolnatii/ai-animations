/**
 * v2 map, final style: a flat, top-down editorial documentary map (replaces the tilted portolan look).
 *  - water: solid matte midnight navy; rivers: thin dark-navy lines
 *  - land: aged parchment with paper grain and a very soft hillshade (Natural Earth relief, multiplied)
 *  - territories: "primary" = muted crimson-terracotta with a fine diagonal hatch and crisp dark-red edge;
 *    "secondary" (rivals / context) = clean dashed dark border over a faint hatch
 *  - type: bold condensed off-white titles over the water with a pill tag; charcoal geographic labels; ★ cities
 *  - animated dashed curved route arrows; optional hexagon badge holding a REAL photo / public-domain engraving
 * Geography: the exact Natural Earth vectors and the same exact-edged territories as before. Camera: smooth 2D
 * pan/zoom only, with a slow drift so the frame is never still.
 */
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { geoMercator, geoPath } from "d3-geo";
import type { FeatureCollection } from "geojson";
import geo from "../data/geo/neareast.json";
import relief from "../data/relief.json";
import territoryGeo from "../data/territories.geo.json";
import { TERRITORIES } from "../data/territories";

export const MC = {
  water: "#0F1A24",
  land: "#DFD5C0",
  border: "#6b5640",
  coast: "#3d3024",
  river: "#1d2b38",
  crimson: "#C95A49",
  accent: "#2E5A6B",
  accentEdge: "#16323d",
  crimsonEdge: "#7f2a1f",
  hatch: "#9d3f31",
  title: "#F5F2EB",
  label: "#1C1C1C",
  labelSoft: "#4a4036",
} as const;
export const MAP_FONT = "'Barlow Condensed', 'Figtree', sans-serif";

const rawLayers = geo as unknown as Record<"land" | "countries" | "lakes" | "rivers", FeatureCollection>;
/**
 * d3-geo fills a polygon on the side its ring winds toward: exteriors must run clockwise (in lon/lat), holes
 * anticlockwise, or a filled shape becomes "the whole globe minus the shape". Re-wind ring ORDER only; every
 * coordinate stays exactly as Natural Earth has it.
 */
type Ring = number[][];
const area = (r: Ring) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + (q[0] - p[0]) * (q[1] + p[1]); }, 0); // >0 = clockwise
const wind = (poly: Ring[]) => poly.map((ring, i) => ((area(ring) > 0) === (i === 0) ? ring : [...ring].reverse()));
const rewind = (fc: FeatureCollection): FeatureCollection => ({
  ...fc,
  features: fc.features.map((f) => {
    const g = f.geometry as GeoJSON.Geometry;
    if (g.type === "Polygon") return { ...f, geometry: { ...g, coordinates: wind(g.coordinates as Ring[]) } };
    if (g.type === "MultiPolygon") return { ...f, geometry: { ...g, coordinates: (g.coordinates as Ring[][]).map(wind) } };
    return f;
  }),
});
const layers = { land: rewind(rawLayers.land), countries: rewind(rawLayers.countries), lakes: rewind(rawLayers.lakes), rivers: rawLayers.rivers };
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
export const proj = (lon: number, lat: number) => projection([lon, lat]) as [number, number];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE = Easing.bezier(0.65, 0, 0.35, 1);

export type FCam = { f: number; lon: number; lat: number; zoom: number };
export type FRegion = { region?: keyof typeof TERRITORIES; name?: string; role?: "primary" | "secondary" | "accent"; inF: number };
export type FLabel = { text: string; lon: number; lat: number; inF: number; kind?: "region" | "city" | "capital" | "water" | "sea" | "river" | "country"; size?: number; rotate?: number; sub?: string; anchor?: "start" | "middle" | "end" };
export type FRoute = { pts: Array<[number, number]>; inF: number; dur?: number; bend?: number; color?: string };
export type FTitle = { title: string; sub?: string; tag?: string; inF?: number };
export type FBadge = { src: string; title: string; sub?: string; inF: number; x?: number; y?: number; credit?: string };

const camAt = (cams: FCam[], f: number) => {
  if (f <= cams[0].f) return cams[0];
  for (let i = 0; i < cams.length - 1; i++) {
    const a = cams[i];
    const b = cams[i + 1];
    if (f <= b.f) {
      const p = EASE(interpolate(f, [a.f, b.f], [0, 1], clamp));
      return { f, lon: a.lon + (b.lon - a.lon) * p, lat: a.lat + (b.lat - a.lat) * p, zoom: Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * p) };
    }
  }
  return cams[cams.length - 1];
};

/** A curved route through the points (each leg bowed sideways by `bend` × its length). */
const curvePath = (pts: Array<[number, number]>, bend: number) => {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2 - (y1 - y0) * bend;
    const my = (y0 + y1) / 2 + (x1 - x0) * bend;
    d += ` Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
};

const hexPoly = (r: number, inset = 0) =>
  Array.from({ length: 6 })
    .map((_, i) => {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      return `${(r + (r - inset) * Math.cos(a)).toFixed(1)}px ${(r + (r - inset) * Math.sin(a)).toFixed(1)}px`;
    })
    .join(",");

const Hex: React.FC<{ b: FBadge; f: number }> = ({ b, f }) => {
  const o = interpolate(f, [b.inF, b.inF + 14], [0, 1], clamp);
  if (o <= 0) return null;
  const R = 112;
  const x = b.x ?? 1610;
  const y = b.y ?? 660;
  return (
    <div style={{ position: "absolute", left: x - R, top: y - R, width: R * 2, opacity: o, transform: `translateY(${(1 - o) * 16}px)`, filter: "drop-shadow(0 8px 16px rgba(0,0,0,0.35))" }}>
      <div style={{ position: "relative", width: R * 2, height: R * 2, clipPath: `polygon(${hexPoly(R)})`, background: MC.label }}>
        <div style={{ position: "absolute", inset: 0, clipPath: `polygon(${hexPoly(R, 6)})`, background: "#e9e2d2" }}>
          <Img src={staticFile(b.src)} style={{ width: R * 2, height: R * 2, objectFit: "cover", filter: "sepia(0.2) contrast(1.05)" }} />
        </div>
      </div>
      <div style={{ position: "absolute", left: R - 150, top: R * 2 + 10, width: 300, background: MC.water, border: "1.5px solid rgba(245,242,235,0.35)", padding: "8px 10px 9px", textAlign: "center" }}>
        <div style={{ fontFamily: MAP_FONT, fontWeight: 700, fontSize: 25, letterSpacing: "0.04em", color: MC.title, textTransform: "uppercase", lineHeight: 1.05 }}>{b.title}</div>
        {b.sub ? <div style={{ fontFamily: MAP_FONT, fontWeight: 500, fontSize: 16, letterSpacing: "0.08em", color: "rgba(245,242,235,0.75)", textTransform: "uppercase", marginTop: 3 }}>{b.sub}</div> : null}
        {b.credit ? <div style={{ fontFamily: MAP_FONT, fontWeight: 500, fontSize: 12, color: "rgba(245,242,235,0.55)", marginTop: 4 }}>{b.credit}</div> : null}
      </div>
    </div>
  );
};

export const MapFlat: React.FC<{
  cams: FCam[];
  regions?: FRegion[];
  labels?: FLabel[];
  routes?: FRoute[];
  title?: FTitle;
  badge?: FBadge;
  caption?: string;
}> = ({ cams, regions = [], labels = [], routes = [], title, badge, caption = "Map: Natural Earth vectors & relief (public domain) · ancient territories: approximate extents" }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const cam = camAt(cams, frame);
  // a slow drift on top of the keyed camera: never fully still
  const drift = interpolate(frame, [0, durationInFrames], [0, 1], clamp);
  const z = cam.zoom * (1 + 0.035 * drift);
  const [cx, cy] = proj(cam.lon, cam.lat);
  const g = `translate(960 540) scale(${z}) translate(${-cx} ${-cy})`;
  const ink = (inF: number, d = 26) => interpolate(frame, [inF, inF + d], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const hatchS = 1 / z;

  return (
    <AbsoluteFill style={{ background: MC.water, overflow: "hidden" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <pattern id="hatchP" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform={`scale(${hatchS}) rotate(45)`}>
            <line x1={0} y1={0} x2={0} y2={7} stroke={MC.hatch} strokeWidth={1.6} strokeOpacity={0.55} />
          </pattern>
          <pattern id="hatchA" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform={`scale(${hatchS}) rotate(-45)`}>
            <line x1={0} y1={0} x2={0} y2={7} stroke="#14303b" strokeWidth={1.6} strokeOpacity={0.5} />
          </pattern>
          <pattern id="hatchS" width={9} height={9} patternUnits="userSpaceOnUse" patternTransform={`scale(${hatchS}) rotate(45)`}>
            <line x1={0} y1={0} x2={0} y2={9} stroke="#5d5043" strokeWidth={1.1} strokeOpacity={0.28} />
          </pattern>
          <clipPath id="landClip">
            <path d={P.land} transform={g} />
          </clipPath>
          <filter id="mono">
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <g transform={g}>
          <path d={P.land} fill={MC.land} />
        </g>
        {/* very soft hillshade, only on land */}
        <g clipPath="url(#landClip)" style={{ mixBlendMode: "multiply" }} opacity={0.26}>
          <g transform={g}>
            <image href={staticFile("map/relief_portolan.jpg")} x={relief.x} y={relief.y} width={relief.width} height={relief.height} filter="url(#mono)" preserveAspectRatio="none" />
          </g>
        </g>
        <g transform={g}>
          {/* territories */}
          {regions.map((r, i) => {
            const d = r.region ? REGION_D[r.region] : r.name ? COUNTRY[r.name] : undefined;
            if (!d) return null;
            const fo = ink(r.inF + 10, 22);
            const draw = ink(r.inF, 32);
            const dash = { pathLength: 1, fill: "none", vectorEffect: "non-scaling-stroke" as const, strokeLinejoin: "round" as const };
            if (r.role === "accent") {
              return (
                <g key={`r${i}`}>
                  <path d={d} fill={MC.accent} fillOpacity={0.78 * fo} />
                  <path d={d} fill="url(#hatchA)" opacity={fo} />
                  <path d={d} {...dash} stroke={MC.accentEdge} strokeWidth={2.2} strokeDasharray={`${draw} 1`} />
                </g>
              );
            }
            if ((r.role ?? "primary") === "primary") {
              return (
                <g key={`r${i}`}>
                  <path d={d} fill={MC.crimson} fillOpacity={0.82 * fo} />
                  <path d={d} fill="url(#hatchP)" opacity={fo} />
                  <path d={d} {...dash} stroke={MC.crimsonEdge} strokeWidth={2.2} strokeDasharray={`${draw} 1`} />
                </g>
              );
            }
            return (
              <g key={`r${i}`}>
                <path d={d} fill="rgba(110,98,84,0.16)" opacity={fo} />
                <path d={d} fill="url(#hatchS)" opacity={fo} />
                <path d={d} fill="none" vectorEffect="non-scaling-stroke" stroke="#3a3128" strokeWidth={1.6} strokeDasharray="7 5" opacity={draw} />
              </g>
            );
          })}
          <path d={P.borders} fill="none" stroke={MC.border} strokeOpacity={0.75} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
          <path d={P.rivers} fill="none" stroke={MC.river} strokeOpacity={0.85} strokeWidth={1.3} vectorEffect="non-scaling-stroke" />
          <path d={P.lakes} fill={MC.water} stroke={MC.coast} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
          <path d={P.land} fill="none" stroke={MC.coast} strokeOpacity={0.9} strokeWidth={1.1} vectorEffect="non-scaling-stroke" />
          {/* routes: dashed, curved, drawn on, with an arrowhead */}
          {routes.map((rt, i) => {
            const pts = rt.pts.map(([lo, la]) => proj(lo, la));
            const d = curvePath(pts, rt.bend ?? 0.18);
            const p = ink(rt.inF, rt.dur ?? 46);
            if (p <= 0) return null;
            const col = rt.color ?? MC.label;
            const [x1, y1] = pts[pts.length - 1];
            const [x0, y0] = pts[pts.length - 2];
            const ang = Math.atan2(y1 - y0, x1 - x0);
            const ah = 16 / z;
            return (
              <g key={`rt${i}`}>
                <mask id={`rm${i}`} maskUnits="userSpaceOnUse">
                  <path d={d} stroke="#fff" strokeWidth={10 / z} fill="none" pathLength={1} strokeDasharray={`${p} 1`} />
                </mask>
                <path d={d} fill="none" stroke={col} strokeWidth={2.6} vectorEffect="non-scaling-stroke" strokeDasharray="9 7" strokeDashoffset={-frame * 0.9} strokeLinecap="round" mask={`url(#rm${i})`} />
                {p > 0.97 ? (
                  <path d={`M${x1} ${y1} L${x1 - ah * Math.cos(ang - 0.42)} ${y1 - ah * Math.sin(ang - 0.42)} L${x1 - ah * Math.cos(ang + 0.42)} ${y1 - ah * Math.sin(ang + 0.42)} Z`} fill={col} />
                ) : null}
              </g>
            );
          })}
        </g>
        {/* labels in screen units, so type stays crisp at any zoom */}
        {labels.map((l, i) => {
          const [bx, by] = proj(l.lon, l.lat);
          const x = 960 + (bx - cx) * z;
          const y = 540 + (by - cy) * z;
          const o = ink(l.inF, 12);
          if (o <= 0) return null;
          const k = l.kind ?? "region";
          const size = l.size ?? (k === "region" ? 40 : k === "country" ? 30 : k === "city" || k === "capital" ? 26 : 22);
          const common = { opacity: o, fontFamily: MAP_FONT } as const;
          if (k === "city" || k === "capital") {
            return (
              <g key={`l${i}`} transform={`translate(${x} ${y})`} style={common}>
                <text x={0} y={size * 0.36} textAnchor="middle" fontSize={size * 0.95} fill={MC.label} stroke={MC.land} strokeWidth={4} strokeLinejoin="round" paintOrder="stroke">★</text>
                <text x={l.anchor === "end" ? -size * 0.7 : size * 0.7} y={size * 0.34} textAnchor={l.anchor === "end" ? "end" : "start"} fontWeight={700} fontSize={size} fill={MC.label} stroke={MC.land} strokeWidth={7} strokeLinejoin="round" paintOrder="stroke">
                  {l.text}
                </text>
                {l.sub ? (
                  <text x={l.anchor === "end" ? -size * 0.7 : size * 0.7} y={size * 1.2} textAnchor={l.anchor === "end" ? "end" : "start"} fontWeight={500} fontSize={size * 0.68} fill={MC.labelSoft} stroke={MC.land} strokeWidth={5} strokeLinejoin="round" paintOrder="stroke">
                    {l.sub}
                  </text>
                ) : null}
              </g>
            );
          }
          const italic = k === "water" || k === "river" || k === "sea";
          const lines = l.text.split("\n");
          return (
            <g key={`l${i}`} transform={`translate(${x} ${y}) rotate(${l.rotate ?? 0})`} style={common}>
              {lines.map((ln, j) => (
                <text
                  key={j}
                  x={0}
                  y={(j - (lines.length - 1) / 2) * size * 1.02 + size * 0.34}
                  textAnchor={l.anchor ?? "middle"}
                  fontStyle={italic ? "italic" : "normal"}
                  fontWeight={k === "region" ? 800 : k === "country" ? 700 : 500}
                  fontSize={size}
                  letterSpacing={k === "region" || k === "country" ? size * 0.04 : 0}
                  fill={k === "sea" ? "rgba(245,242,235,0.8)" : k === "country" ? "#3b342d" : MC.label}
                  stroke={k === "sea" ? "none" : MC.land}
                  strokeWidth={k === "region" ? 8 : 6}
                  strokeOpacity={k === "region" ? 0.85 : 1}
                  strokeLinejoin="round"
                  paintOrder="stroke"
                >
                  {k === "region" || k === "country" ? ln.toUpperCase() : ln}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
      {/* paper grain over everything */}
      <Img src={staticFile("fx/paper.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "multiply", opacity: 0.22 }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 75% at 50% 50%, rgba(0,0,0,0) 60%, rgba(6,10,14,0.35) 100%)" }} />
      {title ? <AbsoluteFill style={{ background: "radial-gradient(ellipse 72% 58% at 0% 0%, rgba(11,19,27,0.9) 0%, rgba(11,19,27,0.66) 42%, rgba(11,19,27,0) 100%)" }} /> : null}
      {title ? <MapTitle t={title} f={frame} /> : null}
      {badge ? <Hex b={badge} f={frame} /> : null}
      <div style={{ position: "absolute", right: 40, bottom: 26, fontFamily: MAP_FONT, fontWeight: 500, fontSize: 15, letterSpacing: "0.04em", color: "rgba(245,242,235,0.8)", background: "rgba(15,26,36,0.82)", padding: "3px 10px" }}>{caption}</div>
    </AbsoluteFill>
  );
};

const MapTitle: React.FC<{ t: FTitle; f: number }> = ({ t, f }) => {
  const i0 = t.inF ?? 4;
  const o = (d: number) => interpolate(f, [i0 + d, i0 + d + 12], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: 64, top: 52, maxWidth: 820, textShadow: "0 2px 14px rgba(5,10,14,0.85)" }}>
      <div style={{ fontFamily: MAP_FONT, fontWeight: 800, fontSize: 64, lineHeight: 0.96, letterSpacing: "0.01em", color: MC.title, textTransform: "uppercase", opacity: o(0), transform: `translateY(${(1 - o(0)) * 14}px)` }}>{t.title.split("→").map((part, i, arr) => (
          <React.Fragment key={i}>
            {part}
            {i < arr.length - 1 ? (
              <svg width={58} height={40} viewBox="0 0 58 40" style={{ verticalAlign: "-2px", margin: "0 10px" }}>
                <path d="M2 20 H46 M32 6 L50 20 L32 34" stroke={MC.title} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : null}
          </React.Fragment>
        ))}</div>
      {t.sub ? <div style={{ fontFamily: MAP_FONT, fontWeight: 500, fontSize: 28, color: "rgba(245,242,235,0.86)", marginTop: 8, opacity: o(6) }}>{t.sub}</div> : null}
      {t.tag ? (
        <div style={{ display: "inline-block", marginTop: 16, fontFamily: MAP_FONT, fontWeight: 700, fontSize: 18, letterSpacing: "0.1em", color: MC.title, border: `1.6px solid rgba(245,242,235,0.75)`, borderRadius: 999, padding: "3px 14px", opacity: o(10) }}>
          {t.tag.toUpperCase()}
        </div>
      ) : null}
    </div>
  );
};
