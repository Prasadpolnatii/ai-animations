// Inside Cave 1. The cave shell, the jars and lids (lathe profiles), and the
// shattering jar (shards + rigid-body simulation) all come from C++.
// Two shots: SHATTER (slow motion, right after the hard cut) and CAVE.
import * as THREE from 'three';
import { lerp, prog, smooth, clamp, geometryFrom, glowSprite, glowTexture, dataTexture, rng, easeOut } from '../util.js';

export function createCave(W, T) {
  const { ex, f32, u32 } = W;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020101);
  scene.fog = new THREE.FogExp2(0x0a0705, 0.06);

  const NU = 140, NV = 90;
  const cb = f32(ex.cave_mesh(NU, NV, 7), NU * NV * 9);
  const cidx = u32(ex.last_indices(), ex.last_count());
  const caveMesh = new THREE.Mesh(
    geometryFrom({ position: cb.subarray(0, NU * NV * 3), normal: cb.subarray(NU * NV * 3, NU * NV * 6), color: cb.subarray(NU * NV * 6), index: cidx }),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }) // shell normals already face inwards
  );
  caveMesh.receiveShadow = true;
  scene.add(caveMesh);

  // daylight pouring in through the mouth
  const MOUTH = new THREE.Vector3(0.2, 2.3, 3.7);
  const sky = new THREE.Mesh(new THREE.CircleGeometry(0.75, 32), new THREE.MeshBasicMaterial({ color: 0xfff1d8 }));
  sky.position.copy(MOUTH);
  sky.lookAt(0, 1, 0);
  sky.scale.set(1.2, 0.8, 1);
  scene.add(sky);
  const skyGlow = glowSprite(0xffe8c0, 4.5, 0.9);
  skyGlow.position.copy(MOUTH).add(new THREE.Vector3(0, 0, -0.1));
  scene.add(skyGlow);
  const sunbeam = new THREE.SpotLight(0xffe6c0, 55, 12, 0.42, 0.5, 1.2);
  sunbeam.position.copy(MOUTH);
  sunbeam.target.position.set(0.1, 0.2, -1.2);
  sunbeam.castShadow = true;
  sunbeam.shadow.mapSize.set(1024, 1024);
  sunbeam.shadow.bias = -0.0005;
  scene.add(sunbeam, sunbeam.target, new THREE.AmbientLight(0x3a2c20, 0.9));
  const bounce = new THREE.PointLight(0xffb070, 3, 6, 1.5);
  bounce.position.set(0, 0.4, -0.6);
  scene.add(bounce);
  // volumetric beam: a soft additive cone from the mouth to the floor
  const beamGeo = new THREE.CylinderGeometry(0.5, 1.4, 1, 32, 1, true);
  beamGeo.translate(0, -0.5, 0);
  const beam = new THREE.Mesh(
    beamGeo,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uAmt: { value: 1 } },
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uAmt; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ float facing = pow(abs(dot(vN, vV)), 1.5); float along = smoothstep(0., 0.25, vUv.y) * (0.4 + 0.6*vUv.y);
          gl_FragColor = vec4(vec3(1.0, 0.88, 0.68) * facing * along * 0.16 * uAmt, 1.); }`,
    })
  );
  beam.position.copy(MOUTH);
  const beamDir = new THREE.Vector3().subVectors(new THREE.Vector3(0.1, 0, -1.0), MOUTH);
  beam.scale.set(1, beamDir.length(), 1);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), beamDir.clone().normalize());
  scene.add(beam);

  // ---------------------------------------------------------- jars
  const clayTex = dataTexture(W.scratch(() => W.u8(ex.texture(256, 256, 4, 2), 256 * 256 * 4)), 256, 256, { repeat: true });
  const clay = new THREE.MeshStandardMaterial({ color: 0xe8d6b8, map: clayTex, roughness: 0.92 });
  const jp = f32(ex.jar_profile(60), 120);
  const jarGeo = new THREE.LatheGeometry(Array.from({ length: 60 }, (_, i) => new THREE.Vector2(jp[i * 2], jp[i * 2 + 1])), 48);
  const lp = f32(ex.lid_profile(40), 80);
  const lidGeo = new THREE.LatheGeometry(Array.from({ length: 40 }, (_, i) => new THREE.Vector2(lp[i * 2], lp[i * 2 + 1])), 48);
  const jars = f32(ex.cave_jars(3), 7 * 6);
  const jarObjs = [];
  for (let i = 0; i < 7; i++) {
    const [x, z, ry, tilt, sc, hasLid] = jars.subarray(i * 6, i * 6 + 6);
    const g = new THREE.Group();
    const jar = new THREE.Mesh(jarGeo, clay);
    jar.castShadow = jar.receiveShadow = true;
    g.add(jar);
    let lid = null;
    if (hasLid > 0.5) {
      lid = new THREE.Mesh(lidGeo, clay);
      lid.position.y = 0.635;
      lid.castShadow = true;
      g.add(lid);
    }
    g.position.set(x, tilt > 1 ? 0.13 : 0, z);
    g.rotation.set(0, ry, tilt > 1 ? 0 : tilt);
    if (tilt > 1) g.rotation.z = tilt;
    g.scale.setScalar(sc);
    scene.add(g);
    jarObjs.push({ g, lid });
  }
  // scroll bundles: parchment rolls wrapped in linen
  const linenTex = dataTexture(W.scratch(() => W.u8(ex.texture(128, 128, 8, 1), 128 * 128 * 4)), 128, 128, { repeat: true });
  const linen = new THREE.MeshStandardMaterial({ map: linenTex, roughness: 1 });
  const parch = new THREE.MeshStandardMaterial({ color: 0xc8a878, roughness: 0.9 });
  function bundle() {
    const g = new THREE.Group();
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 24), parch);
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.05, 0.2, 24), linen);
    g.add(roll, wrap);
    return g;
  }
  const opened = jarObjs[0];
  const scrollIn = bundle();
  scrollIn.position.set(0, 0.42, 0);
  opened.g.add(scrollIn);
  const scrollFloor = bundle();
  scrollFloor.rotation.set(Math.PI / 2, 0, 0.6);
  scrollFloor.position.set(-0.75, 0.05, -1.35);
  scene.add(scrollFloor);
  const reveal = glowSprite(0xffd890, 0.9, 0);
  scene.add(reveal);

  // ---------------------------------------------------------- the shattering jar
  const JX = 0.3, JZ = -0.55;
  const nShards = ex.shard_build(9, 6, 5, JX, JZ, Math.PI * 0.45);
  const restN = ex.last_count();
  const rest = f32(ex.shard_rest(), restN * 8);
  const shardGeo = new THREE.BufferGeometry();
  const spos = new Float32Array(restN * 3), snor = new Float32Array(restN * 3), suv = new Float32Array(restN * 2);
  for (let i = 0; i < restN; i++) {
    suv[i * 2] = rest[i * 8 + 6] * 3;
    suv[i * 2 + 1] = rest[i * 8 + 7] * 3;
  }
  shardGeo.setAttribute('position', new THREE.BufferAttribute(spos, 3).setUsage(THREE.DynamicDrawUsage));
  shardGeo.setAttribute('normal', new THREE.BufferAttribute(snor, 3).setUsage(THREE.DynamicDrawUsage));
  shardGeo.setAttribute('uv', new THREE.BufferAttribute(suv, 2));
  const shards = new THREE.Mesh(shardGeo, clay);
  shards.castShadow = shards.receiveShadow = true;
  shards.frustumCulled = false;
  scene.add(shards);
  let lastTau = -1;
  function setShards(tau) {
    if (Math.abs(tau - lastTau) < 1e-5) return;
    lastTau = tau;
    const d = W.scratch(() => f32(ex.shard_eval(tau), restN * 6));
    for (let i = 0; i < restN; i++) {
      spos[i * 3] = d[i * 6]; spos[i * 3 + 1] = d[i * 6 + 1]; spos[i * 3 + 2] = d[i * 6 + 2];
      snor[i * 3] = d[i * 6 + 3]; snor[i * 3 + 1] = d[i * 6 + 4]; snor[i * 3 + 2] = d[i * 6 + 5];
    }
    shardGeo.attributes.position.needsUpdate = true;
    shardGeo.attributes.normal.needsUpdate = true;
  }
  const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 1), new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 1 }));
  scene.add(stone);
  const impact = new THREE.Vector3(JX + 0.13 * Math.cos(Math.PI * 0.45), 0.3, JZ + 0.13 * Math.sin(Math.PI * 0.45));

  // dust: an impact puff + motes floating in the beam
  const PUFF = 300;
  const ppos = new Float32Array(PUFF * 3);
  const pseed = Array.from({ length: PUFF }, (_, i) => {
    const r = rng(i + 41);
    const a = r() * Math.PI * 2, e = r() * 1.2 - 0.2, sp = 0.4 + r() * 1.4;
    return [Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp * 0.8 + 0.2, Math.sin(a) * Math.cos(e) * sp];
  });
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
  const puffMat = new THREE.PointsMaterial({ size: 0.012, map: glowTexture(), color: 0xe8d4b0, transparent: true, opacity: 0, depthWrite: false });
  const puff = new THREE.Points(pgeo, puffMat);
  puff.frustumCulled = false;
  scene.add(puff);
  const MOTES = 500;
  const mpos = new Float32Array(MOTES * 3);
  const mseed = Array.from({ length: MOTES }, (_, i) => {
    const r = rng(i + 4000);
    return [r(), r() - 0.5, r() - 0.5, r() * 6.28];
  });
  const mgeo = new THREE.BufferGeometry();
  mgeo.setAttribute('position', new THREE.BufferAttribute(mpos, 3));
  const motes = new THREE.Points(mgeo, new THREE.PointsMaterial({ map: glowTexture(), size: 0.014, color: 0xffeccc, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false;
  scene.add(motes);
  function updateDust(t, tau) {
    mseed.forEach(([u, a, b, ph], i) => {
      const p = MOUTH.clone().lerp(new THREE.Vector3(0.1, 0.1, -1.0), u);
      const w = 0.3 + u * 0.7;
      mpos[i * 3] = p.x + a * w + 0.05 * Math.sin(t * 0.3 + ph);
      mpos[i * 3 + 1] = p.y + b * w * 0.6 + 0.04 * Math.sin(t * 0.4 + ph * 2);
      mpos[i * 3 + 2] = p.z + b * w + 0.05 * Math.cos(t * 0.25 + ph);
    });
    mgeo.attributes.position.needsUpdate = true;
    const k = Math.max(0, tau);
    pseed.forEach(([vx, vy, vz], i) => {
      const drag = 1 - Math.exp(-k * 2.2);
      ppos[i * 3] = impact.x + (vx / 2.2) * drag;
      ppos[i * 3 + 1] = Math.max(0.01, impact.y + (vy / 2.2) * drag - 0.15 * k * k);
      ppos[i * 3 + 2] = impact.z + (vz / 2.2) * drag;
    });
    pgeo.attributes.position.needsUpdate = true;
    puffMat.opacity = tau > 0 ? 0.8 * Math.exp(-tau * 0.8) : 0;
  }

  const camera = new THREE.PerspectiveCamera(40, 9 / 16, 0.02, 40);
  const look = (p, tg, fov) => {
    camera.position.copy(p);
    camera.lookAt(tg);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  };

  const shatter = {
    scene,
    camera,
    update(t, t0, t1) {
      const tau = (t - T.ev.shatter) * T.ev.slowmo;
      setShards(Math.max(0, tau));
      // the stone glances off and drops
      const st = Math.max(0, tau);
      stone.visible = true;
      stone.position.copy(impact).add(new THREE.Vector3(-0.6 * st, Math.max(-impact.y + 0.06, 0.4 * st - 4.9 * st * st), 0.5 * st));
      scrollIn.visible = false;
      opened.lid && (opened.lid.position.y = 0.635);
      opened.lid && opened.lid.rotation.set(0, 0, 0);
      reveal.material.opacity = 0;
      updateDust(t, tau);
      const k = prog(t, t0, t1, (x) => x);
      look(new THREE.Vector3(lerp(1.35, 1.2, k), lerp(0.42, 0.5, k), lerp(1.15, 1.3, k)), new THREE.Vector3(JX - 0.15, 0.24, JZ - 0.1), lerp(42, 38, k));
    },
  };

  const cave = {
    scene,
    camera,
    update(t, t0, t1) {
      setShards(6);
      stone.visible = false;
      updateDust(t, 99);
      const k = prog(t, t0 - 0.3, t1 + 0.3);
      // move in from the mouth towards the jars at the back
      look(
        new THREE.Vector3(lerp(0.4, -0.15, k), lerp(1.55, 0.95, k), lerp(3.0, 0.15, k)),
        new THREE.Vector3(lerp(0.1, -1.2, k), lerp(0.5, 0.5, k), lerp(-1.0, -1.85, k)),
        40
      );
      // a lid lifts, a scroll rises in a ray of light
      const lift = prog(t, T.ev.lidOpen, T.ev.lidOpen + 0.7, easeOut);
      if (opened.lid) {
        opened.lid.position.set(lift * 0.16, 0.635 + lift * 0.12 - lift * lift * 0.1, 0);
        opened.lid.rotation.z = -lift * 0.9;
      }
      const rise = prog(t, T.ev.scrolls - 0.3, T.ev.scrolls + 0.9, easeOut);
      scrollIn.visible = t > T.ev.lidOpen;
      scrollIn.position.y = 0.42 + rise * 0.28;
      scrollIn.updateMatrixWorld();
      reveal.position.setFromMatrixPosition(scrollIn.matrixWorld);
      reveal.material.opacity = rise * (0.6 + 0.15 * Math.sin(t * 6));
    },
    labels(t) {
      return [];
    },
  };
  return { shatter, cave };
}
