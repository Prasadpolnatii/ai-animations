import { useMemo } from "react";
import { ShaderMaterial } from "three";
import { COMMON } from "./glsl";
import { U } from "./uniforms";
import type { City } from "./useCity";

const vertex = /* glsl */ `
attribute vec4 aG;
varying vec3 vW; varying vec4 vG;
void main(){ vW = position; vG = aG; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;

const fragment = /* glsl */ `
${COMMON}
uniform sampler2D uReflection; uniform mat4 uReflectionMatrix;
varying vec3 vW; varying vec4 vG;

// Pools of light under the street lamps, spaced exactly like the lamp posts.
float pools(float across, float along, float halfW){
  float s = 0., k0 = floor((along - 12.) / 27. + .5);
  for (float j = -1.; j <= 1.; j++) {
    float i = k0 + j, side = mod(i, 2.) < .5 ? -1. : 1.;
    vec2 d = vec2(along - (12. + 27. * i), across + side * (halfW - .6));
    s += exp(-dot(d, d) / 62.);
  }
  return s;
}

void main(){
  float kind = floor(vG.x + .5);
  vec3 V = normalize(cameraPosition - vW);
  float dist = length(cameraPosition - vW);
  float grain = vnoise(vW.xz * 3.1) * .5 + vnoise(vW.xz * .7) * .5;
  float px = max(length(fwidth(vW.xz)), 1e-3);
  vec3 lamp = vec3(1., .57, .26), alb = vec3(.05), light = vec3(.020, .024, .036);
  float wet = .5, rough = .6;

  if (kind == 0.) { alb = vec3(.115, .115, .125) * (.6 + .6 * grain); light += lamp * .16; wet = .35; }
  else if (kind == 4.) { alb = vec3(.07, .115, .06) * (.35 + 1.1 * fbm(vW.xz * .16)); light += lamp * .10; wet = .05; }
  else if (kind == 1.) {
    vec2 t = abs(fract(vW.xz / 1.5) - .5);
    float joint = smoothstep(.47, .5, max(t.x, t.y)) * clamp(.4 / px, 0., 1.) * step(px, .5);
    alb = vec3(.30, .29, .285) * (.75 + .4 * grain) * (1. - .35 * joint);
    light += lamp * (.16 + .95 * pools(vG.y, vG.z, vG.w)); wet = .55;
  } else if (kind == 2.) {
    float worn = fbm(vec2(vG.y * .8, vG.z * .05));
    alb = vec3(.075, .077, .084) * (.7 + .7 * worn) * (.85 + .3 * grain);
    float curb = smoothstep(.45, .2, vG.w - abs(vG.y)) * clamp(.5 / px, 0., 1.);
    alb = mix(alb, vec3(.34), curb * .7);
    light += lamp * (.55 + 2.1 * pools(vG.y, vG.z, vG.w)); wet = 1.;
  } else {
    alb = mix(vec3(.62, .40, .10), vec3(.62), step(.7, vG.y)) * (.55 + .55 * grain);
    light += lamp * .9; wet = .6;
  }
  // The mapped area ends somewhere: let its street light die out before that edge
  light *= mix(.12, 1., smoothstep(3000., 1700., length(vW.xz)));
  vec3 col = alb * light * 1.5;

  // Wet reflections: sharp in puddles, stretched downwards on rough asphalt
  float puddle = smoothstep(.50, .68, fbm(vW.xz * .11 + 3.7));
  rough = mix(.055, .008, puddle);
  vec4 rp = uReflectionMatrix * vec4(vW, 1.);
  vec2 uv = rp.xy / rp.w;
  vec2 wob = (vec2(vnoise(vW.xz * 1.9), vnoise(vW.zx * 2.3 + 9.)) - .5) * rough * .35 * clamp(60. / dist, .05, 1.);
  vec3 refl = vec3(0.); float wsum = 0.;
  for (int i = 0; i < 7; i++) {
    float o = (float(i) + h21(gl_FragCoord.xy) - 3.5) / 3.5, w = 1. - abs(o) * .7;
    refl += min(texture2D(uReflection, uv + wob + vec2(0., o * rough)).rgb, vec3(3.)) * w; wsum += w;
  }
  refl /= wsum;
  float c = max(V.y, 0.);
  float fr = .035 + .965 * pow(1. - c, 5.);
  col += refl * fr * wet * mix(.62, 1.05, puddle);
  gl_FragColor = vec4(haze(col, vW, cameraPosition), 1.);
}`;

export const Ground: React.FC<{ city: City }> = ({ city }) => {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: U,
        vertexShader: vertex,
        fragmentShader: fragment,
        // Drawn first and in painter's order, so street layers never z-fight.
        depthTest: false,
        depthWrite: false,
        side: 2,
      }),
    [],
  );
  return <mesh geometry={city.ground} material={material} frustumCulled={false} renderOrder={-5} userData={{ skipReflection: true }} />;
};
