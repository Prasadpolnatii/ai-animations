import * as THREE from "three";

// Underwater light on any standard material: the rippling web of sunlight focused by the waves
// above (caustics) on the upward-facing parts, the soft blue-green light the water scatters from
// every direction (so nothing goes flat black), both fading with depth. Time-driven only.

export const UW = { uTime: { value: 0 } };

const GLSL = /* glsl */ `
varying vec3 vWorldUW;
uniform float uTime;
vec2 uwHash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
// distance to the nearest cell edge of a moving Voronoi pattern
float uwEdge(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = 0.5 + 0.45 * sin(t + 6.2831 * uwHash(n + g));
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
    }
  }
  return sqrt(d2) - sqrt(d1);
}
float uwCaustic(vec2 p, float t) {
  float a = 1.0 - smoothstep(0.0, 0.32, uwEdge(p * 1.5, t * 1.3));
  float b = 1.0 - smoothstep(0.0, 0.26, uwEdge(p * 2.6 + 3.7, t * 1.8));
  return a * a * a * 0.75 + b * b * b * 0.45;
}
`;

type Shader = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string };

export const injectUnderwater = (shader: Shader, caustic = 1, scatter = 1) => {
    shader.uniforms.uTime = UW.uTime;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorldUW;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWorldUW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${GLSL}`)
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
{
  vec3 wN = inverseTransformDirection(normal, viewMatrix);
  float up = clamp(wN.y * 0.75 + 0.25, 0.0, 1.0);
  float depth = exp(min(vWorldUW.y, 0.0) * 0.05);
  float c = uwCaustic(vWorldUW.xz * 0.85 + vWorldUW.y * 0.12, uTime);
  totalEmissiveRadiance += vec3(0.6, 0.9, 0.95) * c * up * depth * ${caustic.toFixed(2)} * diffuseColor.rgb * 1.8;
  totalEmissiveRadiance += vec3(0.05, 0.16, 0.18) * (0.35 + 0.65 * up) * diffuseColor.rgb * ${scatter.toFixed(2)};
}`,
      );
};

export const underwater = <T extends THREE.MeshStandardMaterial>(mat: T, caustic = 1, scatter = 1): T => {
  mat.onBeforeCompile = (shader) => injectUnderwater(shader, caustic, scatter);
  mat.customProgramCacheKey = () => `uw-${caustic}-${scatter}`;
  return mat;
};
