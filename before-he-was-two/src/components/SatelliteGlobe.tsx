import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import type { View } from "../data";
import { FLAT, TILT_DISTANCE, type Tilt } from "../tilt";

// NASA Blue Marble Next Generation, July 2004, topography + bathymetry (public domain).
// Global 8192x4096 texture, plus a full-resolution (60 px/degree) crop for the close-up
// beats around the Mediterranean, Europe and the Middle East. Built by scripts in the README.
const GLOBAL_TEX = staticFile("textures/earth-8k.jpg");
// Relief: a hillshade from NASA's elevation data is baked into the two close-up tiers
// (scripts/build-relief.py), so hills and the Jordan rift read as 3D when the map tilts.
const REGION_TEX = staticFile("textures/earth-europe-mena-relief.jpg");
const REGION = { lon0: -30, lon1: 60, lat0: -2, lat1: 72 }; // degrees, must match the crop
// Sharpest tier: NASA's 500 m (240 px/degree) tile, cropped to the Holy Land, Sinai and the Nile
// (scripts/build-levant-texture.py), for close views such as Bethlehem to the Temple (9 km).
const LEVANT_TEX = staticFile("textures/earth-levant-240-relief.jpg");
const LEVANT = { lon0: 28, lon1: 38, lat0: 25, lat1: 35 };

const VS = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

// Inverse orthographic projection (same maths as d3.geoOrthographic().rotate([-lon0, -lat0])),
// after undoing the map's tilt (src/tilt.ts: the same homography, inverted).
const FS = `#version 300 es
precision highp float;
uniform sampler2D globalTex;
uniform sampler2D regionTex;
uniform sampler2D levantTex;
uniform vec4 levant;
uniform vec2 levantSize;
uniform vec2 center;      // globe centre in canvas px, y down
uniform float radius;     // globe radius in px
uniform vec2 rot;         // (lon0, lat0) in radians
uniform vec4 region;      // lon0, lon1, lat0, lat1 in radians
uniform vec2 globalSize;
uniform vec2 regionSize;
uniform float canvasH;
uniform vec4 tilt;        // cos(pitch), sin(pitch), camera distance (canvas px), zoom
uniform vec3 yaw;         // cos(yaw), sin(yaw), how much the tilt is on (0..1)
out vec4 outColor;
const float PI = 3.141592653589793;

void main() {
  vec2 px = vec2(gl_FragCoord.x, canvasH - gl_FragCoord.y);
  // undo the tilt: screen -> flat map
  vec2 rel = px - center;
  float D = tilt.z;
  float denom = D * tilt.x + rel.y * tilt.y;
  if (denom <= 1.0) { outColor = vec4(0.0); return; }
  float v1 = rel.y * D / denom;
  float w = D - v1 * tilt.y;
  float u1 = rel.x * w / D;
  vec2 flatRel = vec2(u1 * yaw.x + v1 * yaw.y, -u1 * yaw.y + v1 * yaw.x) / tilt.w;
  float dist = w / D; // 1 on the pivot row, more for farther ground
  float lod = max(dist, dist * dist / tilt.x) / tilt.w; // flat px per screen px, worst axis
  vec2 q = flatRel / radius;
  q.y = -q.y;
  float rho = length(q);
  float edge = clamp((1.0 - rho) * radius + 0.5, 0.0, 1.0); // anti-aliased rim
  if (edge <= 0.0) { outColor = vec4(0.0); return; }
  float z = sqrt(max(0.0, 1.0 - rho * rho));
  float lat = asin(clamp(z * sin(rot.y) + q.y * cos(rot.y), -1.0, 1.0));
  float lon = rot.x + atan(q.x, z * cos(rot.y) - q.y * sin(rot.y));
  lon = mod(lon + PI, 2.0 * PI) - PI;

  // Explicit level of detail: texels per screen pixel, grown by foreshortening near the rim.
  // (Implicit derivatives would show a seam where longitude wraps.)
  float fore = max(z, 0.08);
  float texPerPx = globalSize.x / (2.0 * PI * radius) / fore * lod;
  vec3 col;
  bool inRegion = lon > region.x && lon < region.y && lat > region.z && lat < region.w;
  bool inLevant = lon > levant.x && lon < levant.y && lat > levant.z && lat < levant.w;
  float tRegion = regionSize.x / ((region.y - region.x) * radius) / fore * lod;
  if (inLevant && tRegion < 1.0) {
    vec2 uv = vec2((lon - levant.x) / (levant.y - levant.x), (levant.w - lat) / (levant.w - levant.z));
    float t = levantSize.x / ((levant.y - levant.x) * radius) / fore * lod;
    col = textureLod(levantTex, uv, max(0.0, log2(t))).rgb;
  } else if (inRegion && texPerPx < 1.5) {
    vec2 uv = vec2((lon - region.x) / (region.y - region.x), (region.w - lat) / (region.w - region.z));
    float t = tRegion;
    col = textureLod(regionTex, uv, max(0.0, log2(t))).rgb;
  } else {
    vec2 uv = vec2((lon + PI) / (2.0 * PI), (0.5 * PI - lat) / PI);
    col = textureLod(globalTex, uv, max(0.0, log2(texPerPx))).rgb;
  }

  // Grade: darker with a touch more contrast and a little less saturation,
  // so flags, gold routes and labels sit on top cleanly.
  col = pow(col, vec3(1.18)) * 0.8;
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, 0.88);
  // Limb darkening for depth.
  col *= mix(0.38, 1.0, pow(z, 0.55));
  // Tilted: distant ground fades into a deep blue haze (depth, and a calm field under the header)
  float hz = smoothstep(1.2, 2.8, dist) * 0.6 * yaw.z;
  col = mix(col, vec3(0.07, 0.1, 0.18), hz);
  outColor = vec4(col * edge, edge);
}`;

type GLState = {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
  sizes: { global: [number, number]; region: [number, number]; levant: [number, number] };
};

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => img.decode().then(() => resolve(img), () => resolve(img));
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });

const compile = (gl: WebGL2RenderingContext, type: number, src: string) => {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader error");
  return s;
};

const upload = (gl: WebGL2RenderingContext, unit: number, img: HTMLImageElement, wrapS: number) => {
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
};

const rad = (d: number) => (d * Math.PI) / 180;

export const SatelliteGlobe: React.FC<{ view: View; cx: number; cy: number; width: number; height: number; tilt?: Tilt }> = ({
  view,
  cx,
  cy,
  width,
  height,
  tilt = FLAT,
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  // Render at the device pixel ratio (2 for a 4K still rendered with --scale=2) so the
  // satellite layer is as sharp as the vector layers on top. 1 for the video.
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const state = useRef<GLState | null>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("Loading satellite textures"));
  const released = useRef(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadImage(GLOBAL_TEX), loadImage(REGION_TEX), loadImage(LEVANT_TEX)])
      .then(([g, r, lv]) => {
        if (cancelled || !canvas.current) return;
        const gl = canvas.current.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: true });
        if (!gl) throw new Error("WebGL2 is not available");
        const prog = gl.createProgram()!;
        gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
        gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(prog);
        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "p");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        upload(gl, 0, g, gl.REPEAT);
        upload(gl, 1, r, gl.CLAMP_TO_EDGE);
        upload(gl, 2, lv, gl.CLAMP_TO_EDGE);
        const names = ["globalTex", "regionTex", "levantTex", "center", "radius", "rot", "region", "levant", "globalSize", "regionSize", "levantSize", "canvasH", "tilt", "yaw"];
        const u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)]));
        gl.uniform1i(u.globalTex, 0);
        gl.uniform1i(u.regionTex, 1);
        gl.uniform1i(u.levantTex, 2);
        state.current = { gl, prog, u, sizes: { global: [g.width, g.height], region: [r.width, r.height], levant: [lv.width, lv.height] } };
        setReady(true);
      })
      .catch((err) => {
        console.error(err);
        throw err;
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useLayoutEffect(() => {
    const s = state.current;
    if (!ready || !s) return;
    const { gl, u, sizes } = s;
    gl.viewport(0, 0, width * dpr, height * dpr);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.center, cx * dpr, cy * dpr);
    gl.uniform1f(u.radius, view.radius * dpr);
    gl.uniform2f(u.rot, rad(view.lon), rad(view.lat));
    gl.uniform4f(u.region, rad(REGION.lon0), rad(REGION.lon1), rad(REGION.lat0), rad(REGION.lat1));
    gl.uniform2f(u.globalSize, ...sizes.global);
    gl.uniform2f(u.regionSize, ...sizes.region);
    gl.uniform4f(u.levant, rad(LEVANT.lon0), rad(LEVANT.lon1), rad(LEVANT.lat0), rad(LEVANT.lat1));
    gl.uniform2f(u.levantSize, ...sizes.levant);
    gl.uniform1f(u.canvasH, height * dpr);
    gl.uniform4f(u.tilt, Math.cos(tilt.pitch), Math.sin(tilt.pitch), TILT_DISTANCE * dpr, tilt.zoom);
    gl.uniform3f(u.yaw, Math.cos(tilt.yaw), Math.sin(tilt.yaw), tilt.amount);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.finish();
    if (!released.current) {
      released.current = true;
      continueRender(handle);
    }
  }, [ready, view.lon, view.lat, view.radius, cx, cy, width, height, handle, dpr, tilt.pitch, tilt.yaw, tilt.zoom, tilt.amount]);

  return (
    <canvas
      ref={canvas}
      width={width * dpr}
      height={height * dpr}
      style={{ position: "absolute", inset: 0, width, height }}
    />
  );
};
