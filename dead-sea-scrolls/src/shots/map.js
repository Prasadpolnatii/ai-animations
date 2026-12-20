// The map: NASA Blue Marble Next Generation imagery (topography + bathymetry,
// July 2004) in equirectangular projection. A wide eastern-Mediterranean plate
// with a sharper Judea inset feathered on top for the push-in to Qumran.
import * as THREE from 'three';
import { lerp, prog, smooth, glowSprite } from '../util.js';

const WIDE = { lon0: 24, lon1: 48, lat0: 24, lat1: 44 };
const INSET = { lon0: 34, lon1: 36.4, lat0: 30.6, lat1: 32.6 };
const K = Math.cos((33 * Math.PI) / 180);
const LONC = 36, LATC = 34;
export const QUMRAN = { lon: 35.459, lat: 31.741 };
const at = (lon, lat, y = 0) => new THREE.Vector3((lon - LONC) * K, y, -(lat - LATC));

function loadTex(url) {
  return new Promise((res, rej) =>
    new THREE.TextureLoader().load(
      url,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        res(t);
      },
      undefined,
      rej
    )
  );
}

function plateFor(box, tex, y, feather) {
  const w = (box.lon1 - box.lon0) * K, h = box.lat1 - box.lat0;
  const geo = new THREE.PlaneGeometry(w, h);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  if (feather) {
    // soft edges so the sharper inset melts into the wide plate
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const img = g.createImageData(256, 256);
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        const e = Math.min(i, 255 - i, j, 255 - j) / 256;
        const a = Math.min(1, Math.max(0, (e - 0.02) / 0.12));
        img.data.set([255, 255, 255, a * 255], (j * 256 + i) * 4);
      }
    g.putImageData(img, 0, 0);
    mat.alphaMap = new THREE.CanvasTexture(c);
    mat.transparent = true;
    mat.depthWrite = false;
  }
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(at((box.lon0 + box.lon1) / 2, (box.lat0 + box.lat1) / 2, y));
  return m;
}

export async function createMap(W, T) {
  const [wideTex, insetTex] = await Promise.all([loadTex('geo/bluemarble_mideast.jpg'), loadTex('geo/bluemarble_judea.jpg')]);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03101e);
  scene.fog = new THREE.Fog(0x03101e, 14, 40);
  scene.add(plateFor(WIDE, wideTex, 0, false));
  const inset = plateFor(INSET, insetTex, 0.002, true);
  scene.add(inset);

  const q = at(QUMRAN.lon, QUMRAN.lat, 0.01);
  const glow = glowSprite(0xffb050, 0.3, 0);
  glow.position.copy(q);
  scene.add(glow);

  const camera = new THREE.PerspectiveCamera(40, 9 / 16, 0.005, 100);
  return {
    scene,
    camera,
    update(t, t0, t1) {
      // wide view of the region (as in the channel's maps), then down to Qumran
      const p = prog(t, t0 + 0.4, t1 - 0.4);
      const wideC = at(35.6, 33.4), target = new THREE.Vector3().lerpVectors(wideC, q, p);
      const h = lerp(16, 0.9, p * p * (3 - 2 * p) * 0.65 + p * 0.35);
      camera.position.set(target.x, h, target.z + h * lerp(0.42, 0.25, p));
      camera.lookAt(target.x, 0, target.z - h * 0.05);
      inset.material.opacity = smooth(0.15, 0.55, p);
      glow.material.opacity = prog(t, t1 - 2.2, t1 - 1.5) * (0.65 + 0.35 * Math.sin(t * 7));
      glow.scale.setScalar(h * 0.12);
    },
    labels(t, t0, t1) {
      const p = prog(t, t0 + 0.4, t1 - 0.4);
      const wide = (d) => prog(t, t0 + d, t0 + d + 0.4) * (1 - smooth(0.35, 0.55, p));
      const near = (d) => prog(t, t1 - d, t1 - d + 0.4);
      return [
        { pos: at(32.6, 33.6), text: 'Mediterranean Sea', alpha: wide(0.1), style: 'sea' },
        { pos: at(29.0, 27.5), text: 'EGYPT', alpha: wide(0.2), style: 'region' },
        { pos: at(35.214, 31.777), text: 'JERUSALEM', alpha: wide(0.3), side: 'left', dot: true, color: '#e8c48a' },
        { pos: at(35.5, 31.48), text: 'Dead Sea', alpha: near(3.0), style: 'sea' },
        { pos: at(35.444, 31.857), text: 'JERICHO', alpha: near(2.6) * 0.9, side: 'left', dot: true },
        { pos: q, text: 'QUMRAN', sub: 'JUDEAN DESERT', alpha: near(2.0), side: 'right', pulse: true, color: '#ffb347', big: true },
      ];
    },
  };
}
