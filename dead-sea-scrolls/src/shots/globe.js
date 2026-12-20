// Earth from space, turning towards the Dead Sea, textured with NASA's Blue
// Marble Next Generation (topography + bathymetry, July 2004).
import * as THREE from 'three';
import { latLon, lerp, prog, starField, glowSprite } from '../util.js';

export const TARGET = { lat: 31.74, lon: 35.46 }; // Qumran

export async function createGlobe(W) {
  const tex = await new Promise((res, rej) =>
    new THREE.TextureLoader().load('geo/bluemarble_globe.jpg', (t) => res(t), undefined, rej)
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040a);
  scene.add(starField(2500, 40, 3, 1.3));

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1, 128, 96),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 })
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

  // Qumran marker
  const markerPos = latLon(TARGET.lat, TARGET.lon, 1.003);
  const marker = glowSprite(0xff9a3c, 0.06, 0);
  marker.position.copy(markerPos);
  scene.add(marker);

  const camera = new THREE.PerspectiveCamera(36, 9 / 16, 0.01, 100);
  const shot = {
    scene,
    camera,
    update(t, t0, t1) {
      const p = prog(t, t0 - 0.3, t1 - 0.45);
      const lat = lerp(22, TARGET.lat - 2, p), lon = lerp(8, TARGET.lon, p);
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
      marker.material.opacity = prog(t, t1 - 1.6, t1 - 1.0) * (0.75 + 0.25 * Math.sin(t * 8));
      marker.scale.setScalar(lerp(0.12, 0.05, p));
    },
    labels(t, t0, t1) {
      const a = prog(t, t1 - 1.5, t1 - 1.0);
      return a > 0 ? [{ pos: markerPos, text: 'DEAD SEA', alpha: a, side: 'right', pulse: true, color: '#ffb347' }] : [];
    },
  };
  return shot;
}
