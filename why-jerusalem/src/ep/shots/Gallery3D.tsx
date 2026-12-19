import React, { useEffect, useMemo, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, Easing, random, staticFile } from "remotion";
import images from "../../data/images.json";
import { colors, fonts } from "../../theme";
import { Cue, useShot, useT } from "../shot";
import { prog } from "../time";

const SIZES = images as unknown as Record<string, [number, number]>;
const GAP = 2.6;

export type GalleryItem = { src: string; title?: string; sub?: string };

const Rig: React.FC<{ pos: THREE.Vector3; look: THREE.Vector3 }> = ({ pos, look }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.fov = 42;
  camera.near = 0.05;
  camera.far = 60;
  camera.position.copy(pos);
  camera.lookAt(look);
  camera.updateProjectionMatrix();
  return null;
};

const Dust: React.FC<{ t: number; n: number; depth: number }> = ({ t, n, depth }) => {
  const base = useMemo(() => {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = (random(`dx${i}`) - 0.5) * 6;
      a[i * 3 + 1] = (random(`dy${i}`) - 0.5) * 3.5;
      a[i * 3 + 2] = 3 - random(`dz${i}`) * (depth + 6);
    }
    return a;
  }, [n, depth]);
  const pos = new Float32Array(base.length);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = base[i * 3] + Math.sin(t * 0.3 + i) * 0.08;
    pos[i * 3 + 1] = base[i * 3 + 1] + ((t * 0.04 + random(`dv${i}`)) % 1) * 0.4;
    pos[i * 3 + 2] = base[i * 3 + 2];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return (
    <points geometry={geo}>
      <pointsMaterial color="#ffd9a0" size={0.018} transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  );
};

/**
 * Paintings hung in a dark 3D gallery; the camera glides past them with
 * parallax and floating dust. Captions follow the painting in focus.
 */
export const Gallery3D: React.FC<{ items: GalleryItem[]; from?: number; to?: number }> = ({ items, from, to }) => {
  const t = useT();
  const { start, end } = useShot();
  const [tex, setTex] = useState<THREE.Texture[] | null>(null);
  const [handle] = useState(() => delayRender("gallery textures", { timeoutInMilliseconds: 120000 }));
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    Promise.all(
      items.map((it) => new Promise<THREE.Texture>((res) => loader.load(staticFile(it.src), (x) => {
        x.colorSpace = THREE.SRGBColorSpace;
        x.anisotropy = 8;
        res(x);
      }, undefined, () => res(new THREE.Texture())))),
    ).then((x) => {
      setTex(x);
      continueRender(handle);
    });
  }, [handle, items]);
  const a = from ?? start, b = to ?? end + 0.3;
  const k = prog(t, a, b - a, Easing.inOut(Easing.sin));
  const n = items.length;
  const camZ = 2.4 - k * (n - 1) * GAP;
  const idx = Math.max(0, Math.min(n - 1, Math.round((2.4 - camZ - 2.4) / GAP + 0.0)));
  const fIdx = (2.4 - camZ - 2.4) / GAP;
  const side = (i: number) => (i % 2 ? 1 : -1);
  const sway = Math.sin(fIdx * Math.PI) * 0.0 + side(Math.round(fIdx)) * 0.35 * (1 - Math.abs(fIdx - Math.round(fIdx)) * 2);
  const pos = new THREE.Vector3(sway, 0.05, camZ);
  const look = new THREE.Vector3(sway * 1.6, 0, camZ - 3);
  const it = items[idx];
  const capV = 1 - Math.min(1, Math.abs(fIdx - idx) * 3.2);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, #241d16 0%, #070605 80%)" }}>
      <ThreeCanvas width={1920} height={1080} gl={{ antialias: true, alpha: true }}>
        <Rig pos={pos} look={look} />
        <fog attach="fog" args={["#0b0907", 3, 9]} />
        <ambientLight intensity={0.6} />
        <pointLight position={[sway, 1.4, camZ - 1.6]} intensity={7} distance={9} decay={1} color="#ffe2b0" />
        {tex
          ? items.map((item, i) => {
              const [w, h] = SIZES[item.src.replace(/^img\//, "")] ?? [1600, 1200];
              const hh = 1.55, ww = Math.min(2.4, (w / h) * hh);
              const hh2 = (ww / (w / h));
              return (
                <group key={i} position={[side(i) * 1.05, 0, -i * GAP]} rotation={[0, -side(i) * 0.42, 0]}>
                  <mesh position={[0, 0, -0.02]}>
                    <planeGeometry args={[ww + 0.12, hh2 + 0.12]} />
                    <meshStandardMaterial color="#3a2a18" roughness={0.6} metalness={0.3} />
                  </mesh>
                  <mesh>
                    <planeGeometry args={[ww, hh2]} />
                    <meshStandardMaterial map={tex[i]} roughness={0.85} />
                  </mesh>
                </group>
              );
            })
          : null}
        <Dust t={t} n={500} depth={n * GAP} />
      </ThreeCanvas>
      {it?.title ? (
        <div style={{ position: "absolute", left: 90, bottom: 80, opacity: capV }}>
          <div style={{ width: 70, height: 4, background: colors.red, marginBottom: 12 }} />
          <div style={{ fontFamily: fonts.label, fontWeight: 600, fontSize: 36, letterSpacing: 4, color: colors.paper }}>{it.title}</div>
          {it.sub ? <div style={{ fontFamily: fonts.serifItalic, fontSize: 28, color: "rgba(239,230,210,0.8)" }}>{it.sub}</div> : null}
        </div>
      ) : null}
      <Cue at={start} sfx="whoosh_long" vol={0.3} />
    </AbsoluteFill>
  );
};
