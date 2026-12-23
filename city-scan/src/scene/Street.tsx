import { useMemo } from "react";
import { AdditiveBlending, CanvasTexture, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, PlaneGeometry, ShaderMaterial } from "three";
import { random } from "remotion";
import { COMMON } from "./glsl";
import { U } from "./uniforms";
import type { City } from "./useCity";

// Invented or generic names only
const WORDS = ["DELI", "PIZZA", "DINER", "COFFEE", "24 HOURS", "BAGELS", "HOTEL", "BOOKS", "PHARMACY", "TAILOR", "NOODLES", "FLOWERS", "PARKING", "RECORDS", "BAKERY", "OPEN LATE"];
const FACES = ["700 92px Georgia, serif", "800 88px Arial, sans-serif", "italic 700 92px Georgia, serif", "600 84px 'IBM Plex Mono', monospace"];

/** Rows of sign lettering. The upper half is horizontal, the lower half is for tall blade signs. */
const makeSigns = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 4096;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, 1024, 4096);
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.textBaseline = "middle";
  WORDS.forEach((word, i) => {
    c.font = FACES[i % FACES.length];
    c.fillText(word, 512, i * 128 + 68, 960);
    c.font = "800 100px Arial, sans-serif";
    const letters = word.replace(" ", "");
    [...letters].forEach((l, k) => {
      // Drawn sideways, because the blade sign turns the row upright
      c.save();
      c.translate(((k + 0.5) / letters.length) * 960 + 32, 2048 + i * 128 + 64);
      c.rotate(-Math.PI / 2);
      c.fillText(l, 0, 0);
      c.restore();
    });
  });
  const t = new CanvasTexture(canvas);
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 8;
  return t;
};

const vertex = /* glsl */ `
attribute vec4 aT; attribute vec3 aCol;
varying vec3 vW; varying vec3 vN; varying vec4 vT; varying vec3 vC;
void main(){ vW = position; vN = normal; vT = aT; vC = aCol; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const fragment = /* glsl */ `
${COMMON}
uniform sampler2D uSigns;
varying vec3 vW; varying vec3 vN; varying vec4 vT; varying vec3 vC;
void main(){
  if (uReveal - length(vW.xz) < 520.) discard;
  float mode = floor(vT.z + .5), on = grid(vW.xz, 0.);
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  vec3 street = on * vec3(1., .52, .24) * (.42 * exp(-vW.y / 7.) + .05);
  vec3 light = street * (.55 + .45 * abs(N.x)) + vec3(.022, .026, .040) * (.6 + .6 * N.y);
  vec3 col = vC * light;
  if (mode == 0.) {
    float rim = pow(1. - abs(dot(N, V)), 3.);
    col += vec3(1., .55, .26) * rim * .10 * on;
  } else if (mode == 1.) {
    bool blade = vT.w > 31.5;
    float row = blade ? vT.w - 32. + 16. : vT.w;
    vec2 uv = blade ? vec2(1. - vT.y, vT.x) : vT.xy;
    float text = texture2D(uSigns, vec2(uv.x, 1. - (row + 1. - uv.y) / 32.)).r;
    vec2 e = min(vT.xy, 1. - vT.xy);
    float frame = smoothstep(.05, .03, min(e.x * (blade ? .4 : 4.), e.y));
    bool inverse = h11(vT.w * 7.7 + vC.g * 31.) > .62;
    vec3 face = inverse ? vC * mix(1.5, .05, text) : vC * (.05 + 2.8 * text + .9 * frame);
    col = mix(vC * light * .4, face, on);
  } else if (mode == 2.) {
    float stripe = step(.5, fract(vT.x * vT.w * 1.1));
    col = mix(vC, vec3(.62, .58, .50), stripe) * light * 2.1;
  } else {
    col = vC * on;
  }
  gl_FragColor = vec4(haze(col, vW, cameraPosition), 1.);
}`;

/** Steam from the street, lit by the lamps. Each plume is a stack of soft cards. */
const steamVertex = /* glsl */ `
${COMMON}
attribute vec4 aS; // x, z, age offset, size
varying vec2 vUv; varying float vA; varying vec3 vW; varying float vSeed;
void main(){
  float age = fract(aS.z + uTime * .16);
  vec3 c = vec3(aS.x + age * age * 3.2, .3 + age * 9.5 * aS.w, aS.y + age * 1.4);
  float size = (.7 + 3.6 * age) * aS.w;
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vW = c + right * position.x * size + up * position.y * size;
  vUv = position.xy; vSeed = aS.z * 77.;
  vA = smoothstep(0., .12, age) * pow(1. - age, 1.6) * smoothstep(1.5, 9., length(c - cameraPosition));
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
}`;
const steamFragment = /* glsl */ `
${COMMON}
varying vec2 vUv; varying float vA; varying vec3 vW; varying float vSeed;
void main(){
  float r = length(vUv);
  float n = fbm(vUv * 1.6 + vSeed + vec2(0., -uTime * .5));
  float a = smoothstep(1., .1, r) * smoothstep(.22, .75, n) * vA * .42;
  vec3 c = mix(vec3(.05, .07, .11) * uMoon, vec3(1., .60, .33) * (.34 * exp(-vW.y / 6.) + .07), grid(vW.xz, 0.));
  gl_FragColor = vec4(c * a, 1.);
}`;

/** Meters south of 34th Street and offset from the middle of Fifth Avenue. */
const VENTS: [number, number][] = [[452, 4.6], [378, -5.2], [296, 5.4], [214, -4.4], [158, 5.6], [40, -4]];

export const Street: React.FC<{ city: City }> = ({ city }) => {
  const props = useMemo(
    () => new ShaderMaterial({ uniforms: { ...U, uSigns: { value: makeSigns() } }, vertexShader: vertex, fragmentShader: fragment, side: 2 }),
    [],
  );
  const steam = useMemo(() => {
    const plane = new PlaneGeometry(2, 2);
    const g = new InstancedBufferGeometry();
    g.setIndex(plane.getIndex());
    g.setAttribute("position", plane.getAttribute("position"));
    const data: number[] = [];
    VENTS.forEach(([s, off], v) => {
      for (let i = 0; i < 12; i++) data.push(94 - 0.485 * s + 0.875 * off, -2 + 0.875 * s + 0.485 * off, i / 12 + 0.02 * random(`steam${v}-${i}`), 0.75 + 0.4 * random(`plume${v}`));
    });
    g.setAttribute("aS", new InstancedBufferAttribute(new Float32Array(data), 4));
    g.instanceCount = data.length / 4;
    const m = new ShaderMaterial({ uniforms: U, vertexShader: steamVertex, fragmentShader: steamFragment, blending: AdditiveBlending, transparent: true, depthWrite: false });
    return { g, m };
  }, []);
  return (
    <>
      {city.props.map((g, i) => (
        <mesh key={i} geometry={g} material={props} renderOrder={1} />
      ))}
      <mesh geometry={steam.g} material={steam.m} frustumCulled={false} renderOrder={12} userData={{ skipReflection: true }} />
    </>
  );
};
