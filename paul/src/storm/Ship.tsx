import React, { useMemo } from "react";
import * as THREE from "three";
import { waveHeight } from "./waves";

// An Alexandrian grain ship (Acts 27:6, 27:38): a big, deep, rounded hull lofted from
// cross-sections, the swan-neck sternpost curling forward over the stern, a stern cabin, one huge
// square mainsail (weathered, patched and torn) on a tall mast, a small artemon sail raked over the
// bow, two steering oars, and cables passed under the hull to hold it together (Acts 27:17).
// Built entirely in code.

export const L = 34; // length (m)
export const W = 5.0; // half-beam
export const halfWidth = (u: number) => W * Math.pow(Math.sin(Math.PI * u), 0.5);
const draft = (u: number) => 2.6 * (0.3 + 0.7 * Math.pow(Math.sin(Math.PI * u), 0.5));
// Gunwale height: rises towards both ends, more at the stern (u = 0)
export const sheer = (u: number) => 2.4 + 1.1 * Math.pow(Math.abs(2 * u - 1), 4) + 1.2 * Math.pow(1 - u, 9);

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

// A weathered linen sail: sun-faded, salt-stained, patched, with a ragged tear near the foot and
// the brail lines and leather rings sewn across it.
const sailTexture = () => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  const r = rng(11);
  g.fillStyle = "#b9a47e";
  g.fillRect(0, 0, 512, 512);
  // two faded bands of old dye
  for (const x of [118, 372]) {
    g.fillStyle = "rgba(110, 48, 32, 0.45)";
    g.fillRect(x, 0, 22, 512);
  }
  // stains and grime, darker towards the foot
  for (let k = 0; k < 3200; k++) {
    const y = r() * 512;
    g.fillStyle = `rgba(${55 + r() * 40}, ${42 + r() * 28}, 26, ${r() * 0.07 + (y / 512) * 0.04})`;
    g.fillRect(r() * 512, y, 2 + r() * 22, 2 + r() * 22);
  }
  // patches, a different cloth, with stitching
  for (const [x, y, w, h] of [[60, 140, 70, 54], [300, 260, 88, 64], [196, 60, 54, 46], [410, 380, 60, 50]]) {
    g.fillStyle = "rgba(160, 140, 104, 0.95)";
    g.fillRect(x, y, w, h);
    g.strokeStyle = "rgba(50, 36, 22, 0.6)";
    g.setLineDash([3, 4]);
    g.lineWidth = 1.4;
    g.strokeRect(x + 2, y + 2, w - 4, h - 4);
  }
  g.setLineDash([]);
  // brail lines (vertical) and rings
  g.fillStyle = "rgba(60, 40, 25, 0.4)";
  for (let x = 40; x < 512; x += 54) g.fillRect(x, 0, 2, 512);
  for (let y = 0; y < 512; y += 46) g.fillRect(0, y, 512, 2);
  // a ragged tear near the foot
  g.fillStyle = "rgba(14, 10, 8, 0.92)";
  g.beginPath();
  g.moveTo(250, 512);
  for (let k = 0; k <= 12; k++) g.lineTo(250 + k * 7 + (r() - 0.5) * 8, 512 - (k % 2 ? 46 : 70) * Math.sin((Math.PI * k) / 12));
  g.lineTo(340, 512);
  g.fill();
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
const SAIL_W = 19;
const SAIL_H = 10.5;
const SAIL_NX = 30;
const SAIL_NY = 20;
const sailPositions = (t: number, gust: number) => {
  const out = new Float32Array((SAIL_NX + 1) * (SAIL_NY + 1) * 3);
  let k = 0;
  for (let j = 0; j <= SAIL_NY; j++) {
    const v = j / SAIL_NY; // 0 = top (at the yard), 1 = foot
    for (let i = 0; i <= SAIL_NX; i++) {
      const u = i / SAIL_NX; // across
      const belly = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) * (2.3 + 0.8 * gust);
      const flap = (0.12 + 0.28 * v) * Math.sin(7 * u + 11 * t + 3 * v) * Math.sin(Math.PI * u) + 0.1 * v * Math.sin(17 * t + 9 * u);
      out[k++] = belly + flap;
      out[k++] = -v * SAIL_H;
      out[k++] = (u - 0.5) * SAIL_W * (1 - 0.06 * v * Math.sin(5 * t));
    }
  }
  return out;
};

// ---------- Where the ship sits ----------
// Heavily laden: the hull sits deep, and follows the bow and stern closely so it never hovers on a crest.
export type ShipPose = { y: number; pitch: number; roll: number; matrix: THREE.Matrix4; plunge: number };
export const shipPose = (time: number, position: [number, number], heading: number): ShipPose => {
  const [px, pz] = position;
  const cx = Math.cos(heading);
  const sz = Math.sin(heading);
  // local (along, across) -> world, for a group turned by `heading` about y
  const at = (along: number, across: number, t = time) => waveHeight(px + cx * along + sz * across, pz - sz * along + cx * across, t);
  const bow = at(L * 0.42, 0);
  const stern = at(-L * 0.42, 0);
  const port = at(0, W);
  const star = at(0, -W);
  const mid = at(0, 0);
  const y = 0.7 * mid + 0.075 * (bow + stern + port + star) - 1.0;
  const pitch = Math.atan2(bow - stern, L * 0.84);
  const roll = -Math.atan2(port - star, 2 * W) * 0.85 + 0.07 + 0.03 * Math.sin(time * 1.1); // + heels to starboard (wind)
  // water rising against the bow (m/s): drives the spray
  const plunge = Math.max(0, (bow - at(L * 0.42, 0, time - 0.15)) / 0.15);
  const matrix = new THREE.Matrix4().compose(
    new THREE.Vector3(px, y, pz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, heading, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(roll, 0, pitch, "YXZ"))),
    new THREE.Vector3(1, 1, 1),
  );
  return { y, pitch, roll, matrix, plunge };
};

// ---------- Lanterns ----------
export const MAST_X = 2.0;
// Two oil lanterns (stern and mast foot), their flames flickering (deterministic in time).
export const LANTERNS: { at: [number, number, number]; power: number; seed: number }[] = [
  { at: [-L / 2 + 5.2, sheer(0.15) + 2.6, 1.6], power: 220, seed: 1.3 },
  { at: [MAST_X - 0.6, sheer(0.55) + 0.9, -0.5], power: 150, seed: 4.1 },
];
export const flicker = (time: number, seed: number) =>
  0.82 + 0.09 * Math.sin(time * 23 + seed) + 0.06 * Math.sin(time * 37.3 + seed * 2.1) + 0.04 * Math.sin(time * 71.7 + seed * 3.7);

const haloTexture = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255, 214, 150, 1)");
  grd.addColorStop(0.2, "rgba(255, 170, 80, 0.55)");
  grd.addColorStop(0.55, "rgba(255, 140, 50, 0.12)");
  grd.addColorStop(1, "rgba(255, 120, 40, 0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// `children` ride in the ship's own frame (the bow spray).
// `clip`: world-space clipping planes (the wreck draws the bow and the broken stern separately)
export const Ship: React.FC<{
  time: number;
  position: [number, number];
  heading: number;
  pose: ShipPose;
  clip?: THREE.Plane[];
  children?: React.ReactNode;
}> = ({ time, position, heading, pose, clip, children }) => {
  const parts = useMemo(() => {
    const wood = new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: 0.55, metalness: 0, side: THREE.DoubleSide, color: "#f0dcc4" });
    // The inside of the hull (its back faces) is in shadow: dark, so it never flashes in the lightning.
    wood.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n  if (!gl_FrontFacing) diffuseColor.rgb *= 0.22;",
      );
    };
    const darkWood = new THREE.MeshStandardMaterial({ color: "#3a2717", roughness: 0.6 });
    // Wet, shadowed deck: dark and matte (no white glare when the lightning flashes)
    const deck = new THREE.MeshStandardMaterial({ color: "#1c130b", roughness: 0.95 });
    const lampMat = new THREE.MeshBasicMaterial({ color: "#ffd08a", toneMapped: false });
    const halo = new THREE.SpriteMaterial({ map: haloTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false });
    const sailMat = new THREE.MeshStandardMaterial({ map: sailTexture(), roughness: 0.85, side: THREE.DoubleSide });
    const sail = new THREE.PlaneGeometry(1, 1, SAIL_NX, SAIL_NY);
    sail.setAttribute("position", new THREE.BufferAttribute(sailPositions(0, 0), 3));
    const rope = new THREE.LineBasicMaterial({ color: "#1a120b" });
    const rope2 = new THREE.MeshStandardMaterial({ color: "#4a3a26", roughness: 0.9 });
    const mastX = MAST_X;
    const mastTop = 19.5;
    const yardY = 18.2;
    const rig = new THREE.BufferGeometry().setFromPoints(
      [
        [mastX, mastTop, 0, L / 2 - 0.4, sheer(1) - 0.1, 0],
        [mastX, mastTop, 0, -L / 2 + 1.5, sheer(0.05), 0],
        [mastX, yardY, 9.5, mastX - 2.5, sheer(0.55), halfWidth(0.55)],
        [mastX, yardY, -9.5, mastX - 2.5, sheer(0.55), -halfWidth(0.55)],
        [mastX + 0.3, yardY - SAIL_H, 9, mastX - 3.5, sheer(0.5), halfWidth(0.5)],
        [mastX + 0.3, yardY - SAIL_H, -9, mastX - 3.5, sheer(0.5), -halfWidth(0.5)],
        [L / 2 - 1.2, sheer(1) + 6.5, 0, mastX, mastTop - 1, 0],
        [mastX, mastTop, 0, mastX + 0.3, sheer(0.62), halfWidth(0.62)],
        [mastX, mastTop, 0, mastX + 0.3, sheer(0.62), -halfWidth(0.62)],
      ].flatMap(([a, b, c, d, e, f]) => [new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f)]),
    );
    return {
      hull: hullGeometry(),
      deckGeo: deckGeometry(),
      // the swan-neck sternpost, curling forward over the stern
      stern: tube([[-L / 2 + 0.3, sheer(0) - 0.6, 0], [-L / 2 - 1.3, sheer(0) + 1.4, 0], [-L / 2 - 1.1, sheer(0) + 3.6, 0], [-L / 2 + 0.4, sheer(0) + 4.5, 0], [-L / 2 + 1.6, sheer(0) + 3.9, 0], [-L / 2 + 1.7, sheer(0) + 3.2, 0]], 0.28),
      prow: tube([[L / 2 - 0.3, sheer(1) - 0.6, 0], [L / 2 + 0.9, sheer(1) + 0.6, 0], [L / 2 + 1.2, sheer(1) + 1.6, 0]], 0.24),
      // cables passed under the hull to hold it together (Acts 27:17)
      cables: [0.36, 0.5, 0.64].map((u) =>
        tube(
          Array.from({ length: 13 }, (_, k) => {
            const t = -1 + k / 6;
            const a = (t * Math.PI) / 2;
            const x = (u - 0.5) * L + 0.3 * t;
            return [x, -draft(u) + (sheer(u) + draft(u)) * Math.pow(1 - Math.cos(a), 0.8) - 0.15, (halfWidth(u) + 0.08) * Math.sin(a)] as [number, number, number];
          }),
          0.07,
        ),
      ),
      artemonSail: new THREE.PlaneGeometry(5.5, 3.6),
      wood,
      darkWood,
      deck,
      lampMat,
      halo,
      sailMat,
      sail,
      rig,
      rope,
      rope2,
      mastX,
      mastTop,
      yardY,
    };
  }, []);

  for (const m of [parts.wood, parts.darkWood, parts.deck, parts.sailMat, parts.rope, parts.rope2, parts.lampMat, parts.halo]) {
    m.clippingPlanes = clip ?? null;
    m.clipShadows = !!clip;
  }

  // The sail moves with the gusts
  const gust = 0.5 + 0.5 * Math.sin(time * 1.3) * Math.sin(time * 0.7 + 1);
  parts.sail.setAttribute("position", new THREE.BufferAttribute(sailPositions(time, gust), 3));
  parts.sail.computeVertexNormals();

  const { y, pitch, roll } = pose;
  const [px, pz] = position;

  return (
    <group position={[px, y, pz]} rotation={[0, heading, 0]}>
      <group rotation={[roll, 0, pitch]} rotation-order="YXZ">
        <mesh geometry={parts.hull} material={parts.wood} castShadow />
        <mesh geometry={parts.deckGeo} material={parts.deck} position={[0, 2.1, 0]} />
        <mesh geometry={parts.stern} material={parts.darkWood} />
        <mesh geometry={parts.prow} material={parts.darkWood} />
        {parts.cables.map((g, i) => (
          <mesh key={i} geometry={g} material={parts.rope2} />
        ))}
        {/* the stern cabin */}
        <mesh material={parts.wood} position={[-L / 2 + 5.4, sheer(0.16) + 0.4, 0]}>
          <boxGeometry args={[4.4, 2.2, 5.2]} />
        </mesh>
        <mesh material={parts.darkWood} position={[-L / 2 + 5.4, sheer(0.16) + 1.6, 0]}>
          <boxGeometry args={[4.9, 0.25, 5.8]} />
        </mesh>
        {/* cargo hatch and sacks of grain */}
        <mesh material={parts.darkWood} position={[-2.5, 2.45, 0]}>
          <boxGeometry args={[5, 0.6, 3.2]} />
        </mesh>
        {/* mast and yard */}
        <mesh material={parts.darkWood} position={[parts.mastX, 10, 0]}>
          <cylinderGeometry args={[0.2, 0.32, 18, 12]} />
        </mesh>
        <mesh material={parts.darkWood} position={[parts.mastX, parts.yardY, 0]} rotation={[Math.PI / 2 + 0.05, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 20.5, 8]} />
        </mesh>
        <mesh geometry={parts.sail} material={parts.sailMat} position={[parts.mastX + 0.35, parts.yardY - 0.15, 0]} />
        {/* the artemon: a small foresail on a mast raked out over the bow */}
        <group position={[L / 2 - 3.2, sheer(0.9) - 0.2, 0]} rotation={[0, 0, -0.62]}>
          <mesh material={parts.darkWood} position={[0, 4, 0]}>
            <cylinderGeometry args={[0.1, 0.16, 8, 8]} />
          </mesh>
          <mesh material={parts.darkWood} position={[0, 7.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 6, 6]} />
          </mesh>
          <mesh geometry={parts.artemonSail} material={parts.sailMat} position={[0.25, 5.6, 0]} rotation={[0, Math.PI / 2, 0.62]} />
        </group>
        {/* two steering oars at the stern quarters */}
        {[1, -1].map((side) => (
          <mesh key={side} material={parts.darkWood} position={[-L / 2 + 3.4, 0.9, side * (halfWidth(0.12) + 0.35)]} rotation={[side * 0.35, 0, 0.9]}>
            <boxGeometry args={[0.2, 7.5, 0.8]} />
          </mesh>
        ))}
        <lineSegments geometry={parts.rig} material={parts.rope} />
        {children}
        {/* warm oil lanterns: a hot flame, a soft halo, and the light they throw on planks and sail */}
        {LANTERNS.map((l) => {
          const f = flicker(time, l.seed);
          return (
            <group key={l.seed} position={l.at}>
              <mesh material={parts.lampMat} scale={[1, 1.4, 1]}>
                <sphereGeometry args={[0.09, 12, 8]} />
              </mesh>
              <mesh material={parts.darkWood} position={[0, 0.2, 0]}>
                <boxGeometry args={[0.26, 0.06, 0.26]} />
              </mesh>
              <sprite material={parts.halo} scale={[2.4 * f, 2.4 * f, 1]} />
              <pointLight color="#ffa64d" intensity={l.power * f} distance={0} decay={2} />
            </group>
          );
        })}
      </group>
    </group>
  );
};
