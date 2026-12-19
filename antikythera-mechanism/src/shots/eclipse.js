// The eclipse the dial foretold, seen from a Greek hillside: the Moon slides
// over the Sun, the sky darkens, the corona appears, the diamond ring flashes.
import * as THREE from 'three';
import { lerp, prog, smooth, clamp, glowSprite, starField } from '../util.js';

/** fraction of the Sun's disc covered by the Moon (two discs, radii rs, rm, distance d) */
function coverage(d, rs, rm) {
  if (d >= rs + rm) return 0;
  if (d <= Math.abs(rm - rs)) return rm >= rs ? 1 : (rm * rm) / (rs * rs);
  const a = Math.acos((d * d + rs * rs - rm * rm) / (2 * d * rs));
  const b = Math.acos((d * d + rm * rm - rs * rs) / (2 * d * rm));
  const area = rs * rs * (a - Math.sin(2 * a) / 2) + rm * rm * (b - Math.sin(2 * b) / 2);
  return area / (Math.PI * rs * rs);
}

export function createEclipse(W, T) {
  const scene = new THREE.Scene();
  const day = new THREE.Color(0x4f88c0), night = new THREE.Color(0x03060d);
  scene.background = new THREE.Color();
  const stars = starField(1600, 60, 21, 1.5);
  scene.add(stars);

  const camera = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 200);
  camera.position.set(0, 0, 0);
  camera.lookAt(0, 0, -30);
  const SUN = new THREE.Vector3(0, 1.6, -30);
  const RS = 1.0, RM = 1.04;

  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(RS, 64), new THREE.MeshBasicMaterial({ color: 0xfff6e0 }));
  sunDisc.position.copy(SUN);
  scene.add(sunDisc);
  const glare = glowSprite(0xfff0c8, 14, 1);
  glare.position.copy(SUN).setZ(SUN.z + 0.1);
  scene.add(glare);
  const corona = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uAmt: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uTime; uniform float uAmt; varying vec2 vUv;
        float h(float x){ return fract(sin(x*91.7)*43758.5453); }
        float n(float x){ float i=floor(x), f=fract(x); return mix(h(i),h(i+1.),f*f*(3.-2.*f)); }
        void main(){ vec2 p = (vUv-0.5)*9.; float r = length(p); float a = atan(p.y,p.x);
          float streak = n(a*7.+1.)*0.5 + n(a*17.+uTime*0.05)*0.3 + n(a*41.)*0.2;
          float fall = exp(-(r-1.0)*mix(2.6, 1.3, streak));
          float c = smoothstep(0.98, 1.03, r) * fall * (0.55 + 0.9*streak);
          gl_FragColor = vec4(vec3(0.95,0.97,1.)*c*uAmt, 1.); }`,
    })
  );
  corona.position.copy(SUN).setZ(SUN.z - 0.2);
  scene.add(corona);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(RM, 64), new THREE.MeshBasicMaterial({ color: 0x050608 }));
  scene.add(moon);
  const diamond = glowSprite(0xffffff, 3, 0);
  scene.add(diamond);
  const beads = glowSprite(0xfff4d8, 1.2, 0);
  scene.add(beads);

  // a Greek temple on a hillside, in silhouette
  const sil = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const hill = new THREE.Shape();
  hill.moveTo(-20, -12);
  for (let x = -20; x <= 20; x += 0.5) hill.lineTo(x, -6.2 + 0.9 * Math.sin(x * 0.25 + 1) + 0.35 * Math.sin(x * 0.9));
  hill.lineTo(20, -12);
  const hillMesh = new THREE.Mesh(new THREE.ShapeGeometry(hill), sil);
  hillMesh.position.z = -28;
  scene.add(hillMesh);
  const temple = new THREE.Group();
  const box = (w, h, x, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sil);
    m.position.set(x, y, 0);
    temple.add(m);
  };
  box(5.4, 0.35, 0, 0);
  box(5.0, 0.25, 0, 0.3);
  for (let i = 0; i < 8; i++) box(0.28, 2.3, -2.2 + i * 0.63, 1.55);
  box(5.2, 0.35, 0, 2.85);
  const ped = new THREE.Shape();
  ped.moveTo(-2.7, 3.0);
  ped.lineTo(2.7, 3.0);
  ped.lineTo(0, 3.85);
  ped.closePath();
  temple.add(new THREE.Mesh(new THREE.ShapeGeometry(ped), sil));
  temple.position.set(1.2, -6.4, -27.9);
  temple.scale.setScalar(0.85);
  scene.add(temple);

  const glowHorizon = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 10),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uAmt: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uAmt; varying vec2 vUv; void main(){ gl_FragColor = vec4(vec3(1.,0.55,0.25), pow(1.-vUv.y, 3.)*0.65*uAmt); }`,
    })
  );
  glowHorizon.position.set(0, -2.5, -29);
  scene.add(glowHorizon);

  return {
    scene,
    camera,
    update(t, t0, t1) {
      // moon path: crosses the sun, centred exactly at totality
      const v = 0.42; // disc units per second
      const dt = t - T.totality;
      const mx = SUN.x + dt * v * 0.85, my = SUN.y - dt * v * 0.35;
      moon.position.set(mx, my, SUN.z + 0.4);
      const d = Math.hypot(mx - SUN.x, my - SUN.y);
      const cov = coverage(d, RS, RM);
      const dark = smooth(0.6, 1.0, cov);
      const total = cov >= 0.9999 ? 1 : 0;
      scene.background.copy(day).lerp(night, Math.max(dark, total));
      stars.material.opacity = smooth(0.92, 1.0, cov);
      glare.material.opacity = (1 - cov) ** 0.7 * (1 - total);
      glare.scale.setScalar(lerp(4, 16, (1 - cov) ** 0.5));
      sunDisc.visible = !total;
      corona.material.uniforms.uAmt.value = total ? 1 : smooth(0.97, 1.0, cov) * 0.6;
      corona.material.uniforms.uTime.value = t;
      glowHorizon.material.uniforms.uAmt.value = dark;
      // diamond ring: the last sliver of sunlight at the limb, just before/after totality
      const edge = 1 - Math.abs(cov - 0.995) / 0.012;
      const dir = new THREE.Vector2(SUN.x - mx, SUN.y - my);
      if (dir.length() > 1e-4) dir.normalize();
      diamond.position.set(SUN.x + dir.x * RS * 0.98, SUN.y + dir.y * RS * 0.98, SUN.z + 0.7);
      diamond.material.opacity = clamp(edge) * (total ? 0.4 : 1);
      diamond.scale.setScalar(lerp(1.5, 5, clamp(edge)));
      beads.position.copy(diamond.position);
      beads.material.opacity = clamp(edge * 1.5);
      const k = prog(t, t0 - 0.3, t1 + 0.3, (x) => x);
      camera.position.set(0, lerp(-0.4, 0.1, k), lerp(2, 0, k));
      camera.lookAt(0, lerp(-0.6, -0.2, k), -30);
    },
  };
}
