// Fragment A in the museum, then a CT scan line sweeps down and reveals the
// gear train hidden inside the corrosion. Fragment mesh and gears from C++.
import * as THREE from 'three';
import { lerp, prog, smooth, geometryFrom, glowSprite, gradientTexture } from '../util.js';
import { buildGears, readTrain } from './mechanism.js';

const xrayVS = `varying vec3 vN; varying vec3 vV;
  #include <clipping_planes_pars_vertex>
  void main(){ vec4 mvPosition = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix*mvPosition;
    #include <clipping_planes_vertex>
  }`;
const xrayFS = `uniform vec3 uColor; uniform float uFill; uniform float uOpacity; varying vec3 vN; varying vec3 vV;
  #include <clipping_planes_pars_fragment>
  void main(){
    #include <clipping_planes_fragment>
    float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
    gl_FragColor = vec4(uColor * (rim + uFill) * uOpacity, 1.0); }`;
function xrayMaterial(color, fill, opacity) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uFill: { value: fill }, uOpacity: { value: opacity } },
    vertexShader: xrayVS,
    fragmentShader: xrayFS,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    clipping: true,
  });
}

export function createXray(W, T) {
  const { ex, f32, u32 } = W;
  const scene = new THREE.Scene();
  scene.background = gradientTexture([[0, '#0b1016'], [0.5, '#070a0e'], [1, '#020304']]);

  const FN = 200, FV = 150;
  const fb = W.scratch(() => f32(ex.fragment_mesh(FN, FV, 3), FN * FV * 9));
  const fidx = W.scratch(() => u32(ex.last_indices(), ex.last_count()));
  const nv = FN * FV;
  const geo = geometryFrom({ position: fb.subarray(0, nv * 3), normal: fb.subarray(nv * 3, nv * 6), color: fb.subarray(nv * 6), index: fidx });

  const pivot = new THREE.Group();
  scene.add(pivot);
  const clipBelow = new THREE.Plane(new THREE.Vector3(0, -1, 0), 2); // keeps y < scanY
  const clipAbove = new THREE.Plane(new THREE.Vector3(0, 1, 0), -2); // keeps y > scanY
  const solid = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, clippingPlanes: [clipBelow] }));
  pivot.add(solid);
  const shellMat = xrayMaterial(0x58d8ff, 0.04, 0.8);
  shellMat.clippingPlanes = [clipAbove];
  pivot.add(new THREE.Mesh(geo, shellMat));

  // the gears hidden inside: the part of the train that fits in Fragment A
  const gearMat = xrayMaterial(0xbff2ff, 0.16, 1.0);
  gearMat.clippingPlanes = [clipAbove];
  const keep = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const g0 = readTrain(W)[0];
  const gears = buildGears(W, gearMat, { filter: (g) => keep.has(g.i) });
  gears.group.position.set(0.06 - g0.x, 0.02 - g0.y, 0);
  gears.group.scale.set(1, 1, 0.45);
  pivot.add(gears.group);

  // scan line + scanning fan
  const line = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.012), new THREE.MeshBasicMaterial({ color: 0xc8f6ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  const fan = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vUv; void main(){ float d = abs(vUv.y-0.5)*2.; gl_FragColor = vec4(vec3(0.3,0.8,1.)*pow(1.-d,6.)*0.35*smoothstep(0.,0.2,vUv.x)*smoothstep(1.,0.8,vUv.x), 1.); }`,
    })
  );
  fan.rotation.x = -Math.PI / 2;
  const lineGlow = glowSprite(0x7fe6ff, 0.6, 0.6);
  lineGlow.scale.set(3.4, 0.18, 1);
  scene.add(line, fan, lineGlow);

  const key = new THREE.DirectionalLight(0xfff0dd, 2.4);
  key.position.set(-2, 3, 3);
  const rim = new THREE.DirectionalLight(0x7fb8ff, 1.6);
  rim.position.set(2.5, 1, -2);
  scene.add(key, rim, new THREE.AmbientLight(0x404650, 0.8));
  // museum plinth glow
  const plinth = glowSprite(0x3a6a8a, 4, 0.35);
  plinth.position.set(0, -1.2, -1);
  scene.add(plinth);

  const camera = new THREE.PerspectiveCamera(32, 9 / 16, 0.05, 50);
  camera.position.set(0, 0, 5.4);
  return {
    scene,
    camera,
    update(t, t0, t1) {
      const k = prog(t, t0 - 0.3, t1 + 0.3, (x) => x);
      pivot.rotation.set(lerp(-0.25, -0.1, k), lerp(-0.55, 0.45, k), lerp(0.08, -0.05, k));
      camera.position.set(lerp(0.15, -0.1, k), lerp(0.25, 0.1, k), lerp(5.6, 4.6, k));
      camera.lookAt(0, -0.05, 0);
      const s = prog(t, T.scanStart, T.scanEnd, (x) => x);
      const scanY = lerp(1.05, -1.05, s);
      const scanning = t > T.scanStart - 0.2 && t < T.scanEnd + 0.3;
      clipBelow.constant = t < T.scanStart ? 9 : scanY;
      clipAbove.constant = t < T.scanStart ? -9 : -scanY;
      for (const m of [line, fan, lineGlow]) {
        m.visible = scanning;
        m.position.y = scanY;
      }
      line.position.z = lineGlow.position.z = 0.6;
      // after the scan the gears come alive
      const alive = smooth(T.scanEnd, T.scanEnd + 1.2, t);
      gears.update(T.drive(5) + alive * (t - T.scanEnd) * 0.6);
      gearMat.uniforms.uOpacity.value = 0.75 + 0.5 * alive;
      shellMat.uniforms.uOpacity.value = 0.8 - 0.4 * alive;
    },
    labels(t, t0) {
      const a = prog(t, T.scanStart, T.scanStart + 0.4);
      const n = Math.round(30 * prog(t, T.scanEnd + 0.6, T.scanEnd + 1.8, (x) => x));
      return [
        { hud: true, text: 'CT SCAN · 2005', alpha: a, x: 90, y: 560, align: 'left' },
        { hud: true, text: t > T.scanEnd ? `GEARS DETECTED: ${n}` : `SCANNING… ${Math.round(100 * prog(t, T.scanStart, T.scanEnd, (x) => x))}%`, alpha: a, x: 990, y: 560, align: 'right' },
        { hud: true, frame: true, alpha: a * 0.8, x: 540, y: 900 },
      ];
    },
  };
}
