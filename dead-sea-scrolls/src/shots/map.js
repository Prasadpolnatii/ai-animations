// Regional map: the Judean desert between Jerusalem and the Dead Sea, rasterised in C++ from 1:10m Natural Earth
// coastlines with hillshaded relief (map_raster, mode 1).
import * as THREE from 'three';
import { lerp, prog, dataTexture, glowSprite } from '../util.js';

const LON0 = 34.3, LON1 = 36.1, LAT0 = 31.0, LAT1 = 32.6;
const K = Math.cos((31.7 * Math.PI) / 180);
const ANTI = { lon: 35.459, lat: 31.741 }; // Qumran

export async function createMap(W) {
  const { ex } = W;
  const rings = new Float32Array(await (await fetch('geo/region10.bin')).arrayBuffer());
  const mark = ex.heap_mark();
  const ptr = W.putF32(rings);
  const TW = 2048, TH = Math.round((2048 * (LAT1 - LAT0)) / ((LON1 - LON0) * K));
  const img = W.u8(ex.map_raster(TW, TH, LON0, LAT0, LON1, LAT1, ptr, 1), TW * TH * 4);
  ex.heap_release(mark);
  const tex = dataTexture(img, TW, TH, { flip: true });

  const PW = (LON1 - LON0) * K, PH = LAT1 - LAT0;
  // map coordinates: x east, z south, y up
  const at = (lon, lat, y = 0) => new THREE.Vector3((lon - (LON0 + LON1) / 2) * K, y, -(lat - (LAT0 + LAT1) / 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05101c);
  scene.fog = new THREE.Fog(0x05101c, 3, 7);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: tex }));
  plane.rotation.x = -Math.PI / 2;
  scene.add(plane);

  const samos = at(ANTI.lon, ANTI.lat, 0.01);
  const glow = glowSprite(0xff8a30, 0.12, 0);
  glow.position.copy(samos);
  scene.add(glow);

  const camera = new THREE.PerspectiveCamera(40, 9 / 16, 0.01, 50);
  return {
    scene,
    camera,
    update(t, t0, t1) {
      const p = prog(t, t0 - 0.4, t1 - 0.6);
      const target = new THREE.Vector3().lerpVectors(at(35.15, 31.72), samos, p);
      const h = lerp(3.0, 1.05, p);
      camera.position.set(target.x - lerp(0.0, 0.1, p), h, target.z + h * lerp(0.2, 0.42, p));
      camera.lookAt(target.x, 0, target.z - lerp(0.12, 0.04, p));
      glow.material.opacity = prog(t, t0 + 0.8, t0 + 1.6) * (0.7 + 0.3 * Math.sin(t * 7));
      glow.scale.setScalar(lerp(0.25, 0.1, p));
    },
    labels(t, t0) {
      const a = (d) => prog(t, t0 + d, t0 + d + 0.5);
      return [
        { pos: at(34.62, 31.62), text: 'Mediterranean', alpha: a(0.1), style: 'sea' },
        { pos: at(35.3, 31.45), text: 'JUDEAN DESERT', alpha: a(0.25), style: 'region' },
        { pos: at(35.51, 31.5), text: 'Dead Sea', alpha: a(0.35), style: 'sea' },
        { pos: at(35.214, 31.777), text: 'JERUSALEM', alpha: a(0.45), side: 'left', dot: true },
        { pos: at(35.444, 31.857), text: 'JERICHO', alpha: a(0.6), side: 'right', dot: true },
        { pos: samos, text: 'QUMRAN', alpha: a(0.9), side: 'right', pulse: true, color: '#ffb347', big: true },
      ];
    },
  };
}
