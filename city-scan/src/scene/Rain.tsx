import { useMemo } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, ShaderMaterial } from "three";
import { random } from "remotion";
import { COMMON } from "./glsl";
import { U } from "./uniforms";

const COUNT = 2600;
const vertex = /* glsl */ `
${COMMON}
attribute vec4 aR; // cell x, y, z and which end of the streak
varying float vA;
void main(){
  const vec3 box = vec3(46., 34., 46.);
  vec3 fall = vec3(1.6, -21., .8);
  vec3 p = aR.xyz * box + fall * uTime;
  p = mod(p - cameraPosition + box * .5, box) - box * .5 + cameraPosition;
  p += normalize(fall) * aR.w * .62;
  vA = smoothstep(23., 12., length(p - cameraPosition)) * smoothstep(1.5, 5., length(p - cameraPosition)) * smoothstep(1.2, 2.4, uTime);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const fragment = /* glsl */ `
${COMMON}
varying float vA;
void main(){ gl_FragColor = vec4(mix(vec3(.80, .66, .56), vec3(.55, .66, .85), uMoon) * .05 * vA, 1.); }`;

/** Thin streaks in a box that travels with the camera. */
export const Rain: React.FC = () => {
  const geometry = useMemo(() => {
    const a = new Float32Array(COUNT * 8);
    for (let i = 0; i < COUNT; i++) {
      const p = [random(`rx${i}`), random(`ry${i}`), random(`rz${i}`)];
      a.set([...p, 0, ...p, 1], i * 8);
    }
    const g = new BufferGeometry();
    g.setAttribute("aR", new BufferAttribute(a, 4));
    g.setAttribute("position", new BufferAttribute(new Float32Array(COUNT * 6), 3));
    return g;
  }, []);
  const material = useMemo(
    () => new ShaderMaterial({ uniforms: U, vertexShader: vertex, fragmentShader: fragment, blending: AdditiveBlending, transparent: true, depthWrite: false }),
    [],
  );
  return <lineSegments geometry={geometry} material={material} frustumCulled={false} renderOrder={40} userData={{ skipReflection: true }} />;
};
