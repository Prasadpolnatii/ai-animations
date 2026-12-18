import React, { useEffect, useMemo, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { continueRender, delayRender, staticFile, useVideoConfig } from "remotion";
import dem from "../data/jerusalem_dem.json";
import { LonLat, mx, my } from "../lib/geo";

/** Vertical exaggeration: Jerusalem's hills read as hills, not wrinkles. */
export const EXAG = 2.2;

// Metres per raster pixel at Jerusalem's latitude, in km.
const PX_KM = (40075.016686 * Math.cos((31.78 * Math.PI) / 180)) / (256 * Math.pow(2, dem.z));
export const TERRAIN_W = dem.w * PX_KM;
export const TERRAIN_H = dem.h * PX_KM;

const toPx = ([lon, lat]: LonLat) => {
  const n = Math.pow(2, dem.z);
  return [(mx(lon) * n - dem.x0) * 256, (my(lat) * n - dem.y0) * 256];
};

/** Elevation (m) at a raster pixel, bilinear on the downsampled DEM grid. */
const heightAtPx = (px: number, py: number) => {
  const gx = Math.max(0, Math.min(dem.cols - 1.001, (px / dem.w) * (dem.cols - 1)));
  const gy = Math.max(0, Math.min(dem.rows - 1.001, (py / dem.h) * (dem.rows - 1)));
  const x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
  const H = dem.heights;
  const h = (x: number, y: number) => H[y * dem.cols + x];
  return h(x0, y0) * (1 - fx) * (1 - fy) + h(x0 + 1, y0) * fx * (1 - fy) + h(x0, y0 + 1) * (1 - fx) * fy + h(x0 + 1, y0 + 1) * fx * fy;
};

const BASE_M = 600; // re-centre heights so the city sits near y = 0

/** lon/lat -> scene coordinates (km), sitting on the terrain surface. */
export const toScene = (p: LonLat, lift = 0.02): THREE.Vector3 => {
  const [px, py] = toPx(p);
  const y = ((heightAtPx(px, py) - BASE_M) / 1000) * EXAG + lift;
  return new THREE.Vector3((px - dem.w / 2) * PX_KM, y, (py - dem.h / 2) * PX_KM);
};

export type Cam3D = { pos: THREE.Vector3; target: THREE.Vector3; fov: number };

/** Build an identical camera to the one the canvas uses, for 2D overlays. */
export const makeCamera = (cam: Cam3D, aspect: number) => {
  const c = new THREE.PerspectiveCamera(cam.fov, aspect, 0.05, 400);
  c.position.copy(cam.pos);
  c.lookAt(cam.target);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
};

/** Project lon/lat on the terrain to screen pixels (null if behind camera). */
export const projectTo2D = (p: LonLat, cam: THREE.Camera, w: number, h: number, lift = 0.02): [number, number] | null => {
  const v = toScene(p, lift).project(cam);
  if (v.z > 1) return null;
  return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * h];
};

const CameraRig: React.FC<{ cam: Cam3D }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.fov = cam.fov;
  camera.near = 0.05;
  camera.far = 400;
  camera.position.copy(cam.pos);
  camera.lookAt(cam.target);
  camera.updateProjectionMatrix();
  return null;
};

const TerrainMesh: React.FC<{ texture: THREE.Texture }> = ({ texture }) => {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(TERRAIN_W, TERRAIN_H, dem.cols - 1, dem.rows - 1);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, ((dem.heights[i] - BASE_M) / 1000) * EXAG);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial map={texture} roughness={1} metalness={0} />
    </mesh>
  );
};

/**
 * The 3D relief model of Jerusalem and its hills. The camera is driven
 * entirely by props (from useCurrentFrame upstream) so renders are deterministic.
 */
export const Terrain3D: React.FC<{ cam: Cam3D; fogColor?: string; children?: React.ReactNode }> = ({ cam, fogColor = "#d9ccb2", children }) => {
  const { width, height } = useVideoConfig();
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [handle] = useState(() => delayRender("terrain texture"));
  useEffect(() => {
    new THREE.TextureLoader().load(
      staticFile("relief/jerusalem_z14.png"),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        setTexture(t);
        continueRender(handle);
      },
      undefined,
      (e) => {
        console.error(e);
        continueRender(handle);
      },
    );
  }, [handle]);

  return (
    <ThreeCanvas width={width} height={height} gl={{ antialias: true, alpha: true }}>
      <CameraRig cam={cam} />
      <fog attach="fog" args={[fogColor, 7, 22]} />
      <hemisphereLight args={["#fff4e0", "#4a3a28", 0.55]} />
      <directionalLight position={[-6, 4, -3]} intensity={2.3} color="#ffe6bf" />
      <ambientLight intensity={0.2} />
      {texture ? <TerrainMesh texture={texture} /> : null}
      {children}
    </ThreeCanvas>
  );
};
