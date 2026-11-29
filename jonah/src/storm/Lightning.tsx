import React, { useMemo } from "react";
import * as THREE from "three";
import { STRIKES, Strike, boltAt, boltPaths } from "./lightning";

// Each strike's channel and forks as glowing ribbons (a hot core inside a wide soft glow), standing
// far out on the sea and turned to face the camera.

const ribbon = (pts: [number, number][], width: number, taper: boolean) => {
  const pos: number[] = [];
  const idx: number[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const w = (width / 2) * (taper ? 1 - (0.7 * i) / pts.length : 1);
    pos.push(p[0] - (dy / l) * w, p[1] + (dx / l) * w, 0, p[0] + (dy / l) * w, p[1] - (dx / l) * w, 0);
    if (i < pts.length - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
};

const Bolt: React.FC<{ strike: Strike; frame: number; camera: THREE.Vector3 }> = ({ strike, frame, camera }) => {
  const parts = useMemo(() => {
    const paths = boltPaths(strike);
    const mk = (color: string, opacity: number) =>
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    return {
      core: paths.map((p, i) => ribbon(p, i === 0 ? 0.9 : 0.5, i > 0)),
      glow: paths.map((p, i) => ribbon(p, i === 0 ? 5 : 2.6, i > 0)),
      coreMat: mk("#f4f7ff", 1),
      glowMat: mk("#9db2ff", 0.16),
    };
  }, [strike]);
  const v = boltAt(strike, frame);
  if (v <= 0) return null;
  parts.coreMat.opacity = v;
  parts.glowMat.opacity = 0.16 * v;
  const yaw = Math.atan2(camera.x - strike.at[0], camera.z - strike.at[2]);
  return (
    <group position={strike.at} rotation={[0, yaw, 0]} renderOrder={2}>
      {parts.glow.map((g, i) => (
        <mesh key={`g${i}`} geometry={g} material={parts.glowMat} />
      ))}
      {parts.core.map((g, i) => (
        <mesh key={`c${i}`} geometry={g} material={parts.coreMat} />
      ))}
    </group>
  );
};

export const Lightning: React.FC<{ frame: number; camera: THREE.Vector3 }> = ({ frame, camera }) => (
  <>
    {STRIKES.map((s) => (
      <Bolt key={s.seed} strike={s} frame={frame} camera={camera} />
    ))}
  </>
);
