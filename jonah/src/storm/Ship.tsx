import React, { useMemo } from "react";
import * as THREE from "three";
import { waveHeight } from "./waves";

// An ancient Mediterranean merchant ship (the kind sailing from Joppa): a planked hull lofted from
// cross-sections, a curled stern post, a single mast and yard with a striped square sail that
// billows and flaps in the gale, a steering oar and rigging. Built entirely in code.

const L = 22; // length (m)
const W = 3.1; // half-beam
const halfWidth = (u: number) => W * Math.pow(Math.sin(Math.PI * u), 0.55);
const draft = (u: number) => 1.7 * (0.3 + 0.7 * Math.pow(Math.sin(Math.PI * u), 0.5));
// Gunwale height: rises towards both ends, more at the stern (u = 0)
const sheer = (u: number) => 1.6 + 0.9 * Math.pow(Math.abs(2 * u - 1), 4) + 0.7 * Math.pow(1 - u, 9);

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// Weathered, wet planking: one tone per plank, dark seams, grain.
const plankTexture = () => {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d")!;
  const r = rng(3);
  const planks = 16;
  const ph = c.height / planks;
  for (let i = 0; i < planks; i++) {
    const tone = 48 + r() * 26;
    g.fillStyle = `rgb(${tone + 22}, ${tone + 6}, ${tone - 10})`;
    g.fillRect(0, i * ph, c.width, ph);
    for (let k = 0; k < 140; k++) {
      g.strokeStyle = `rgba(${20 + r() * 30}, ${12 + r() * 20}, 8, ${0.15 + r() * 0.2})`;
      g.lineWidth = 0.6 + r() * 1.4;
      const y = i * ph + r() * ph;
      g.beginPath();
      g.moveTo(r() * c.width, y);
      g.lineTo(r() * c.width, y + (r() - 0.5) * 3);
      g.stroke();
    }
    g.fillStyle = "rgba(10, 6, 3, 0.85)";
    g.fillRect(0, i * ph, c.width, 2.5);
    // butt joints
    for (let x = r() * 200; x < c.width; x += 180 + r() * 220) g.fillRect(x, i * ph, 2.5, ph);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

// Linen sail with dyed vertical stripes, stained and patched by weather.
const sailTexture = () => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  const r = rng(11);
  g.fillStyle = "#c9b48e";
  g.fillRect(0, 0, 512, 512);
  // a few narrow madder-dyed bands, as on ancient Mediterranean sails
  for (const x of [70, 150, 340, 420]) {
    g.fillStyle = "rgba(118, 38, 28, 0.82)";
    g.fillRect(x, 0, 24, 512);
  }
  for (let k = 0; k < 2500; k++) {
    g.fillStyle = `rgba(${60 + r() * 40}, ${45 + r() * 30}, 30, ${r() * 0.08})`;
    g.fillRect(r() * 512, r() * 512, 2 + r() * 18, 2 + r() * 18);
  }
  // horizontal seams of the cloth panels
  g.fillStyle = "rgba(60, 40, 25, 0.35)";
  for (let y = 0; y < 512; y += 46) g.fillRect(0, y, 512, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const hullGeometry = () => {
  const NU = 80;
  const NT = 36;
  const pos: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    for (let j = 0; j <= NT; j++) {
      const t = -1 + (2 * j) / NT;
      const a = (t * Math.PI) / 2;
      const x = (u - 0.5) * L;
      const z = halfWidth(u) * Math.sin(a);
      const y = -draft(u) + (sheer(u) + draft(u)) * Math.pow(1 - Math.cos(a), 0.8);
      pos.push(x, y, z);
      uv.push(u * 3, (t + 1) * 0.5);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NT; j++) {
      const a = i * (NT + 1) + j;
      const b = a + NT + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const deckGeometry = () => {
  const s = new THREE.Shape();
  const us = Array.from({ length: 41 }, (_, i) => 0.07 + (0.86 * i) / 40);
  us.forEach((u, i) => (i === 0 ? s.moveTo((u - 0.5) * L, halfWidth(u) * 0.96) : s.lineTo((u - 0.5) * L, halfWidth(u) * 0.96)));
  [...us].reverse().forEach((u) => s.lineTo((u - 0.5) * L, -halfWidth(u) * 0.96));
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  return g;
};

const tube = (pts: [number, number, number][], r: number) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 10, false);

// Sail: hangs from the yard, bellied out by the wind (+x), its free edges flapping.
const SAIL_W = 12;
const SAIL_H = 7.2;
const SAIL_NX = 30;
const SAIL_NY = 20;
const sailPositions = (t: number, gust: number) => {
  const out = new Float32Array((SAIL_NX + 1) * (SAIL_NY + 1) * 3);
  let k = 0;
  for (let j = 0; j <= SAIL_NY; j++) {
    const v = j / SAIL_NY; // 0 = top (at the yard), 1 = foot
    for (let i = 0; i <= SAIL_NX; i++) {
      const u = i / SAIL_NX; // across
      const belly = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) * (1.5 + 0.5 * gust);
      const flap = (0.12 + 0.28 * v) * Math.sin(7 * u + 11 * t + 3 * v) * Math.sin(Math.PI * u) + 0.1 * v * Math.sin(17 * t + 9 * u);
      out[k++] = belly + flap;
      out[k++] = -v * SAIL_H;
      out[k++] = (u - 0.5) * SAIL_W * (1 - 0.06 * v * Math.sin(5 * t));
    }
  }
  return out;
};

export const Ship: React.FC<{ time: number; position: [number, number]; heading: number }> = ({ time, position, heading }) => {
  const parts = useMemo(() => {
    const wood = new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: 0.55, metalness: 0, side: THREE.DoubleSide, color: "#c8b8a8" });
    const darkWood = new THREE.MeshStandardMaterial({ color: "#3a2717", roughness: 0.6 });
    const deck = new THREE.MeshStandardMaterial({ color: "#4a3522", roughness: 0.5 });
    const sailMat = new THREE.MeshStandardMaterial({ map: sailTexture(), roughness: 0.85, side: THREE.DoubleSide });
    const sail = new THREE.PlaneGeometry(1, 1, SAIL_NX, SAIL_NY);
    sail.setAttribute("position", new THREE.BufferAttribute(sailPositions(0, 0), 3));
    const rope = new THREE.LineBasicMaterial({ color: "#1a120b" });
    const mastX = 1.4;
    const mastTop = 13;
    const yardY = 12.1;
    const rig = new THREE.BufferGeometry().setFromPoints(
      [
        [mastX, mastTop, 0, L / 2 - 0.4, sheer(1) - 0.1, 0],
        [mastX, mastTop, 0, -L / 2 + 1.5, sheer(0.05), 0],
        [mastX, yardY, 6, mastX - 1.5, sheer(0.55), halfWidth(0.55)],
        [mastX, yardY, -6, mastX - 1.5, sheer(0.55), -halfWidth(0.55)],
        [mastX, mastTop, 0, mastX + 0.3, sheer(0.62), halfWidth(0.62)],
        [mastX, mastTop, 0, mastX + 0.3, sheer(0.62), -halfWidth(0.62)],
      ].flatMap(([a, b, c, d, e, f]) => [new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f)]),
    );
    return {
      hull: hullGeometry(),
      deckGeo: deckGeometry(),
      stern: tube([[-L / 2 + 0.2, sheer(0) - 0.4, 0], [-L / 2 - 0.6, sheer(0) + 0.9, 0], [-L / 2 - 0.4, sheer(0) + 2.0, 0], [-L / 2 + 0.5, sheer(0) + 2.4, 0], [-L / 2 + 0.9, sheer(0) + 1.9, 0]], 0.16),
      prow: tube([[L / 2 - 0.2, sheer(1) - 0.4, 0], [L / 2 + 0.6, sheer(1) + 0.5, 0], [L / 2 + 0.9, sheer(1) + 1.3, 0]], 0.15),
      wood,
      darkWood,
      deck,
      sailMat,
      sail,
      rig,
      rope,
      mastX,
      mastTop,
      yardY,
    };
  }, []);

  // The sail moves with the gusts
  const gust = 0.5 + 0.5 * Math.sin(time * 1.3) * Math.sin(time * 0.7 + 1);
  parts.sail.setAttribute("position", new THREE.BufferAttribute(sailPositions(time, gust), 3));
  parts.sail.computeVertexNormals();

  // Buoyancy: sample the sea under the bow, stern and both sides
  const [px, pz] = position;
  const cx = Math.cos(heading);
  const sz = Math.sin(heading);
  // local (along, across) -> world, for a group turned by `heading` about y
  const at = (along: number, across: number) =>
    waveHeight(px + cx * along + sz * across, pz - sz * along + cx * across, time);
  const bow = at(L * 0.4, 0);
  const stern = at(-L * 0.4, 0);
  const port = at(0, W);
  const star = at(0, -W);
  const mid = at(0, 0);
  const y = 0.25 * (bow + stern + port + star) * 0.6 + mid * 0.4 - 0.15;
  const pitch = Math.atan2(bow - stern, L * 0.8) * 0.85;
  const roll = -Math.atan2(port - star, 2 * W) * 0.7 + 0.07 + 0.03 * Math.sin(time * 1.1); // + heels to starboard (wind)

  return (
    <group position={[px, y, pz]} rotation={[0, heading, 0]}>
      <group rotation={[roll, 0, pitch]} rotation-order="YXZ">
        <mesh geometry={parts.hull} material={parts.wood} castShadow />
        <mesh geometry={parts.deckGeo} material={parts.deck} position={[0, 1.35, 0]} />
        <mesh geometry={parts.stern} material={parts.darkWood} />
        <mesh geometry={parts.prow} material={parts.darkWood} />
        {/* mast and yard */}
        <mesh material={parts.darkWood} position={[parts.mastX, 7, 0]}>
          <cylinderGeometry args={[0.13, 0.2, 12, 12]} />
        </mesh>
        <mesh material={parts.darkWood} position={[parts.mastX, parts.yardY, 0]} rotation={[Math.PI / 2 + 0.05, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 13, 8]} />
        </mesh>
        <mesh geometry={parts.sail} material={parts.sailMat} position={[parts.mastX + 0.25, parts.yardY - 0.1, 0]} />
        {/* steering oar at the stern quarter */}
        <mesh material={parts.darkWood} position={[-L / 2 + 2.2, 0.6, halfWidth(0.12) + 0.25]} rotation={[0.35, 0, 0.9]}>
          <boxGeometry args={[0.14, 5.2, 0.5]} />
        </mesh>
        <lineSegments geometry={parts.rig} material={parts.rope} />
      </group>
    </group>
  );
};
