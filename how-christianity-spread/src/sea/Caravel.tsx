import React, { useMemo } from "react";
import * as THREE from "three";
import { waveHeight } from "./waves";

// A sailing ship of the age of sail, built entirely in code (hull lofting and planking from Jonah's
// ship, jonah/src/storm/Ship.tsx). Two rigs:
// - "caravel": a Portuguese caravela latina of the late 1400s: three masts with lateen sails on long
//   slanted yards, the red cross of the Order of Christ on the sails, a raised aftcastle and a
//   sternpost rudder.
// - "square": a three-masted square-rigged ship, seen only as a dark shape at night (the crossing).

export const L = 22; // length (m)
export const W = 3.4; // half-beam
export const halfWidth = (u: number) => W * Math.pow(Math.sin(Math.PI * u), 0.55);
const draft = (u: number) => 1.8 * (0.3 + 0.7 * Math.pow(Math.sin(Math.PI * u), 0.5));
// gunwale height: rises towards both ends, much more at the stern (u = 0: the aftcastle)
const sheer = (u: number) => 1.7 + 0.8 * Math.pow(Math.abs(2 * u - 1), 4) + 1.4 * Math.pow(1 - u, 7);

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const plankTexture = (dark: boolean) => {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d")!;
  const r = rng(3);
  const planks = 16;
  const ph = c.height / planks;
  for (let i = 0; i < planks; i++) {
    const tone = (dark ? 22 : 96) + r() * (dark ? 10 : 30);
    g.fillStyle = `rgb(${tone + 22}, ${tone + 8}, ${tone - 6})`;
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
    for (let x = r() * 200; x < c.width; x += 180 + r() * 220) g.fillRect(x, i * ph, 2.5, ph);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

// Linen sail; on the caravel, the red cross of the Order of Christ (a red cross pattée with a white
// cross inside), as on Portuguese caravels of the time.
const sailTexture = (cross: { cx: number; cy: number; r: number } | null) => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  const r = rng(11);
  g.fillStyle = "#ddd0b2";
  g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 2500; k++) {
    g.fillStyle = `rgba(${60 + r() * 40}, ${45 + r() * 30}, 30, ${r() * 0.07})`;
    g.fillRect(r() * 512, r() * 512, 2 + r() * 18, 2 + r() * 18);
  }
  g.fillStyle = "rgba(70, 50, 30, 0.28)";
  for (let x = 0; x < 512; x += 40) g.fillRect(x, 0, 2, 512);
  if (cross) {
    // upright in the world, at the sail's centroid (the sail uv is world-aligned)
    const cx = cross.cx * 512;
    const cy = cross.cy * 512;
    const R = cross.r * 512;
    g.fillStyle = "#b0241c";
    g.beginPath();
    for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const px = -dy;
      const py = dx;
      g.moveTo(cx + dx * R * 0.15 + px * R * 0.13, cy + dy * R * 0.15 + py * R * 0.13);
      g.lineTo(cx + dx * R + px * R * 0.46, cy + dy * R + py * R * 0.46);
      g.lineTo(cx + dx * R - px * R * 0.46, cy + dy * R - py * R * 0.46);
      g.lineTo(cx + dx * R * 0.15 - px * R * 0.13, cy + dy * R * 0.15 - py * R * 0.13);
    }
    g.fill();
    g.fillRect(cx - R * 0.22, cy - R * 0.22, R * 0.44, R * 0.44);
    g.fillStyle = "#f2ead6";
    g.fillRect(cx - R * 0.065, cy - R * 0.76, R * 0.13, R * 1.52);
    g.fillRect(cx - R * 0.76, cy - R * 0.065, R * 1.52, R * 0.13);
  }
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

// ---------- Sails ----------
// A lateen sail: a triangle hung from a long slanted yard (fore end low, aft end high), its third
// corner (the clew) tied down aft. Bellied out to leeward (+z) by the wind, its free edge rippling.
type Lateen = { mast: number; foot: [number, number, number]; peak: [number, number, number]; clew: [number, number, number]; belly: number };
const NS = 24;
const NT = 16;
const lateenPositions = (s: Lateen, t: number, gust: number) => {
  const out = new Float32Array((NS + 1) * (NT + 1) * 3);
  let k = 0;
  for (let j = 0; j <= NT; j++) {
    const v = j / NT; // 0 at the yard, 1 at the clew
    for (let i = 0; i <= NS; i++) {
      const u = i / NS; // along the yard
      const yx = s.foot[0] + (s.peak[0] - s.foot[0]) * u;
      const yy = s.foot[1] + (s.peak[1] - s.foot[1]) * u;
      const x = yx + (s.clew[0] - yx) * v;
      const y = yy + (s.clew[1] - yy) * v;
      const belly = s.belly * (0.85 + 0.15 * gust) * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.15)) * (1 - 0.5 * v);
      const ripple = 0.06 * v * Math.sin(9 * u + 6 * t + 4 * v);
      out[k++] = x;
      out[k++] = y;
      out[k++] = belly + ripple;
    }
  }
  return out;
};
// the sail's box in its own (x, y): its uv is world-aligned, so the painted cross stands upright
const sailBox = (s: Lateen) => {
  const xs = [s.foot[0], s.peak[0], s.clew[0]];
  const ys = [s.foot[1], s.peak[1], s.clew[1]];
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};
// where the cross goes: at the triangle's centroid, sized to its smaller dimension
export const sailCross = (s: Lateen) => {
  const b = sailBox(s);
  const cx = (s.foot[0] + s.peak[0] + s.clew[0]) / 3;
  const cy = (s.foot[1] + s.peak[1] + s.clew[1]) / 3;
  const size = Math.min(b.x1 - b.x0, b.y1 - b.y0);
  return { cx: (cx - b.x0) / (b.x1 - b.x0), cy: 1 - (cy - b.y0) / (b.y1 - b.y0), r: (0.2 * size) / Math.max(b.x1 - b.x0, b.y1 - b.y0) };
};
const lateenGeometry = (s: Lateen) => {
  const g = new THREE.PlaneGeometry(1, 1, NS, NT);
  const b = sailBox(s);
  const pos = lateenPositions(s, 0, 0);
  const uv = new Float32Array((NS + 1) * (NT + 1) * 2);
  for (let k = 0; k < (NS + 1) * (NT + 1); k++) {
    uv[2 * k] = (pos[3 * k] - b.x0) / (b.x1 - b.x0);
    uv[2 * k + 1] = (pos[3 * k + 1] - b.y0) / (b.y1 - b.y0);
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("position", new THREE.BufferAttribute(lateenPositions(s, 0, 0), 3));
  return g;
};
// A square sail: hangs from its yard, bellied forward by the wind
const squarePositions = (w: number, h: number, t: number, gust: number) => {
  const out = new Float32Array((NS + 1) * (NT + 1) * 3);
  let k = 0;
  for (let j = 0; j <= NT; j++) {
    const v = j / NT;
    for (let i = 0; i <= NS; i++) {
      const u = i / NS;
      const belly = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) * (0.9 + 0.3 * gust);
      out[k++] = belly + 0.05 * v * Math.sin(7 * u + 5 * t);
      out[k++] = -v * h;
      out[k++] = (u - 0.5) * w;
    }
  }
  return out;
};

const CARAVEL_SAILS: Lateen[] = [
  // main (tallest), then foremast, then mizzen; x along the hull (bow +x)
  { mast: 1.5, foot: [8.2, 4.2, 0], peak: [-6.8, 17.5, 0], clew: [-5.2, 3.2, 0], belly: 1.6 },
  { mast: 6.8, foot: [11.0, 4.0, 0], peak: [1.2, 13.2, 0], clew: [2.3, 3.3, 0], belly: 1.2 },
  { mast: -5.4, foot: [-1.8, 4.6, 0], peak: [-10.6, 12.2, 0], clew: [-9.8, 4.5, 0], belly: 0.9 },
];
const SQUARE_SAILS = [
  { mast: 6.2, y: 13, w: 9, h: 6.5 },
  { mast: 6.2, y: 18.5, w: 6.5, h: 4.5 },
  { mast: 0.6, y: 15, w: 10.5, h: 7.5 },
  { mast: 0.6, y: 21, w: 7.5, h: 5 },
  { mast: -5.6, y: 12.5, w: 7, h: 5 },
];

// ---------- Where the ship sits ----------
export type ShipPose = { y: number; pitch: number; roll: number; matrix: THREE.Matrix4; plunge: number };
export const shipPose = (time: number, position: [number, number], heading: number): ShipPose => {
  const [px, pz] = position;
  const cx = Math.cos(heading);
  const sz = Math.sin(heading);
  const at = (along: number, across: number, t = time) => waveHeight(px + cx * along + sz * across, pz - sz * along + cx * across, t);
  const bow = at(L * 0.42, 0);
  const stern = at(-L * 0.42, 0);
  const port = at(0, W);
  const star = at(0, -W);
  const mid = at(0, 0);
  const y = 0.7 * mid + 0.075 * (bow + stern + port + star) - 1.1;
  const pitch = Math.atan2(bow - stern, L * 0.84);
  const roll = -Math.atan2(port - star, 2 * W) * 0.85 + 0.06 + 0.02 * Math.sin(time * 0.9);
  const plunge = Math.max(0, (bow - at(L * 0.42, 0, time - 0.15)) / 0.15);
  const matrix = new THREE.Matrix4().compose(
    new THREE.Vector3(px, y, pz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, heading, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(roll, 0, pitch, "YXZ"))),
    new THREE.Vector3(1, 1, 1),
  );
  return { y, pitch, roll, matrix, plunge };
};

// One oil lantern at the stern (the night crossing)
export const STERN_LANTERN: [number, number, number] = [-L / 2 + 2.2, sheer(0.1) + 1.0, 0];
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

export const SailingShip: React.FC<{
  rig: "caravel" | "square";
  time: number;
  position: [number, number];
  heading: number;
  pose: ShipPose;
  lantern?: boolean;
  dark?: boolean;
  children?: React.ReactNode;
}> = ({ rig, time, position, heading, pose, lantern = false, dark = false, children }) => {
  const parts = useMemo(() => {
    const wood = new THREE.MeshStandardMaterial({ map: plankTexture(dark), roughness: 0.6, side: THREE.DoubleSide, color: dark ? "#6a5a4c" : "#f0e0cc" });
    wood.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n  if (!gl_FrontFacing) diffuseColor.rgb *= 0.22;");
    };
    const darkWood = new THREE.MeshStandardMaterial({ color: dark ? "#140d07" : "#3a2717", roughness: 0.65 });
    const castle = new THREE.MeshStandardMaterial({ map: plankTexture(dark), roughness: 0.6, color: dark ? "#4a3e34" : "#c4ab90" });
    const deck = new THREE.MeshStandardMaterial({ color: dark ? "#0c0805" : "#4a3420", roughness: 0.9 });
    const sailMat = new THREE.MeshStandardMaterial({ map: sailTexture(null), roughness: 0.85, side: THREE.DoubleSide, color: dark ? "#3c3a38" : "#ffffff" });
    const crossMats = CARAVEL_SAILS.map((sl) => new THREE.MeshStandardMaterial({ map: sailTexture(sailCross(sl)), roughness: 0.85, side: THREE.DoubleSide }));
    const lampMat = new THREE.MeshBasicMaterial({ color: "#ffd08a", toneMapped: false });
    const halo = new THREE.SpriteMaterial({ map: haloTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false });
    const lateens = rig === "caravel" ? CARAVEL_SAILS.map((s) => lateenGeometry(s)) : [];
    const squares = rig === "square" ? SQUARE_SAILS.map(() => new THREE.PlaneGeometry(1, 1, NS, NT)) : [];
    const rope = new THREE.LineBasicMaterial({ color: dark ? "#050302" : "#1a120b" });
    const masts = rig === "caravel" ? CARAVEL_SAILS.map((s) => ({ x: s.mast, h: Math.max(s.peak[1], s.foot[1]) * 0.8 })) : [{ x: 6.2, h: 21 }, { x: 0.6, h: 25 }, { x: -5.6, h: 17 }];
    const rigLines = new THREE.BufferGeometry().setFromPoints(
      masts.flatMap((m) => [
        [m.x, m.h, 0, m.x + 1.2, sheer(0.5 + m.x / L) - 0.1, halfWidth(0.5 + m.x / L)],
        [m.x, m.h, 0, m.x + 1.2, sheer(0.5 + m.x / L) - 0.1, -halfWidth(0.5 + m.x / L)],
        [m.x, m.h, 0, m.x - 3.5, sheer(0.5 + (m.x - 3.5) / L), 0],
      ]).flatMap(([a, b, c, d, e, f]) => [new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f)]),
    );
    return {
      hull: hullGeometry(),
      deckGeo: deckGeometry(),
      wood,
      darkWood,
      castle,
      deck,
      sailMat,
      crossMats,
      lampMat,
      halo,
      lateens,
      squares,
      rope,
      masts,
      rigLines,
    };
  }, [rig, dark]);

  const gust = 0.5 + 0.5 * Math.sin(time * 1.1) * Math.sin(time * 0.6 + 1);
  parts.lateens.forEach((g, i) => {
    g.setAttribute("position", new THREE.BufferAttribute(lateenPositions(CARAVEL_SAILS[i], time, gust), 3));
    g.computeVertexNormals();
  });
  parts.squares.forEach((g, i) => {
    g.setAttribute("position", new THREE.BufferAttribute(squarePositions(SQUARE_SAILS[i].w, SQUARE_SAILS[i].h, time, gust), 3));
    g.computeVertexNormals();
  });

  const { y, pitch, roll } = pose;
  const [px, pz] = position;
  const f = flicker(time, 1.3);
  return (
    <group position={[px, y, pz]} rotation={[0, heading, 0]}>
      <group rotation={[roll, 0, pitch]} rotation-order="YXZ">
        <mesh geometry={parts.hull} material={parts.wood} />
        <mesh geometry={parts.deckGeo} material={parts.deck} position={[0, 1.55, 0]} />
        {/* the aftcastle: a raised deck house at the stern */}
        <mesh material={parts.castle} position={[-L / 2 + 3.4, 3.15, 0]}>
          <boxGeometry args={[4.2, 1.5, halfWidth(0.16) * 1.6]} />
        </mesh>
        {/* sternpost rudder */}
        <mesh material={parts.darkWood} position={[-L / 2 - 0.15, 0.6, 0]}>
          <boxGeometry args={[0.6, 4.2, 0.18]} />
        </mesh>
        {/* bowsprit */}
        <mesh material={parts.darkWood} position={[L / 2 + 1.2, 3.2, 0]} rotation={[0, 0, -1.2]}>
          <cylinderGeometry args={[0.1, 0.14, 4, 8]} />
        </mesh>
        {parts.masts.map((m, i) => (
          <mesh key={i} material={parts.darkWood} position={[m.x, m.h / 2 + 1, 0]}>
            <cylinderGeometry args={[0.12, 0.22, m.h, 12]} />
          </mesh>
        ))}
        {/* caravel: the long slanted yards and the lateen sails */}
        {rig === "caravel"
          ? CARAVEL_SAILS.map((s, i) => {
              const dx = s.peak[0] - s.foot[0];
              const dy = s.peak[1] - s.foot[1];
              const len = Math.hypot(dx, dy) + 1.2;
              return (
                <group key={i}>
                  <mesh material={parts.darkWood} position={[(s.foot[0] + s.peak[0]) / 2, (s.foot[1] + s.peak[1]) / 2, 0.05]} rotation={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]}>
                    <cylinderGeometry args={[0.07, 0.11, len, 8]} />
                  </mesh>
                  <mesh geometry={parts.lateens[i]} material={parts.crossMats[i]} />
                </group>
              );
            })
          : SQUARE_SAILS.map((s, i) => (
              // yards braced round ~30 degrees, as ships sail with the wind on the quarter
              <group key={i} position={[s.mast, 0, 0]} rotation={[0, 0.52, 0]}>
                <group position={[-s.mast, 0, 0]}>
                <mesh material={parts.darkWood} position={[s.mast, s.y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.08, 0.08, s.w + 1, 8]} />
                </mesh>
                <mesh geometry={parts.squares[i]} material={parts.sailMat} position={[s.mast + 0.2, s.y - 0.1, 0]} />
                </group>
              </group>
            ))}
        <lineSegments geometry={parts.rigLines} material={parts.rope} />
        {children}
        {lantern ? (
          <group position={STERN_LANTERN}>
            <mesh material={parts.lampMat} scale={[1, 1.4, 1]}>
              <sphereGeometry args={[0.1, 12, 8]} />
            </mesh>
            <sprite material={parts.halo} scale={[2.8 * f, 2.8 * f, 1]} />
            <pointLight color="#ffa64d" intensity={140 * f} distance={0} decay={2} />
          </group>
        ) : null}
      </group>
    </group>
  );
};
