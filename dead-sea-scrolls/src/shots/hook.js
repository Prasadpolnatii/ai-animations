// The hook (metres): a shepherd below a limestone cliff hurls a stone into a
// small dark opening; the camera chases it into the darkness -> hard cut to
// the jar shattering. Cliff face (with the opening cut through it) from C++.
import * as THREE from 'three';
import { lerp, prog, smooth, clamp, geometryFrom, glowSprite, glowTexture, gradientTexture, dataTexture, rng } from '../util.js';

const HOLE = new THREE.Vector3(0.3, 4.2, 0);

function shepherd() {
  const g = new THREE.Group();
  const robe = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0xd9cdb3, roughness: 1, side: THREE.DoubleSide });
  const stripe = new THREE.MeshStandardMaterial({ color: 0x7a3a2a, roughness: 1 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x7a5236, roughness: 0.8 });
  const prof = [[0, 0], [0.3, 0], [0.27, 0.5], [0.22, 1.1], [0.2, 1.3], [0.12, 1.44], [0, 1.47]];
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 24), robe));
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.24, 0.08, 24), stripe);
  sash.position.y = 0.95;
  g.add(sash);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), skin);
  head.position.y = 1.58;
  g.add(head);
  const drape = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 20, 1, true), cloth);
  drape.position.y = 1.5;
  g.add(drape);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), cloth);
  cap.position.y = 1.6;
  g.add(cap);
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 8, 24), new THREE.MeshStandardMaterial({ color: 0x1a1410 }));
  cord.rotation.x = Math.PI / 2;
  cord.position.y = 1.65;
  g.add(cord);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.9, 6), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 1 }));
  staff.position.set(-0.32, 0.95, -0.05);
  staff.rotation.z = 0.06;
  g.add(staff);
  // throwing arm (right), pivots at the shoulder; sleeve along +y when raised
  const arm = new THREE.Group();
  arm.position.set(0.2, 1.36, 0);
  const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.5, 4, 8), robe);
  sleeve.position.y = 0.28;
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), skin);
  hand.position.y = 0.6;
  arm.add(sleeve, hand);
  g.add(arm);
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.5, 4, 8), robe);
  leftArm.position.set(-0.24, 1.1, 0);
  leftArm.rotation.z = 0.25;
  g.add(leftArm);
  return { group: g, arm, hand };
}

export function createHook(W, T) {
  const { ex, f32, u32 } = W;
  const scene = new THREE.Scene();
  scene.background = gradientTexture([[0, '#6d9ac2'], [0.6, '#c9cfcf'], [1, '#e6d7bb']]);
  scene.fog = new THREE.Fog(0xd8d0bf, 25, 90);

  // the cliff face, with the opening cut through it
  const NX = 420, NY = 260, WW = 14, HH = 8.5;
  const nv = (NX + 1) * (NY + 1);
  const wb = f32(ex.cliff_wall(NX, NY, WW, HH, HOLE.x, HOLE.y, 9), nv * 9);
  const widx = u32(ex.last_indices(), ex.last_count());
  const rockTex = dataTexture(W.scratch(() => W.u8(ex.texture(512, 512, 12, 2), 512 * 512 * 4)), 512, 512, { repeat: true });
  const wallMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  wallMat.onBeforeCompile = (sh) => {
    sh.uniforms.tRock = { value: rockTex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tRock; varying vec3 vWPos;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 d = texture2D(tRock, vWPos.xy * 0.35).rgb * 0.6 + texture2D(tRock, vWPos.xy * 1.3).rgb * 0.4;\ndiffuseColor.rgb *= mix(vec3(1.0), d * 2.7, 0.8);');
  };
  const wall = new THREE.Mesh(geometryFrom({ position: wb.subarray(0, nv * 3), normal: wb.subarray(nv * 3, nv * 6), color: wb.subarray(nv * 6), index: widx }), wallMat);
  wall.castShadow = wall.receiveShadow = true;
  scene.add(wall);

  // beyond the funnel: pure black, so no light ever leaks through
  const endCap = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  endCap.position.copy(HOLE).setZ(-2.4);
  scene.add(endCap);

  // rocky ground sloping up to the foot of the cliff, and loose stones
  const ground = new THREE.PlaneGeometry(40, 24, 160, 96);
  ground.rotateX(-Math.PI / 2);
  {
    const p = ground.attributes.position, r = rng(3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) + 11.8; // world z after the translate below
      const y = 0.9 * Math.exp(-z * 0.25) + 0.15 * Math.sin(x * 0.9 + z * 0.4) + 0.06 * Math.sin(x * 3.1) * Math.cos(z * 2.7) + (r() - 0.5) * 0.04;
      p.setY(i, y);
    }
    ground.computeVertexNormals();
  }
  ground.translate(0, 0, 11.8);
  const groundTex = rockTex.clone();
  groundTex.repeat.set(10, 6);
  groundTex.needsUpdate = true;
  const groundMesh = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ map: groundTex, color: 0xd8c4a0, roughness: 1 }));
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);
  const rockGeo = new THREE.IcosahedronGeometry(1, 1);
  {
    const p = rockGeo.attributes.position, r = rng(9);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.8 + r() * 0.4), p.getY(i) * (0.55 + r() * 0.3), p.getZ(i) * (0.8 + r() * 0.4));
    rockGeo.computeVertexNormals();
  }
  const NR = 140, rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ map: rockTex, color: 0xcbb592, roughness: 1, flatShading: true }), NR);
  rocks.castShadow = rocks.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), r = rng(21);
  for (let i = 0; i < NR; i++) {
    const x = (r() - 0.5) * 18, z = 0.6 + r() * 14, s = 0.08 + r() ** 3 * 0.7;
    const y = 0.9 * Math.exp(-z * 0.25) + 0.15 * Math.sin(x * 0.9 + z * 0.4);
    rocks.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(r() * 3, r() * 3, r() * 3)), new THREE.Vector3(s, s, s)));
  }
  scene.add(rocks);

  // sun raking from the left, warm; cool sky fill
  const sun = new THREE.DirectionalLight(0xfff0d8, 3.4);
  sun.position.set(-5, 10, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -6, near: 1, far: 50 });
  sun.shadow.bias = -0.0004;
  scene.add(sun, new THREE.HemisphereLight(0xa8c4e0, 0x8a7050, 0.8));

  const sh = shepherd();
  const STAND = new THREE.Vector3(0.0, 0, 5.5);
  STAND.y = 0.9 * Math.exp(-STAND.z * 0.25) + 0.15 * Math.sin(STAND.x * 0.9 + (STAND.z - 11.8) * 0.4) - 0.02;
  sh.group.position.copy(STAND);
  sh.group.rotation.y = 0.1;
  scene.add(sh.group);
  const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 1), new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 1 }));
  stone.castShadow = true;
  scene.add(stone);

  const DUST = 300, dpos = new Float32Array(DUST * 3);
  const dseed = Array.from({ length: DUST }, (_, i) => {
    const q2 = rng(i + 500);
    return [q2() * 8 - 4, q2() * 6, q2() * 8, q2() * 6.28];
  });
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ map: glowTexture(), size: 0.03, color: 0xfff2d8, transparent: true, opacity: 0.6, depthWrite: false }));
  dust.frustumCulled = false;
  scene.add(dust);

  const camera = new THREE.PerspectiveCamera(56, 9 / 16, 0.05, 200);
  const target = HOLE.clone().setZ(-0.9);
  return {
    scene,
    camera,
    update(t, t0, t1) {
      const rel = T.ev.stoneRelease, hit = T.ev.shatter - 0.12;
      // wind up (arm back), release (arm whips forward), follow through
      const wind = smooth(0.0, rel - 0.08, t), fling = smooth(rel - 0.1, rel + 0.12, t);
      sh.arm.rotation.x = lerp(lerp(-0.3, 2.4, wind), -1.6, fling);
      sh.group.rotation.x = -0.12 * fling + 0.05 * wind;
      sh.group.updateMatrixWorld(true);
      const handW = new THREE.Vector3().setFromMatrixPosition(sh.hand.matrixWorld);
      if (t < rel) {
        stone.position.copy(handW);
      } else {
        const u = clamp((t - rel) / (hit - rel));
        const p = handW.clone().lerp(target, u);
        p.y += Math.sin(u * Math.PI) * 0.9;
        stone.position.copy(p);
        stone.rotation.set(t * 11, t * 8, 0);
      }
      stone.visible = t < hit;
      // over the shoulder, then chase the stone into the dark
      const chase = prog(t, rel + 0.15, t1, (x) => x * x * (3 - 2 * x));
      const from = new THREE.Vector3(0.5, 1.35, 7.5);
      const to = new THREE.Vector3(HOLE.x, HOLE.y - 0.05, 0.55);
      camera.position.copy(from.lerp(to, chase));
      const lookA = new THREE.Vector3(HOLE.x - 0.1, HOLE.y - 1.25, 0), lookB = HOLE.clone().setZ(-1.5);
      camera.lookAt(lookA.lerp(lookB, chase));
      camera.fov = lerp(56, 42, chase);
      camera.updateProjectionMatrix();
      dseed.forEach(([x, y, z, ph], i) => {
        dpos[i * 3] = x + 0.3 * Math.sin(t * 0.4 + ph) + t * 0.15;
        dpos[i * 3 + 1] = y + 0.2 * Math.sin(t * 0.6 + ph);
        dpos[i * 3 + 2] = z;
      });
      dgeo.attributes.position.needsUpdate = true;
    },
  };
}
