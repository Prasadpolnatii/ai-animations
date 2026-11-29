import React, { useMemo } from "react";
import * as THREE from "three";
import { injectUnderwater } from "./underwater";

// The great fish (Jonah 1:17): a huge, heavy-bodied fish, modelled in code. The body is lofted along
// its length from elliptical cross-sections (blunt broad head, deep belly, narrow tail stalk). It swims
// with a travelling S-wave that grows towards the tail, and its lower jaw drops open (the head's
// vertices below the mouth line swing down about a hinge). Skin: countershaded (dark back, pale
// belly), mottled, with gill slits and a pale lateral line; the inside of the mouth is dark.

export const FISH_LENGTH = 28;
const HMAX = 6.2;
const NS = 140; // rings along the body
const NT = 48; // points around each ring
const MOUTH_END = 0.13; // the jaw runs from the snout back to here (fraction of length)

// Snout: the head narrows to a rounded nose (a sloping forehead and chin), not a flat face
const snout = (s: number) => Math.sqrt(Math.min(1, (s + 0.006) / 0.16)) * (0.86 + 0.14 * smoothstep(0, 0.16, s));
const height = (s: number) => HMAX * Math.pow(Math.sin(Math.PI * (s * 0.86 + 0.1)), 0.65) * (1 - 0.66 * smoothstep(0.58, 1, s)) * snout(s);
const width = (s: number) => height(s) * (0.64 - 0.3 * s);
const yOff = (s: number) => -0.08 * height(s);
const mouthY = (s: number) => yOff(s) - 0.04 * height(s) + 0.9 * s;

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const skinTexture = () => {
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  // countershading around the body: v = 0 / 1 is the back, 0.5 the belly
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, "#26302f");
  grd.addColorStop(0.28, "#3f4b46");
  grd.addColorStop(0.42, "#8e9786");
  grd.addColorStop(0.5, "#b8bca8");
  grd.addColorStop(0.58, "#8e9786");
  grd.addColorStop(0.72, "#3f4b46");
  grd.addColorStop(1, "#26302f");
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  const r = rng(19);
  // mottling: soft dark blotches on the back and flanks, paler flecks
  for (let k = 0; k < 900; k++) {
    const x = r() * W;
    const yv = r();
    const flank = Math.abs(yv - 0.5) > 0.12;
    const rad = 6 + r() * 26;
    const dark = r() < 0.7;
    const grd2 = g.createRadialGradient(x, yv * H, 0, x, yv * H, rad);
    const a = flank ? 0.4 + r() * 0.3 : 0.1;
    grd2.addColorStop(0, dark ? `rgba(16, 20, 18, ${a})` : `rgba(190, 196, 178, ${a * 0.7})`);
    grd2.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd2;
    g.fillRect(x - rad, yv * H - rad, rad * 2, rad * 2);
  }
  // fine scale texture
  for (let k = 0; k < 22000; k++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"}, ${r() * 0.05})`;
    g.fillRect(r() * W, r() * H, 2, 2);
  }
  // lateral lines and gill slits (the gills are just behind the jaw)
  g.strokeStyle = "rgba(200, 205, 190, 0.35)";
  g.lineWidth = 2;
  for (const v of [0.27, 0.73]) {
    g.beginPath();
    g.moveTo(W * 0.17, H * v);
    g.bezierCurveTo(W * 0.4, H * (v + (v < 0.5 ? -0.03 : 0.03)), W * 0.7, H * v, W * 0.95, H * v);
    g.stroke();
  }
  g.strokeStyle = "rgba(10, 12, 10, 0.55)";
  g.lineWidth = 5;
  for (const side of [0, 1]) {
    for (let k = 0; k < 4; k++) {
      const x = W * (0.155 + k * 0.012);
      g.beginPath();
      if (side === 0) {
        g.moveTo(x, H * 0.12);
        g.quadraticCurveTo(x + 12, H * 0.27, x, H * 0.42);
      } else {
        g.moveTo(x, H * 0.58);
        g.quadraticCurveTo(x + 12, H * 0.73, x, H * 0.88);
      }
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

// Body: x runs from the snout (0) back along -x; aS = fraction of the length, aJaw = 1 for the lower jaw.
const bodyGeometry = () => {
  const pos: number[] = [];
  const uv: number[] = [];
  const sAttr: number[] = [];
  const jaw: number[] = [];
  for (let i = 0; i <= NS; i++) {
    const s = i / NS;
    const h = height(s);
    const w = width(s);
    for (let j = 0; j <= NT; j++) {
      const th = (j / NT) * Math.PI * 2;
      const y = (h / 2) * Math.cos(th) + yOff(s);
      // fuller flanks, flatter belly
      const z = (w / 2) * Math.sign(Math.sin(th)) * Math.pow(Math.abs(Math.sin(th)), 0.8);
      const x = -s * FISH_LENGTH;
      pos.push(x, y, z);
      uv.push(s, j / NT);
      sAttr.push(s);
      jaw.push(s < MOUTH_END && y < mouthY(s) ? 1 : 0);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < NS; i++) {
    for (let j = 0; j < NT; j++) {
      const a = i * (NT + 1) + j;
      const b = a + NT + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1); // outward-facing
    }
  }
  // close the snout with a cap (a fan to the centre of the first ring)
  const centre = pos.length / 3;
  pos.push(0.25, yOff(0), 0);
  uv.push(0, 0.5);
  sAttr.push(0);
  jaw.push(0);
  for (let j = 0; j < NT; j++) idx.push(centre, j, j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aS", new THREE.Float32BufferAttribute(sAttr, 1));
  g.setAttribute("aJaw", new THREE.Float32BufferAttribute(jaw, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

// The swimming wave, the same in the shader and for the fins in JS
const AMP = 1.5;
const swim = (s: number, t: number) => AMP * Math.pow(s, 1.8) * Math.sin(Math.PI * 2 * (s * 1.05 - t * 0.55)) - 0.15 * Math.sin(Math.PI * 2 * (-t * 0.55));
const swimSlope = (s: number, t: number) => (swim(Math.min(1, s + 0.01), t) - swim(Math.max(0, s - 0.01), t)) / (0.02 * FISH_LENGTH);

const finShape = (pts: [number, number][]) => {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  return new THREE.ShapeGeometry(s, 8);
};

export const Fish: React.FC<{ time: number; jaw: number; position: THREE.Vector3; direction: THREE.Vector3; flash?: number }> = ({
  time,
  jaw,
  position,
  direction,
}) => {
  const parts = useMemo(() => {
    // darker than the texture: a vast shape out of the deep
    const mat = new THREE.MeshStandardMaterial({ map: skinTexture(), color: "#7a847c", roughness: 0.62, metalness: 0.02, side: THREE.DoubleSide });
    const uniforms = { uTime: { value: 0 }, uJaw: { value: 0 } };
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
attribute float aS;
attribute float aJaw;
uniform float uTime;
uniform float uJaw;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
// lower jaw swings down about its hinge; the upper head lifts a little
vec2 hinge = vec2(-${(MOUTH_END * FISH_LENGTH).toFixed(2)}, ${mouthY(MOUTH_END).toFixed(2)});
float ang = aJaw > 0.5 ? -uJaw : (aS < ${MOUTH_END.toFixed(2)} + 0.03 ? uJaw * 0.32 * smoothstep(${(MOUTH_END + 0.03).toFixed(2)}, 0.0, aS) : 0.0);
vec2 q = transformed.xy - hinge;
transformed.xy = hinge + vec2(q.x * cos(ang) - q.y * sin(ang), q.x * sin(ang) + q.y * cos(ang));
// the swimming S-wave, growing towards the tail
transformed.z += ${AMP.toFixed(2)} * pow(aS, 1.8) * sin(6.28318 * (aS * 1.05 - uTime * 0.55)) - 0.15 * sin(6.28318 * (-uTime * 0.55));`,
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.025, 0.006, 0.008); // inside the mouth: dark flesh, then black`,
      );
      injectUnderwater(shader, 0.8, 0.7);
    };
    const finMat = new THREE.MeshStandardMaterial({ color: "#2b3532", roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: "#050607", roughness: 0.05, metalness: 0.2 });
    const irisMat = new THREE.MeshStandardMaterial({ color: "#3a2f18", roughness: 0.15, metalness: 0.3 }); // dark, wet, a bronze glint
    return {
      body: bodyGeometry(),
      mat,
      uniforms,
      finMat,
      eyeMat,
      irisMat,
      tail: finShape([[0, 0], [-4.2, 4.4], [-5.2, 4.6], [-3.4, 1.2], [-2.6, 0], [-3.4, -1.2], [-5.2, -4.4], [-4.2, -4.2]]),
      dorsal: finShape([[0, 0], [2.2, 2.6], [4.6, 2.3], [6.8, 1.2], [8.5, 0]]),
      anal: finShape([[0, 0], [1.6, -1.6], [3.4, -1.4], [4.4, 0]]),
      pectoral: finShape([[0, 0], [-2.6, 1.0], [-3.6, 0.2], [-2.4, -0.9]]),
    };
  }, []);
  parts.uniforms.uTime.value = time;
  parts.uniforms.uJaw.value = jaw;

  // Orientation: nose along `direction`, back kept up (no roll), like a real fish
  const fwd = direction.clone().normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const side = new THREE.Vector3().crossVectors(fwd, up);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(fwd, up, side));
  const at = (s: number) => ({ x: -s * FISH_LENGTH, z: swim(s, time), yaw: -Math.atan(swimSlope(s, time)) });
  const tail = at(1);
  const dorsal = at(0.42);
  const anal = at(0.68);
  const eyeS = 0.06;
  const eyeY = yOff(eyeS) + height(eyeS) * 0.2;
  const eyeZ = (width(eyeS) / 2) * 0.86;
  return (
    <group position={position} quaternion={q}>
      <mesh geometry={parts.body} material={parts.mat} />
      {/* eyes */}
      {[1, -1].map((side) => (
        <group key={side} position={[-eyeS * FISH_LENGTH, eyeY, side * eyeZ + swim(eyeS, time)]}>
          <mesh material={parts.irisMat} scale={[1, 1, 0.5]}>
            <sphereGeometry args={[0.32, 20, 14]} />
          </mesh>
          <mesh material={parts.eyeMat} position={[0, 0, side * 0.12]} scale={[1, 1, 0.5]}>
            <sphereGeometry args={[0.2, 16, 12]} />
          </mesh>
        </group>
      ))}
      {/* fins, riding the swimming wave */}
      <group position={[tail.x + 0.3, yOff(1), tail.z]} rotation={[0, tail.yaw, 0]}>
        <mesh geometry={parts.tail} material={parts.finMat} />
      </group>
      <group position={[dorsal.x + 3.5, yOff(0.42) + height(0.42) / 2 - 0.25, dorsal.z]} rotation={[0, dorsal.yaw, 0]}>
        <mesh geometry={parts.dorsal} material={parts.finMat} scale={[-1, 1, 1]} />
      </group>
      <group position={[anal.x + 2, yOff(0.68) - height(0.68) / 2 + 0.2, anal.z]} rotation={[0, anal.yaw, 0]}>
        <mesh geometry={parts.anal} material={parts.finMat} scale={[-1, 1, 1]} />
      </group>
      {[1, -1].map((side) => (
        <group
          key={side}
          position={[-0.2 * FISH_LENGTH, yOff(0.2) - height(0.2) * 0.18, side * (width(0.2) / 2 - 0.1) + swim(0.2, time)]}
          rotation={[side * (0.9 + 0.15 * Math.sin(time * 3)), side * 0.5, -0.25]}
        >
          <mesh geometry={parts.pectoral} material={parts.finMat} />
        </group>
      ))}
    </group>
  );
};
