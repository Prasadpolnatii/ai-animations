import { useMemo } from "react";
import { BackSide, ShaderMaterial } from "three";
import { COMMON } from "./glsl";
import { U } from "./uniforms";

const skyVertex = /* glsl */ `
varying vec3 vD;
void main(){
  vD = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
  gl_Position = p.xyww;
}`;
const skyFragment = /* glsl */ `
${COMMON}
varying vec3 vD;
void main(){
  vec3 d = normalize(vD);
  vec3 c = skyColor(d);
  vec2 q = d.xz / (abs(d.y) + .16);
  float n = fbm(q * 1.4 + vec2(uTime * .012, 0.));
  c *= mix(1., .62 + .85 * n, smoothstep(.0, .16, d.y));
  // below the horizon the sky continues as haze
  c = mix(c, HORIZON, smoothstep(.05, .0, d.y));
  gl_FragColor = vec4(c, 1.);
}`;

const cloudVertex = /* glsl */ `
varying vec3 vW; varying float vLayer;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const cloudFragment = /* glsl */ `
${COMMON}
uniform float uSeed;
varying vec3 vW;
void main(){
  float dist = length(vW - cameraPosition);
  vec2 p = vW.xz * .0016 + uSeed * vec2(.21, .13) + vec2(uTime * .006, 0.);
  float n = fbm(p + .5 * fbm(p * 2.1));
  float a = smoothstep(.47, .78, n) * .34;
  // Soft where the camera passes through, gone far away
  a *= smoothstep(10., 160., abs(vW.y - cameraPosition.y)) * smoothstep(3600., 1500., dist);
  vec3 c = mix(vec3(.030, .036, .058), vec3(.150, .092, .064), smoothstep(.45, .8, n));
  gl_FragColor = vec4(c, a);
}`;

export const CLOUD_BASE = 860;

export const Sky: React.FC = () => {
  const sky = useMemo(
    () => new ShaderMaterial({ uniforms: U, vertexShader: skyVertex, fragmentShader: skyFragment, side: BackSide, depthWrite: false, depthTest: false }),
    [],
  );
  const clouds = useMemo(
    () =>
      Array.from(
        { length: 9 },
        (_, i) =>
          new ShaderMaterial({
            uniforms: { ...U, uSeed: { value: i * 1.7 } },
            vertexShader: cloudVertex,
            fragmentShader: cloudFragment,
            transparent: true,
            depthWrite: false,
            side: 2,
          }),
      ),
    [],
  );
  return (
    <>
      <mesh material={sky} frustumCulled={false} renderOrder={-10}>
        <sphereGeometry args={[50, 32, 24]} />
      </mesh>
      {clouds.map((material, i) => (
        <mesh
          key={i}
          material={material}
          position={[0, CLOUD_BASE + i * 42, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={20 + i}
          frustumCulled={false}
          userData={{ skipReflection: true }}
        >
          <planeGeometry args={[9000, 9000]} />
        </mesh>
      ))}
    </>
  );
};
