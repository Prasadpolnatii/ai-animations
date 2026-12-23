import score from "../score.json";
import { along, FAR_SIDE, PLACES, type LatLon, type V3 } from "../stage/geo";
import { headingOnRoute, onRoute, sunAt, type Ring, type Scene } from "../stage/world";
import { alive, clamp, curve, during, easeIn, easeOut, lerp, ramp, track } from "./track";

export const M = score.marks;
const J = PLACES.jerusalem as LatLon;
const RA = PLACES.rapa as LatLon;
const AH = PLACES.ahurei as LatLon;
const TAH = PLACES.tahiti as LatLon;
/** The hill beside the city: where the hole starts, and where Acts 1 happens. */
export const OLIVES: LatLon = [31.7790, 35.2440];
const GOLD: V3 = [1, 0.73, 0.34];
const PALE: V3 = [0.75, 0.88, 1];
const SKY: V3 = [0.62, 0.90, 1];
const IVORY: V3 = [1, 0.97, 0.90];

/** Rings of song spreading over the water from Ahurei, one every `gap` seconds. */
const song = (t: number, from: number, to: number, reach: number, gap: number, power: number): Ring[] =>
  Array.from({ length: 4 }, (_, i) => {
    const life = gap * 4;
    const n = Math.floor((t - from) / gap) - i;
    const age = t - from - n * gap;
    const on = n >= 0 && from + n * gap < to;
    const x = clamp(age / life);
    return { km: 0.12 + reach * x ** 0.85, width: 0.012 + 0.05 * x * reach * 0.25, power: on ? power * (1 - x) ** 1.4 * ramp(age, 0, 0.12) : 0, trail: 0.05 + 0.18 * reach * x, col: GOLD };
  });

const TOP = 21500; // far enough out to see the whole planet in an upright frame
/** First and last picture of the film, so it loops. */
const OPEN = { lat: 27, lon: 38, dist: 6400, az: -18, el: 64, roll: -10, fov: 42, panY: -0.05 };

export const sceneAt = (t: number): Scene => {
  const day = (at: LatLon, az: number, el: number) => sunAt(at, az, el);

  // 1. Free fall on to an unnamed old city
  if (t < M.impact) {
    const c = track(t, [
      [0, OPEN],
      [0.75, { lat: 31.2, lon: 35.6, dist: 1500, az: 4, el: 58, roll: -4, panY: 0 }],
      [1.5, { lat: 31.77, lon: 35.236, dist: 105, az: 40, el: 60, roll: 5, fov: 44 }],
      [2.05, { lat: 31.7785, lon: 35.238, dist: 7, az: -20, el: 46, roll: 0, h: 0.95, fov: 50 }],
      [2.35, { lat: 31.7788, lon: 35.2415, dist: 2.2, az: -48, el: 50, h: 1.02, fov: 54 }],
      [M.impact, { lat: OLIVES[0], lon: OLIVES[1], dist: 0.22, az: -60, el: 84, h: 1.05, fov: 64 }],
    ]);
    return { site: "j", time: t, cam: alive(c, t, 0.6), sun: day(J, 250, 32), clouds: 0.75, zoomBlur: 0.05 + 0.07 * easeIn(t, 1.7, M.impact, 2), exposure: 1.02, black: ramp(t, M.impact - 0.09, M.impact) * 0.9, focus: [lerp(400, 0.9, ramp(t, 0.9, 2.2)), lerp(900, 3, ramp(t, 0.9, 2.2)), 0.45 * ramp(t, 0.9, 1.5)] };
  }
  // 2. Through the planet
  if (t < M.water) {
    const x = (t - M.impact) / (M.water - M.impact);
    const depth = ramp(x, 0, 1) * 0.5 + x * 0.5;
    const travel = 26 * (0.35 * x + 0.65 * x ** 1.6);
    return {
      site: "j", time: t, cam: track(t, [[0, { lat: J[0], lon: J[1] }]]), sun: day(J, 250, 32),
      tunnel: { travel, depth, spin: 0.9 * x + 0.12 * Math.sin(t * 5), speed: 0.35 + 0.65 * ramp(x, 0, 0.35), blue: ramp(x, 0.86, 1), power: ramp(x, 0.8, 1) },
      zoomBlur: 0.10 + 0.1 * ramp(x, 0.2, 0.8), exposure: 0.9, black: 0.9 * (1 - ramp(t, M.impact, M.impact + 0.12)), bloom: 1.1, vignette: 0.8,
    };
  }
  if (t < M.burst) {
    const x = (t - M.water) / (M.burst - M.water);
    return { site: "r", time: t, cam: track(t, [[0, { lat: FAR_SIDE[0], lon: FAR_SIDE[1] }]]), sun: day(FAR_SIDE, 60, 14), deep: { rise: easeIn(x, 0, 1, 1.6), foam: ramp(x, 0.78, 1) }, zoomBlur: 0.06, exposure: 0.95, vignette: 0.7, flash: [0.96, 0.98, 0.95, 0.55 * (1 - ramp(x, 0, 0.14)) * 0.6] };
  }
  // 3. Nothing but sea, all the way round, then all the way up
  if (t < M.swoop) {
    const c = track(t, [
      [M.burst, { lat: FAR_SIDE[0], lon: FAR_SIDE[1], h: 0.012, dist: 0.05, az: -30, el: 1.5, roll: 9, fov: 74, panY: -0.18 }],
      [6.7, { h: 0.05, dist: 0.35, az: 25, el: 5, roll: 2, fov: 62, panY: -0.06 }],
      [8.4, { h: 0.06, dist: 0.8, az: 135, el: 4, roll: -3, fov: 58, panY: -0.02 }],
      [M.climb, { h: 0.05, dist: 2.4, az: 205, el: 10, roll: 0, fov: 56, panY: 0 }],
      [10.35, { lat: -28, lon: -148, dist: 5200, az: 330, el: 74, fov: 46 }],
      [M.swoop, { lat: -24, lon: -149, dist: TOP * 0.93, az: 355, el: 86, fov: 40 }],
    ]);
    const splash = 1 - ramp(t, M.burst, M.burst + 0.42);
    return { site: "r", time: t, cam: alive(c, t, 1, [[M.burst, 1]]), sun: day(FAR_SIDE, 62, curve(t, [[M.burst, 12], [9.4, 14], [M.swoop, 34]])), clouds: 0.75, exposure: 1.08, flash: [0.97, 0.98, 0.95, splash * 0.9], zoomBlur: 0.12 * during(t, 9.6, 10.7, 0.3) };
  }
  // 4. Down again, 460 km north across the waves
  if (t < M.dusk) {
    const c = track(t, [
      [M.swoop, { dist: TOP * 0.93, az: 355, el: 86, fov: 40, h: 0, lat: -24, lon: -149, roll: 0 }],
      [11.75, { dist: 1500, az: 5, el: 46, lat: -30.6, lon: -144.8, fov: 46, roll: 5 }],
      [12.7, { dist: 60, az: 8, el: 12, lat: along(FAR_SIDE, RA, 0.42)[0], lon: along(FAR_SIDE, RA, 0.42)[1], fov: 52, h: 0.1, roll: -5 }],
      [13.7, { dist: 9, az: 6, el: 2.2, lat: along(FAR_SIDE, RA, 0.86)[0], lon: along(FAR_SIDE, RA, 0.86)[1], fov: 50, h: 0.12, roll: 4 }],
      [M.island, { dist: 13, az: 0, el: 1.5, lat: -27.70, lon: -144.335, fov: 46, h: 0.25, roll: 0 }],
      [M.rapa + 0.1, { dist: 15.5, az: -22, el: 8, lat: -27.625, lon: -144.337, fov: 44, h: 0.3 }],
      [17.4, { dist: 19.5, az: -72, el: 30, lat: -27.606, lon: -144.339, h: 0, fov: 44, roll: -4 }],
      [19.4, { dist: 17.5, az: -124, el: 34, lat: -27.609, lon: -144.337, h: 0, roll: 0 }],
      [M.dusk, { dist: 13.5, az: -150, el: 26, lat: -27.612, lon: -144.335, h: 0.1 }],
    ]);
    return {
      site: "r", time: t, cam: alive(c, t, 0.9), sun: day(RA, curve(t, [[M.swoop, 62], [12.2, 17], [13.4, 17], [M.island + 0.3, 52], [M.dusk, 48]]), curve(t, [[M.swoop, 34], [12.2, 13], [13.4, 11], [M.island + 0.3, 15], [M.dusk, 26]])), clouds: 0.75, exag: 1.35, exposure: 1.08, ambient: 0.42,
      zoomBlur: 0.10 * during(t, 11.1, 12.6, 0.4) + 0.05 * during(t, 12.6, 14.6, 0.4),
    };
  }
  // 5. The sun drops, the village lights up, and the song goes out over the sea
  if (t < M.glass) {
    const c = track(t, [
      [M.dusk, { dist: 13.5, az: 210, el: 26, lat: -27.612, lon: -144.335, h: 0.1, fov: 44 }],
      [23.2, { dist: 5.2, az: 196, el: 14, lat: -27.619, lon: -144.334, h: 0.12, fov: 42 }],
      [26.0, { dist: 4.2, az: 172, el: 11, lat: -27.6195, lon: -144.333, h: 0.14, fov: 42 }],
      [27.9, { dist: 11.5, az: 262, el: 19, lat: -27.612, lon: -144.294, h: 0.05, fov: 46, roll: -3 }],
      [29.8, { dist: 11.8, az: 270, el: 23, lat: -27.612, lon: -144.291, h: 0, fov: 46, roll: 0 }],
      [M.away, { dist: 14, az: 276, el: 24, lat: -27.612, lon: -144.293, h: 0, fov: 46 }],
      [33.0, { dist: 900, az: 285, el: 52, lat: -27.61, lon: -144.32, fov: 42 }],
      [M.glass, { dist: 9000, az: 330, el: 74, lat: -27, lon: -144.5, fov: 40 }],
    ]);
    const low = curve(t, [[M.dusk, 26], [22.3, 7], [24.0, 0.6], [26.4, -1.2], [28.4, 1.8], [M.away, 1.2], [M.glass, 7]]);
    const lamps = ramp(t, 22.3, 24.0);
    const sea: LatLon = [-27.6120, -144.2790];
    return {
      site: "r", time: t, cam: alive(c, t, 0.8), sun: day(RA, curve(t, [[M.dusk, 48], [24.2, 285 - 360], [M.glass, 285 - 360]]), low), clouds: 0.75, exag: 1.35, ambient: curve(t, [[M.dusk, 0.42], [24, 0.8], [M.glass, 0.6]]), exposure: curve(t, [[M.dusk, 1.08], [24, 1.15], [31.5, 1.25], [M.glass, 1.1]]), lamps: lamps * 1.5, vignette: curve(t, [[24, 0.55], [27.5, 0.22], [32, 0.22], [M.glass, 0.55]]),
      rings: song(t, 23.4, 33.2, curve(t, [[23.4, 5], [31.5, 9], [33.2, 60]]), 0.8, 1.15 * lamps), sunPower: 3.3,
      texts: [
        { text: "HIMENE", at: sea, heading: 354, wide: 3.5, col: IVORY, power: during(t, 26.9, 32.2, 0.3, 0.5), reveal: ramp(t, 26.95, 28.0), lift: 0.012 },
        { text: "HYMN", at: [sea[0] - 0.0004, sea[1] + 0.0125], heading: 354, wide: 2.3, col: GOLD, power: during(t, 29.9, 32.2, 0.25, 0.5), reveal: ramp(t, 29.9, 30.6), lift: 0.012 },
      ],
      glows: [{ at: AH, alt: 0.1, size: 60, power: ramp(t, 31.9, 33.0) * 1.2, col: GOLD, star: 1 }],
      zoomBlur: 0.12 * during(t, 32.0, 33.7, 0.4),
    };
  }
  // 6. Back down the hole: the planet turns to glass
  if (t < M.city) {
    const head = 1 - ramp(t, 34.0, M.arrive);
    const c = track(t, [
      [M.glass, { lat: -27, lon: -144.5, dist: 17000, az: 330, el: 74, fov: 40 }],
      [34.5, { lat: -14, lon: -176, dist: 22500, az: 345, el: 84, fov: 40 }],
      [35.4, { lat: 14, lon: -272, dist: 22500, az: 355, el: 86, fov: 40, roll: 7 }],
      [M.arrive, { lat: 30, lon: -322, dist: 15000, az: 360, el: 84, fov: 40, roll: 0 }],
      [M.city, { lat: J[0], lon: J[1] - 360, dist: 3000, az: 360, el: 80, fov: 40 }],
    ]);
    return {
      site: "j", time: t, cam: c, sun: day([10, 200], 90, 30), glass: 1, hole: { from: 0, to: 1, head: 1, power: 0.55 + 0.3 * Math.sin(t * 9) ** 2 }, exposure: 1.05, flash: [1, 0.95, 0.86, 0.8 * (1 - ramp(t, M.glass, M.glass + 0.3)) + 0.9 * easeIn(t, M.city - 0.16, M.city, 2)],
      glows: [
        { at: RA, size: 90, power: 0.9 * (1 - ramp(t, 34.3, 35.2)), col: GOLD, star: 1 },
        { at: J, size: 120, power: 1.3 * ramp(t, 35.5, M.arrive), col: GOLD, star: 1 },
        { at: holePoint(head), size: 120, power: 1.8, col: GOLD, star: 0.6 },
      ],
      zoomBlur: 0.1 * ramp(t, M.arrive, M.city),
    };
  }
  // 7. Jerusalem, and the hill beside it
  if (t < M.uttermost - 0.35) {
    const c = track(t, [
      [M.city, { lat: J[0], lon: J[1], dist: 240, az: 20, el: 62, fov: 40, h: 0.6, roll: 6 }],
      [37.1, { lat: 31.7772, lon: 35.2335, dist: 5.2, az: 38, el: 36, fov: 42, h: 1.0, roll: 3 }],
      [38.4, { lat: 31.7776, lon: 35.2388, dist: 4.5, az: -6, el: 25, fov: 42, h: 1.0, roll: -3 }],
      [40.4, { lat: 31.7782, lon: 35.2388, dist: 3.5, az: -62, el: 16, fov: 42, h: 1.0, roll: 0 }],
      [M.inCity - 0.35, { lat: 31.7780, lon: 35.2375, dist: 3.0, az: -92, el: 14, fov: 42, h: 1.0, roll: 0 }],
      [M.inCity + 0.5, { lat: J[0], lon: J[1], dist: 26, az: -60, el: 42, fov: 38, h: 0.8 }],
      [M.judaea + 0.15, { lat: 31.72, lon: 35.12, dist: 205, az: -24, el: 58, fov: 40, h: 0 }],
      [M.samaria + 0.25, { lat: 31.98, lon: 35.14, dist: 300, az: -8, el: 56, fov: 40 }],
      [M.uttermost - 0.35, { lat: 32.05, lon: 35.2, dist: 420, az: 0, el: 58, fov: 40 }],
      [M.uttermost, { lat: 31, lon: 37, dist: 900, az: 4, el: 64, fov: 40 }],
    ]);
    return {
      site: "j", time: t, cam: alive(c, t, 0.7), sun: day(J, 281, curve(t, [[M.city, 26], [38, 12], [40.6, 4.4], [M.inCity - 0.35, 3.6], [44, 27], [47, 38]])), clouds: 0.7 * ramp(t, 44, 47), exag: 1.35, air: 1.5, vignette: 0.32, walls: 0.9 * ramp(t, 36.9, 37.7) + 1.2 * during(t, M.inCity - 0.1, 44, 0.2, 0.6), exposure: curve(t, [[M.city, 1.08], [38, 1.12], [40.6, 1.34], [M.inCity - 0.35, 1.36], [44, 1.08]]), ambient: 0.4,
      flash: [1, 0.95, 0.86, 0.9 * (1 - ramp(t, M.city, M.city + 0.35))],
      rings: [
        { km: 1.3 + 2.2 * easeOut(t, M.inCity, M.inCity + 0.7), width: 0.07, power: 1.6 * during(t, M.inCity, 44.6, 0.12, 0.8), trail: 0.8, col: GOLD },
        { km: 9 * easeOut(t, M.inCity + 0.1, M.inCity + 1.2), width: 0.12, power: 0.6 * during(t, M.inCity + 0.1, M.inCity + 1.1, 0.1, 0.7), trail: 1.5, col: GOLD },
      ],
      regions: [ramp(t, M.judaea - 0.2, M.judaea + 0.25), ramp(t, M.samaria - 0.1, M.samaria + 0.3), 0],
      texts: [
        { text: "JERUSALEM", at: [31.8085, 35.2345], heading: 90 - 62, wide: 5.4, col: IVORY, power: during(t, 36.5, 39.6, 0.25, 0.4) * 0, reveal: 1 },
        { text: "JUDAEA", at: [31.72, 34.99], heading: 90 - 10, wide: 52, col: IVORY, power: ramp(t, M.judaea - 0.15, M.judaea + 0.1), reveal: ramp(t, M.judaea - 0.15, M.judaea + 0.4), lift: 1.3 },
        { text: "SAMARIA", at: [32.32, 35.13], heading: 90 - 8, wide: 62, col: SKY, power: ramp(t, M.samaria - 0.05, M.samaria + 0.15), reveal: ramp(t, M.samaria - 0.05, M.samaria + 0.4), lift: 1.3 },
      ],
    };
  }
  // 8. The uttermost part: one ring of light crosses the whole planet
  if (t < M.rewind) {
    const ring = curve(t, [[M.uttermost - 0.35, 60], [46.9, 1100], [47.8, 6500], [M.closed - 0.35, 17600], [M.closed + 0.15, 20012]]);
    const c = track(t, [
      [M.uttermost - 0.35, { lat: 32.05, lon: 35.2, dist: 420, az: 0, el: 58, fov: 40 }],
      [M.uttermost, { lat: 31, lon: 37, dist: 900, az: 4, el: 64 }],
      [47.1, { lat: 22, lon: 62, dist: 11000, az: 8, el: 78, roll: 4 }],
      [47.9, { lat: 2, lon: 118, dist: TOP * 1.06, az: 6, el: 84, roll: 8 }],
      [48.7, { lat: -20, lon: 186, dist: TOP, az: 2, el: 86, roll: 3 }],
      [M.closed + 0.1, { lat: -26, lon: 211, dist: 16500, az: 0, el: 84, roll: 0 }],
      [M.gauge, { lat: -27, lon: 215.4, dist: 7600, az: -34, el: 50, roll: -5 }],
      [M.rewind, { lat: -26.5, lon: 215.6, dist: 5200, az: -78, el: 38, roll: 0 }],
    ]);
    const hit = M.closed + 0.12;
    return {
      site: "j", time: t, cam: c, sun: day([lerp(20, -24, ramp(t, 46.4, 48.8)), lerp(40, 205, ramp(t, 46.4, 48.8))], 295, 40), clouds: 0.7, exposure: 1.08,
      regions: [1 - ramp(t, 46.3, 47.2), 1 - ramp(t, 46.3, 47.2), 0],
      rings: [
        { km: ring, width: Math.min(75 + ring * 0.004, ring * 0.03), power: 2.1 * (1 - ramp(t, hit, hit + 0.25)), trail: Math.min(900, ring * 0.25), col: GOLD },
        { km: Math.max(1, ring - 900), width: 45, power: 0.7 * ramp(t, 47, 47.5) * (1 - ramp(t, hit, hit + 0.25)), trail: 500, col: PALE },
        { km: 20015 - 1900 * easeOut(t, hit, hit + 1.4), width: 46, power: 1.1 * during(t, hit, hit + 1.4, 0.08, 1.2), trail: 1, col: GOLD },
      ],
      glows: [{ at: RA, alt: 5, size: 70 + 90 * during(t, hit, hit + 0.8, 0.06, 0.7), power: ramp(t, hit - 0.05, hit + 0.1) * (1.2 + 1.5 * during(t, hit, hit + 0.8, 0.06, 0.7)), col: GOLD, star: 1 }],
      zoomBlur: 0.10 * during(t, 46.2, 48.8, 0.5),
      texts: [
        { text: "JUDAEA", at: [31.72, 34.99], heading: 80, wide: 52, col: IVORY, power: 1 - ramp(t, 46.0, 46.4), reveal: 1, lift: 1.3 },
        { text: "SAMARIA", at: [32.32, 35.13], heading: 82, wide: 62, col: SKY, power: 1 - ramp(t, 46.0, 46.4), reveal: 1, lift: 1.3 },
      ],
    };
  }
  // 9. Eighteen centuries of road, then one ship
  if (t < M.last) {
    const roads = curve(t, [[55.5, 0], [56.2, 0.35], [M.rome, 1]]);
    const north = curve(t, [[M.rome, 0], [M.britain + 0.1, 1]]);
    const sail = curve(t, [[M.sail - 0.25, 0], [59.1, 0.10], [59.7, 0.26], [60.3, 0.42], [61.0, 0.78], [M.tahiti, 1]]);
    const s = clamp(sail, 0, 1);
    const at = onRoute("duff", clamp(s + 0.012));
    const head = headingOnRoute("duff", clamp(curve(t, [[M.sail, 0.03], [59.3, 0.14], [59.8, 0.27], [60.5, 0.48], [61.1, 0.8], [M.tahiti, 0.96]]), 0.01, 0.99));
    const chase = ramp(t, M.sail - 0.35, M.sail + 0.45);
    const land = track(t, [
      [M.rewind, { lat: -26.5, lon: 215.6, dist: 5200, az: -78, el: 38, fov: 40, roll: 0 }],
      [54.7, { lat: 6, lon: 118, dist: TOP, az: -10, el: 84, roll: -8 }],
      [55.6, { lat: 33.5, lon: 34, dist: 4600, az: -52, el: 48, roll: 0 }],
      [56.4, { lat: 37.6, lon: 25.5, dist: 3500, az: -62, el: 36 }],
      [M.rome, { lat: 42.2, lon: 12, dist: 3100, az: -46, el: 34 }],
      [M.britain, { lat: 49.5, lon: 1, dist: 3000, az: -22, el: 38 }],
      [M.sail + 0.6, { lat: 46, lon: -7, dist: 3000, az: -140, el: 28 }],
    ]);
    const wrap = (a: number, b: number) => a - Math.round((a - b) / 360) * 360;
    const sea = { lat: at[0], lon: wrap(at[1], land.lon), h: 0, dist: curve(t, [[M.sail - 0.3, 2900], [59.6, 4300], [60.6, 5400], [M.tahiti, 4100], [M.last, 3300]]), az: wrap(head + curve(t, [[M.sail, -26], [59.8, 22], [60.8, -20], [M.tahiti, -30]]), land.az), el: curve(t, [[M.sail, 26], [59.8, 23], [60.8, 25], [M.tahiti, 38], [M.last, 34]]), roll: 0, fov: 42, panX: 0, panY: -0.10 };
    const cam = { ...land };
    for (const k of Object.keys(sea) as (keyof typeof sea)[]) cam[k] = k === "dist" ? Math.exp(lerp(Math.log(land.dist), Math.log(sea.dist), chase)) : lerp(land[k], sea[k], chase);
    return {
      site: "j", time: t, cam: alive(cam, t, 0.5), sun: sunAt([cam.lat, ((cam.lon + 540) % 360) - 180], cam.az + curve(t, [[M.rewind, 60], [57, 75], [60, -62], [M.last, -58]]), curve(t, [[M.rewind, 36], [57, 28], [M.last, 24]])), clouds: lerp(0.6, 0.42, chase), exposure: 1.1, exag: 2.2, relief: 2,
      routes: [
        { id: "roads", head: roads, tail: 0, power: 1.2 * (1 - 0.7 * chase), col: GOLD, width: 9 },
        { id: "north", head: north, tail: 0, power: 1.2 * (1 - 0.7 * chase), col: GOLD, width: 9 },
        { id: "duff", head: s, tail: 0.25, floor: 0.35, power: 1.1 * ramp(t, M.sail - 0.2, M.sail + 0.2), col: GOLD, width: 8 },
      ],
      ship: t > M.sail - 0.3 ? { at: s, km: 620 * ramp(t, M.sail - 0.3, M.sail + 0.25) * (1 - easeIn(t, 62.25, M.last, 1.5)), lift: 16 } : undefined,
      glows: [
        { at: J, alt: 15, size: 60, power: ramp(t, 55.0, 55.4) * (1 - chase), col: GOLD, star: 1 },
        { at: PLACES.rome as LatLon, alt: 15, size: 50, power: ramp(t, M.rome - 0.05, M.rome + 0.08) * (1 - 0.6 * chase), col: GOLD, star: 1 },
        { at: PLACES.london as LatLon, alt: 15, size: 50, power: ramp(t, M.britain + 0.02, M.britain + 0.15) * (1 - 0.6 * chase), col: GOLD, star: 1 },
        { at: TAH, alt: 15, size: 64, power: ramp(t, M.tahiti - 0.15, M.tahiti + 0.05) * 1.2, col: GOLD, star: 1 },
      ],
      zoomBlur: 0.10 * during(t, M.rewind, 55.5, 0.4) + 0.05 * during(t, 59.2, 61.4, 0.4),
    };
  }
  // 10. The last leg, Tahiti to Rapa
  if (t < M.choir) {
    const s = curve(t, [[M.last + 0.1, 0], [63.6, 0.22], [65.2, 0.8], [M.landfall, 1]]);
    const at = onRoute("last", clamp(s, 0, 1));
    const c = track(t, [
      [M.last, { dist: 3300, az: -10.87, el: 34, fov: 42, h: 0, roll: 0, panY: -0.1 }], // exactly where the voyage ends
      [63.3, { roll: -9 }],
      [63.95, { dist: 520, az: 138, el: 24, fov: 44, roll: -3, panY: 0 }],
      [65.2, { dist: 130, az: 158, el: 13, fov: 44, roll: 4 }],
      [M.landfall, { dist: 17, az: 196, el: 14, fov: 42, h: 0.1, roll: 0 }],
      [M.choir, { dist: 6.6, az: 200, el: 12, h: 0.12, fov: 42 }],
    ]);
    const hold = ramp(t, 65.8, M.landfall + 0.2);
    const cam = { ...c, lat: lerp(at[0], -27.6165, hold), lon: lerp(at[1], -144.334, hold) };
    return {
      site: "r", time: t, cam: alive(cam, t, 0.7), sun: slide(sunAt(TAH, -68.87, 24), day(RA, 285, curve(t, [[M.last, 22], [M.landfall, 5], [M.choir, 1.5]])), ramp(t, M.last, 64.2)), clouds: lerp(0.42, 0.14, ramp(t, M.last, 63.6)), exposure: curve(t, [[M.last, 1.1], [M.choir, 1.15]]), exag: lerp(2.2, 1.35, ramp(t, M.last, 63.6)), ambient: 0.55, lamps: ramp(t, 65.6, 66.6) * 1.4,
      routes: [{ id: "last", head: s, tail: 0.5, floor: 0.4, power: 1.5 * (1 - ramp(t, 65.9, 66.5)), col: GOLD, width: 8 }],
      glows: [{ at, alt: lerp(1.4, 0.12, ramp(s, 0.9, 1)), size: 60, power: 1.6 * (1 - ramp(t, 66.0, 66.7)), col: GOLD, star: 0.6 }, { at: TAH, alt: 5, size: 50, power: 1 - ramp(t, 63.6, 64.4), col: GOLD, star: 1 }],
      zoomBlur: 0.05 * during(t, 64.2, 66.2, 0.4),
    };
  }
  // 11. Night on the bay
  if (t < M.cta) {
    const c = track(t, [
      [M.choir, { lat: -27.6165, lon: -144.334, dist: 6.6, az: 200, el: 12, h: 0.12, fov: 42, panY: 0 }],
      [70, { lat: -27.6190, lon: -144.334, dist: 3.9, az: 188, el: 8.5, h: 0.16, fov: 42, panY: -0.12 }],
      [M.cta, { lat: -27.6195, lon: -144.334, dist: 3.4, az: 176, el: 9, h: 0.18, fov: 42, panY: -0.12 }],
    ]);
    return {
      site: "r", time: t, cam: alive(c, t, 0.7), sun: day(RA, 285, curve(t, [[M.choir, 1.5], [69.8, -3.4], [M.cta, -4.6]])), exposure: curve(t, [[M.choir, 1.15], [69.8, 1.45], [M.cta, 1.5]]), exag: 1.35, ambient: 0.95, lamps: 1.7,
      rings: song(t, M.choir + 0.1, 75, 7, 0.8, 1.3),
    };
  }
  // 12. Up and out, back to the first picture
  const c = track(t, [
    [M.cta, { lat: -27.6195, lon: -144.334, dist: 3.4, az: 176, el: 9, h: 0.18, fov: 42, panY: -0.12, roll: 0 }],
    [73.3, { lat: -27.6, lon: -144.3, dist: 260, az: 120, el: 46, h: 0, panY: 0 }],
    [74.1, { lat: -22, lon: -138, dist: 14000, az: 40, el: 78, roll: -6 }],
    [75.1, { lat: 4, lon: -76, dist: TOP * 1.02, az: 12, el: 86, roll: -8, fov: 40 }],
    [76.1, { lat: 20, lon: 6, dist: TOP * 0.95, az: -4, el: 82, roll: -10, fov: 40 }],
    [score.duration, OPEN],
  ]);
  const site = t < 73.55 ? "r" : "j";
  const out = ramp(t, 73.2, 74.6);
  const sun: V3 = sunAt([lerp(-27, 27, ramp(t, 73.6, 76.6)), lerp(-144, 38, ramp(t, 73.6, 76.6))], lerp(62, 250, 0), 40);
  const end = sunAt(J, 250, 32);
  const m = ramp(t, 75.6, score.duration);
  const mix: V3 = [lerp(sun[0], end[0], m), lerp(sun[1], end[1], m), lerp(sun[2], end[2], m)];
  const l = Math.hypot(...mix);
  return {
    site, time: t, cam: c, sun: t < 73.5 ? slide(sunAt(RA, 285, -4.6), sun, ramp(t, M.cta + 0.05, 73.5)) : [mix[0] / l, mix[1] / l, mix[2] / l], clouds: 0.75, exag: lerp(1.35, 1.6, out), exposure: lerp(1.5, 1.02, ramp(t, M.cta, 73.6)), ambient: lerp(0.95, 0.3, out), lamps: 1.7 * (1 - out),
    rings: site === "r" ? song(t, M.choir + 0.1, 75, 7, 0.8, 1.3 * (1 - ramp(t, 73, 73.5))) : [], zoomBlur: 0.11 * during(t, 72.9, 74.8, 0.4),
  };
};

const slide = (a: V3, b: V3, t: number): V3 => {
  const v: V3 = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
/** A point on the line through the planet: 0 at Jerusalem, 1 at the far side, in the Jerusalem site frame. */
const holePoint = (x: number): V3 => [0, -2 * 6371.0088 * x, 0];
