// The Judean desert at Qumran: cliffs, caves, the ruins, the Dead Sea.
// Terrain, cave placement and ruins come from C++. Used by the CLIFFS aerial.
import * as THREE from 'three';
import { lerp, prog, smooth, clamp, geometryFrom, glowSprite, gradientTexture, dataTexture, rng } from '../util.js';

function shepherd() {
  const g = new THREE.Group();
  const robe = new THREE.MeshStandardMaterial({ color: 0x5a4330, roughness: 1 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0xd8ccb2, roughness: 1 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x7a5236, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.2, 0.6], [0.17, 1.25], [0.11, 1.42], [0, 1.45]].map(([x, y]) => new THREE.Vector2(x, y)), 20), robe);
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), skin);
  head.position.y = 1.56;
  g.add(head);
  const keffiyeh = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 16, 1, true), cloth);
  keffiyeh.position.y = 1.5;
  keffiyeh.material.side = THREE.DoubleSide;
  g.add(keffiyeh);
  const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), cloth);
  capTop.position.y = 1.6;
  g.add(capTop);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.9, 6), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 1 }));
  staff.position.set(-0.28, 0.9, 0.05);
  staff.rotation.z = 0.08;
  g.add(staff);
  const arm = new THREE.Group();
  arm.position.set(0.17, 1.33, 0);
  const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.55, 4, 8), robe);
  sleeve.position.y = 0.3;
  arm.add(sleeve);
  g.add(arm);
  g.scale.setScalar(0.4); // 1 unit = 2.5 m
  return { group: g, arm };
}

export function createDesert(W, T) {
  const { ex, f32, u32 } = W;
  const scene = new THREE.Scene();
  scene.background = gradientTexture([[0, '#8fb3cf'], [0.55, '#d9d6c8'], [1, '#e9dcc0']]);
  scene.fog = new THREE.Fog(0xdcd2bd, 380, 1500);

  // ---------------------------------------------------------- terrain
  const N = 300, SIZE = 900, nv = N * N;
  const tb = f32(ex.desert_mesh(N, SIZE, 0, 0), nv * 9);
  const idx = u32(ex.last_indices(), ex.last_count());
  // rock detail: a C++ limestone texture applied tri-planar (no UVs needed on cliffs)
  const rockTex = dataTexture(W.scratch(() => W.u8(ex.texture(512, 512, 12, 2), 512 * 512 * 4)), 512, 512, { repeat: true });
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  terrainMat.onBeforeCompile = (sh) => {
    sh.uniforms.tRock = { value: rockTex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWNor;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNor = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tRock; varying vec3 vWPos; varying vec3 vWNor;\n' +
        'vec3 tri(vec3 p, vec3 w, float s){ return texture2D(tRock, p.zy*s).rgb*w.x + texture2D(tRock, p.xz*s).rgb*w.y + texture2D(tRock, p.xy*s).rgb*w.z; }')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' +
        'vec3 bw = pow(abs(normalize(vWNor)), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);\n' +
        'vec3 d = tri(vWPos, bw, 0.11) * 0.6 + tri(vWPos, bw, 0.47) * 0.4;\n' +
        'diffuseColor.rgb *= mix(vec3(1.0), d * 2.7, 0.8);');
  };
  const terrain = new THREE.Mesh(
    geometryFrom({ position: tb.subarray(0, nv * 3), normal: tb.subarray(nv * 3, nv * 6), color: tb.subarray(nv * 6), index: idx }),
    terrainMat
  );
  terrain.receiveShadow = terrain.castShadow = true;
  scene.add(terrain);

  // the Dead Sea and the mountains of Moab beyond it
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0x2f7c8c, roughness: 0.18, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = 0.05;
  scene.add(sea);
  const moabGeo = new THREE.PlaneGeometry(3000, 200, 300, 1);
  {
    const p = moabGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < 0) continue;
      const x = p.getX(i);
      p.setY(i, 60 + 45 * Math.sin(x * 0.004 + 1) + 22 * Math.sin(x * 0.013 + 2) + 8 * Math.sin(x * 0.05));
    }
  }
  const moab = new THREE.Mesh(moabGeo, new THREE.MeshBasicMaterial({ color: 0xc3a89a, fog: true }));
  moab.rotation.y = -Math.PI / 2;
  moab.position.set(1050, -20, 0);
  scene.add(moab);

  // ---------------------------------------------------------- caves
  // each mouth is a short tapering tunnel into the rock, dark inside, ending in black
  const NC = 10;
  const cv = f32(ex.caves(), NC * 7);
  const caves = [];
  const holeTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, 'rgba(0,0,0,1)');
    grd.addColorStop(0.65, 'rgba(8,5,3,1)');
    grd.addColorStop(1, 'rgba(40,28,18,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  for (let i = 0; i < NC; i++) {
    const o = cv.subarray(i * 7, i * 7 + 7);
    const pos = new THREE.Vector3(o[0], o[1], o[2]);
    const nrm = new THREE.Vector3(o[3], o[4] * 0.3, o[5]).normalize();
    const size = o[6];
    const g = new THREE.Group();
    g.position.copy(pos).addScaledVector(nrm, size * 0.35);
    g.lookAt(g.position.clone().add(nrm));
    const tube = new THREE.CylinderGeometry(size * 0.55, size, size * 2.2, 18, 4, true);
    tube.rotateX(-Math.PI / 2); // along -z (into the rock)
    tube.translate(0, 0, -size * 1.1);
    {
      const p = tube.attributes.position, col = new Float32Array(p.count * 3), r = rng(i * 7 + 1);
      for (let k = 0; k < p.count; k++) {
        const depth = clamp(-p.getZ(k) / (size * 2.2));
        const sh = (1 - depth) ** 2 * 0.32;
        col.set([sh, sh * 0.72, sh * 0.5], k * 3);
        // irregular mouth
        if (depth < 0.05) {
          const a = Math.atan2(p.getY(k), p.getX(k));
          const m = 1 + 0.18 * Math.sin(a * 3 + i) + 0.1 * (r() - 0.5);
          p.setX(k, p.getX(k) * m * 0.85);
          p.setY(k, p.getY(k) * m * (p.getY(k) > 0 ? 1.15 : 0.8));
        }
      }
      tube.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    const mouth = new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: true }));
    const back = new THREE.Mesh(new THREE.CircleGeometry(size * 0.7, 18), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    back.position.z = -size * 2.15;
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(size * 3.2, size * 3.2), new THREE.MeshBasicMaterial({ map: holeTex, transparent: true, depthWrite: false, opacity: 0.55 }));
    shade.position.z = 0.05;
    g.add(mouth, back, shade);
    scene.add(g);
    caves.push({ pos, nrm, size, group: g });
  }
  const cave1 = caves[0];

  // ---------------------------------------------------------- ruins
  const rw = f32(ex.ruins(3), 200 * 7);
  const nr = ex.last_count();
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  const ruins = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ color: 0xc9b493, roughness: 1 }), nr);
  ruins.castShadow = ruins.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < nr; i++) {
    const o = rw.subarray(i * 7, i * 7 + 7);
    ruins.setMatrixAt(i, m4.compose(new THREE.Vector3(o[0], o[1], o[2]), q.setFromAxisAngle(up, o[6]), s.set(o[3], o[4], o[5])));
  }
  scene.add(ruins);
  const site = new THREE.Vector3(ex.site_x(), ex.desert_height(ex.site_x(), ex.site_z()), ex.site_z());

  // ---------------------------------------------------------- light
  const sun = new THREE.DirectionalLight(0xfff0d8, 3.6);
  sun.position.set(260, 210, 170);
  sun.target.position.set(-40, 40, -60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 1200 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target, new THREE.HemisphereLight(0xb8cce0, 0x6a5440, 0.65));

  const out = new THREE.Vector3(cave1.nrm.x, 0, cave1.nrm.z).normalize();

  // dust in the air
  const DUST = 400;
  const dpos = new Float32Array(DUST * 3);
  const dseed = Array.from({ length: DUST }, (_, i) => {
    const r = rng(i + 900);
    return [r() * 30 - 15, r() * 12, r() * 30 - 15, r() * 6.28];
  });
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ size: 0.05, color: 0xfff4dc, transparent: true, opacity: 0.6, depthWrite: false }));
  dust.frustumCulled = false;
  scene.add(dust);

  const camera = new THREE.PerspectiveCamera(42, 9 / 16, 0.1, 4000);

  const cliffs = {
    scene,
    camera,
    update(t, t0, t1) {
      const k = prog(t, t0 - 0.4, t1 + 0.3);
      // drone shot from over the Dead Sea shore, pushing in towards Cave 1
      const a = new THREE.Vector3(250, 120, 70), b = new THREE.Vector3(115, 92, -45);
      camera.position.copy(a.lerp(b, k));
      const la = new THREE.Vector3(-10, 38, -25), lb = cave1.pos.clone().add(new THREE.Vector3(10, -6, 0));
      camera.lookAt(la.lerp(lb, smooth(0.2, 1.0, k)));
      camera.fov = 42;
      camera.updateProjectionMatrix();
    },
    labels(t, t0) {
      const a = (d) => prog(t, t0 + d, t0 + d + 0.5);
      return [
        { pos: site.clone().add(new THREE.Vector3(0, 4, 0)), text: 'QUMRAN', alpha: a(0.3) * (1 - prog(t, t0 + 3.6, t0 + 4.1)), side: 'right', dot: true },
        { pos: cave1.pos.clone(), text: 'CAVE 1', alpha: a(2.0), side: 'left', pulse: true, color: '#ffc45a', big: true },
      ];
    },
  };
  return { cliffs };
}
