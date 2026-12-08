/**
 * Editorial map, after the Johnny Harris-style references:
 *  - a flat map seen through a tilted lens (CSS 3D perspective; no 3D engine), so the camera "flies"
 *  - Natural Earth shaded relief under crisp Natural Earth vectors, paper fibre multiplied on top
 *  - territories draw on with a crisp glowing border, then fill with a translucent jewel tone (relief stays visible)
 *  - routes draw with marching dashes and a glowing head; labels type themselves out
 *  - hexagon photo callouts (real, credited photos) with a nameplate and a leader line to their place
 *  - a real-distance scale readout, vignette, and (globally) film grain
 * All geography is real data at exact coordinates; nothing here is invented terrain.
 */
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { geoMercator, geoPath } from "d3-geo";
import type { FeatureCollection } from "geojson";
import geo from "../data/geo/neareast.json";
import relief from "../data/relief.json";
import territoryGeo from "../data/territories.geo.json";
import { assets } from "../data";
import { MODERN_COLORS, TERRITORIES, VOICE_COLORS, Voice2, lighten } from "../data/territories";
import { C, F } from "../theme";
import { clamp, CreditScrim, easeOut } from "./primitives";

// Base projection: the Near East window (lon 24–56, lat 20–42) fitted to 1920x1080 at zoom 1.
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
const COUNTRY: Record<string, string> = Object.fromEntries(
  layers.countries.features.map((f) => [String((f.properties as { NAME?: string })?.NAME), path(f) ?? ""]),
);
const proj = (lon: number, lat: number) => projection([lon, lat]) as [number, number];
const UNITS_PER_DEG = (projection.scale() * Math.PI) / 180;

// ---- the tilted lens (kept in sync with the CSS below by project())
const PERSP = 2200;
const ORIGIN_Y = 620; // tilt pivot, a little below centre
const PLANE_SCALE = 1.12; // covers the frame edges once tilted
const deg = (d: number) => (d * Math.PI) / 180;

/** Plane coordinates → screen, mirroring `perspective` + `scale() rotateX() rotateZ()` exactly. */
const project = (x: number, y: number, tilt: number, bearing = 0): [number, number] => {
  const t = deg(tilt);
  const b = deg(bearing);
  const qx = x - 960;
  const qy = y - ORIGIN_Y;
  const px = qx * Math.cos(b) - qy * Math.sin(b);
  const py = qx * Math.sin(b) + qy * Math.cos(b);
  const X = 960 + PLANE_SCALE * px;
  const Y = ORIGIN_Y + PLANE_SCALE * py * Math.cos(t);
  const Z = py * Math.sin(t);
  const f = PERSP / (PERSP - Z);
  return [960 + (X - 960) * f, 540 + (Y - 540) * f];
};

/** Camera key: position + zoom, and optionally pitch (tilt, degrees) and bearing (degrees, + = clockwise). */
export type Cam = { f: number; lon: number; lat: number; zoom: number; tilt?: number; bearing?: number };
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
/**
 * A territory that draws on with a bright glowing border, then fills with a translucent jewel tone.
 * `name` = a modern country (exact Natural Earth border); `region` = an ancient territory
 * (approximate extent, see data/territories.ts). Colour: the territory's own jewel tone, else MODERN_COLORS, else `voice`.
 */
export type MapHighlight = { name?: string; region?: keyof typeof TERRITORIES; voice?: Voice2; inF: number; outF?: number };

const TERR_GEO = territoryGeo as unknown as Record<string, GeoJSON.Feature>;
const REGION_D: Record<string, string> = Object.fromEntries(Object.keys(TERRITORIES).map((k) => [k, path(TERR_GEO[k]) ?? ""]));
/** A real photo in a hexagon, linked to its place on the map. x/y = hexagon centre on screen. */
export type MapCallout = { id: string; lon: number; lat: number; x: number; y: number; title: string; sub: string; inF: number; outF?: number };

const EASE_CAM = Easing.bezier(0.65, 0, 0.35, 1);

const cameraAt = (cams: Cam[], f: number): Cam => {
  if (f <= cams[0].f) return cams[0];
  for (let i = 0; i < cams.length - 1; i++) {
    const a = cams[i];
    const b = cams[i + 1];
    if (f <= b.f) {
      const p = interpolate(f, [a.f, b.f], [0, 1], { ...clamp, easing: EASE_CAM });
      return {
        f,
        lon: a.lon + (b.lon - a.lon) * p,
        lat: a.lat + (b.lat - a.lat) * p,
        zoom: Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * p),
        tilt: a.tilt === undefined && b.tilt === undefined ? undefined : (a.tilt ?? 12) + ((b.tilt ?? a.tilt ?? 12) - (a.tilt ?? 12)) * p,
        bearing: (a.bearing ?? 0) + ((b.bearing ?? a.bearing ?? 0) - (a.bearing ?? 0)) * p,
      };
    }
  }
  return cams[cams.length - 1];
};

/** Catmull-Rom through the route points, sampled; the first `p` of it is returned. */
const routeSamples = (pts: Array<[number, number]>, p: number) => {
  const out: Array<[number, number]> = [];
  const n = 24;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, cc: number, d: number) =>
        0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  const keep = Math.max(1, Math.round(out.length * p));
  return out.slice(0, keep);
};

/** Text that types itself out, with a block caret while typing. */
const Typed: React.FC<{ text: string; frame: number; inF: number; cps?: number; style: React.CSSProperties }> = ({ text, frame, inF, cps = 40, style }) => {
  const n = Math.max(0, Math.min(text.length, Math.floor(((frame - inF) * cps) / 30)));
  const typing = n < text.length;
  return (
    <span style={{ whiteSpace: "nowrap", ...style }}>
      {text.slice(0, n)}
      <span style={{ opacity: typing && n > 0 ? 0.9 : 0, background: style.color as string, display: "inline-block", width: "0.5em", height: "0.85em", marginLeft: 2, verticalAlign: "-0.08em" }} />
    </span>
  );
};

const NICE_KM = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];

export const MapView: React.FC<{
  cams: Cam[];
  labels?: MapLabel[];
  glows?: MapGlow[];
  routes?: MapRoute[];
  highlights?: MapHighlight[];
  callouts?: MapCallout[];
  tilt?: number;
  caption?: string;
}> = ({
  cams,
  labels = [],
  glows = [],
  routes = [],
  highlights = [],
  callouts = [],
  tilt = 12,
  caption = "Map: Natural Earth relief & vectors (public domain) · modern borders dashed",
}) => {
  const frame = useCurrentFrame();
  const cam = cameraAt(cams, frame);
  const ancientShown = highlights.some((h) => h.region && frame >= h.inF);
  const captionText = !ancientShown
    ? caption
    : caption.includes("modern borders dashed")
      ? caption.replace("modern borders dashed", "ancient territories: approximate extents · modern borders dashed")
      : `${caption} · ancient territories: approximate extents`;
  // JH-style hold: while the camera sits, it keeps breathing — a slow pitch-down and a slight orbit
  const breathe = Math.sin(frame / 160);
  const tiltNow = (cam.tilt ?? tilt) + 1.2 * breathe;
  const bearingNow = (cam.bearing ?? 0) + 0.6 * Math.sin(frame / 230);
  const [cx, cy] = proj(cam.lon, cam.lat);
  const z = cam.zoom;
  const toPlane = (lon: number, lat: number): [number, number] => {
    const [x, y] = proj(lon, lat);
    return [960 + (x - cx) * z, 540 + (y - cy) * z];
  };
  const toScreen = (lon: number, lat: number) => {
    const [x, y] = toPlane(lon, lat);
    return project(x, y, tiltNow, bearingNow);
  };
  const vis = (inF: number, outF?: number) =>
    Math.min(
      interpolate(frame, [inF, inF + 14], [0, 1], { ...clamp, easing: easeOut }),
      outF === undefined ? 1 : interpolate(frame, [outF, outF + 12], [1, 0], clamp),
    );
  // territory highlights, computed once for the fill pass (under the water) and the border pass (over it)
  const HL = highlights.flatMap((h, i) => {
    const t = h.region ? TERRITORIES[h.region] : undefined;
    const d = t ? REGION_D[h.region as string] : h.name ? COUNTRY[h.name] : undefined;
    if (!d) return [];
    const base = t?.color ?? (h.name ? MODERN_COLORS[h.name] : undefined) ?? VOICE_COLORS[h.voice ?? "judah"];
    const draw = interpolate(frame, [h.inF, h.inF + 36], [0, 1], { ...clamp, easing: easeOut });
    const fill = interpolate(frame, [h.inF + 18, h.inF + 46], [0, 1], { ...clamp, easing: easeOut });
    const out = h.outF === undefined ? 1 : interpolate(frame, [h.outF, h.outF + 14], [1, 0], clamp);
    const pulse = 0.85 + 0.15 * Math.sin((frame - h.inF) / 18);
    const dash = { pathLength: 1, strokeDasharray: `${draw} 1`, strokeLinejoin: "round" as const, strokeLinecap: "round" as const, vectorEffect: "non-scaling-stroke" as const, fill: "none" };
    const fo = fill * out;
    return [{ i, d, base, out, pulse, dash, fo }];
  });
  const groupT = `translate(960 540) scale(${z}) translate(${-cx} ${-cy})`;

  // real-distance scale readout at the camera centre
  const kmPerPx = (111.32 * Math.cos(deg(cam.lat))) / (UNITS_PER_DEG * z * PLANE_SCALE);
  const km = NICE_KM.reduce((best, k) => (k / kmPerPx <= 230 ? k : best), NICE_KM[0]);
  const barPx = km / kmPerPx;

  return (
    <AbsoluteFill style={{ background: "#050d22", overflow: "hidden" }}>
      {/* ---------------- the tilted plane: relief, vectors, highlights, routes, paper ---------------- */}
      <AbsoluteFill style={{ perspective: PERSP, perspectiveOrigin: "960px 540px" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 1920,
            height: 1080,
            transformOrigin: `960px ${ORIGIN_Y}px`,
            transform: `scale(${PLANE_SCALE}) rotateX(${tiltNow}deg) rotateZ(${bearingNow}deg)`,
          }}
        >
          {/* Natural Earth I shaded relief (public domain), reprojected to this exact projection by tools/make_relief.py */}
          <Img
            src={staticFile("map/relief.jpg")}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: relief.width,
              height: relief.height,
              transformOrigin: "0 0",
              transform: `translate(${960 + (relief.x - cx) * z}px, ${540 + (relief.y - cy) * z}px) scale(${z})`,
              maxWidth: "none",
            }}
          />
          <svg width={3920} height={2680} viewBox="-1000 -800 3920 2680" style={{ position: "absolute", left: -1000, top: -800, overflow: "visible" }}>
            <g transform={groupT}>
              <path d={P.land} fill="none" stroke="rgba(237,230,216,0.38)" strokeWidth={1.3} vectorEffect="non-scaling-stroke" />
              <path d={P.borders} fill="none" stroke="rgba(237,230,216,0.2)" strokeWidth={1} strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
              {HL.map(({ i, d, base, fo }) => (
                  <React.Fragment key={`hf${i}`}>
                    {/* translucent jewel tone blended into the relief (no group opacity: it would isolate the blend) */}
                    <path d={d} fill={base} fillOpacity={0.26 * fo} style={{ mixBlendMode: "multiply" }} />
                    <path d={d} fill={base} fillOpacity={0.42 * fo} style={{ mixBlendMode: "overlay" }} />
                    <path d={d} fill={base} fillOpacity={0.16 * fo} />
                  </React.Fragment>
              ))}
              {/* water sits above the fills: seas and lakes stay deep navy */}
              <path d={P.rivers} fill="none" stroke="#3f7fb8" strokeOpacity={0.85} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
              <path d={P.lakes} fill="#0b2148" stroke="rgba(150,190,235,0.55)" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
              {HL.map(({ i, d, base, out, pulse, dash }) => (
                  <g key={`hs${i}`} opacity={out}>
                    {/* bright, crisp glowing border, drawn on */}
                    <path d={d} {...dash} stroke={base} strokeOpacity={0.22 * pulse} strokeWidth={20} />
                    <path d={d} {...dash} stroke={lighten(base, 0.2)} strokeOpacity={0.5 * pulse} strokeWidth={8} />
                    <path d={d} {...dash} stroke={lighten(base, 0.62)} strokeWidth={2.6} />
                  </g>
              ))}
            </g>
            {glows.map((g, i) => {
              const [x, y] = toPlane(g.lon, g.lat);
              const o = vis(g.inF, g.outF);
              return (
                <g key={i} opacity={o}>
                  <defs>
                    <radialGradient id={`glow${i}`}>
                      <stop offset="0%" stopColor={g.color} stopOpacity={0.45} />
                      <stop offset="65%" stopColor={g.color} stopOpacity={0.12} />
                      <stop offset="100%" stopColor={g.color} stopOpacity={0} />
                    </radialGradient>
                  </defs>
                  <circle cx={x} cy={y} r={g.r * z} fill={`url(#glow${i})`} />
                </g>
              );
            })}
            {routes.map((r, i) => {
              const prog = interpolate(frame, [r.inF, r.inF + (r.dur ?? 60)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
              if (prog <= 0) return null;
              const pts = routeSamples(r.pts.map((p) => toPlane(p[0], p[1])), prog);
              const d = pts.map((p, k) => `${k ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
              const head = pts[pts.length - 1];
              const prev = pts[Math.max(0, pts.length - 3)];
              const ang = Math.atan2(head[1] - prev[1], head[0] - prev[0]);
              const glowC = "#ffc95c"; // routes are always luminous golden-white
              const core = "#fff4d8";
              const done = prog >= 0.999;
              const ah = 22; // arrowhead length
              const tri = `M ${head[0] + ah * 0.35 * Math.cos(ang)} ${head[1] + ah * 0.35 * Math.sin(ang)} L ${head[0] - ah * Math.cos(ang - 0.5)} ${head[1] - ah * Math.sin(ang - 0.5)} L ${head[0] - ah * 0.6 * Math.cos(ang)} ${head[1] - ah * 0.6 * Math.sin(ang)} L ${head[0] - ah * Math.cos(ang + 0.5)} ${head[1] - ah * Math.sin(ang + 0.5)} Z`;
              return (
                <g key={`r${i}`}>
                  <path d={d} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
                  <path d={d} fill="none" stroke={glowC} strokeOpacity={0.28} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
                  <path d={d} fill="none" stroke={glowC} strokeOpacity={0.5} strokeWidth={6.5} strokeDasharray="14 10" strokeDashoffset={-frame * 1.4} strokeLinecap="round" />
                  <path d={d} fill="none" stroke={core} strokeWidth={3} strokeDasharray="14 10" strokeDashoffset={-frame * 1.4} strokeLinecap="round" />
                  {done ? (
                    <>
                      <path d={tri} fill={glowC} opacity={0.35} stroke={glowC} strokeWidth={10} strokeLinejoin="round" />
                      <path d={tri} fill={core} stroke="rgba(0,0,0,0.35)" strokeWidth={1} strokeLinejoin="round" />
                    </>
                  ) : (
                    <>
                      <circle cx={head[0]} cy={head[1]} r={18} fill={glowC} opacity={0.3} />
                      <circle cx={head[0]} cy={head[1]} r={6.5} fill={core} />
                    </>
                  )}
                </g>
              );
            })}
          </svg>
          {/* paper fibre, multiplied, travelling with the map */}
          <Img
            src={staticFile("fx/paper.jpg")}
            style={{ position: "absolute", left: -240, top: -260, width: 2400, height: 1600, mixBlendMode: "multiply", opacity: 0.32, maxWidth: "none" }}
          />
        </div>
      </AbsoluteFill>

      {/* depth: dark falloff toward the far edge and the corners */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,8,10,0.55) 0%, rgba(5,8,10,0) 28%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)" }} />

      {/* ---------------- screen-space type: crisp, upright, placed through the same lens ---------------- */}
      {labels.map((l, i) => {
        const [x, y] = toScreen(l.lon, l.lat);
        const o = vis(l.inF, l.outF);
        if (o <= 0.001) return null;
        const halo = "0 1px 2px rgba(0,0,0,0.9), 0 0 14px rgba(0,0,0,0.75)";
        const style: React.CSSProperties =
          l.kind === "region"
            ? { fontFamily: F.serif, fontWeight: 700, fontSize: 50, letterSpacing: "0.2em", color: "#ffffff", textTransform: "uppercase", textShadow: "0 2px 3px rgba(0,0,0,0.85), 0 4px 18px rgba(0,0,0,0.7), 0 0 40px rgba(0,0,0,0.45)" }
            : l.kind === "water"
              ? { fontFamily: F.serifItalic, fontStyle: "italic", fontWeight: 500, fontSize: 32, letterSpacing: "0.04em", color: "#bcd8f2", textShadow: halo }
              : l.kind === "modern"
                ? { fontFamily: F.mono, fontWeight: 500, fontSize: 18, letterSpacing: "0.22em", color: "rgba(246,240,228,0.92)", textTransform: "uppercase", textShadow: "0 1px 2px rgba(0,0,0,1), 0 0 10px rgba(0,0,0,0.95), 0 0 22px rgba(0,0,0,0.8)" }
                : { fontFamily: F.sans, fontWeight: 600, fontSize: 28, letterSpacing: "0.01em", color: C.ink, textShadow: halo };
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, opacity: Math.min(1, o * 2) }}>
            {l.kind === "city" ? (
              <>
                {/* clean ringed marker: white ring, dark gap, white core */}
                <div style={{ position: "absolute", left: -12, top: -12, width: 24, height: 24, borderRadius: 12, border: "2.5px solid #ffffff", boxSizing: "border-box", background: "rgba(8,14,30,0.55)", boxShadow: "0 0 0 1.5px rgba(0,0,0,0.55), 0 2px 10px rgba(0,0,0,0.8), 0 0 14px rgba(255,255,255,0.25)" }} />
                <div style={{ position: "absolute", left: -4.5, top: -4.5, width: 9, height: 9, borderRadius: 5, background: "#ffffff" }} />
                <div style={{ position: "absolute", left: 18 + (l.dx ?? 0), top: -19 + (l.dy ?? 0) }}>
                  <Typed text={l.text} frame={frame} inF={l.inF} style={style} />
                </div>
              </>
            ) : (
              <div style={{ position: "absolute", translate: "-50% -50%", left: l.dx ?? 0, top: l.dy ?? 0 }}>
                <Typed text={l.text} frame={frame} inF={l.inF} cps={30} style={style} />
              </div>
            )}
          </div>
        );
      })}

      {callouts.map((c, i) => {
        const o = vis(c.inF, c.outF);
        if (o <= 0.001) return null;
        const [px, py] = toScreen(c.lon, c.lat);
        const R = 105;
        const a = assets[c.id];
        const line = interpolate(frame, [c.inF + 6, c.inF + 24], [0, 1], { ...clamp, easing: easeOut });
        const ex = c.x + (px - c.x) * line;
        const ey = c.y + (py - c.y) * line;
        return (
          <div key={`c${i}`} style={{ position: "absolute", inset: 0, opacity: o }}>
            <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
              <line x1={c.x} y1={c.y} x2={ex} y2={ey} stroke="rgba(237,230,216,0.85)" strokeWidth={2} />
              <circle cx={px} cy={py} r={5} fill={C.ink} opacity={line} />
            </svg>
            <div style={{ position: "absolute", left: c.x - R, top: c.y - R, width: 2 * R, height: 2 * R, filter: "drop-shadow(0 14px 22px rgba(0,0,0,0.7))", scale: String(0.9 + 0.1 * o) }}>
              <div style={{ position: "absolute", inset: 0, background: C.brass, clipPath: "polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)" }} />
              <div style={{ position: "absolute", inset: 5, clipPath: "polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)", overflow: "hidden" }}>
                <Img src={staticFile(a.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            </div>
            <div style={{ position: "absolute", left: c.x, top: c.y + R + 14, translate: "-50% 0px", textAlign: "center", padding: "10px 18px 11px", background: "rgba(11,10,9,0.9)", borderTop: `2px solid ${C.brass}`, boxShadow: "0 10px 24px rgba(0,0,0,0.6)", whiteSpace: "nowrap" }}>
              <div style={{ fontFamily: F.serif, fontWeight: 600, fontSize: 30, lineHeight: 1.05, color: C.ink }}>{c.title}</div>
              <div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 14, letterSpacing: "0.18em", textTransform: "uppercase", color: C.brass, marginTop: 6 }}>{c.sub}</div>
              <div style={{ fontFamily: F.mono, fontSize: 12, color: "rgba(237,230,216,0.6)", marginTop: 6 }}>{a.credit}</div>
            </div>
          </div>
        );
      })}

      {/* real-distance scale + centre coordinates, in the "data" voice (mono) */}
      <div style={{ position: "absolute", left: 120, bottom: 36, display: "flex", alignItems: "center", gap: 16, fontFamily: F.mono, fontSize: 15, letterSpacing: "0.14em", color: "rgba(237,230,216,0.75)", textShadow: "0 1px 4px #000" }}>
        <div style={{ width: barPx, height: 7, borderLeft: "1.5px solid", borderRight: "1.5px solid", borderBottom: "1.5px solid", borderColor: "rgba(237,230,216,0.75)" }} />
        <span>≈ {km} KM</span>
        <span style={{ color: "rgba(237,230,216,0.45)" }}>
          {cam.lat.toFixed(2)}°N · {cam.lon.toFixed(2)}°E
        </span>
      </div>
      <CreditScrim />
      <div style={{ position: "absolute", right: 40, bottom: 34, fontFamily: F.mono, fontSize: 14, letterSpacing: "0.08em", color: "rgba(237,230,216,0.8)" }}>{captionText}</div>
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
