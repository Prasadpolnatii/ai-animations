import React, { useMemo } from "react";
import * as THREE from "three";
import { underwater } from "./underwater";

// Jonah under the water, as real as code allows: an articulated figure about 1.75 m tall (shaped
// torso, head with nose, beard and hair, shoulders, elbows, hands with fingers, hips, knees, feet),
// a woven linen tunic that billows and lifts as he sinks, a belt, hair streaming upwards. He fights
// hard as he goes in, then tires and reaches up towards the light. Lit by the water: rippling
// caustics from above and soft scattered light all round (not a black silhouette).
// Local frame: pelvis at the origin, +y up, facing +z.

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// A limb segment hanging down from its joint: rounded ends, tapering from r0 to r1 over `len`.
const limb = (len: number, r0: number, r1: number) => {
  const pts: THREE.Vector2[] = [];
  const N = 6;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r0 * Math.sin(a), -r0 + r0 * Math.cos(a)));
  }
  for (let i = 1; i < 8; i++) {
    const s = i / 8;
    pts.push(new THREE.Vector2(r0 + (r1 - r0) * s, -r0 - (len - r0 - r1) * s));
  }
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r1 * Math.cos(a), -len + r1 - r1 * Math.sin(a)));
  }
  return new THREE.LatheGeometry(pts, 18);
};

// Torso from the waist (y = 0) up to the base of the neck: chest, shoulders, flatter front to back
const torso = () => {
  const prof: [number, number][] = [
    [0.0, -0.02],
    [0.15, 0.0],
    [0.155, 0.1],
    [0.18, 0.24],
    [0.195, 0.34],
    [0.19, 0.42],
    [0.15, 0.49],
    [0.07, 0.53],
    [0.0, 0.54],
  ];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 28);
  g.scale(1, 1, 0.64);
  return g;
};

// Woven linen: fine weave, slub threads, soft vertical fold shading
const linenTexture = (base: string, seed: number) => {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  const r = rng(seed);
  for (let y = 0; y < 512; y += 2) {
    g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.05})`;
    g.fillRect(0, y, 512, 1);
  }
  for (let x = 0; x < 512; x += 2) {
    g.fillStyle = `rgba(255,255,255,${0.02 + r() * 0.04})`;
    g.fillRect(x, 0, 1, 512);
  }
  for (let k = 0; k < 160; k++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "60,40,20" : "230,210,180"},${0.06 + r() * 0.08})`;
    g.fillRect(r() * 512, r() * 512, 20 + r() * 80, 1.5);
  }
  for (let k = 0; k < 14; k++) {
    const x = r() * 512;
    const grd = g.createLinearGradient(x - 18, 0, x + 18, 0);
    grd.addColorStop(0, "rgba(0,0,0,0)");
    grd.addColorStop(0.5, "rgba(0,0,0,0.18)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(x - 18, 0, 36, 512);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
};

// The tunic's skirt, from the belt to below the knee: a ring mesh deformed every frame.
const SK_R = 16; // rings, belt to hem
const SK_T = 32; // around
const skirtBase = () => {
  const g = new THREE.BufferGeometry();
  const idx: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i <= SK_R; i++) for (let j = 0; j <= SK_T; j++) uv.push(j / SK_T, 1 - i / SK_R);
  for (let i = 0; i < SK_R; i++) {
    for (let j = 0; j < SK_T; j++) {
      const a = i * (SK_T + 1) + j;
      const b = a + SK_T + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((SK_R + 1) * (SK_T + 1) * 3), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
};
// drag: 0 (still) .. 1 (sinking fast); the hem lifts and flares, ripples run round it
const skirtPositions = (t: number, drag: number) => {
  const out = new Float32Array((SK_R + 1) * (SK_T + 1) * 3);
  let k = 0;
  for (let i = 0; i <= SK_R; i++) {
    const s = i / SK_R;
    for (let j = 0; j <= SK_T; j++) {
      const th = (j / SK_T) * Math.PI * 2;
      const ripple = 1 + 0.32 * Math.sin(3 * th + 2.1 * t) + 0.2 * Math.sin(5 * th - 3.3 * t + s * 4);
      const r = 0.16 + 0.15 * s + (0.05 + 0.2 * drag) * Math.pow(s, 1.5) * ripple;
      const y = -s * 0.78 + (0.12 + 0.32 * drag) * s * s * (0.6 + 0.4 * Math.sin(2 * th + 1.7 * t + s * 2));
      out[k++] = r * Math.sin(th);
      out[k++] = y;
      out[k++] = r * Math.cos(th) * 0.82;
    }
  }
  return out;
};

// Hair: locks from the scalp streaming upward (relative to him) as he sinks, waving
const LOCKS = 110;
const LOCK_SEG = 10;
const hairBase = () => {
  const g = new THREE.BufferGeometry();
  const idx: number[] = [];
  for (let l = 0; l < LOCKS; l++) {
    for (let s = 0; s < LOCK_SEG; s++) {
      const a = (l * (LOCK_SEG + 1) + s) * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(LOCKS * (LOCK_SEG + 1) * 2 * 3), 3));
  g.setIndex(idx);
  return g;
};
const LOCK_ROOTS = (() => {
  const r = rng(77);
  return Array.from({ length: LOCKS }, () => {
    const th = r() * Math.PI * 2;
    const ph = 0.15 + r() * 0.9; // from the crown down the back and sides
    const back = Math.cos(th) < 0.3 ? 1 : 0.4; // most hair behind the face
    return { th, ph, len: (0.12 + r() * 0.14) * back + 0.05, w: 0.005 + r() * 0.006, seed: r() * 10 };
  });
})();
const hairPositions = (t: number, lift: THREE.Vector3) => {
  const out = new Float32Array(LOCKS * (LOCK_SEG + 1) * 2 * 3);
  let k = 0;
  for (const L of LOCK_ROOTS) {
    const root = new THREE.Vector3(Math.sin(L.th) * Math.sin(L.ph) * 0.1, Math.cos(L.ph) * 0.12, Math.cos(L.th) * Math.sin(L.ph) * 0.11);
    const out0 = root.clone().normalize();
    const side = new THREE.Vector3(Math.cos(L.th), 0, -Math.sin(L.th));
    let p = root.clone();
    for (let s = 0; s <= LOCK_SEG; s++) {
      const u = s / LOCK_SEG;
      const dir = out0
        .clone()
        .multiplyScalar(1 - u * 0.55)
        .add(lift.clone().multiplyScalar(u * u * 0.9))
        .add(side.clone().multiplyScalar(0.45 * Math.sin(t * 1.6 + L.seed + u * 4)))
        .normalize();
      if (s > 0) p = p.clone().add(dir.multiplyScalar(L.len / LOCK_SEG));
      const w = L.w * (1 - u * 0.75);
      out.set([p.x + side.x * w, p.y + side.y * w, p.z + side.z * w, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w], k);
      k += 6;
    }
  }
  return out;
};

// Smooth "noise" for limbs: a few incommensurate sines
const wob = (t: number, seed: number) => Math.sin(t * 1.7 + seed) * 0.55 + Math.sin(t * 2.9 + seed * 2.3) * 0.3 + Math.sin(t * 4.3 + seed * 0.7) * 0.15;

const Hand: React.FC<{ curl: number; skin: THREE.Material; finger: THREE.BufferGeometry }> = ({ curl, skin, finger }) => (
  <group>
    <mesh material={skin} position={[0, -0.04, 0]} scale={[1, 1.15, 0.45]}>
      <sphereGeometry args={[0.042, 12, 10]} />
    </mesh>
    {[-0.026, -0.009, 0.009, 0.026].map((x, i) => (
      <group key={i} position={[x, -0.085, 0]} rotation={[-curl * (0.8 + i * 0.1), 0, 0]}>
        <mesh geometry={finger} material={skin} />
      </group>
    ))}
    <group position={[0.04, -0.035, 0.01]} rotation={[-0.4 * curl, 0, 0.9]}>
      <mesh geometry={finger} material={skin} />
    </group>
  </group>
);

export type JonahPose = { position: THREE.Vector3; sinkSpeed: number };

export const Jonah: React.FC<{ time: number; since: number; pose: JonahPose }> = ({ time, since, pose }) => {
  const parts = useMemo(() => {
    const skin = underwater(new THREE.MeshStandardMaterial({ color: "#9a6248", roughness: 0.5 }), 0.8, 0.5);
    const linenTex = linenTexture("#7c5f40", 5); // undyed wool-linen, darkened by the water
    const tunic = underwater(new THREE.MeshStandardMaterial({ map: linenTex, roughness: 0.95, side: THREE.DoubleSide }), 0.75, 0.45);
    const belt = underwater(new THREE.MeshStandardMaterial({ color: "#3e2616", roughness: 0.8 }), 0.5, 0.4);
    const hair = underwater(new THREE.MeshStandardMaterial({ color: "#241710", roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }), 0.5, 0.4);
    const eye = new THREE.MeshStandardMaterial({ color: "#120c08", roughness: 0.3 });
    return {
      skin,
      tunic,
      belt,
      hair,
      eye,
      torso: torso(),
      upperArm: limb(0.3, 0.058, 0.05),
      foreArm: limb(0.27, 0.046, 0.034),
      thigh: limb(0.44, 0.085, 0.06),
      shin: limb(0.42, 0.058, 0.04),
      finger: limb(0.075, 0.011, 0.008),
      skirt: skirtBase(),
      hairGeo: hairBase(),
    };
  }, []);

  // how hard he is fighting: violent as he goes in, tiring as he sinks
  const fight = Math.exp(-since / 1.6) * 0.85 + 0.15;
  const tt = time;
  const drag = Math.min(1, pose.sinkSpeed / 3);
  parts.skirt.setAttribute("position", new THREE.BufferAttribute(skirtPositions(tt, drag), 3));
  parts.skirt.computeVertexNormals();
  // hair streams opposite to his motion (he sinks, so it rises) in his own frame, roughly
  parts.hairGeo.setAttribute("position", new THREE.BufferAttribute(hairPositions(tt, new THREE.Vector3(0, 1, 0).multiplyScalar(0.35 + 0.45 * drag)), 3));
  parts.hairGeo.computeVertexNormals();

  // body: a slow tumble, leaning back to look up at the light, turning
  const bodyRot: [number, number, number] = [-0.25 - 0.25 * Math.sin(since * 0.6) + 0.15 * fight * wob(tt, 1), 0.7 + since * 0.35, 0.18 * Math.sin(since * 0.8) + 0.12 * fight * wob(tt, 2)];
  // arms: thrashing up and out at first, then reaching up slowly
  const arm = (side: 1 | -1) => {
    const raise = 2.2 + 0.5 * fight * wob(tt * 1.4, side * 3) - 0.35 * (1 - fight);
    const fwd = -0.5 + 0.6 * fight * wob(tt * 1.2, side * 5 + 1);
    const elbow = -(0.35 + 0.5 * (0.5 + 0.5 * wob(tt * 1.6, side * 7)) * (0.4 + fight));
    const wrist = 0.25 * wob(tt * 2, side * 9);
    return { raise: side * raise, fwd, elbow, wrist };
  };
  const leg = (side: 1 | -1) => {
    const hip = -0.35 + 0.45 * fight * Math.sin(tt * 3.4 + (side > 0 ? 0 : Math.PI)) - 0.15 * (1 - fight);
    const knee = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(tt * 3.4 + (side > 0 ? 0.9 : 0.9 + Math.PI))) * (0.3 + fight);
    return { hip, knee, out: side * (0.08 + 0.08 * fight * wob(tt, side * 11)) };
  };
  const head = { tilt: -0.35 - 0.15 * Math.sin(since * 0.9), turn: 0.25 * wob(tt * 0.7, 13) };

  return (
    <group position={pose.position} rotation={bodyRot}>
      {/* torso in the tunic, belt, and the skirt of the tunic */}
      <mesh geometry={parts.torso} material={parts.tunic} />
      <mesh material={parts.belt} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.66, 1]} position={[0, 0.02, 0]}>
        <torusGeometry args={[0.158, 0.022, 8, 28]} />
      </mesh>
      <mesh geometry={parts.skirt} material={parts.tunic} position={[0, 0.02, 0]} />
      {/* neck and head */}
      <mesh material={parts.skin} position={[0, 0.56, 0]}>
        <cylinderGeometry args={[0.048, 0.055, 0.1, 12]} />
      </mesh>
      <group position={[0, 0.62, 0.01]} rotation={[head.tilt, head.turn, 0]}>
        <mesh material={parts.skin} position={[0, 0.1, 0]} scale={[0.92, 1.12, 1.0]}>
          <sphereGeometry args={[0.105, 24, 18]} />
        </mesh>
        {/* nose, brow, ears */}
        <mesh material={parts.skin} position={[0, 0.095, 0.1]} rotation={[0.25, 0, 0]}>
          <coneGeometry args={[0.018, 0.05, 8]} />
        </mesh>
        <mesh material={parts.skin} position={[0, 0.145, 0.085]} scale={[1, 0.35, 0.5]}>
          <sphereGeometry args={[0.07, 14, 8]} />
        </mesh>
        {[1, -1].map((s) => (
          <mesh key={s} material={parts.skin} position={[s * 0.097, 0.1, 0]} scale={[0.4, 1, 0.7]}>
            <sphereGeometry args={[0.028, 10, 8]} />
          </mesh>
        ))}
        {/* closed eyes (dark lids) */}
        {[1, -1].map((s) => (
          <mesh key={s} material={parts.eye} position={[s * 0.035, 0.12, 0.093]} scale={[1, 0.35, 0.4]}>
            <sphereGeometry args={[0.014, 8, 6]} />
          </mesh>
        ))}
        {/* beard and moustache */}
        <mesh material={parts.hair} position={[0, 0.03, 0.045]} scale={[0.85, 0.9, 0.7]}>
          <sphereGeometry args={[0.095, 18, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55]} />
        </mesh>
        <mesh material={parts.hair} position={[0, 0.066, 0.096]} scale={[1, 0.3, 0.4]}>
          <sphereGeometry args={[0.04, 10, 6]} />
        </mesh>
        {/* hair: a close cap and the floating locks */}
        <mesh material={parts.hair} position={[0, 0.12, -0.008]} scale={[0.97, 1.0, 1.04]}>
          <sphereGeometry args={[0.108, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        </mesh>
        <mesh geometry={parts.hairGeo} material={parts.hair} position={[0, 0.1, 0]} />
      </group>
      {/* arms: tunic sleeve over the upper arm, bare forearm, hand */}
      {([1, -1] as const).map((side) => {
        const a = arm(side);
        return (
          <group key={side} position={[side * 0.2, 0.46, 0]} rotation={[a.fwd, 0, a.raise]}>
            <mesh geometry={parts.upperArm} material={parts.tunic} scale={[1.25, 1, 1.25]} />
            <group position={[0, -0.29, 0]} rotation={[a.elbow, 0, 0]}>
              <mesh geometry={parts.foreArm} material={parts.skin} />
              <group position={[0, -0.27, 0]} rotation={[a.wrist, 0, 0]}>
                <Hand skin={parts.skin} finger={parts.finger} curl={0.35 + 0.3 * (0.5 + 0.5 * wob(tt * 1.5, side * 17))} />
              </group>
            </group>
          </group>
        );
      })}
      {/* legs: thighs and shins under the tunic, feet */}
      {([1, -1] as const).map((side) => {
        const l = leg(side);
        return (
          <group key={side} position={[side * 0.09, -0.02, 0]} rotation={[l.hip, 0, l.out]}>
            <mesh geometry={parts.thigh} material={parts.skin} />
            <group position={[0, -0.43, 0]} rotation={[l.knee, 0, 0]}>
              <mesh geometry={parts.shin} material={parts.skin} />
              <mesh material={parts.skin} position={[0, -0.43, 0.05]} rotation={[0.25 + 0.3 * l.knee, 0, 0]} scale={[0.75, 0.45, 1.6]}>
                <sphereGeometry args={[0.05, 12, 8]} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
};
