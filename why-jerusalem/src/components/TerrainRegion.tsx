import React, { useEffect, useMemo, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { continueRender, delayRender, staticFile } from "remotion";
import demJerusalem from "../data/jerusalem_dem.json";
import demWilderness from "../data/dem_wilderness_z13.json";
import demGalilee from "../data/dem_galilee_z12.json";
import demLevant from "../data/dem_levant_z10.json";
import { LonLat, mx, my } from "../lib/geo";

type Dem = { z: number; x0: number; y0: number; w: number; h: number; cols: number; rows: number; heights: number[] };

export type RegionName = "jerusalem" | "wilderness" | "galilee" | "levant";
type Region = { dem: Dem; tex: string; exag: number; unitKm: number; base: number; lat: number };

/** 3D relief regions. unitKm rescales each so ~1 scene unit = a comfortable step. */
export const REGIONS: Record<RegionName, Region> = {
  jerusalem: { dem: demJerusalem as Dem, tex: "relief/jerusalem_z14.png", exag: 2.2, unitKm: 1, base: 600, lat: 31.78 },
  wilderness: { dem: demWilderness as Dem, tex: "relief/wilderness_z13.png", exag: 2.0, unitKm: 2, base: 200, lat: 31.8 },
  galilee: { dem: demGalilee as Dem, tex: "relief/galilee_z12.png", exag: 2.6, unitKm: 3, base: 0, lat: 32.8 },
  levant: { dem: demLevant as Dem, tex: "relief/levant_z10.png", exag: 7, unitKm: 12, base: 0, lat: 32.2 },
};

const pxKm = (r: Region) => (40075.016686 * Math.cos((r.lat * Math.PI) / 180)) / (256 * Math.pow(2, r.dem.z));

const toPx = (r: Region, [lon, lat]: LonLat) => {
  const n = Math.pow(2, r.dem.z);
  return [(mx(lon) * n - r.dem.x0) * 256, (my(lat) * n - r.dem.y0) * 256];
};

const heightAtPx = (d: Dem, px: number, py: number) => {
  const gx = Math.max(0, Math.min(d.cols - 1.001, (px / d.w) * (d.cols - 1)));
  const gy = Math.max(0, Math.min(d.rows - 1.001, (py / d.h) * (d.rows - 1)));
  const x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
  const H = d.heights;
  const h = (x: number, y: number) => H[y * d.cols + x];
  return h(x0, y0) * (1 - fx) * (1 - fy) + h(x0 + 1, y0) * fx * (1 - fy) + h(x0, y0 + 1) * (1 - fx) * fy + h(x0 + 1, y0 + 1) * fx * fy;
};

/** lon/lat -> scene coordinates on the terrain surface (+lift units). */
export const regionPoint = (name: RegionName, p: LonLat, lift = 0.02) => {
  const r = REGIONS[name];
  const [px, py] = toPx(r, p);
  const k = pxKm(r) / r.unitKm;
  const y = ((heightAtPx(r.dem, px, py) - r.base) / 1000) * (r.exag / r.unitKm) + lift;
  return new THREE.Vector3((px - r.dem.w / 2) * k, y, (py - r.dem.h / 2) * k);
};

export type Orbit = { target: LonLat; dist: number; az: number; el: number; fov: number; lift?: number };

/** Orbit params (dist in km, az = heading the camera looks toward, el = pitch down) -> camera. */
export const orbitCamera = (name: RegionName, o: Orbit, aspect = 16 / 9) => {
  const r = REGIONS[name];
  const target = regionPoint(name, o.target, o.lift ?? 0);
  const az = (o.az * Math.PI) / 180, el = (o.el * Math.PI) / 180;
  const fwd = new THREE.Vector3(Math.sin(az) * Math.cos(el), -Math.sin(el), -Math.cos(az) * Math.cos(el));
  const pos = target.clone().addScaledVector(fwd, -o.dist / r.unitKm);
  const c = new THREE.PerspectiveCamera(o.fov, aspect, 0.02, 600);
  c.position.copy(pos);
  c.lookAt(target);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
};

export const project2D = (name: RegionName, p: LonLat, cam: THREE.Camera, lift = 0.02): [number, number] | null => {
  const v = regionPoint(name, p, lift).project(cam);
  if (v.z > 1 || v.z < -1) return null;
  return [(v.x * 0.5 + 0.5) * 1920, (-v.y * 0.5 + 0.5) * 1080];
};

const Rig: React.FC<{ cam: THREE.PerspectiveCamera }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.fov = cam.fov;
  camera.near = cam.near;
  camera.far = cam.far;
  camera.position.copy(cam.position);
  camera.quaternion.copy(cam.quaternion);
  camera.updateProjectionMatrix();
  return null;
};

const Mesh: React.FC<{ name: RegionName; texture: THREE.Texture }> = ({ name, texture }) => {
  const geometry = useMemo(() => {
    const r = REGIONS[name];
    const k = pxKm(r) / r.unitKm;
    const g = new THREE.PlaneGeometry(r.dem.w * k, r.dem.h * k, r.dem.cols - 1, r.dem.rows - 1);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, ((r.dem.heights[i] - r.base) / 1000) * (r.exag / r.unitKm));
    g.computeVertexNormals();
    return g;
  }, [name]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial map={texture} roughness={1} metalness={0} />
    </mesh>
  );
};

export type Mood = "day" | "dusk" | "night";
const MOODS: Record<Mood, { sky: string; fog: string; hemi: number; sun: number; sunColor: string; amb: number }> = {
  day: { sky: "linear-gradient(#c9b994, #e2d6bb 55%)", fog: "#dccfb3", hemi: 0.55, sun: 2.3, sunColor: "#ffe6bf", amb: 0.2 },
  dusk: { sky: "linear-gradient(#5b4a63, #d79a62 60%, #e8bd85)", fog: "#c99a74", hemi: 0.4, sun: 1.8, sunColor: "#ffb36b", amb: 0.15 },
  night: { sky: "linear-gradient(#05080f, #142038 70%, #1d2a44)", fog: "#18243a", hemi: 0.22, sun: 0.7, sunColor: "#9db4ff", amb: 0.08 },
};

/** A relief region rendered in 3D, camera fully driven by props (deterministic). */
export const TerrainRegion: React.FC<{ name: RegionName; cam: THREE.PerspectiveCamera; mood?: Mood; fog?: [number, number]; children?: React.ReactNode }> = ({
  name, cam, mood = "day", fog = [8, 30], children,
}) => {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [handle] = useState(() => delayRender(`terrain ${name}`, { timeoutInMilliseconds: 120000 }));
  useEffect(() => {
    new THREE.TextureLoader().load(
      staticFile(REGIONS[name].tex),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        setTexture(t);
        continueRender(handle);
      },
      undefined,
      () => continueRender(handle),
    );
  }, [handle, name]);
  const m = MOODS[mood];
  return (
    <div style={{ position: "absolute", inset: 0, background: m.sky }}>
      <ThreeCanvas width={1920} height={1080} gl={{ antialias: true, alpha: true }}>
        <Rig cam={cam} />
        <fog attach="fog" args={[m.fog, fog[0], fog[1]]} />
        <hemisphereLight args={["#fff4e0", "#4a3a28", m.hemi]} />
        <directionalLight position={[-6, 4, -3]} intensity={m.sun} color={m.sunColor} />
        <ambientLight intensity={m.amb} />
        {texture ? <Mesh name={name} texture={texture} /> : null}
        {children}
      </ThreeCanvas>
    </div>
  );
};
