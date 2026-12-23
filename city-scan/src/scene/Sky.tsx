import { useMemo } from "react";
import { BackSide, ShaderMaterial } from "three";
import { COMMON } from "./glsl";
import { U } from "./uniforms";

const vertex = /* glsl */ `
varying vec3 vD;
void main(){
  vD = position;
  gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww;
}`;
const fragment = /* glsl */ `
${COMMON}
varying vec3 vD;
void main(){
  vec3 d = normalize(vD);
  vec3 c = skyColor(d);
  // Long rain clouds, lit from below by the city
  vec2 q = d.xz / (abs(d.y) + .10);
  float n = fbm(q * vec2(.9, 1.5) + vec2(uTime * .02, 0.) + .8 * fbm(q * .7));
  float band = smoothstep(.0, .05, d.y) * smoothstep(.75, .12, d.y);
  vec3 lit = mix(vec3(.120, .050, .028), vec3(.030, .044, .076), uMoon);
  c = mix(c * (.55 + .6 * n), lit, smoothstep(.48, .82, n) * band * .85);
  c = mix(c, horizonColor(), smoothstep(.055, .0, d.y));
  gl_FragColor = vec4(c, 1.);
}`;

export const Sky: React.FC = () => {
  const material = useMemo(
    () => new ShaderMaterial({ uniforms: U, vertexShader: vertex, fragmentShader: fragment, side: BackSide, depthWrite: false, depthTest: false }),
    [],
  );
  return (
    <mesh material={material} frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[50, 32, 24]} />
    </mesh>
  );
};
