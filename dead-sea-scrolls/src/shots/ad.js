// June 1, 1954: four of the scrolls offered for sale in a newspaper's
// classified section. A recreation of the classified page (the other ads are
// illegible "greeked" placeholder lines); the ad's wording is the historical text.
import * as THREE from 'three';
import { lerp, prog, smooth, easeInOut, rng, glowSprite } from '../util.js';

const PW = 0.62, PH = 0.88; // sheet size in metres
const CW = 1240, CH = 1760;

function wrap(g, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function pageTexture() {
  const c = document.createElement('canvas');
  c.width = CW;
  c.height = CH;
  const g = c.getContext('2d');
  g.fillStyle = '#e6dcc6';
  g.fillRect(0, 0, CW, CH);
  const r = rng(54);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(80,60,40,${r() * 0.06})`;
    g.fillRect(r() * CW, r() * CH, 1 + r() * 2, 1 + r() * 2);
  }
  const ink = '#1d1a16';
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.font = '700 64px "Playfair Display"';
  g.fillText('CLASSIFIED ADVERTISING', CW / 2, 96);
  g.fillRect(40, 118, CW - 80, 4);
  g.font = '600 24px Inter';
  g.fillText('TUESDAY, JUNE 1, 1954', CW / 2, 150);
  g.fillRect(40, 164, CW - 80, 2);
  const COLS = 5, gut = 22, colW = (CW - 80 - gut * (COLS - 1)) / COLS;
  const heads = ['BUSINESS OPPORTUNITIES', 'MACHINERY', 'REAL ESTATE', 'POSITIONS WANTED', 'MISCELLANEOUS FOR SALE', 'OFFICES TO LET', 'AUTOMOBILES', 'INSTRUCTION'];
  let ad = null;
  for (let col = 0; col < COLS; col++) {
    const x0 = 40 + col * (colW + gut);
    if (col) {
      g.fillStyle = 'rgba(29,26,22,0.6)';
      g.fillRect(x0 - gut / 2, 180, 1.5, CH - 220);
    }
    let y = 200;
    while (y < CH - 60) {
      if (col === 2 && !ad && y > 640) {
        // the ad
        const box = { x: x0 - 4, y, w: colW + 8 };
        g.fillStyle = ink;
        g.textAlign = 'left';
        g.font = '800 19px Inter';
        g.fillText('MISCELLANEOUS FOR SALE', x0, y + 22);
        g.font = '700 30px "Playfair Display"';
        const titleLines = wrap(g, '"The Four Dead Sea Scrolls"', colW);
        titleLines.forEach((l, i) => g.fillText(l, x0, y + 66 + i * 34));
        g.font = '400 21px "Playfair Display"';
        const body = 'Biblical Manuscripts dating back to at least 200 B.C., are for sale. This would be an ideal gift to an educational or religious institution by an individual or group. Box F 206.';
        const bl = wrap(g, body, colW);
        const by = y + 66 + titleLines.length * 34 + 8;
        bl.forEach((l, i) => g.fillText(l, x0, by + i * 26));
        box.h = by + bl.length * 26 - y + 6;
        g.strokeStyle = ink;
        g.lineWidth = 2;
        g.strokeRect(box.x, box.y, box.w, box.h);
        ad = box;
        y += box.h + 30;
        continue;
      }
      // a heading now and then
      if (r() < 0.12) {
        g.fillStyle = ink;
        g.textAlign = 'left';
        g.font = '800 17px Inter';
        g.fillText(heads[Math.floor(r() * heads.length)], x0, y + 16);
        y += 30;
        continue;
      }
      // greeked lines: word-shaped grey bars
      const n = 3 + Math.floor(r() * 6);
      for (let l = 0; l < n && y < CH - 60; l++) {
        let x = x0;
        const end = l === n - 1 ? x0 + colW * (0.3 + r() * 0.6) : x0 + colW;
        while (x < end - 10) {
          const ww = 12 + r() * 46;
          g.fillStyle = `rgba(40,36,30,${0.35 + r() * 0.25})`;
          g.fillRect(x, y + 6, Math.min(ww, end - x), 9);
          x += ww + 7;
        }
        y += 19;
      }
      y += 14;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { tex: t, ad };
}

export function createAd(W, T) {
  const { ex, f32, u32 } = W;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0806);
  const { tex, ad } = pageTexture();
  const NX = 60, NY = 84, nv = (NX + 1) * (NY + 1);
  const d = f32(ex.paper_mesh(NX, NY, PW, PH), nv * 8);
  const idx = u32(ex.last_indices(), ex.last_count());
  const geo = new THREE.BufferGeometry();
  const ib = new THREE.InterleavedBuffer(d, 8);
  geo.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
  geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 3));
  geo.setAttribute('uv', new THREE.InterleavedBufferAttribute(ib, 2, 6));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const paper = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide }));
  paper.castShadow = paper.receiveShadow = true;
  scene.add(paper);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: 0.5 }));
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -0.002;
  desk.receiveShadow = true;
  scene.add(desk);
  const lamp = new THREE.SpotLight(0xffe2b8, 14, 4, 0.6, 0.7, 1.3);
  lamp.position.set(-0.4, 1.1, 0.3);
  lamp.target.position.set(0.05, 0, 0);
  lamp.castShadow = true;
  scene.add(lamp, lamp.target, new THREE.AmbientLight(0x2a2018, 1.2));
  const halo = glowSprite(0xffd090, 0.5, 0);
  scene.add(halo);

  // canvas px -> sheet coordinates (x right, z down the page)
  const at = (px, py) => new THREE.Vector3((px / CW - 0.5) * PW, 0.006, (py / CH - 0.5) * PH);
  const adCenter = at(ad.x + ad.w / 2, ad.y + ad.h / 2);
  const adCorner = at(ad.x + ad.w, ad.y + ad.h);
  halo.position.copy(adCenter).setY(0.02);

  const camera = new THREE.PerspectiveCamera(36, 9 / 16, 0.01, 20);
  return {
    scene,
    camera,
    update(t, t0, t1) {
      const k = prog(t, t0 - 0.3, T.ev.adCircle + 0.5, easeInOut);
      camera.up.set(0, 0, -1);
      camera.position.set(lerp(0.05, adCenter.x, k), lerp(1.55, 0.42, k), lerp(0.45, adCenter.z + 0.12, k));
      camera.lookAt(lerp(0, adCenter.x, k), 0, lerp(0, adCenter.z, k));
      halo.material.opacity = 0.35 * smooth(T.ev.adCircle - 0.2, T.ev.adCircle + 0.4, t);
    },
    labels(t) {
      const p = prog(t, T.ev.adCircle, T.ev.adCircle + 0.7, (x) => x);
      return p > 0 ? [{ circle: true, pos: adCenter, corner: adCorner, alpha: 1, progress: p }] : [];
    },
  };
}
