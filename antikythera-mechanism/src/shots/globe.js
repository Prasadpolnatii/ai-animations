// Earth from space, turning towards southern Greece. The day-side texture is
// rasterised in C++ from Natural Earth coastlines (map_raster, mode 0).
import * as THREE from 'three';
import { latLon, lerp, prog, dataTexture, starField, glowSprite } from '../util.js';

export const TARGET = { lat: 35.87, lon: 23.3 }; // Antikythera

export async function createGlobe(W) {
  const { ex } = W;
  const rings = new Float32Array(await (await fetch('geo/world50.bin')).arrayBuffer());
  const mark = ex.heap_mark();
  const ptr = W.putF32(rings);
  const TW = 2048, TH = 1024;
  const img = W.u8(ex.map_raster(TW, TH, -180, -90, 180, 90, ptr, 0), TW * TH * 4);
  ex.heap_release(mark);
  const tex = dataTexture(img, TW, TH, { flip: true });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040a);
  scene.add(starField(2500, 40, 3, 1.3));

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1, 128, 96),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0 })
  );
  scene.add(earth);

  // atmosphere: fresnel rim on a slightly larger back-facing shell
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(1.06, 96, 64),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {},
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV;
        void main(){ float f = pow(clamp(1.0 + dot(vN, vV), 0.0, 1.0), 0.0); float rim = pow(1.0 - abs(dot(vN, vV)), 3.0);
          gl_FragColor = vec4(vec3(0.28,0.55,1.0) * rim * 1.6, rim); }`,
    })
  );
  scene.add(atmo);
  // inner haze on the front side
  const haze = new THREE.Mesh(
    new THREE.SphereGeometry(1.004, 96, 64),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV;
        void main(){ float rim = pow(1.0 - max(dot(vN, vV), 0.0), 2.5);
          gl_FragColor = vec4(vec3(0.35,0.6,1.0) * rim * 0.9, 1.0); }`,
    })
  );
  scene.add(haze);

  const sun = new THREE.DirectionalLight(0xfff4e6, 2.6);
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0x223355, 0.5));

  // Antikythera marker
  const markerPos = latLon(TARGET.lat, TARGET.lon, 1.003);
  const marker = glowSprite(0xff9a3c, 0.06, 0);
  marker.position.copy(markerPos);
  scene.add(marker);

  const camera = new THREE.PerspectiveCamera(36, 9 / 16, 0.01, 100);
  const shot = {
    scene,
    camera,
    update(t, t0, t1) {
      const p = prog(t, t0, t1 + 0.6);
      const lat = lerp(18, TARGET.lat - 2, p), lon = lerp(-10, TARGET.lon, p);
      const dist = lerp(4.1, 2.05, p);
      const eye = latLon(lat, lon, dist);
      camera.position.copy(eye);
      // keep the globe in the lower part of the frame (title sits above)
      const up = new THREE.Vector3(0, 1, 0);
      camera.up.copy(up);
      const target = latLon(lat + lerp(14, 6, p), lon, lerp(0.35, 0.75, p));
      camera.lookAt(target);
      sun.position.copy(latLon(lat + 25, lon - 55, 10));
      earth.rotation.y = 0;
      marker.material.opacity = prog(t, t1 - 2.2, t1 - 1.4) * (0.75 + 0.25 * Math.sin(t * 8));
      marker.scale.setScalar(lerp(0.12, 0.05, p));
    },
    labels(t, t0, t1) {
      const a = prog(t, t1 - 2.0, t1 - 1.4);
      return a > 0 ? [{ pos: markerPos, text: 'GREECE', alpha: a, side: 'right', pulse: true, color: '#ffb347' }] : [];
    },
  };
  return shot;
}
