import { geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-50m.json";
import type { LonLat } from "../data";
import { display } from "../fonts";
import { GOLD, HEIGHT, SCHEDULE, WIDTH, countryColor, viewAt } from "../timeline";

const topo = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const COUNTRIES = (feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>)
  .features as Feature<Geometry, { name: string }>[];
const GRATICULE = geoGraticule10();

export const GLOBE_CX = WIDTH / 2;
export const GLOBE_CY = 1210;
const VIEW_TOP = 660;
const VIEW_BOTTOM = 1780;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const arcLine = (a: LonLat, b: LonLat, t: number) => {
  const f = geoInterpolate(a, b);
  const n = Math.max(2, Math.round(48 * t));
  const coords = Array.from({ length: n + 1 }, (_, i) => f((i / n) * t));
  return { type: "LineString" as const, coordinates: coords };
};

export const Globe: React.FC = () => {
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

  return (
    <svg width={WIDTH} height={HEIGHT} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="ocean" cx="40%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#1a2550" />
          <stop offset="100%" stopColor="#0c1230" />
        </radialGradient>
        <radialGradient id="halo">
          <stop offset="80%" stopColor="#5b7cff" stopOpacity={0.28} />
          <stop offset="100%" stopColor="#5b7cff" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="white" stopOpacity={0} />
          <stop offset={60 / (VIEW_BOTTOM - VIEW_TOP)} stopColor="white" stopOpacity={1} />
          <stop offset={1 - 120 / (VIEW_BOTTOM - VIEW_TOP)} stopColor="white" stopOpacity={1} />
          <stop offset="1" stopColor="white" stopOpacity={0} />
        </linearGradient>
        <mask id="viewport">
          <rect x={0} y={VIEW_TOP} width={WIDTH} height={VIEW_BOTTOM - VIEW_TOP} fill="url(#fade)" />
        </mask>
      </defs>

      <g mask="url(#viewport)">
        <circle cx={GLOBE_CX} cy={GLOBE_CY} r={view.radius * 1.12} fill="url(#halo)" />
        <path d={path({ type: "Sphere" }) ?? ""} fill="url(#ocean)" />
        <path d={path(GRATICULE) ?? ""} fill="none" stroke="#ffffff" strokeOpacity={0.06} strokeWidth={1.2} />

        {COUNTRIES.map((c) => {
          const d = path(c);
          if (!d) return null;
          const { color, flash } = countryColor(c.properties.name, frame);
          return (
            <path
              key={c.properties.name + (c.id ?? "")}
              d={d}
              fill={color}
              stroke={flash > 0 ? "#fff6d8" : "#0c1230"}
              strokeOpacity={flash > 0 ? flash : 0.9}
              strokeWidth={flash > 0 ? 2.5 : 0.8}
              strokeLinejoin="round"
            />
          );
        })}

        {/* Route arcs, shown during their own beat */}
        {SCHEDULE.map((b) =>
          (b.arcs ?? []).map(([a, z], k) => {
            const start = b.birth - 8 + k * 10;
            if (frame < start) return null;
            const t = interpolate(frame, [start, start + 22], [0, 1], clamp);
            const opacity = interpolate(frame, [b.next - 10, b.next + 4], [1, 0], clamp);
            if (opacity <= 0) return null;
            const d = path(arcLine(a, z, t)) ?? "";
            return (
              <g key={`${b.index}-${k}`} opacity={opacity}>
                <path d={d} fill="none" stroke={GOLD} strokeOpacity={0.3} strokeWidth={14} strokeLinecap="round" />
                <path d={d} fill="none" stroke="#fff3c4" strokeWidth={4.5} strokeLinecap="round" />
              </g>
            );
          }),
        )}

        {/* Centre-of-gravity path */}
        {SCHEDULE.filter((b) => b.path && b.places).map((b) => {
          const pts = b.places!.map((p) => p.at);
          const segs = pts.slice(1).map((p, k) => {
            const start = b.birth + 6 + k * 18;
            const t = interpolate(frame, [start, start + 18], [0, 1], clamp);
            return frame < start ? "" : path(arcLine(pts[k], p, t)) ?? "";
          });
          return segs.map((d, k) => (
            <path
              key={`cog-${k}`}
              d={d}
              fill="none"
              stroke="#ffffff"
              strokeWidth={5}
              strokeDasharray="2 14"
              strokeLinecap="round"
            />
          ));
        })}

        {/* Places */}
        {SCHEDULE.map((b, j) =>
          (b.places ?? []).map((p, k) => {
            const start = b.birth + (b.path ? k * 18 : 2 + k * 6);
            if (frame < start || !visible(p.at)) return null;
            const xy = projection(p.at);
            if (!xy) return null;
            const pop = interpolate(frame, [start, start + 10], [0, 1], clamp);
            const ring = interpolate(frame, [start + 4, start + 34], [0, 1], clamp);
            const current = j === SCHEDULE.findIndex((s) => s.next > frame);
            const labelOpacity = b.path
              ? pop
              : interpolate(frame, [start + 4, start + 12, b.next, b.next + 10], [0, 1, 1, 0], clamp);
            const dotOpacity = current || b.path ? 1 : 0.55;
            const left = p.side ? p.side === "left" : xy[0] > WIDTH - 260;
            return (
              <g key={`${j}-${k}`}>
                {ring > 0 && ring < 1 ? (
                  <circle cx={xy[0]} cy={xy[1]} r={10 + ring * 46} fill="none" stroke="#ffffff" strokeWidth={3} opacity={1 - ring} />
                ) : null}
                <circle cx={xy[0]} cy={xy[1]} r={10 * pop} fill="#ffffff" stroke={GOLD} strokeWidth={4} opacity={dotOpacity} />
                <text
                  x={xy[0] + (left ? -20 : 20)}
                  y={xy[1] + 11}
                  textAnchor={left ? "end" : "start"}
                  fill="#ffffff"
                  stroke="#0b0d17"
                  strokeWidth={8}
                  paintOrder="stroke"
                  strokeLinejoin="round"
                  fontFamily={display}
                  fontWeight={600}
                  fontSize={34}
                  letterSpacing={1}
                  opacity={labelOpacity}
                >
                  {p.name.toUpperCase()}
                </text>
              </g>
            );
          }),
        )}
      </g>
    </svg>
  );
};
