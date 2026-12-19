import React, { useEffect, useMemo, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, Easing, Img, staticFile } from "remotion";
import { LonLat } from "../../lib/geo";
import { colors, fonts } from "../../theme";
import { Cue, useShot, useT } from "../shot";
import { prog } from "../time";
import { P, Place } from "./MapShot";

const D = Math.PI / 180;
/** lon/lat -> point on the unit sphere, matching THREE.SphereGeometry's UVs. */
export const sph = ([lon, lat]: LonLat, r = 1) => {
  const phi = (lon + 180) * D, th = (90 - lat) * D;
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(th) * r, Math.cos(th) * r, Math.sin(phi) * Math.sin(th) * r);
};

export type GlobeKey = { t: number; lon: number; lat: number; dist: number };
export type GlobeArc = { at: number; dur: number; from: Place; to: Place; color?: string; height?: number; label?: string; width?: number };
export type GlobeDot = { at: number; p: Place; label?: string; color?: string; side?: "left" | "right" };

const camAt = (t: number, keys: GlobeKey[]) => {
  if (t <= keys[0].t) return keys[0];
  const last = keys[keys.length - 1];
  if (t >= last.t) return last;
  let i = 0;
  while (keys[i + 1].t < t) i++;
  const a = keys[i], b = keys[i + 1];
  const s = Easing.bezier(0.45, 0, 0.25, 1)((t - a.t) / (b.t - a.t));
  return { t, lon: a.lon + (b.lon - a.lon) * s, lat: a.lat + (b.lat - a.lat) * s, dist: Math.exp(Math.log(a.dist) + (Math.log(b.dist) - Math.log(a.dist)) * s) };
};

const arcPoints = (a: LonLat, b: LonLat, h: number, n = 64) => {
  const va = sph(a), vb = sph(b);
  const ang = va.angleTo(vb);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const v = new THREE.Vector3().copy(va).multiplyScalar(Math.sin((1 - s) * ang)).add(vb.clone().multiplyScalar(Math.sin(s * ang))).divideScalar(Math.sin(ang) || 1);
    pts.push(v.normalize().multiplyScalar(1.002 + Math.sin(Math.PI * s) * h * Math.max(0.15, ang)));
  }
  return pts;
};

const Rig: React.FC<{ pos: THREE.Vector3 }> = ({ pos }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.fov = 30;
  camera.near = 0.01;
  camera.far = 50;
  camera.position.copy(pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  return null;
};

const Arc: React.FC<{ arc: GlobeArc; p: number }> = ({ arc, p }) => {
  const pts = useMemo(() => arcPoints(P(arc.from), P(arc.to), arc.height ?? 0.25), [arc]);
  const n = Math.max(2, Math.floor(pts.length * p));
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, n)), n * 2, (arc.width ?? 1) * 0.0045, 8, false), [pts, n, arc.width]);
  if (p <= 0.01) return null;
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color={arc.color ?? "#e0453b"} />
    </mesh>
  );
};

/** A paper-textured 3D globe with great-circle arcs drawing outward. */
export const GlobeShot: React.FC<{ keys: GlobeKey[]; arcs?: GlobeArc[]; dots?: GlobeDot[]; title?: { text: string; sub?: string; at: number }; children?: React.ReactNode }> = ({ keys, arcs = [], dots = [], title, children }) => {
  const t = useT();
  const { start } = useShot();
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const [handle] = useState(() => delayRender("globe texture", { timeoutInMilliseconds: 120000 }));
  useEffect(() => {
    new THREE.TextureLoader().load(staticFile("tex/globe.jpg"), (x) => {
      x.colorSpace = THREE.SRGBColorSpace;
      x.anisotropy = 8;
      setTex(x);
      continueRender(handle);
    }, undefined, () => continueRender(handle));
  }, [handle]);
  const c = camAt(t, keys);
  const pos = sph([c.lon, c.lat], c.dist);
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.01, 50);
  cam.position.copy(pos);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const project = (p: LonLat, r = 1.01): [number, number] | null => {
    const v = sph(p, r);
    // Hide points on the far side of the globe.
    if (v.clone().normalize().dot(pos.clone().normalize()) < 0.12) return null;
    const q = v.project(cam);
    return [(q.x * 0.5 + 0.5) * 1920, (-q.y * 0.5 + 0.5) * 1080];
  };
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #1d1a16 0%, #0b0a09 70%)" }}>
      <Img src={staticFile("tex/paper_grey.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.07, mixBlendMode: "screen" }} />
      <ThreeCanvas width={1920} height={1080} gl={{ antialias: true, alpha: true }}>
        <Rig pos={pos} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[pos.x * 2 - 2, pos.y * 2 + 3, pos.z * 2 + 1]} intensity={2.2} color="#fff1d6" />
        {tex ? (
          <mesh>
            <sphereGeometry args={[1, 128, 96]} />
            <meshStandardMaterial map={tex} roughness={1} metalness={0} />
          </mesh>
        ) : null}
        {/* soft atmosphere rim */}
        <mesh>
          <sphereGeometry args={[1.045, 64, 48]} />
          <meshBasicMaterial color="#f3d9a6" transparent opacity={0.08} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {arcs.map((a, i) => <Arc key={i} arc={a} p={prog(t, a.at, a.dur, Easing.inOut(Easing.quad))} />)}
      </ThreeCanvas>
      {dots.map((d, i) => {
        const q = project(P(d.p));
        const v = prog(t, d.at, 0.4, Easing.out(Easing.back(2)));
        if (!q || v <= 0) return null;
        const left = d.side === "left";
        return (
          <div key={i} style={{ position: "absolute", left: q[0], top: q[1] }}>
            <div style={{ position: "absolute", width: 16, height: 16, borderRadius: 8, translate: "-50% -50%", background: d.color ?? colors.red, border: `3px solid ${colors.paper}`, scale: String(v), boxShadow: "0 0 18px rgba(255,120,80,0.9)" }} />
            {d.label ? (
              <div style={{ position: "absolute", top: -22, [left ? "right" : "left"]: 18, whiteSpace: "nowrap", fontFamily: fonts.label, fontWeight: 600, fontSize: 30, letterSpacing: 3, color: colors.paper, textShadow: "0 2px 8px #000", opacity: v }}>
                {d.label}
              </div>
            ) : null}
          </div>
        );
      })}
      {arcs.map((a, i) => {
        if (!a.label) return null;
        const q = project(P(a.to));
        const v = prog(t, a.at + a.dur * 0.9, 0.3);
        if (!q || v <= 0) return null;
        return (
          <div key={`al${i}`} style={{ position: "absolute", left: q[0] + 18, top: q[1] - 20, opacity: v, fontFamily: fonts.label, fontWeight: 600, fontSize: 30, letterSpacing: 3, color: colors.paper, textShadow: "0 2px 8px #000", whiteSpace: "nowrap" }}>
            {a.label}
          </div>
        );
      })}
      {title ? (
        <div style={{ position: "absolute", left: 90, top: 80, opacity: prog(t, title.at, 0.6) }}>
          <div style={{ fontFamily: fonts.display, fontWeight: 800, fontSize: 84, color: colors.paper }}>{title.text}</div>
          {title.sub ? <div style={{ fontFamily: fonts.type, fontSize: 32, color: colors.gold, marginTop: 6 }}>{title.sub}</div> : null}
        </div>
      ) : null}
      {children}
      {arcs.map((a, i) => <Cue key={`s${i}`} at={a.at} sfx="whoosh_short" vol={0.25} />)}
      <Cue at={start} sfx="whoosh_long" vol={0.3} />
    </AbsoluteFill>
  );
};
