// "But here's the crazy part": a golden timeline from 200 BC to AD 1100.
// The Great Isaiah Scroll (c. 125 BC) at one end, the oldest copies known
// before 1947 (c. AD 1000) at the other — and the gap between them.
import * as THREE from 'three';
import { lerp, prog, smooth, clamp, easeOut, glowSprite, gradientTexture, rng } from '../util.js';

const X = (year) => year / 100; // 1 unit = a century; BC years negative
const LETTERS = 'אבגדהוזחטיכלמנסעפצקרשת';

function textSprite(text, { size = 64, color = '#e9d9b8', font = '600', family = 'Inter', w = 512, h = 96 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.font = `${font} ${size}px ${family}`;
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(w / h, 1, 1);
  return s;
}

export function createGap(W, T) {
  const scene = new THREE.Scene();
  scene.background = gradientTexture([[0, '#0a0d18'], [0.6, '#06070c'], [1, '#020203']]);
  const gold = 0xffc45a;
  scene.fog = new THREE.Fog(0x06070c, 4, 16);

  // the line itself + a soft glow band
  const line = new THREE.Mesh(new THREE.BoxGeometry(X(1300) - X(-300), 0.025, 0.025), new THREE.MeshBasicMaterial({ color: 0xffd48a }));
  line.position.x = (X(1300) + X(-300)) / 2;
  scene.add(line);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(X(1300) - X(-300), 0.5),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vUv; void main(){ float d = abs(vUv.y-0.5)*2.; gl_FragColor = vec4(vec3(1.,0.72,0.3)*pow(1.-d,4.)*0.45, 1.); }`,
    })
  );
  glow.position.copy(line.position);
  scene.add(glow);
  // centuries
  const yearLabels = [];
  for (let y = -200; y <= 1100; y += 100) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.012, y % 500 === 0 ? 0.22 : 0.12, 0.012), new THREE.MeshBasicMaterial({ color: 0xc8a060 }));
    tick.position.set(X(y), 0, 0);
    scene.add(tick);
    if (y % 200 === 0 || y === -100) {
      const label = y < 0 ? `${-y} BC` : y === 0 ? 'AD 1' : `AD ${y}`;
      const s = textSprite(label, { size: 52 });
      s.scale.multiplyScalar(0.3);
      s.position.set(X(y), 0.18, -0.25);
      scene.add(s);
      yearLabels.push(s);
    }
  }
  // the gap: a brighter segment that fills from AD 1000 back to 125 BC
  const A = X(-125), Bx = X(1000);
  const gapBar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffe6b0 }));
  scene.add(gapBar);
  const gapGlow = glowSprite(gold, 1, 0.6);
  scene.add(gapGlow);

  // the two artefacts
  const parch = new THREE.MeshStandardMaterial({ color: 0xd8b888, roughness: 0.8, emissive: 0x2a1a08 });
  const scroll = new THREE.Group();
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 32), parch);
  roll.rotation.z = Math.PI / 2;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), parch);
  sheet.position.set(0, -0.08, 0.17);
  sheet.rotation.x = -0.9;
  scroll.add(roll, sheet);
  scroll.position.set(A, 0.55, 0);
  scene.add(scroll);
  const codex = new THREE.Group();
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.14), new THREE.MeshStandardMaterial({ color: 0x5a2e1a, roughness: 0.7 }));
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.15), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9 }));
  pages.position.x = 0.012;
  codex.add(cover, pages);
  codex.position.set(Bx - 0.2, 0.45, -0.55);
  codex.scale.setScalar(0.8);
  scene.add(codex);
  const haloA = glowSprite(gold, 1.6, 0.5), haloB = glowSprite(0x9fb8ff, 1.4, 0.35);
  haloA.position.copy(scroll.position);
  haloB.position.copy(codex.position);
  scene.add(haloA, haloB);
  scene.add(new THREE.AmbientLight(0x404050, 1.2));
  const key = new THREE.DirectionalLight(0xffe0b0, 2.2);
  key.position.set(-2, 3, 4);
  scene.add(key);

  // drifting Hebrew letters
  const letters = [];
  const r = rng(5);
  for (let i = 0; i < 70; i++) {
    const ch = LETTERS[Math.floor(r() * LETTERS.length)];
    const s = textSprite(ch, { size: 80, color: '#d9b878', family: '"Frank Ruhl Libre"', font: '500', w: 128, h: 128 });
    const sc = 0.15 + r() * 0.3;
    s.scale.set(sc, sc, 1);
    s.material.opacity = 0.12 + r() * 0.25;
    const base = new THREE.Vector3(X(-300) + r() * 16, (r() - 0.5) * 6, -1 - r() * 6);
    letters.push({ s, base, ph: r() * 6.28 });
    scene.add(s);
  }

  const camera = new THREE.PerspectiveCamera(40, 9 / 16, 0.05, 100);
  return {
    scene,
    camera,
    update(t, t0, t1) {
      const k = prog(t, t0 - 0.3, t1 + 0.3);
      // fill the gap from AD 1000 back to 125 BC
      const f = prog(t, t0 + 0.6, t1 - 0.4, (x) => x * x * (3 - 2 * x));
      const left = lerp(Bx, A, f);
      gapBar.scale.x = Math.max(0.001, Bx - left);
      gapBar.position.x = (Bx + left) / 2;
      gapGlow.position.set(left, 0, 0.05);
      gapGlow.material.opacity = f > 0 && f < 1 ? 0.9 : 0.3;
      scroll.rotation.y = t * 0.4;
      codex.rotation.y = -0.5 + t * 0.3;
      haloA.material.opacity = 0.35 + 0.25 * smooth(t0 + 3.6, t0 + 4.2, t);
      letters.forEach(({ s, base, ph }) => s.position.set(base.x + 0.1 * Math.sin(t * 0.3 + ph), base.y + 0.15 * Math.sin(t * 0.2 + ph), base.z));
      // camera: fly back in time along the line, from AD 1000 to the scroll
      const fly = prog(t, t0 + 0.6, t1 - 0.2, (x) => x * x * (3 - 2 * x));
      const cx = lerp(Bx + 1.6, A + 1.5, fly);
      camera.position.set(cx, lerp(0.55, 0.62, fly) + 0.03 * Math.sin(t * 2), 0.42);
      camera.lookAt(cx - 3, 0.25, 0);
      // year labels only read at a comfortable distance from the lens
      for (const s of yearLabels) {
        const d = cx - s.position.x;
        s.material.opacity = smooth(0.9, 1.6, d) * (1 - smooth(4.5, 6.5, d));
      }
      camera.fov = 48 + 10 * Math.sin(fly * Math.PI); // speed-ramp stretch mid-flight
      camera.updateProjectionMatrix();
    },
    labels(t, t0) {
      const a = (d) => prog(t, t0 + d, t0 + d + 0.5);
      return [
        { pos: codex.position.clone().add(new THREE.Vector3(0, 0.3, 0)), text: 'OLDEST COPIES BEFORE 1947', alpha: a(0.2) * (1 - prog(t, t0 + 1.6, t0 + 2.0)), side: 'right', dot: true, color: '#9fb8ff' },
        { pos: scroll.position.clone().add(new THREE.Vector3(0, 0.2, 0)), text: 'ISAIAH SCROLL · c. 125 BC', alpha: a(4.9), side: 'left', pulse: true, color: '#ffc45a' },
      ];
    },
  };
}
