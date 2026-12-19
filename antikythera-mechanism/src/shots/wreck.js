// 45 m down off Antikythera: the seabed, spilled amphorae, the ship's ribs,
// statues that the divers first took for bodies, and the corroded lump.
// Seabed mesh, amphora profile and every placement come from C++.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lerp, prog, smooth, geometryFrom, dataTexture, glowSprite, gradientTexture, rng } from '../util.js';

export function createWreck(W) {
  const { ex, f32, u32 } = W;
  const scene = new THREE.Scene();
  const WATER = 0x0e4a58;
  scene.background = gradientTexture([[0, '#2c7f8f'], [0.35, '#0f4a58'], [1, '#03141a']]);
  scene.fog = new THREE.FogExp2(WATER, 0.075);

  // ---------------------------------------------------------- seabed
  const N = 220, SIZE = 64;
  const nv = N * N;
  const sb = f32(ex.seabed_mesh(N, SIZE), nv * 9);
  const sidx = u32(ex.last_indices(), ex.last_count());
  const seabedGeo = geometryFrom({ position: sb.subarray(0, nv * 3), normal: sb.subarray(nv * 3, nv * 6), color: sb.subarray(nv * 6), index: sidx });
  // water absorbs red first: tint everything towards blue-green
  scene.add(new THREE.Mesh(seabedGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, color: 0xd8f0e8 })));

  // animated caustics, projected onto a copy of the seabed
  const caustic = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime; varying vec3 vW;
      // warped interference lines: thin bright filaments like sunlight through waves
      float c(vec2 p, float t){ float v = 0.;
        for(int n=0;n<3;n++){ p += vec2(sin(p.y*1.3 + t), cos(p.x*1.1 - t*0.8))*0.55; v += abs(sin(p.x) + sin(p.y)); }
        return pow(1.0 - clamp(v / 4.2, 0., 1.), 5.); }
      void main(){ float k = c(vW.xz*1.1, uTime*0.7);
        float fade = exp(-max(0., cameraPosition.y - vW.y)*0.08);
        gl_FragColor = vec4(vec3(0.55,0.9,0.95)*clamp(k,0.,1.)*0.85*fade, 1.); }`,
  });
  const causticMesh = new THREE.Mesh(seabedGeo, caustic);
  causticMesh.position.y = 0.01;
  scene.add(causticMesh);

  // ---------------------------------------------------------- cargo
  const items = f32(ex.wreck_items(7), 400 * 8);
  const nItems = ex.last_count();
  const prof = f32(ex.amphora_profile(48), 96);
  const pts = Array.from({ length: 48 }, (_, i) => new THREE.Vector2(prof[i * 2], prof[i * 2 + 1]));
  const body = new THREE.LatheGeometry(pts, 28);
  const handle = (s) => {
    const h = new THREE.TorusGeometry(0.07, 0.014, 6, 14, Math.PI);
    h.rotateZ(-Math.PI / 2);
    h.translate(s * 0.07, 0.8, 0);
    return h;
  };
  const amphoraGeo = mergeGeometries([body.toNonIndexed(), handle(1).toNonIndexed(), handle(-1).toNonIndexed()]);
  amphoraGeo.computeVertexNormals();
  amphoraGeo.translate(0, -0.45, 0);
  const amph = [], ribs = [], statues = [];
  let lumpItem = null;
  for (let i = 0; i < nItems; i++) {
    const o = items.subarray(i * 8, i * 8 + 8);
    const it = { type: o[0], p: new THREE.Vector3(o[1], o[2], o[3]), r: new THREE.Euler(o[4], o[5], o[6], 'YXZ'), s: o[7] };
    [amph, ribs, statues, statues, null][it.type]?.push(it);
    if (it.type === 4) lumpItem = it;
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), col = new THREE.Color();
  const amphMesh = new THREE.InstancedMesh(amphoraGeo, new THREE.MeshStandardMaterial({ color: 0xc09070, roughness: 0.95 }), amph.length);
  const r = rng(3);
  amph.forEach((it, i) => {
    amphMesh.setMatrixAt(i, m4.compose(it.p, q.setFromEuler(it.r), sc.setScalar(it.s)));
    // terracotta with varying sea growth
    col.setRGB(0.85 + r() * 0.2, 0.75 + r() * 0.2, 0.65 + r() * 0.25).lerp(new THREE.Color(0.5, 0.62, 0.5), r() * 0.45);
    amphMesh.setColorAt(i, col);
  });
  scene.add(amphMesh);

  // hull ribs: U-shaped timbers sticking out of the sand
  const ribCurve = new THREE.CatmullRomCurve3([[-1.8, 1.1], [-1.5, 0.3], [-0.8, -0.15], [0, -0.25], [0.8, -0.15], [1.5, 0.3], [1.8, 1.1]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const ribGeo = new THREE.TubeGeometry(ribCurve, 40, 0.07, 6, false);
  const ribMesh = new THREE.InstancedMesh(ribGeo, new THREE.MeshStandardMaterial({ color: 0x3d2c1e, roughness: 1 }), ribs.length);
  ribs.forEach((it, i) => ribMesh.setMatrixAt(i, m4.compose(it.p, q.setFromEuler(it.r), sc.setScalar(it.s))));
  scene.add(ribMesh);

  // statues lying on the seabed ("bodies")
  const marbleTex = dataTexture(W.scratch(() => W.u8(ex.texture(256, 256, 9, 2), 256 * 256 * 4)), 256, 256, { repeat: true });
  const marble = new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.6, color: 0xf4f8f4, emissive: 0x16302c })
  const bronzeS = new THREE.MeshStandardMaterial({ color: 0x2f4a3a, metalness: 0.6, roughness: 0.6 });
  function figure(mat) {
    const g = new THREE.Group();
    const part = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      g.add(m);
    };
    part(new THREE.CapsuleGeometry(0.2, 0.55, 6, 14), 0, 0, 0, 0, 0, Math.PI / 2); // torso, lying along x
    part(new THREE.SphereGeometry(0.13, 18, 14), 0.58, 0.02, 0);
    part(new THREE.CapsuleGeometry(0.075, 0.55, 4, 10), 0.1, 0.0, 0.3, 0, 0.5, Math.PI / 2); // arm
    part(new THREE.CapsuleGeometry(0.075, 0.5, 4, 10), 0.05, 0.02, -0.28, 0, -0.2, Math.PI / 2);
    part(new THREE.CapsuleGeometry(0.1, 0.75, 4, 10), -0.72, 0, 0.12, 0, 0.12, Math.PI / 2); // legs
    part(new THREE.CapsuleGeometry(0.1, 0.7, 4, 10), -0.7, 0, -0.14, 0, -0.08, Math.PI / 2);
    g.scale.setScalar(1.15);
    return g;
  }
  for (const it of statues) {
    const f = figure(it.type === 3 ? bronzeS : marble);
    f.position.copy(it.p);
    f.rotation.copy(it.r);
    scene.add(f);
  }

  // the lump (a small Fragment A) with a faint glint
  const FN = 64, FV = 48;
  const fb = W.scratch(() => f32(ex.fragment_mesh(FN, FV, 3), FN * FV * 9));
  const fidx = W.scratch(() => u32(ex.last_indices(), ex.last_count()));
  const lumpGeo = geometryFrom({ position: fb.subarray(0, FN * FV * 3), normal: fb.subarray(FN * FV * 3, FN * FV * 6), color: fb.subarray(FN * FV * 6), index: fidx });
  const lump = new THREE.Mesh(lumpGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  lump.position.copy(lumpItem.p);
  lump.rotation.set(-Math.PI / 2 + 0.25, 0, 0.8);
  lump.scale.setScalar(lumpItem.s);
  scene.add(lump);
  const lumpGlow = glowSprite(0x9fffe0, 0.9, 0);
  lumpGlow.position.copy(lumpItem.p).setY(lumpItem.p.y + 0.08);
  scene.add(lumpGlow);

  // ---------------------------------------------------------- light & water
  const sun = new THREE.DirectionalLight(0xa8eef5, 2.4);
  sun.position.set(3, 20, 4);
  scene.add(sun, new THREE.HemisphereLight(0x7fd8e8, 0x0c2a30, 1.2));
  const torch = new THREE.SpotLight(0xfff2dd, 0, 14, 0.4, 0.7, 1.6); // diver's lamp
  scene.add(torch, torch.target);

  // god rays: soft vertical planes with a drifting noise texture
  const rayMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      float h(float x){ return fract(sin(x*127.1)*43758.5453); }
      float n(float x){ float i=floor(x), f=fract(x); return mix(h(i),h(i+1.),f*f*(3.-2.*f)); }
      void main(){ float x = vUv.x*14.; float s = n(x + uTime*0.25)*0.6 + n(x*2.3 - uTime*0.4)*0.4;
        float beams = smoothstep(0.55, 0.95, s);
        float fade = smoothstep(0., 0.6, vUv.y) * smoothstep(0., 0.15, vUv.x) * smoothstep(1., 0.85, vUv.x);
        gl_FragColor = vec4(vec3(0.6,0.95,1.)*beams*fade*0.16, 1.); }`,
  });
  for (let i = 0; i < 4; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), rayMat);
    ray.position.set(-4 + i * 3, 8, -4 + i * 5);
    ray.rotation.set(0, 0.5 + i * 0.7, 0.18);
    scene.add(ray);
  }

  // marine snow
  const SNOW = 900;
  const spos = new Float32Array(SNOW * 3);
  const sseed = Array.from({ length: SNOW }, (_, i) => {
    const rr = rng(i + 77);
    return [rr() * 24 - 12, rr() * 10 - 1, rr() * 36 - 16, rr() * 6.28];
  });
  const sgeo = new THREE.BufferGeometry();
  sgeo.setAttribute('position', new THREE.BufferAttribute(spos, 3));
  const snow = new THREE.Points(sgeo, new THREE.PointsMaterial({ size: 0.04, color: 0xd8fff8, transparent: true, opacity: 0.7, depthWrite: false }));
  snow.frustumCulled = false;
  scene.add(snow);

  // bubbles rising from the diver, just out of frame
  const BUB = 60;
  const bpos = new Float32Array(BUB * 3);
  const bgeo = new THREE.BufferGeometry();
  bgeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  const bubbles = new THREE.Points(bgeo, new THREE.PointsMaterial({ size: 0.07, color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
  bubbles.frustumCulled = false;
  scene.add(bubbles);

  const camera = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 120);
  const lumpTarget = lumpItem.p.clone();
  return {
    scene,
    camera,
    update(t, t0, t1) {
      const k = prog(t, t0 - 0.3, t1 + 0.3, (x) => 1 - (1 - x) * (1 - x));
      caustic.uniforms.uTime.value = t;
      rayMat.uniforms.uTime.value = t;
      // glide down over the cargo towards the lump
      // a low forward glide at a height above the seabed (queried from C++):
      // over the spilled amphorae, past the statues, and down to the lump
      const gy = (x, z) => {
        let g = -99;
        for (let d = -1; d <= 1; d += 0.5) g = Math.max(g, ex.seabed_height(x, z + d * 1.2));
        return g;
      };
      const pos = new THREE.Vector3(lerp(-1.6, lumpTarget.x + 0.3, k), 0, lerp(-13, lumpTarget.z - 2.4, k));
      pos.y = gy(pos.x, pos.z) + lerp(2.1, 1.0, k);
      const ahead = new THREE.Vector3(pos.x * 0.5, 0, pos.z + 6);
      ahead.y = ex.seabed_height(ahead.x, ahead.z) + 0.2;
      const focus = smooth(0.62, 0.95, k);
      const tgt = ahead.lerp(lumpTarget, focus);
      pos.x += 0.15 * Math.sin(t * 0.7);
      pos.y += 0.08 * Math.sin(t * 1.1);
      camera.position.copy(pos);
      camera.lookAt(tgt);
      torch.position.copy(pos).add(new THREE.Vector3(0.5, 0.4, -0.2));
      torch.target.position.copy(tgt);
      torch.intensity = 9 * smooth(t0 + 3.5, t0 + 5.5, t);
      lumpGlow.material.opacity = 0.5 * smooth(t0 + 4.6, t0 + 5.4, t) * (0.7 + 0.3 * Math.sin(t * 5));
      sseed.forEach(([x, y, z, ph], i) => {
        spos[i * 3] = x + 0.3 * Math.sin(t * 0.3 + ph);
        spos[i * 3 + 1] = ((y - t * 0.12 + 11) % 10) - 1;
        spos[i * 3 + 2] = z + 0.2 * Math.cos(t * 0.2 + ph);
      });
      sgeo.attributes.position.needsUpdate = true;
      for (let i = 0; i < BUB; i++) {
        const life = (t * 0.6 + i / BUB) % 1;
        bpos[i * 3] = pos.x + 0.6 + 0.15 * Math.sin(i * 3.1 + t * 4);
        bpos[i * 3 + 1] = pos.y - 0.6 + life * 3.5;
        bpos[i * 3 + 2] = pos.z - 0.4 + 0.15 * Math.cos(i * 1.7 + t * 3);
      }
      bgeo.attributes.position.needsUpdate = true;
    },
    labels(t, t0) {
      const statue = statues[0];
      return [
        { pos: statue.p.clone().add(new THREE.Vector3(0, 0.3, 0)), text: 'MARBLE STATUE', alpha: prog(t, t0 + 2.2, t0 + 2.7) * (1 - prog(t, t0 + 4.4, t0 + 4.8)), side: 'left', dot: true },
        { pos: lumpTarget.clone().setY(lumpTarget.y + 0.1), text: 'A CORRODED LUMP', alpha: prog(t, t0 + 5.1, t0 + 5.6), side: 'right', pulse: true, color: '#9fffe0' },
      ];
    },
  };
}
