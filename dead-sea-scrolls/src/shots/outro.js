// The Shrine of the Book, Jerusalem, at dusk: the white lid-shaped dome
// (C++ dome_mesh) over its pool, the black basalt wall facing it.
import * as THREE from 'three';
import { lerp, prog, geometryFrom, dataTexture, glowSprite, gradientTexture, starField, rng } from '../util.js';

export function createShrine(W, T) {
  const { ex, f32, u32 } = W;
  const scene = new THREE.Scene();
  scene.background = gradientTexture([[0, '#0b1634'], [0.45, '#24345e'], [0.78, '#b0664a'], [1, '#f0a868']]);
  scene.fog = new THREE.Fog(0x3a3a58, 80, 260);
  const stars = starField(600, 300, 8, 1.2);
  stars.material.opacity = 0.5;
  scene.add(stars);

  const NU = 220, NV = 80;
  const db = f32(ex.dome_mesh(NU, NV), NU * NV * 6);
  const didx = u32(ex.last_indices(), ex.last_count());
  const dgeo = new THREE.BufferGeometry();
  const ib = new THREE.InterleavedBuffer(db, 6);
  dgeo.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
  dgeo.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 3));
  dgeo.setIndex(new THREE.BufferAttribute(didx, 1));
  const dome = new THREE.Mesh(dgeo, new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.32, side: THREE.DoubleSide }));
  dome.position.y = 0.6;
  dome.castShadow = true;
  scene.add(dome);

  const plazaTex = dataTexture(W.scratch(() => W.u8(ex.texture(512, 512, 3, 4), 512 * 512 * 4)), 512, 512, { repeat: true });
  plazaTex.repeat.set(10, 10);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.8 }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.receiveShadow = true;
  scene.add(plaza);
  const pool = new THREE.Mesh(new THREE.RingGeometry(10.2, 15, 96), new THREE.MeshStandardMaterial({ color: 0x1a2a44, roughness: 0.06, metalness: 0.3 }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.08;
  scene.add(pool);
  const basaltTex = dataTexture(W.scratch(() => W.u8(ex.texture(256, 256, 6, 3), 256 * 256 * 4)), 256, 256, { repeat: true });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(30, 7, 2.4), new THREE.MeshStandardMaterial({ map: basaltTex, roughness: 0.7 }));
  wall.position.set(-6, 3.5, -34);
  wall.rotation.y = 0.15;
  wall.castShadow = true;
  scene.add(wall);

  // Jerusalem on the hills: silhouettes with lights
  const hill = new THREE.Shape();
  hill.moveTo(-400, -10);
  for (let x = -400; x <= 400; x += 4) hill.lineTo(x, 12 + 7 * Math.sin(x * 0.02) + 4 * Math.sin(x * 0.07 + 1));
  hill.lineTo(400, -10);
  const hills = new THREE.Mesh(new THREE.ShapeGeometry(hill), new THREE.MeshBasicMaterial({ color: 0x1a1a2c, fog: false }));
  hills.position.set(0, -4, -200);
  scene.add(hills);
  const LN = 900, lp = new Float32Array(LN * 3), r = rng(11);
  for (let i = 0; i < LN; i++) {
    const x = (r() - 0.5) * 700;
    const top = 12 + 7 * Math.sin(x * 0.02) + 4 * Math.sin(x * 0.07 + 1) - 4;
    lp.set([x, -6 + r() * (top + 4), -199], i * 3);
  }
  const lgeo = new THREE.BufferGeometry();
  lgeo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  scene.add(new THREE.Points(lgeo, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, color: 0xffc87a, fog: false })));

  // lighting: dusk sky + warm uplights on the dome
  scene.add(new THREE.HemisphereLight(0x6a7ab8, 0x2a2030, 1.1));
  const dusk = new THREE.DirectionalLight(0xffb27a, 1.4);
  dusk.position.set(60, 30, -80);
  scene.add(dusk);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const up = new THREE.SpotLight(0xfff0d8, 220, 40, 0.6, 0.8, 1.6);
    up.position.set(Math.cos(a) * 16, 0.5, Math.sin(a) * 16);
    up.target.position.set(0, 6, 0);
    scene.add(up, up.target);
  }
  // the fountain on top of the dome
  const SP = 240, spos = new Float32Array(SP * 3);
  const sgeo = new THREE.BufferGeometry();
  sgeo.setAttribute('position', new THREE.BufferAttribute(spos, 3));
  const spray = new THREE.Points(sgeo, new THREE.PointsMaterial({ size: 0.12, color: 0xdff2ff, transparent: true, opacity: 0.7, depthWrite: false }));
  spray.frustumCulled = false;
  scene.add(spray);
  const sseed = Array.from({ length: SP }, (_, i) => {
    const q = rng(i + 5);
    return [q() * Math.PI * 2, 0.8 + q() * 1.2, q()];
  });

  const camera = new THREE.PerspectiveCamera(40, 9 / 16, 0.5, 900);
  return {
    scene,
    camera,
    update(t, t0, t1) {
      const k = prog(t, t0 - 0.4, t1, (x) => x);
      const ang = lerp(0.9, 0.35, k);
      const rad = lerp(52, 40, k);
      camera.position.set(Math.sin(ang) * rad, lerp(5, 3.5, k), Math.cos(ang) * rad);
      camera.lookAt(0, lerp(6.5, 5.5, k), 0);
      sseed.forEach(([a, sp, ph], i) => {
        const life = (t * 0.7 + ph) % 1;
        const tt = life * 1.4;
        spos[i * 3] = Math.cos(a) * sp * tt;
        spos[i * 3 + 1] = 0.6 + 8.6 + 3.2 * tt - 4.9 * tt * tt * 0.9;
        spos[i * 3 + 2] = Math.sin(a) * sp * tt;
      });
      sgeo.attributes.position.needsUpdate = true;
    },
    labels(t, t0) {
      return [{ pos: new THREE.Vector3(0, 9.4, 0), text: 'ISRAEL MUSEUM', sub: 'JERUSALEM', subColor: '#ffc45a', alpha: prog(t, t0 + 1.2, t0 + 1.7) * (1 - prog(t, t0 + 4.2, t0 + 4.6)), side: 'right', dot: true }];
    },
  };
}
