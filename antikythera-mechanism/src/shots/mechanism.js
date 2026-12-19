// The reconstructed mechanism: 23 bronze gears (meshes + train layout from
// C++), front dial with Sun & Moon pointers and the moon-phase ball, back dial
// with the Metonic and Saros spirals, wooden case and crank.
// Four shots use this one scene: HOOK (macro), MECH (assembly + front dial),
// SAROS (back dial) and OUTRO (hero orbit).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { lerp, prog, smooth, clamp, easeInOut, easeOut, dataTexture, glowSprite, gradientTexture, rng } from '../util.js';

export const PLATE = { w: 1.8, h: 2.2, cy: 0.02, z: 0.28, t: 0.012 };
export const FRONT_DIAL = { x: 0, y: 0.12, r: 0.68 };
export const METONIC = { x: 0, y: 0.55, r0: 0.12, r1: 0.42, turns: 5, cells: 235 };
export const SAROS = { x: 0, y: -0.42, r0: 0.1, r1: 0.36, turns: 4, cells: 223 };
const ZODIAC = ['ΚΡΙΟΣ', 'ΤΑΥΡΟΣ', 'ΔΙΔΥΜΟΙ', 'ΚΑΡΚΙΝΟΣ', 'ΛΕΩΝ', 'ΠΑΡΘΕΝΟΣ', 'ΧΗΛΑΙ', 'ΣΚΟΡΠΙΟΣ', 'ΤΟΞΟΤΗΣ', 'ΑΙΓΟΚΕΡΩΣ', 'ΥΔΡΟΧΟΟΣ', 'ΙΧΘΥΕΣ'];
const EGYPT = ['ΘΩΘ', 'ΦΑΩΦΙ', 'ΑΘΥΡ', 'ΧΟΙΑΚ', 'ΤΥΒΙ', 'ΜΕΧΙΡ', 'ΦΑΜΕΝΩΘ', 'ΦΑΡΜΟΥΘΙ', 'ΠΑΧΩΝ', 'ΠΑΥΝΙ', 'ΕΠΙΦΙ', 'ΜΕΣΟΡΗ'];

/** gear geometry from C++ (interleaved pos/normal/uv), cached per tooth count */
const geoCache = new Map();
export function gearGeometry(W, T, module, thick) {
  const key = `${T}:${thick}`;
  if (geoCache.has(key)) return geoCache.get(key);
  const data = W.scratch(() => W.interleaved(W.ex.gear_mesh(T, module, thick, T * 7 + 1)));
  const ib = new THREE.InterleavedBuffer(data, 8);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 3));
  g.setAttribute('uv', new THREE.InterleavedBufferAttribute(ib, 2, 6));
  g.computeBoundingSphere();
  geoCache.set(key, g);
  return g;
}

export function readTrain(W) {
  const n = 23;
  const d = W.scratch(() => W.f32(W.ex.train(), n * 10));
  return Array.from({ length: n }, (_, i) => {
    const o = d.subarray(i * 10, i * 10 + 10);
    return { i, x: o[0], y: o[1], z: o[2], R: o[3], T: o[4], thick: o[5], ratio: o[6], off: o[7], module: o[8], parent: o[9] };
  });
}

/** build gear meshes (and arbors) for a subset of the train */
export function buildGears(W, material, { filter = () => true, axleMat } = {}) {
  const group = new THREE.Group();
  const gears = readTrain(W).filter(filter);
  const items = gears.map((g) => {
    const mesh = new THREE.Mesh(gearGeometry(W, g.T, g.module, g.thick), material);
    mesh.position.set(g.x, g.y, g.z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return { g, mesh };
  });
  // arbors: one per distinct centre, spanning every gear on it
  if (axleMat) {
    const centres = new Map();
    for (const { g } of items) {
      const k = `${g.x.toFixed(3)},${g.y.toFixed(3)}`;
      const c = centres.get(k) || { x: g.x, y: g.y, z0: 9, z1: -9, R: 0 };
      c.z0 = Math.min(c.z0, g.z - 0.05);
      c.z1 = Math.max(c.z1, g.z + 0.05);
      c.R = Math.max(c.R, g.R);
      centres.set(k, c);
    }
    for (const c of centres.values()) {
      const len = c.z1 - c.z0;
      const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, len, 10), axleMat);
      ax.rotation.x = Math.PI / 2;
      ax.position.set(c.x, c.y, (c.z0 + c.z1) / 2);
      group.add(ax);
    }
  }
  return {
    group,
    items,
    update(D) {
      for (const { g, mesh } of items) mesh.rotation.z = g.off + g.ratio * D;
    },
  };
}

function bronzeCanvas(W, w, h) {
  const img = W.scratch(() => W.u8(W.ex.texture(512, 512, 17, 1), 512 * 512 * 4));
  const tile = document.createElement('canvas');
  tile.width = tile.height = 512;
  tile.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img.buffer), 512, 512), 0, 0);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = g.createPattern(tile, 'repeat');
  g.fillRect(0, 0, w, h);
  return { c, g };
}

/** engraved line: dark groove plus a light lower edge */
function engrave(g, drawPath, width = 2) {
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,226,170,0.35)';
  g.lineWidth = width;
  g.translate(1, 1.5);
  drawPath();
  g.stroke();
  g.translate(-1, -1.5);
  g.strokeStyle = 'rgba(28,16,6,0.85)';
  drawPath();
  g.stroke();
  g.restore();
}
function engraveText(g, text, x, y, size) {
  g.font = `600 ${size}px Inter`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(255,226,170,0.35)';
  g.fillText(text, x + 1, y + 1.5);
  g.fillStyle = 'rgba(28,16,6,0.88)';
  g.fillText(text, x, y);
}

const TEX_W = 1024, TEX_H = Math.round((1024 * PLATE.h) / PLATE.w);
const PX = TEX_W / PLATE.w;
const toPx = (x, y) => [TEX_W / 2 + x * PX, TEX_H / 2 - (y - PLATE.cy) * PX];

function frontDialTexture(W) {
  const { c, g } = bronzeCanvas(W, TEX_W, TEX_H);
  const [cx, cy] = toPx(FRONT_DIAL.x, FRONT_DIAL.y);
  const R = FRONT_DIAL.r * PX;
  for (const r of [1, 0.85, 0.68]) engrave(g, () => { g.beginPath(); g.arc(cx, cy, R * r, 0, Math.PI * 2); }, 3);
  // Egyptian calendar ring: 365 day marks, 12 months of 30 days + 5 epagomenal
  for (let d = 0; d < 365; d++) {
    const a = (d / 365) * Math.PI * 2, long = d % 30 === 0 && d < 360;
    engrave(g, () => {
      g.beginPath();
      g.moveTo(cx + Math.sin(a) * R * (long ? 0.85 : 0.955), cy - Math.cos(a) * R * (long ? 0.85 : 0.955));
      g.lineTo(cx + Math.sin(a) * R, cy - Math.cos(a) * R);
    }, long ? 2.5 : 1.2);
  }
  EGYPT.forEach((m, i) => {
    const a = ((i * 30 + 15) / 365) * Math.PI * 2;
    g.save();
    g.translate(cx + Math.sin(a) * R * 0.905, cy - Math.cos(a) * R * 0.905);
    g.rotate(a);
    engraveText(g, m, 0, 0, 22);
    g.restore();
  });
  // zodiac ring: 12 signs, degree marks
  for (let d = 0; d < 360; d += 2) {
    const a = (d / 360) * Math.PI * 2, sign = d % 30 === 0;
    engrave(g, () => {
      g.beginPath();
      g.moveTo(cx + Math.sin(a) * R * (sign ? 0.68 : 0.8), cy - Math.cos(a) * R * (sign ? 0.68 : 0.8));
      g.lineTo(cx + Math.sin(a) * R * 0.85, cy - Math.cos(a) * R * 0.85);
    }, sign ? 2.5 : 1);
  }
  ZODIAC.forEach((z, i) => {
    const a = ((i * 30 + 15) / 360) * Math.PI * 2;
    g.save();
    g.translate(cx + Math.sin(a) * R * 0.74, cy - Math.cos(a) * R * 0.74);
    g.rotate(a);
    engraveText(g, z, 0, 0, 21);
    g.restore();
  });
  // title inscription above and below
  engraveText(g, 'ΗΛΙΟΣ · ΣΕΛΗΝΗ · ΖΩΔΙΑΚΟΣ', TEX_W / 2, cy - R - 52, 30);
  engraveText(g, 'ΑΙΓΥΠΤΙΩΝ ΜΗΝΕΣ', TEX_W / 2, cy + R + 52, 28);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function spiral(g, D, cells, glyphs) {
  const [cx, cy] = toPx(D.x, D.y);
  const at = (m, dr = 0) => {
    const u = m / D.cells, a = u * D.turns * Math.PI * 2;
    const r = (D.r0 + (D.r1 - D.r0) * u + dr) * PX;
    return [cx - Math.sin(a) * r, cy - Math.cos(a) * r]; // mirrored: seen from behind
  };
  const half = ((D.r1 - D.r0) / D.turns) * 0.42;
  for (const dr of [-half, half])
    engrave(g, () => {
      g.beginPath();
      for (let m = 0; m <= D.cells; m += 0.25) g[m ? 'lineTo' : 'moveTo'](...at(m, dr));
    }, 2.5);
  for (let m = 0; m <= cells; m++)
    engrave(g, () => {
      g.beginPath();
      g.moveTo(...at(m, -half));
      g.lineTo(...at(m, half));
    }, 1.2);
  if (glyphs)
    for (let m = 0; m < cells; m++) {
      const code = glyphs[m];
      if (!code) continue;
      const [x, y] = at(m + 0.5);
      const txt = code === 3 ? 'ΗΣ' : code === 1 ? 'Η' : 'Σ';
      engraveText(g, txt, x, y, code === 3 ? 11 : 15);
    }
  return { cx, cy };
}

function backDialTexture(W, glyphs) {
  const { c, g } = bronzeCanvas(W, TEX_W, TEX_H);
  // the texture is seen from behind -> draw everything mirrored horizontally
  spiral(g, METONIC, 235, null);
  spiral(g, SAROS, 223, glyphs);
  const [, sy] = toPx(0, SAROS.y);
  const [, my] = toPx(0, METONIC.y);
  engraveText(g, 'ΜΕΤΩΝΟΣ', TEX_W / 2, my - METONIC.r1 * PX - 40, 26);
  engraveText(g, 'ΣΑΡΟΣ · ΕΚΛΕΙΨΕΙΣ', TEX_W / 2, sy + SAROS.r1 * PX + 46, 26);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function createMechanism(W, T, renderer) {
  const { ex } = W;
  const scene = new THREE.Scene();
  scene.background = gradientTexture([[0, '#120d08'], [0.55, '#060403'], [1, '#020101']]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 1.0;

  const bronzeImg = W.scratch(() => W.u8(ex.texture(512, 512, 17, 1), 512 * 512 * 4));
  const bronzeTex = dataTexture(bronzeImg, 512, 512, { repeat: true });
  // gears: polished bronze; the patina texture only breaks up the roughness
  const bronze = new THREE.MeshStandardMaterial({ color: 0xc8975a, metalness: 1, roughness: 0.32, roughnessMap: bronzeTex });
  const steel = new THREE.MeshStandardMaterial({ color: 0x8a7a66, metalness: 0.9, roughness: 0.4 });

  const train = buildGears(W, bronze, { axleMat: steel });
  scene.add(train.group);

  // plates
  const glyphs = W.scratch(() => W.u8(ex.saros_glyphs(), 223));
  const plateGeo = new THREE.BoxGeometry(PLATE.w, PLATE.h, PLATE.t);
  const edge = new THREE.MeshStandardMaterial({ map: bronzeTex, color: 0xd8b088, metalness: 0.85, roughness: 0.45 });
  const frontFace = new THREE.MeshStandardMaterial({ map: frontDialTexture(W), color: 0xd8c0a0, metalness: 0.85, roughness: 0.36 });
  const backFace = new THREE.MeshStandardMaterial({ map: backDialTexture(W, glyphs), color: 0xe0c8a8, metalness: 0.8, roughness: 0.42 });
  const frontPlate = new THREE.Mesh(plateGeo, [edge, edge, edge, edge, frontFace, edge]);
  const backPlate = new THREE.Mesh(plateGeo, [edge, edge, edge, edge, edge, backFace]);
  frontPlate.position.set(0, PLATE.cy, PLATE.z);
  backPlate.position.set(0, PLATE.cy, -PLATE.z);
  scene.add(frontPlate, backPlate);

  // front pointers: Sun (gold, with sun disc) and Moon (silver, with phase ball)
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc860, metalness: 1, roughness: 0.25, emissive: 0x3a2200 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xe8e8f0, metalness: 1, roughness: 0.2 });
  function pointer(len, width, mat) {
    const geo = new THREE.BoxGeometry(len, width, 0.006);
    geo.translate(len / 2 - 0.05, 0, 0);
    return new THREE.Mesh(geo, mat);
  }
  const frontPivot = new THREE.Group();
  frontPivot.position.set(FRONT_DIAL.x, FRONT_DIAL.y, PLATE.z + PLATE.t / 2 + 0.006);
  frontPlate.parent.add(frontPivot);
  const sunPtr = new THREE.Group();
  sunPtr.add(pointer(FRONT_DIAL.r * 0.9, 0.018, gold));
  const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 32), gold);
  sunDisc.rotation.x = Math.PI / 2;
  sunDisc.position.set(FRONT_DIAL.r * 0.6, 0, 0.004);
  sunPtr.add(sunDisc);
  const sunGlow = glowSprite(0xffc870, 0.22, 0.5);
  sunGlow.position.copy(sunDisc.position).setZ(0.02);
  sunPtr.add(sunGlow);
  const moonPtr = new THREE.Group();
  moonPtr.add(pointer(FRONT_DIAL.r * 0.8, 0.012, silver));
  moonPtr.position.z = 0.008;
  const ballGeo = new THREE.SphereGeometry(0.042, 32, 24);
  {
    const p = ballGeo.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const c = p.getZ(i) < 0 ? [0.85, 0.85, 0.9] : [0.03, 0.03, 0.035];
      col.set(c, i * 3);
    }
    ballGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const ball = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.3 }));
  ball.position.set(FRONT_DIAL.r * 0.42, 0, 0.03);
  moonPtr.add(ball);
  frontPivot.add(sunPtr, moonPtr);
  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 20), gold);
  hubCap.rotation.x = Math.PI / 2;
  hubCap.position.z = 0.02;
  frontPivot.add(hubCap);

  // back pointers: follower in the Saros and Metonic spiral slots
  function backPointer(D) {
    const pivot = new THREE.Group();
    pivot.position.set(D.x, D.y, -PLATE.z - PLATE.t / 2 - 0.006);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.006).translate(0.5, 0, 0), gold);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 10), gold);
    const glow = glowSprite(0xffd080, 0.16, 0);
    glow.position.z = -0.02;
    bead.add(glow);
    pivot.add(arm, bead);
    scene.add(pivot);
    return {
      set(u) {
        const a = u * D.turns * Math.PI * 2, r = D.r0 + (D.r1 - D.r0) * u;
        pivot.rotation.z = Math.PI / 2 + a; // canvas angle a, mirrored seen from behind
        arm.scale.x = r;
        bead.position.set(r, 0, 0);
      },
      glow,
    };
  }
  const sarosPtr = backPointer(SAROS);
  const metonicPtr = backPointer(METONIC);

  // wooden case + crank
  const woodTex = dataTexture(W.scratch(() => W.u8(ex.texture(512, 512, 5, 0), 512 * 512 * 4)), 512, 512, { repeat: true });
  const wood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75, metalness: 0 });
  const caseGroup = new THREE.Group();
  const depth = PLATE.z * 2 + 0.08;
  const top = new THREE.Mesh(new THREE.BoxGeometry(PLATE.w + 0.12, 0.07, depth), wood);
  top.position.set(0, PLATE.cy + PLATE.h / 2 + 0.035, 0);
  const bottom = top.clone();
  bottom.position.y = PLATE.cy - PLATE.h / 2 - 0.035;
  const side = new THREE.Mesh(new THREE.BoxGeometry(0.06, PLATE.h + 0.14, depth), wood);
  side.position.set(-PLATE.w / 2 - 0.03, PLATE.cy, 0);
  caseGroup.add(top, bottom, side);
  scene.add(caseGroup);
  const crank = new THREE.Group();
  crank.position.set(PLATE.w / 2 + 0.04, FRONT_DIAL.y, 0);
  const crankAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 12), steel);
  crankAxle.rotation.z = Math.PI / 2;
  crankAxle.position.x = 0.08;
  const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), wood);
  crankArm.position.set(0.16, 0.09, 0);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 14), wood);
  knob.rotation.z = Math.PI / 2;
  knob.position.set(0.22, 0.18, 0);
  crank.add(crankAxle, crankArm, knob);
  scene.add(crank);

  // lights
  const key = new THREE.DirectionalLight(0xffe2c0, 1.8);
  key.position.set(-2, 3, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 10 });
  key.shadow.bias = -0.0008;
  const rimL = new THREE.DirectionalLight(0x9ab8ff, 1.2);
  rimL.position.set(2.5, 1, -2.5);
  const fill = new THREE.PointLight(0xff9a50, 1.5, 6, 1.5);
  fill.position.set(0.6, -0.6, 1.5);
  scene.add(key, rimL, fill, new THREE.AmbientLight(0x30241a, 0.6));

  // dust motes
  const DUST = 220;
  const dpos = new Float32Array(DUST * 3);
  const dseed = Array.from({ length: DUST }, (_, i) => {
    const r = rng(i * 13 + 5);
    return [r() * 3 - 1.5, r() * 3 - 1.5, r() * 2.4 - 0.6, r() * 6.28];
  });
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ size: 0.006, color: 0xffd9a0, transparent: true, opacity: 0.6, depthWrite: false }));
  dust.frustumCulled = false;
  scene.add(dust);
  function updateDust(t) {
    dseed.forEach(([x, y, z, ph], i) => {
      dpos[i * 3] = x + 0.08 * Math.sin(t * 0.4 + ph);
      dpos[i * 3 + 1] = ((y + t * 0.03 + 1.5) % 3) - 1.5;
      dpos[i * 3 + 2] = z + 0.05 * Math.cos(t * 0.3 + ph);
    });
    dgeo.attributes.position.needsUpdate = true;
  }

  const camera = new THREE.PerspectiveCamera(32, 9 / 16, 0.02, 50);
  const look = (p, tg, fov) => {
    camera.position.copy(p);
    camera.lookAt(tg);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  };

  /** set the whole machine to a state */
  function pose(t, { explode = 0, plates = 1, frontSlide = 0, caseOn = 0, crankOn = 1 }) {
    const D = T.drive(t);
    train.update(D);
    train.items.forEach(({ g, mesh }, i) => {
      const e = clamp(explode * 1.4 - (i / train.items.length) * 0.4);
      const k = easeInOut(e);
      const dir = g.z >= 0 ? 1 : -1;
      mesh.position.z = g.z + dir * k * (0.5 + Math.abs(g.z) * 5);
      mesh.position.y = g.y + k * (g.y * 0.25);
      mesh.position.x = g.x + k * g.x * 0.25;
    });
    frontPlate.visible = backPlate.visible = frontPivot.visible = plates > 0;
    frontPlate.position.z = PLATE.z + frontSlide * 0.6;
    frontPivot.position.z = PLATE.z + PLATE.t / 2 + 0.006 + frontSlide * 0.6;
    caseGroup.visible = caseOn > 0;
    crank.visible = crankOn > 0;
    crank.rotation.x = -D * 4;
    // dials (astronomy from C++)
    const s = W.scratch(() => W.f32(ex.sky_eval(D), 8));
    const sunA = s[0], moonA = s[1];
    sunPtr.rotation.z = Math.PI / 2 - sunA;
    moonPtr.rotation.z = Math.PI / 2 - moonA;
    ball.rotation.x = s[2];
    sarosPtr.set(s[5]);
    metonicPtr.set((s[3] % 235) / 235);
    const cell = Math.floor(s[5] * 223);
    sarosPtr.glow.material.opacity = glyphs[cell] ? 0.9 : 0.15;
    updateDust(t);
    return s;
  }

  const hook = {
    scene,
    camera,
    update(t, t0, t1) {
      pose(t, { plates: 0, caseOn: 0, crankOn: 0 });
      const k = prog(t, t0, t1 + 0.5, (x) => x);
      look(new THREE.Vector3(lerp(0.95, 0.7, k), lerp(0.75, 0.55, k), lerp(0.95, 0.8, k)), new THREE.Vector3(lerp(0.2, 0.15, k), lerp(0.12, 0.1, k), 0.05), 30);
    },
  };

  const frontOn = 31.3;
  const mech = {
    scene,
    camera,
    update(t, t0, t1) {
      const explode = 1 - prog(t, t0 - 0.2, T.assembleEnd, (x) => x);
      const slide = 1 - prog(t, frontOn, frontOn + 0.9, easeOut);
      pose(t, { explode, plates: t > frontOn ? 1 : 0, frontSlide: slide, caseOn: 0, crankOn: 1 });
      if (t < frontOn) backPlate.visible = false;
      const a = prog(t, t0, frontOn + 0.3);
      const b = prog(t, frontOn, t1 + 0.3);
      const p1 = new THREE.Vector3(lerp(2.4, 1.6, a), lerp(0.9, 0.5, a), lerp(3.6, 3.9, a));
      const p2 = new THREE.Vector3(lerp(1.0, 0.05, b), lerp(0.4, FRONT_DIAL.y + 0.05, b), lerp(4.3, 4.4, b));
      const pos = p1.lerp(p2, b);
      const tgt = new THREE.Vector3(0, lerp(0.0, FRONT_DIAL.y - 0.02, b), lerp(0, PLATE.z, b));
      look(pos, tgt, 32);
    },
    labels(t) {
      if (t < frontOn + 1) return [];
      const a = prog(t, frontOn + 1.2, frontOn + 1.7);
      const s = W.scratch(() => W.f32(ex.sky_eval(T.drive(t)), 8));
      const at = (ang, r) => {
        const v = new THREE.Vector3(Math.cos(Math.PI / 2 - ang) * r, Math.sin(Math.PI / 2 - ang) * r, 0);
        return v.add(new THREE.Vector3(FRONT_DIAL.x, FRONT_DIAL.y, PLATE.z + 0.03));
      };
      return [
        { pos: at(s[0], FRONT_DIAL.r * 0.6), text: 'SUN', alpha: a, side: 'right', dot: true, color: '#ffc860' },
        { pos: at(s[1], FRONT_DIAL.r * 0.42), text: 'MOON', alpha: prog(t, frontOn + 1.6, frontOn + 2.1), side: 'left', dot: true, color: '#dfe6ff' },
      ];
    },
  };

  const saros = {
    scene,
    camera,
    update(t, t0, t1) {
      pose(t, { plates: 1, caseOn: 0, crankOn: 1 });
      const k = prog(t, t0 - 0.4, t1 + 0.3);
      look(new THREE.Vector3(lerp(0.5, 0.0, k), lerp(-0.1, SAROS.y + 0.02, k), lerp(-2.4, -2.95, k)), new THREE.Vector3(0, SAROS.y + 0.03, -PLATE.z), 34);
    },
    labels(t, t0) {
      const s = W.scratch(() => W.f32(ex.sky_eval(T.drive(t)), 8));
      const u = s[5], a = u * SAROS.turns * Math.PI * 2, r = SAROS.r0 + (SAROS.r1 - SAROS.r0) * u;
      const tip = new THREE.Vector3(SAROS.x - Math.sin(a) * r, SAROS.y + Math.cos(a) * r, -PLATE.z - 0.02);
      const cell = Math.floor(u * 223);
      const out = [{ hud: true, text: `MONTH ${String(cell + 1).padStart(3, '0')} / 223`, alpha: prog(t, t0 + 0.4, t0 + 0.9), x: 540, y: 560 }];
      if (glyphs[cell]) out.push({ pos: tip, text: glyphs[cell] & 1 ? 'Η · SOLAR ECLIPSE' : 'Σ · LUNAR ECLIPSE', alpha: prog(t, t0 + 0.8, t0 + 1.2), side: 'right', pulse: true, color: '#ffd27a' });
      return out;
    },
  };

  const outro = {
    scene,
    camera,
    update(t, t0, t1) {
      pose(t, { plates: 1, caseOn: 1, crankOn: 1 });
      const k = prog(t, t0 - 0.5, t1, (x) => x);
      const ang = lerp(0.7, 1.5, k);
      const r = lerp(6.6, 6.0, k);
      look(new THREE.Vector3(Math.sin(ang) * r, lerp(1.6, 1.0, k), Math.cos(ang) * r), new THREE.Vector3(0, -0.05, 0), 32);
    },
  };

  return { hook, mech, saros, outro };
}
