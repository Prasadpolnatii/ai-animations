import { staticFile } from "remotion";
import grid from "./grid.json";
import { add, along, basisAt, cross, dirOf, dot, latLonOf, mul, norm, PLACES, R, rad, SITES, Site, viewOf, type Cam, type LatLon, type V3, type View } from "./geo";
import { draw, loadBitmap, mesh, Program, sampledBuffer, target, texture, textureArray, type GL, type Mesh, type Target, type Uniform } from "./gl";
import * as S from "./shaders";
import { buildShip } from "./ship";
import { heightReader, plant } from "./trees";

const SPANS = [16, 48, 144, 432, 1296, 3888];
const REGION_SPAN = 260;

/** The palette: stone (four steps, for buildings and coasts), the sea from shore to abyss, and the two colours of the air. Land keeps the satellite's own colour. */
export type Ink = { stone: V3[]; sea: V3[]; cool: V3; warm: V3 };
const hex = (h: string): V3 => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2) as V3;
export const DAYLIGHT: Ink = {
  stone: ["#2b2722", "#a29174", "#d2c09c", "#f6ead2"].map(hex),
  sea: ["#4fb0b8", "#1d6f95", "#0c3c68", "#061f40"].map(hex),
  cool: hex("#5a9bdc"),
  warm: hex("#ffc182"),
};

export type Ring = { km: number; width: number; power: number; trail: number; col: V3 };
export type Route = { id: RouteId; head: number; tail: number; power: number; col: V3; width?: number; minKm?: number; floor?: number; dash?: number; flow?: number };
export type Glow = { at: LatLon | V3; alt?: number; size: number; power: number; col: V3; star?: number };
export type GroundText = { text: string; at: LatLon; heading: number; wide: number; col: V3; power: number; reveal: number; lift?: number; font?: string; spacing?: number };
export type Scene = {
  site: "j" | "r";
  cam: Cam;
  time: number;
  sun: V3; // earth-fixed direction to the sun
  sunPower?: number;
  ambient?: number;
  exag?: number;
  relief?: number;
  clouds?: number;
  cloudTurn?: number;
  air?: number; // multiplies the haze
  exposure?: number;
  bloom?: number;
  rings?: Ring[];
  regions?: V3;
  focus?: V3;
  lamps?: number;
  routes?: Route[];
  glows?: Glow[];
  texts?: GroundText[];
  ship?: { at: number; km: number; lift: number };
  glass?: number; // the see-through planet
  hole?: { from: number; to: number; head: number; power: number };
  tunnel?: { travel: number; depth: number; spin: number; speed: number; blue: number; power: number };
  deep?: { rise: number; foam: number };
  flash?: [number, number, number, number];
  zoomBlur?: number;
  black?: number;
  walls?: number; // light on the Old City walls
  wisp?: number; // cloud overhead in shots near the ground
  vignette?: number;
};

const ROUTES = {
  roads: [PLACES.jerusalem, [34.2, 35.95], PLACES.antioch, [37.9, 32.5], [37.95, 27.35], [40.7, 23.4], [41.2, 19.6], PLACES.rome],
  north: [PLACES.rome, [43.9, 10.8], [45.76, 4.84], [48.85, 2.35], PLACES.london],
  // the Duff, 1796-97: Rio first, then beaten back from Cape Horn, east under Africa and Australia
  duff: [PLACES.london, [49.6, -5.8], [38, -14.5], [28.5, -17.5], [14.9, -25], [0, -29], [-14, -35], PLACES.rio, [-33, -38], [-39, -18], [-40.5, 12], [-41, 45], [-41, 85], [-42.5, 120], [-46.5, 148], [-49, 170], [-46, -172], [-36, -155], [-25, -149.8], PLACES.tahiti],
  last: [PLACES.tahiti, [-22, -147.6], [-25.6, -145.2], [-27.57, -144.18], PLACES.ahurei],
} satisfies Record<string, LatLon[]>;
export type RouteId = keyof typeof ROUTES;

/** A smooth path through the stops, evenly spaced, as lat/lon points. */
const pathCache = new Map<RouteId, LatLon[]>();
export const routePath = (id: RouteId): LatLon[] => {
  const hit = pathCache.get(id);
  if (hit) return hit;
  const stops = ROUTES[id].map((p) => dirOf(p as LatLon));
  const dense: V3[] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, b, c, d] = [stops[Math.max(0, i - 1)], stops[i], stops[i + 1], stops[Math.min(stops.length - 1, i + 2)]];
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      const f = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      dense.push(norm([f(0), f(1), f(2)]));
    }
  }
  dense.push(stops[stops.length - 1]);
  const cum = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.acos(Math.min(1, dot(dense[i - 1], dense[i]))));
  const n = 360;
  const out: LatLon[] = [];
  let j = 0;
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * cum[cum.length - 1];
    while (j < cum.length - 2 && cum[j + 1] < s) j++;
    const t = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    out.push(latLonOf(norm(add(mul(dense[j], 1 - t), dense[j + 1], t))));
  }
  pathCache.set(id, out);
  return out;
};
export const onRoute = (id: RouteId, s: number): LatLon => {
  const p = routePath(id);
  const x = Math.max(0, Math.min(1, s)) * (p.length - 1);
  const i = Math.min(p.length - 2, Math.floor(x));
  return along(p[i], p[i + 1], x - i);
};
export const headingOnRoute = (id: RouteId, s: number) => {
  const [a, b] = [onRoute(id, Math.max(0, s - 0.04)), onRoute(id, Math.min(1, s + 0.04))];
  const k = basisAt(onRoute(id, s));
  const d = add(dirOf(b), dirOf(a), -1);
  return (Math.atan2(dot(d, k.e), dot(d, k.n)) * 180) / Math.PI;
};

/** Direction to the sun, `el` degrees above the horizon at a place, toward compass bearing `az`. */
export const sunAt = (at: LatLon, az: number, el: number): V3 => {
  const b = basisAt(at);
  return norm(add(add(mul(b.e, Math.sin(rad(az)) * Math.cos(rad(el))), b.n, Math.cos(rad(az)) * Math.cos(rad(el))), b.u, Math.sin(rad(el))));
};

const buildEarth = async (gl: GL, site: Site): Promise<Mesh> => {
  const rings: number[] = [0];
  for (const [upto, step] of grid.rings) while (rings[rings.length - 1] < upto) rings.push(rings[rings.length - 1] + Math.max(grid.inner, rings[rings.length - 1] * step));
  rings[rings.length - 1] = Math.PI * R;
  const seg = grid.segments;
  const heights = new Int16Array(await (await fetch(staticFile(`map/${site.key}-mesh.bin`))).arrayBuffer());
  if (heights.length !== rings.length * seg) throw new Error(`Height grid does not match: ${heights.length} for ${rings.length} x ${seg}`);
  const n = rings.length * (seg + 1);
  const [pos, merc, hd] = [new Float32Array(n * 3), new Float32Array(n * 2), new Float32Array(n * 2)];
  const la0 = rad(site.at[0]);
  const my = (la: number) => {
    const s = Math.sin(Math.max(-1.4844, Math.min(1.4844, la)));
    return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
  };
  const m0 = my(la0);
  let k = 0;
  rings.forEach((r, i) => {
    const a = r / R;
    const [sa, ca, half] = [Math.sin(a), Math.cos(a), Math.sin(a / 2)];
    for (let j = 0; j <= seg; j++, k++) {
      const th = ((j % seg) / seg) * 2 * Math.PI;
      const [st, ct] = [Math.sin(th), Math.cos(th)];
      pos[k * 3] = R * sa * st;
      pos[k * 3 + 1] = -2 * R * half * half;
      pos[k * 3 + 2] = -R * sa * ct;
      const la = Math.asin(Math.max(-1, Math.min(1, Math.sin(la0) * ca + Math.cos(la0) * sa * ct)));
      const dlo = Math.atan2(st * sa * Math.cos(la0), ca - Math.sin(la0) * Math.sin(la));
      merc[k * 2] = dlo / (2 * Math.PI);
      merc[k * 2 + 1] = my(la) - m0;
      hd[k * 2] = heights[i * seg + (j % seg)] / 1000;
      hd[k * 2 + 1] = r;
    }
  });
  const idx = new Uint32Array((rings.length - 1) * seg * 6);
  let q = 0;
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < seg; j++) {
      const [a, b] = [i * (seg + 1) + j, (i + 1) * (seg + 1) + j];
      idx.set([a, a + 1, b, a + 1, b + 1, b], q);
      q += 6;
    }
  return mesh(gl, [{ size: 3, data: pos }, { size: 2, data: merc }, { size: 2, data: hd }], idx);
};

/** Two triangles per step, widened on screen by the line shader. */
const ribbon = (gl: GL, pts: V3[]): Mesh => {
  const n = pts.length;
  const [p, q, s] = [new Float32Array(n * 6), new Float32Array(n * 6), new Float32Array(n * 4)];
  for (let i = 0; i < n; i++) {
    const next = i < n - 1 ? pts[i + 1] : add(pts[i], add(pts[i], pts[i - 1], -1));
    for (const side of [0, 1]) {
      p.set(pts[i], (i * 2 + side) * 3);
      q.set(next, (i * 2 + side) * 3);
      s.set([side * 2 - 1, i / (n - 1)], (i * 2 + side) * 2);
    }
  }
  return mesh(gl, [{ size: 3, data: p }, { size: 3, data: q }, { size: 2, data: s }], undefined, WebGL2RenderingContext.TRIANGLE_STRIP);
};

type SiteKit = { earth: Mesh; col: WebGLTexture; rel: WebGLTexture; wat: WebGLTexture; routes: Record<RouteId, Mesh>; hole: Mesh };

export type Quality = { width: number; height: number; samples: number; siteSize: number; globeSize: number };

export class World {
  private p: Record<string, Program>;
  private kit!: Record<"j" | "r", SiteKit>;
  private tex!: { col: WebGLTexture; rel: WebGLTexture; wat: WebGLTexture; med: WebGLTexture; cloud: WebGLTexture; region: WebGLTexture };
  private ship: Mesh;
  private screen: Mesh;
  private patch: Mesh;
  private city!: Mesh;
  private ms: WebGLFramebuffer;
  private hdr: Target;
  private down: Target[];
  private up: Target[];
  private texts = new Map<string, { tex: WebGLTexture; ratio: number }>();

  constructor(private gl: GL, private q: Quality) {
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("Half-float rendering is not available");
    gl.getExtension("OES_texture_float_linear");
    this.p = {
      earth: new Program(gl, "earth", S.EARTH_VS, S.EARTH_FS),
      cloud: new Program(gl, "cloud", S.EARTH_VS, S.CLOUD_FS),
      glass: new Program(gl, "glass", S.EARTH_VS, S.GLASS_FS),
      sky: new Program(gl, "sky", S.SCREEN_VS, S.SKY_FS),
      line: new Program(gl, "line", S.LINE_VS, S.LINE_FS),
      glow: new Program(gl, "glow", S.GLOW_VS, S.GLOW_FS),
      decal: new Program(gl, "decal", S.DECAL_VS, S.DECAL_FS),
      ship: new Program(gl, "ship", S.SHIP_VS, S.SHIP_FS),
      city: new Program(gl, "city", S.CITY_VS, S.CITY_FS),
      tunnel: new Program(gl, "tunnel", S.SCREEN_VS, S.TUNNEL_FS),
      deep: new Program(gl, "deep", S.SCREEN_VS, S.DEEP_FS),
      down: new Program(gl, "down", S.SCREEN_VS, S.DOWN_FS),
      up: new Program(gl, "up", S.SCREEN_VS, S.UP_FS),
      finish: new Program(gl, "finish", S.SCREEN_VS, S.FINISH_FS),
    };
    this.screen = mesh(gl, [{ size: 2, data: new Float32Array([-1, -1, 3, -1, -1, 3]) }]);
    const n = 48;
    const patch: number[] = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 12; j++) {
        const c = (a: number, b: number) => [(a / n) * 2 - 1, (b / 12) * 2 - 1];
        patch.push(...c(i, j), ...c(i + 1, j), ...c(i, j + 1), ...c(i + 1, j), ...c(i + 1, j + 1), ...c(i, j + 1));
      }
    this.patch = mesh(gl, [{ size: 2, data: new Float32Array(patch) }]);
    this.ship = buildShip(gl);
    const { width: w, height: h } = q;
    this.ms = sampledBuffer(gl, w, h, Math.min(q.samples, Number(gl.getParameter(gl.MAX_SAMPLES))));
    this.hdr = target(gl, w, h);
    const sizes = [2, 4, 8, 16, 32].map((k) => [Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))]);
    this.down = sizes.map(([a, b]) => target(gl, a, b));
    this.up = sizes.slice(0, 4).map(([a, b]) => target(gl, a, b));
  }

  async load() {
    const { gl, q } = this;
    const map = (f: string) => staticFile(`map/${f}`);
    const G = q.globeSize;
    const col = texture(gl, await loadBitmap(map("earth-8k.jpg"), G, G / 2), "rgb", gl.REPEAT);
    const rel = texture(gl, await loadBitmap(map("globe-rel.jpg"), G / 2, G / 4), "rgb", gl.REPEAT);
    const wat = texture(gl, await loadBitmap(map("globe-wat.png"), G, G / 2), "r", gl.REPEAT);
    const med = texture(gl, await loadBitmap(map("earth-europe-mena.jpg"), G === 8192 ? 5400 : 2700, G === 8192 ? 4440 : 2220), "rgb");
    const cloud = texture(gl, await loadBitmap(map("clouds.jpg"), 4096, 2048), "r", gl.REPEAT);
    const region = texture(gl, await loadBitmap(map("j-regions.png"), 1024), "rgb");
    this.tex = { col, rel, wat, med, cloud, region };
    const kit = {} as Record<"j" | "r", SiteKit>;
    for (const key of ["j", "r"] as const) {
      const site = SITES[key];
      const layer = (k: string, ext: string) => SPANS.map((_, i) => map(`${key}${i}-${k}.${ext}`));
      const routes = {} as Record<RouteId, Mesh>;
      for (const id of Object.keys(ROUTES) as RouteId[]) {
        const lift = id === "last" ? 1.5 : id === "roads" || id === "north" ? 12 : 9;
        routes[id] = ribbon(gl, routePath(id).map((p, i, all) => site.point(p, lift * Math.min(1, 0.15 + Math.min(i, all.length - 1 - i) / 24))));
      }
      kit[key] = {
        earth: await buildEarth(gl, site),
        col: await textureArray(gl, layer("col", "jpg"), q.siteSize, "rgb"),
        rel: await textureArray(gl, layer("rel", "jpg"), q.siteSize, "rgb"),
        wat: await textureArray(gl, layer("wat", "png"), q.siteSize, "r"),
        routes,
        hole: ribbon(gl, Array.from({ length: 240 }, (_, i) => {
          const a = site.point(PLACES.jerusalem as LatLon);
          const b: V3 = [-a[0], -2 * R - a[1], -a[2]];
          return add(mul(a, 1 - i / 239), b, i / 239);
        })),
      };
    }
    this.kit = kit;
    const raw = await (await fetch(staticFile("map/j-city.bin"))).arrayBuffer();
    const [n, m] = new Uint32Array(raw, 0, 2);
    const ints = new Int16Array(raw, 8, n * 6);
    const [pos, look] = [new Float32Array(n * 4), new Float32Array(n * 2)];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 4; j++) pos[i * 4 + j] = ints[i * 6 + j] / 10000;
      look[i * 2] = ints[i * 6 + 4] / 255;
      look[i * 2 + 1] = ints[i * 6 + 5];
    }
    const ground = heightReader(new Int16Array(await (await fetch(map("j-mesh.bin"))).arrayBuffer()));
    const all = plant({ pos, look, idx: new Uint32Array(raw.slice(8 + n * 12, 8 + n * 12 + m * 4)) }, ground, 15000);
    this.city = mesh(gl, [{ size: 4, data: all.pos }, { size: 2, data: all.look }], all.idx);
  }

  private text(t: GroundText) {
    const key = `${t.text}|${t.font}|${t.spacing}`;
    const hit = this.texts.get(key);
    if (hit) return hit;
    const c = document.createElement("canvas");
    const g = c.getContext("2d", { willReadFrequently: true })!;
    const size = 220;
    const font = t.font ?? "800 220px Montserrat";
    g.font = font;
    (g as unknown as { letterSpacing: string }).letterSpacing = `${t.spacing ?? 18}px`;
    c.width = Math.ceil(g.measureText(t.text).width + 120);
    c.height = Math.round(size * 1.5);
    const paint = (style: string, blur: number, dy: number) => {
      const o = document.createElement("canvas");
      [o.width, o.height] = [c.width, c.height];
      const x = o.getContext("2d", { willReadFrequently: true })!;
      x.font = font;
      (x as unknown as { letterSpacing: string }).letterSpacing = `${t.spacing ?? 18}px`;
      x.textBaseline = "middle";
      x.fillStyle = style;
      if (blur) x.filter = `blur(${blur}px)`;
      x.fillText(t.text, 60, c.height / 2 + dy);
      return x.getImageData(0, 0, c.width, c.height).data;
    };
    const [solid, soft] = [paint("#fff", 0, 0), paint("#fff", 12, 10)];
    const img = g.createImageData(c.width, c.height);
    for (let i = 0; i < solid.length; i += 4) {
      img.data[i] = solid[i + 3];
      img.data[i + 1] = soft[i + 3];
      img.data[i + 2] = 255 * (1 - Math.floor(i / 4 / c.width) / c.height);
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const made = { tex: texture(this.gl, c, "rgba"), ratio: c.width / c.height };
    this.texts.set(key, made);
    return made;
  }

  render(s: Scene, ink: Ink = DAYLIGHT): View {
    const { gl, p, q } = this;
    const site = SITES[s.site];
    const kit = this.kit[s.site];
    const v = viewOf(site, s.cam);
    const aspect = q.width / q.height;
    const t = Math.tan(rad(v.fov) / 2);
    const near = Math.max(0.004, v.altitude * 0.06);
    const far = v.altitude * 3 + 2 * R + 4000;
    const [a, b] = [(far + near) / (near - far), (2 * far * near) / (near - far)];
    const m = (x: V3, y: V3, z: V3) => [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0];
    // projection times rotation; the camera position is subtracted in the shaders to keep precision
    const row = m(v.r, v.u, v.f);
    const vp = new Float32Array(16);
    for (let c = 0; c < 3; c++) {
      const [rx, uy, fz] = [row[c * 4], row[c * 4 + 1], row[c * 4 + 2]];
      vp[c * 4] = rx / (t * aspect) + v.panX * fz;
      vp[c * 4 + 1] = uy / t + v.panY * fz;
      vp[c * 4 + 2] = -a * fz;
      vp[c * 4 + 3] = fz;
    }
    vp[14] = b;
    const sun = site.turn(s.sun);
    const k = Math.min(1, Math.max(0, (Math.log(Math.max(v.altitude, 0.01)) - Math.log(25)) / (Math.log(2200) - Math.log(25))));
    const ke = k * k * (3 - 2 * k);
    const airH = 7 * (52 / 7) ** ke;
    const airD = 0.0085 * (0.00115 / 0.0085) ** ke * (s.air ?? 1);
    const axis = site.turn([0, 0, 1]);
    const night = Math.min(1, Math.max(0, (0.02 - sun[1]) / 0.09)); // stars come out as the sun goes under
    const base: Record<string, Uniform | undefined> = {
      uVP: vp, uEye: v.eye, uSun: sun, uAirH: airH, uAirD: airD, uAirCool: ink.cool, uAirWarm: ink.warm, uTime: s.time, uExag: s.exag ?? 1.6, uLift: 0,
      uToEarth: site.toEarth, uAxis: axis, uSunPower: s.sunPower ?? 3.1, uPx: [q.width, q.height],
      uGlobeCol: { tex: this.tex.col }, uGlobeRel: { tex: this.tex.rel }, uGlobeWat: { tex: this.tex.wat }, uMed: { tex: this.tex.med }, uCloud: { tex: this.tex.cloud },
      uSiteCol: { tex: kit.col, array: true }, uSiteRel: { tex: kit.rel, array: true }, uSiteWat: { tex: kit.wat, array: true },
      uSpan: SPANS.map((km) => (2 * Math.PI * R * Math.cos(rad(site.at[0]))) / km),
      uStone: ink.stone.flat(), uSea: ink.sea.flat(), uSiteTone: s.site === "j" ? [1.4, 0.88] : [0.92, 1.12],
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms);
    gl.viewport(0, 0, q.width, q.height);
    gl.clearColor(0, 0, 0, 1);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    if (s.tunnel || s.deep) {
      gl.disable(gl.DEPTH_TEST);
      if (s.tunnel) p.tunnel.use({ uAspect: aspect, uTravel: s.tunnel.travel, uDepth: s.tunnel.depth, uTime: s.time, uSpin: s.tunnel.spin, uSpeed: s.tunnel.speed, uBlue: s.tunnel.blue, uPower: s.tunnel.power });
      else p.deep.use({ uAspect: aspect, uTime: s.time, uRise: s.deep!.rise, uFoam: s.deep!.foam });
      draw(gl, this.screen);
    } else {
      gl.disable(gl.DEPTH_TEST);
      p.sky.use({ ...base, uRay: [...v.r, ...v.u, ...v.f], uLens: [t * aspect, t, v.panX, v.panY], uStars: Math.max(0.25 + 0.75 * ke, night), uSunDisc: 1, uWisp: (s.wisp ?? 0.9) * Math.max(0, 1 - v.altitude / 5) });
      draw(gl, this.screen);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.CULL_FACE);
      if (s.glass) this.drawGlass(s, base, kit);
      else this.drawEarth(s, base, kit, ke, v.altitude);
      this.drawLights(s, base, kit, site);
    }
    this.finish(s);
    return v;
  }

  private drawEarth(s: Scene, base: Record<string, Uniform | undefined>, kit: SiteKit, ke: number, altitude: number) {
    const { gl, p } = this;
    const rings = [...(s.rings ?? [])].slice(0, 4);
    while (rings.length < 4) rings.push({ km: 0, width: 1, power: 0, trail: 1, col: [0, 0, 0] });
    const alt = Math.min(1, Math.max(0, Math.log(altitude / 14) / Math.log(300 / 14)));
    const cloudPower = (s.clouds ?? 0) * alt * alt * (3 - 2 * alt);
    p.earth.use({
      ...base, uRelief: s.relief ?? 1.5, uAmbient: s.ambient ?? 0.3, uCloudShade: (s.clouds ?? 0) * 0.6 * ke, uCloudTurn: s.cloudTurn ?? 0,
      uRing: rings.flatMap((r) => [r.km, r.width, r.power, r.trail]), uRingCol: rings.flatMap((r) => r.col),
      uRegion: { tex: this.tex.region }, uRegionSpan: (2 * Math.PI * R * Math.cos(rad(PLACES.jerusalem[0]))) / REGION_SPAN, uRegionPower: s.site === "j" ? s.regions ?? [0, 0, 0] : [0, 0, 0],
      uRegionCol: [1, 0.72, 0.20, 0.22, 0.80, 1, 1, 0.9, 0.7], uLamps: LAMPS, uLampPower: s.site === "r" ? s.lamps ?? 0 : 0, uFocus: s.focus ?? [0, 1, 0], uRingLand: s.site === "r" ? 0.22 : 1, uRock: s.site === "r" ? [0.085, 0.080, 0.066, 0.6] : [0.42, 0.37, 0.29, 0.35],
    });
    draw(gl, kit.earth);
    if (s.site === "j" && altitude < 45) {
      const grow = Math.min(1, Math.max(0, (45 - altitude) / 15));
      const u = { ...base, uAmbient: s.ambient ?? 0.3, uGrow: grow, uWall: s.walls ?? 0, uFocus: s.focus ?? [0, 1, 0] };
      gl.disable(gl.CULL_FACE);
      if ((base.uSun as V3)[1] > 0.02 && altitude < 20) {
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.MIN);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(-6, -6);
        gl.depthMask(false);
        p.city.use({ ...u, uShadow: 1 });
        draw(gl, this.city);
        gl.depthMask(true);
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.blendEquation(gl.FUNC_ADD);
        gl.disable(gl.BLEND);
      }
      p.city.use({ ...u, uShadow: 0 });
      draw(gl, this.city);
      gl.enable(gl.CULL_FACE);
    }
    for (const t of s.texts ?? []) this.drawText(t, base, SITES[s.site]);
    if (cloudPower > 0.01) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      p.cloud.use({ ...base, uExag: 0, uLift: 9, uCloudPower: cloudPower, uCloudTurn: s.cloudTurn ?? 0 });
      draw(gl, kit.earth);
    }
  }

  private drawGlass(s: Scene, base: Record<string, Uniform | undefined>, kit: SiteKit) {
    const { gl, p } = this;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.cullFace(gl.FRONT);
    p.glass.use({ ...base, uExag: 0, uFront: 0, uGlass: s.glass });
    draw(gl, kit.earth);
    gl.cullFace(gl.BACK);
    this.drawHole(s, base, kit);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    p.glass.use({ ...base, uExag: 0, uFront: 1, uGlass: s.glass });
    draw(gl, kit.earth);
  }

  private drawHole(s: Scene, base: Record<string, Uniform | undefined>, kit: SiteKit) {
    if (!s.hole) return;
    const { gl, p } = this;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.ONE, gl.ONE);
    p.line.use({ ...base, uCol: [1, 0.80, 0.50], uWidth: 7 * (this.q.width / 540), uMinKm: 90, uHead: s.hole.head, uTail: 0, uPower: s.hole.power, uDash: 0, uFlow: 0, uFloor: 1 });
    draw(gl, kit.hole);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
  }

  private drawText(t: GroundText, base: Record<string, Uniform | undefined>, site: Site) {
    if (t.power <= 0) return;
    const { gl, p } = this;
    const made = this.text(t);
    const k = basisAt(t.at);
    const h = rad(t.heading);
    const x = site.turn(add(mul(k.e, Math.sin(h)), k.n, Math.cos(h)));
    const y = site.turn(add(mul(k.n, Math.sin(h)), k.e, -Math.cos(h)));
    const lift = t.lift ?? t.wide * 0.004;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    const u = { ...base, uText: { tex: made.tex }, uO: site.point(t.at), uX: x, uY: y, uSize: [t.wide, t.wide / made.ratio], uCol: t.col, uPower: t.power, uReveal: t.reveal };
    p.decal.use({ ...u, uLift: lift, uShade: 1 });
    draw(gl, this.patch);
    const steps = 7;
    for (let i = 1; i <= steps; i++) {
      p.decal.use({ ...u, uLift: lift * (1 + (i / steps) * 4), uShade: 0, uCol: mul(t.col, i === steps ? 1 : 0.13) });
      draw(gl, this.patch);
    }
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
  }

  private drawLights(s: Scene, base: Record<string, Uniform | undefined>, kit: SiteKit, site: Site) {
    const { gl, p, q } = this;
    const px = q.width / 540;
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    for (const r of s.routes ?? []) {
      if (r.power <= 0 || r.head <= 0) continue;
      p.line.use({ ...base, uCol: r.col, uWidth: (r.width ?? 7) * px, uMinKm: r.minKm ?? 0, uHead: r.head, uTail: r.tail, uPower: r.power, uDash: r.dash ?? 0, uFlow: r.flow ?? 0, uFloor: r.floor ?? 0 });
      draw(gl, kit.routes[r.id]);
    }
    if (s.ship) {
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      const at = onRoute("duff", s.ship.at);
      const k = basisAt(at);
      const h = rad(headingOnRoute("duff", s.ship.at));
      const ahead = add(mul(k.e, Math.sin(h)), k.n, Math.cos(h));
      const roll = 0.10 * Math.sin(s.time * 2.1);
      const pitch = 0.07 * Math.sin(s.time * 2.9 + 1);
      const up0 = add(k.u, ahead, pitch);
      const side = norm(cross(ahead, up0));
      const up = norm(add(up0, side, roll));
      const f = norm(cross(up, side));
      const sc = s.ship.km;
      p.ship.use({ ...base, uO: site.point(at, s.ship.lift), uM: [...mul(site.turn(norm(cross(f, up))), sc), ...mul(site.turn(up), sc), ...mul(site.turn(f), sc)], uFade: 1 });
      draw(gl, this.ship);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
    }
    for (const g of s.glows ?? []) {
      if (g.power <= 0) continue;
      const at = g.at.length === 2 ? site.point(g.at as LatLon, g.alt ?? 0) : (g.at as V3);
      if (s.glass) gl.disable(gl.DEPTH_TEST);
      p.glow.use({ ...base, uAt: at, uSize: g.size * px, uCol: g.col, uPower: g.power, uStar: g.star ?? 0 });
      draw(gl, this.screenQuad());
      gl.enable(gl.DEPTH_TEST);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  private quad?: Mesh;
  private screenQuad() {
    return (this.quad ??= mesh(this.gl, [{ size: 2, data: new Float32Array([-1, -1, 1, -1, -1, 1, 1, -1, 1, 1, -1, 1]) }]));
  }

  private finish(s: Scene) {
    const { gl, p, q } = this;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.hdr.fbo);
    gl.blitFramebuffer(0, 0, q.width, q.height, 0, 0, q.width, q.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    let from = this.hdr;
    for (const [i, to] of this.down.entries()) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo);
      gl.viewport(0, 0, to.w, to.h);
      p.down.use({ uTex: { tex: from.tex }, uTexel: [1 / from.w, 1 / from.h], uCut: i === 0 ? 0.85 : 0 });
      draw(gl, this.screen);
      from = to;
    }
    for (let i = 3; i >= 0; i--) {
      const to = this.up[i];
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo);
      gl.viewport(0, 0, to.w, to.h);
      gl.disable(gl.BLEND);
      p.up.use({ uTex: { tex: this.down[i].tex }, uTexel: [0.5 / this.down[i].w, 0.5 / this.down[i].h], uGain: 1 });
      draw(gl, this.screen);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      p.up.use({ uTex: { tex: from.tex }, uTexel: [0.5 / from.w, 0.5 / from.h], uGain: 0.9 });
      draw(gl, this.screen);
      from = to;
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, q.width, q.height);
    p.finish.use({
      uTex: { tex: this.hdr.tex }, uBloom: { tex: this.up[0].tex }, uBloomAmt: 0.22 * (s.bloom ?? 1), uExposure: s.exposure ?? 1, uSeed: (s.time * 60) % 97, uFlash: s.flash ?? [1, 1, 1, 0],
      uVignette: s.vignette ?? 0.55, uSplit: 0.004, uRes: [q.width, q.height], uZoomBlur: s.zoomBlur ?? 0, uBlack: s.black ?? 0,
    });
    draw(gl, this.screen);
    gl.finish();
  }
}

// Lamps along the two villages on Rapa's bay, Ahurei and Area: east, south (km from the site), brightness.
const LAMPS = (() => {
  const site = SITES.r;
  const shore: LatLon[] = [[-27.6212, -144.3385], [-27.6218, -144.3368], [-27.6222, -144.3352], [-27.6221, -144.3336], [-27.6217, -144.332], [-27.6211, -144.3305], [-27.6204, -144.3292], [-27.6228, -144.334], [-27.6229, -144.3357], [-27.6224, -144.3374], [-27.6232, -144.3348], [-27.6226, -144.3325]];
  const area: LatLon[] = [[-27.6052, -144.3335], [-27.6046, -144.3322], [-27.6057, -144.3347], [-27.6049, -144.3309]];
  const out: number[] = [];
  [...shore, ...area, ...shore.slice(0, 8)].forEach((p, i) => {
    const q = site.point([p[0] - (i > 15 ? 0.0007 : 0), p[1] + (i > 15 ? 0.0006 : 0)]);
    out.push(q[0], q[2], i > 15 ? 0.5 : 0.65 + 0.35 * Math.sin(i * 2.7) ** 2, 0);
  });
  return out;
})();
