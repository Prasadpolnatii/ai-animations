import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { CityPin, MapLabel, MarkerRoute, smooth } from "../../components/Annotations";
import { JerusalemCity } from "../../components/JerusalemCity";
import { Mood, Orbit, orbitCamera, project2D, regionPoint, RegionName, TerrainRegion } from "../../components/TerrainRegion";
import { LonLat } from "../../lib/geo";
import { colors, fonts } from "../../theme";
import { Cue, useLocalFrame, useShot, useT } from "../shot";
import { prog } from "../time";
import { P, Place } from "./MapShot";

export type OrbitKey = { t: number; target: Place; dist: number; az: number; el: number; fov?: number; ease?: (x: number) => number };

const lerp = (a: number, b: number, s: number) => a + (b - a) * s;

export const orbitAt = (t: number, keys: OrbitKey[]): Orbit => {
  const conv = (k: OrbitKey): Orbit => ({ target: P(k.target), dist: k.dist, az: k.az, el: k.el, fov: k.fov ?? 38 });
  if (t <= keys[0].t) return conv(keys[0]);
  const last = keys[keys.length - 1];
  if (t >= last.t) return conv(last);
  let i = 0;
  while (keys[i + 1].t < t) i++;
  const a = conv(keys[i]), b = conv(keys[i + 1]);
  const ease = keys[i + 1].ease ?? Easing.bezier(0.45, 0, 0.25, 1);
  const s = ease((t - keys[i].t) / (keys[i + 1].t - keys[i].t));
  let daz = b.az - a.az;
  if (daz > 180) daz -= 360;
  if (daz < -180) daz += 360;
  return {
    target: [lerp(a.target[0], b.target[0], s), lerp(a.target[1], b.target[1], s)],
    dist: Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), s)),
    az: a.az + daz * s,
    el: lerp(a.el, b.el, s),
    fov: lerp(a.fov, b.fov, s),
  };
};

export type TPin = { at: number; p: Place; label: string; sub?: string; side?: "right" | "left" | "top" | "bottom"; color?: string; size?: number; out?: number };
export type TRoute = { at: number; dur: number; pts: Place[]; color?: string; dashed?: boolean; width?: number; out?: number; lift?: number };
export type TArea = { at: number; poly: Place[]; fill?: string; stroke?: string; out?: number; label?: string };
export type TLabel = { at: number; p: Place; text: string; size?: number; italic?: boolean; color?: string; out?: number; lift?: number };
export type TBeacon = { at: number; p: Place; color?: string; height?: number; out?: number; width?: number };

/** Densify a lon/lat polyline so its projection hugs the terrain. */
const densify = (pts: LonLat[], n = 12) => {
  const out: LonLat[] = [];
  for (let i = 0; i < pts.length - 1; i++)
    for (let j = 0; j < n; j++) out.push([pts[i][0] + ((pts[i + 1][0] - pts[i][0]) * j) / n, pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * j) / n]);
  out.push(pts[pts.length - 1]);
  return out;
};

/** Glowing pillar of light rising from a place (3D). */
const Beacon: React.FC<{ region: RegionName; b: TBeacon; t: number }> = ({ region, b, t }) => {
  const g = prog(t, b.at, 0.8, Easing.out(Easing.cubic));
  const o = b.out === undefined ? 1 : 1 - prog(t, b.out, 0.4);
  if (g <= 0 || o <= 0) return null;
  const base = regionPoint(region, P(b.p), 0);
  const h = (b.height ?? 1.2) * g;
  const k = b.width ?? 1;
  return (
    <group position={[base.x, base.y + h / 2, base.z]}>
      <mesh>
        <cylinderGeometry args={[0.018 * k, 0.05 * k, h, 16, 1, true]} />
        <meshBasicMaterial color={b.color ?? "#ffcf6b"} transparent opacity={0.85 * o} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.07 * k, 0.16 * k, h, 16, 1, true]} />
        <meshBasicMaterial color={b.color ?? "#ffb43c"} transparent opacity={0.22 * o} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/** A 3D drone shot over the relief model, with draped routes, pins and light pillars. */
export const TerrainShot: React.FC<{
  region: RegionName;
  keys: OrbitKey[];
  mood?: Mood;
  fog?: [number, number];
  spin?: number;
  pins?: TPin[];
  routes?: TRoute[];
  areas?: TArea[];
  labels?: TLabel[];
  beacons?: TBeacon[];
  children?: React.ReactNode;
  overlay?: (project: (p: Place, lift?: number) => [number, number] | null, t: number) => React.ReactNode;
  /** Show the 3D model of Jerusalem c. AD 30 (default: on for the "jerusalem" region). */
  city?: boolean;
}> = ({ region, keys, mood = "day", fog, spin = 0.6, pins = [], routes = [], areas = [], labels = [], beacons = [], children, overlay, city }) => {
  const t = useT();
  const { start } = useShot();
  const lf = useLocalFrame();
  const o = orbitAt(t, keys);
  const cam = orbitCamera(region, { ...o, az: o.az + (t - start) * spin });
  const proj = (p: Place, lift = 0.02) => project2D(region, P(p), cam, lift);
  const night = mood === "night";
  return (
    <AbsoluteFill>
      <TerrainRegion name={region} cam={cam} mood={mood} fog={fog}>
        {(city ?? region === "jerusalem") ? <JerusalemCity mood={mood} /> : null}
        {beacons.map((b, i) => <Beacon key={i} region={region} b={b} t={t} />)}
      </TerrainRegion>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {areas.map((a, i) => {
          const v = Math.min(prog(t, a.at, 0.6), a.out === undefined ? 1 : 1 - prog(t, a.out, 0.4));
          if (v <= 0) return null;
          const pts = densify(a.poly.map(P).concat([P(a.poly[0])]), 8).map((q) => proj(q, 0.03));
          if (pts.some((q) => !q)) return null;
          const d = (pts as [number, number][]).map((q, j) => `${j ? "L" : "M"}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join("") + "Z";
          return <path key={i} d={d} opacity={v} fill={a.fill ?? "rgba(201,154,46,0.28)"} stroke={a.stroke ?? colors.gold} strokeWidth={4} strokeLinejoin="round" />;
        })}
      </svg>
      {routes.map((r, i) => {
        const v = r.out === undefined ? 1 : 1 - prog(t, r.out, 0.4);
        if (v <= 0) return null;
        const pts = densify(r.pts.map(P), 14).map((q) => proj(q, r.lift ?? 0.03));
        if (pts.some((q) => !q)) return null;
        return (
          <div key={`r${i}`} style={{ position: "absolute", inset: 0, opacity: v, filter: night ? "drop-shadow(0 0 8px rgba(255,150,60,0.9))" : undefined }}>
            <MarkerRoute points={smooth(pts as [number, number][], 3)} progress={prog(t, r.at, r.dur, Easing.inOut(Easing.quad))} color={r.color ?? (night ? "#ffb347" : colors.red)} dashed={r.dashed} width={r.width ?? 7} />
          </div>
        );
      })}
      {labels.map((l, i) => {
        const v = Math.min(prog(t, l.at, 0.6), l.out === undefined ? 1 : 1 - prog(t, l.out, 0.4));
        const q = proj(l.p, l.lift ?? 0.05);
        if (v <= 0 || !q) return null;
        return <MapLabel key={`l${i}`} x={q[0]} y={q[1]} text={l.text} opacity={v} size={l.size ?? 34} italic={l.italic ?? true} color={l.color ?? (night ? "rgba(220,230,255,0.85)" : "rgba(29,26,22,0.85)")} />;
      })}
      {pins.map((p, i) => {
        const v = p.out === undefined ? 1 : 1 - prog(t, p.out, 0.3);
        const q = proj(p.p, 0.03);
        if (v <= 0 || !q) return null;
        return (
          <div key={`p${i}`} style={{ position: "absolute", inset: 0, opacity: v }}>
            <CityPin x={q[0]} y={q[1]} label={p.label} sub={p.sub} at={lf(p.at)} side={p.side} color={p.color} size={p.size ?? 0.85} />
          </div>
        );
      })}
      {overlay ? overlay(proj, t) : null}
      {children}
      {pins.map((p, i) => <Cue key={`sp${i}`} at={p.at} sfx="pop" vol={0.5} />)}
      {routes.map((r, i) => <Cue key={`sr${i}`} at={r.at} sfx={r.dur > 1.6 ? "marker_long" : "marker"} vol={0.45} />)}
      {beacons.map((b, i) => <Cue key={`sb${i}`} at={b.at} sfx="riser" vol={0.18} />)}
    </AbsoluteFill>
  );
};

/** Small HUD readout (e.g. elevation) in the corner of 3D shots. */
export const Hud: React.FC<{ label: string; value: string; at: number; out?: number; corner?: "tl" | "tr" | "bl" | "br" }> = ({ label, value, at, out, corner = "tr" }) => {
  const t = useT();
  const v = Math.min(prog(t, at, 0.4), out === undefined ? 1 : 1 - prog(t, out, 0.4));
  if (v <= 0) return null;
  const pos: React.CSSProperties = corner === "tr" ? { right: 70, top: 60 } : corner === "tl" ? { left: 70, top: 60 } : corner === "bl" ? { left: 70, bottom: 70 } : { right: 70, bottom: 70 };
  return (
    <div style={{ position: "absolute", ...pos, opacity: v, background: "rgba(11,10,9,0.78)", padding: "14px 24px", borderLeft: `5px solid ${colors.red}` }}>
      <div style={{ fontFamily: fonts.label, fontSize: 22, letterSpacing: 5, color: "rgba(239,230,210,0.65)" }}>{label}</div>
      <div style={{ fontFamily: fonts.label, fontWeight: 700, fontSize: 56, color: colors.paper, fontVariantNumeric: "tabular-nums" }}>{value}</div>
    </div>
  );
};

export { interpolate };
