import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { CityPin, HandCircle, HandNote, MapLabel, MarkerRoute, smooth } from "../../components/Annotations";
import { PaperMap } from "../../components/PaperMap";
import { SatelliteMap } from "../../components/SatelliteMap";
import { SfxName } from "../../components/Sfx";
import { Camera, cameraAt, CamKey, distanceKm, LonLat, PLACES, Projector } from "../../lib/geo";
import { colors, fonts } from "../../theme";
import { Cue, useLocalFrame, useShot, useT } from "../shot";
import { F, prog } from "../time";

export type Place = LonLat | keyof typeof PLACES | keyof typeof MORE_PLACES;

/** Extra places used across the episode (approximate first-century sites). */
export const MORE_PLACES = {
  egypt: [31.2, 27.5] as LonLat,
  syria: [37.5, 34.8] as LonLat,
  mesopotamia: [43.5, 33.6] as LonLat,
  babylon: [44.42, 32.54] as LonLat,
  nineveh: [43.15, 36.36] as LonLat,
  persepolis: [52.89, 29.93] as LonLat,
  macedonia: [22.5, 40.6] as LonLat,
  antioch: [36.16, 36.2] as LonLat,
  damascus: [36.29, 33.51] as LonLat,
  alexandria: [29.92, 31.2] as LonLat,
  masada: [35.3536, 31.3156] as LonLat,
  herodium: [35.2416, 31.6658] as LonLat,
  machaerus: [35.6256, 31.5622] as LonLat,
  jericho: [35.444, 31.856] as LonLat,
  sepphoris: [35.2795, 32.7528] as LonLat,
  bethsaida: [35.6306, 32.9106] as LonLat,
  chorazin: [35.5638, 32.9114] as LonLat,
  magdala: [35.5156, 32.8247] as LonLat,
  tiberias: [35.5378, 32.7922] as LonLat,
  samaria: [35.1925, 32.2775] as LonLat,
  gerizim: [35.2733, 32.1994] as LonLat,
  shechem: [35.2847, 32.2136] as LonLat,
  bethphage: [35.2526, 31.7815] as LonLat,
  solomonsPools: [35.1681, 31.6889] as LonLat,
  antonia: [35.2338, 31.7804] as LonLat,
  upperRoom: [35.2290, 31.7716] as LonLat,
  caiaphas: [35.2298, 31.7722] as LonLat,
  gardenTomb: [35.2302, 31.7838] as LonLat,
  damascusGate: [35.2302, 31.7815] as LonLat,
  kidron: [35.2378, 31.7765] as LonLat,
  caesareaPhilippi: [35.6946, 33.2486] as LonLat,
};

export const P = (p: Place): LonLat => (typeof p === "string" ? ((PLACES as Record<string, LonLat>)[p] ?? (MORE_PLACES as Record<string, LonLat>)[p]) : p);

export type MapCamKey = Camera & { t: number; ease?: (x: number) => number };
export type MapPin = { at: number; p: Place; label: string; sub?: string; side?: "right" | "left" | "top" | "bottom"; color?: string; size?: number; out?: number; sfx?: SfxName | null; pulse?: boolean };
export type MapRoute = { at: number; dur: number; pts: Place[]; color?: string; dashed?: boolean; width?: number; arrow?: boolean; out?: number; curve?: number; sfx?: SfxName | null; label?: { text: string; at?: number; dx?: number; dy?: number; size?: number } };
export type MapArea = { at: number; dur?: number; poly: Place[]; fill?: string; stroke?: string; out?: number; label?: string; labelAt?: Place; labelSize?: number; labelColor?: string; hatch?: boolean };
export type MapText = { at: number; p: Place; text: string; size?: number; italic?: boolean; color?: string; rotate?: number; out?: number };
export type MapNote = { at: number; p: Place; text: string; dx?: number; dy?: number; size?: number; color?: string; rotate?: number; out?: number };
export type MapCircle = { at: number; p: Place; r: number; ry?: number; dur?: number; color?: string; out?: number };
export type MapCounter = { at: number; dur: number; xy: [number, number]; from?: number; to: number; unit: string; label?: string; out?: number; size?: number };

/**
 * Cinematic paper map. Everything is timed in chapter seconds, so cues can be
 * written as W("c1_02", "Egypt") — the exact moment the word is spoken.
 */
export const MapShot: React.FC<{
  cam: MapCamKey[];
  pins?: MapPin[];
  routes?: MapRoute[];
  areas?: MapArea[];
  labels?: MapText[];
  notes?: MapNote[];
  circles?: MapCircle[];
  counters?: MapCounter[];
  /** Night grade keyframes: [time, amount 0..1]. */
  night?: [number, number][];
  /** Continuous slow zoom drift per second, keeps the frame alive. */
  drift?: number;
  overlay?: (project: Projector, cam: Camera, t: number) => React.ReactNode;
  under?: (project: Projector, cam: Camera, t: number) => React.ReactNode;
  children?: React.ReactNode;
  paper?: number;
  /** "satellite": real Sentinel-2 imagery instead of the paper map (same overlays). */
  base?: "paper" | "satellite";
  /** Satellite only: slow roll of the whole frame, degrees per second. */
  roll?: number;
}> = ({ cam: keys, pins = [], routes = [], areas = [], labels = [], notes = [], circles = [], counters = [], night, drift = 0.01, overlay, under, children, paper, base: baseKind = "paper", roll = 0 }) => {
  const sat = baseKind === "satellite";
  const Base = sat ? SatelliteMap : PaperMap;
  const t = useT();
  const { start } = useShot();
  const lf = useLocalFrame();
  const frameKeys: CamKey[] = keys.map((k) => ({ ...k, t: k.t * 30 }));
  const base = cameraAt(t * 30, frameKeys);
  const cam = { ...base, zoom: base.zoom + (t - start) * drift };
  const nightV = night ? interpolate(t, night.map((n) => n[0]), night.map((n) => n[1]), { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const vis = (at: number, out?: number, fade = 0.35) => Math.min(prog(t, at, fade), out === undefined ? 1 : 1 - prog(t, out, fade));

  return (
    <AbsoluteFill>
      <AbsoluteFill style={roll ? { transform: `rotate(${((t - start) * roll).toFixed(3)}deg)` } : undefined}>
      <Base
        cam={cam}
        paper={paper ?? (sat ? 0.16 : 0.32)}
        overlay={(project) => {
          const toXY = (p: Place) => project(P(p));
          return (
            <>
              {nightV > 0 && !sat ? <AbsoluteFill style={{ background: `rgba(12,20,50,${0.8 * nightV})`, mixBlendMode: "multiply" }} /> : null}
              {under ? under(project, cam, t) : null}
              <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
                <defs>
                  <pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                    <line x1="0" y1="0" x2="0" y2="14" stroke={colors.red} strokeWidth="4" strokeOpacity="0.55" />
                  </pattern>
                </defs>
                {areas.map((a, i) => {
                  const v = vis(a.at, a.out, a.dur ?? 0.6);
                  if (v <= 0) return null;
                  const pts = a.poly.map(toXY);
                  const d = pts.map((q, j) => `${j ? "L" : "M"}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join("") + "Z";
                  return (
                    <g key={i} opacity={v}>
                      <path d={d} fill={a.hatch ? "url(#hatch)" : (a.fill ?? "rgba(200,48,42,0.22)")} stroke={a.stroke ?? colors.redDeep} strokeWidth={3.5} strokeDasharray="10 7" strokeLinejoin="round" />
                    </g>
                  );
                })}
              </svg>
              {areas.map((a, i) => {
                if (!a.label) return null;
                const v = vis(a.at + 0.3, a.out);
                if (v <= 0) return null;
                const [x, y] = toXY(a.labelAt ?? a.poly[0]);
                return <MapLabel key={`al${i}`} x={x} y={y} text={a.label} opacity={v} size={a.labelSize ?? 34} italic={false} color={a.labelColor ?? colors.redDeep} />;
              })}
              {labels.map((l, i) => {
                const v = vis(l.at, l.out, 0.6);
                if (v <= 0) return null;
                const [x, y] = toXY(l.p);
                return <MapLabel key={`l${i}`} x={x} y={y} text={l.text} opacity={v} size={l.size ?? 30} italic={l.italic ?? true} color={l.color} rotate={l.rotate} />;
              })}
              {routes.map((r, i) => {
                const v = r.out === undefined ? 1 : 1 - prog(t, r.out, 0.4);
                if (v <= 0) return null;
                let pts = r.pts.map(toXY) as [number, number][];
                if (r.curve && pts.length === 2) {
                  const [a, b] = pts;
                  const mxp = (a[0] + b[0]) / 2 - (b[1] - a[1]) * r.curve;
                  const myp = (a[1] + b[1]) / 2 + (b[0] - a[0]) * r.curve;
                  pts = [a, [mxp, myp], b];
                }
                const sm = smooth(pts, 12);
                const p = prog(t, r.at, r.dur, Easing.inOut(Easing.quad));
                const end = sm[sm.length - 1];
                const lab = r.label;
                return (
                  <div key={`r${i}`} style={{ position: "absolute", inset: 0, opacity: v }}>
                    <MarkerRoute points={sm} progress={p} color={r.color ?? colors.red} dashed={r.dashed} width={r.width ?? 7} arrow={r.arrow ?? true} />
                    {lab ? (
                      <div
                        style={{
                          position: "absolute", left: end[0] + (lab.dx ?? 0), top: end[1] + (lab.dy ?? -50), translate: "-50% -50%",
                          fontFamily: fonts.label, fontWeight: 700, fontSize: lab.size ?? 34, letterSpacing: 3, color: colors.paper,
                          background: r.color ?? colors.red, padding: "4px 14px", whiteSpace: "nowrap",
                          opacity: prog(t, lab.at ?? r.at + r.dur * 0.85, 0.3), boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                        }}
                      >
                        {lab.text}
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {circles.map((c, i) => {
                const v = c.out === undefined ? 1 : 1 - prog(t, c.out, 0.3);
                const [x, y] = toXY(c.p);
                return v > 0 ? (
                  <div key={`c${i}`} style={{ position: "absolute", inset: 0, opacity: v }}>
                    <HandCircle x={x} y={y} rx={c.r} ry={c.ry ?? c.r * 0.8} progress={prog(t, c.at, c.dur ?? 0.7)} color={c.color} />
                  </div>
                ) : null;
              })}
              {pins.map((p, i) => {
                const v = p.out === undefined ? 1 : 1 - prog(t, p.out, 0.3);
                if (v <= 0) return null;
                const [x, y] = toXY(p.p);
                return (
                  <div key={`p${i}`} style={{ position: "absolute", inset: 0, opacity: v }}>
                    <CityPin x={x} y={y} label={p.label} sub={p.sub} at={lf(p.at)} side={p.side} color={p.color} size={p.size ?? 0.85} pulse={p.pulse} />
                  </div>
                );
              })}
              {notes.map((n, i) => {
                const v = n.out === undefined ? 1 : 1 - prog(t, n.out, 0.3);
                if (v <= 0) return null;
                const [x, y] = toXY(n.p);
                return (
                  <div key={`n${i}`} style={{ position: "absolute", inset: 0, opacity: v }}>
                    <HandNote x={x + (n.dx ?? 30)} y={y + (n.dy ?? -80)} text={n.text} at={lf(n.at)} size={n.size ?? 50} color={n.color} rotate={n.rotate} />
                  </div>
                );
              })}
              {overlay ? overlay(project, cam, t) : null}
            </>
          );
        }}
        {...(sat ? { night: nightV } : {})}
      />
      </AbsoluteFill>
      {counters.map((c, i) => {
        const v = Math.min(prog(t, c.at, 0.3), c.out === undefined ? 1 : 1 - prog(t, c.out, 0.3));
        if (v <= 0) return null;
        const n = interpolate(t, [c.at, c.at + c.dur], [c.from ?? 0, c.to], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
        return (
          <div key={`k${i}`} style={{ position: "absolute", left: c.xy[0], top: c.xy[1], opacity: v, translate: "-50% -50%", textAlign: "center" }}>
            <div style={{ background: colors.ink, color: colors.paper, padding: "10px 26px", boxShadow: "0 10px 30px rgba(0,0,0,0.45)" }}>
              <span style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: c.size ?? 76, fontVariantNumeric: "tabular-nums" }}>
                {Math.round(n).toLocaleString("en-US")}
              </span>
              <span style={{ fontFamily: fonts.label, fontSize: (c.size ?? 76) * 0.5, marginLeft: 10, color: colors.gold }}>{c.unit}</span>
            </div>
            {c.label ? <div style={{ fontFamily: fonts.type, fontSize: 28, color: colors.ink, background: colors.paper, padding: "4px 12px", marginTop: 6, display: "inline-block" }}>{c.label}</div> : null}
          </div>
        );
      })}
      {children}
      {/* Sound: pins pop, routes scratch, areas thud. */}
      {pins.map((p, i) => (p.sfx === null ? null : <Cue key={`sp${i}`} at={p.at} sfx={p.sfx ?? "pop"} vol={0.55} />))}
      {routes.map((r, i) => (r.sfx === null ? null : <Cue key={`sr${i}`} at={r.at} sfx={r.sfx ?? (r.dur > 1.6 ? "marker_long" : "marker")} vol={0.5} />))}
      {areas.map((a, i) => <Cue key={`sa${i}`} at={a.at} sfx="paper" vol={0.35} />)}
      {counters.map((c, i) => <Cue key={`sc${i}`} at={c.at} sfx="tick" vol={0.5} />)}
    </AbsoluteFill>
  );
};

/** Distance helper for labels. */
export const km = (a: Place, b: Place) => Math.round(distanceKm(P(a), P(b)));
export { F };
