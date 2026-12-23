import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { FAR_SIDE, PLACES, type Cam, type LatLon } from "../stage/geo";
import { Stage } from "../stage/Stage";
import { sunAt, type Scene } from "../stage/world";

// A contact sheet of single pictures for judging colour, light and framing. Not part of the film.
const cam = (at: readonly number[], c: Partial<Cam>): Cam => ({ lat: at[0], lon: at[1], h: 0, dist: 10, az: 0, el: 30, roll: 0, fov: 40, panX: 0, panY: 0, ...c });
const J = PLACES.jerusalem as LatLon;
const RA = PLACES.rapa as LatLon;
const LOOKS: Scene[] = [
  { site: "j", time: 1, cam: cam([24, 32], { dist: 21000, el: 90, fov: 40 }), sun: sunAt([24, 32], 250, 38), clouds: 0.75 },
  { site: "r", time: 1, cam: cam([-24, -150], { dist: 21000, el: 90, fov: 40 }), sun: sunAt([-24, -150], 70, 35), clouds: 0.8 },
  { site: "j", time: 1, cam: cam(J, { dist: 420, el: 38, az: 20 }), sun: sunAt(J, 285, 22) },
  { site: "j", time: 1, cam: cam([31.778, 35.238], { dist: 11, el: 17, az: 285, h: 0.72, fov: 40 }), sun: sunAt(J, 262, 14) },
  { site: "r", time: 1, cam: cam([-27.612, -144.34], { dist: 13, el: 26, az: 262, h: 0.1, fov: 45 }), sun: sunAt(RA, 300, 18) },
  { site: "r", time: 1, cam: cam([-27.61, -144.32], { dist: 24, el: 1.2, az: 250, h: 0.25, fov: 38 }), sun: sunAt(RA, 285, 7) },
  { site: "r", time: 1, cam: cam(FAR_SIDE, { dist: 3, el: 1.5, az: 40, h: 0.03, fov: 55 }), sun: sunAt(FAR_SIDE, 62, 12) },
  { site: "j", time: 1, cam: cam([4, 80], { dist: 23000, el: 82, fov: 40 }), sun: sunAt([24, 32], 250, 38), glass: 1, hole: { from: 0, to: 1, head: 1, power: 1 } },
  { site: "j", time: 1, cam: cam([-38, 60], { dist: 3600, el: 20, az: 60, fov: 42 }), sun: sunAt([-38, 60], 60, 22), clouds: 0.7, ship: { at: 0.62, km: 900, lift: 30 }, routes: [{ id: "duff", head: 0.62, tail: 0.12, power: 1, col: [1, 0.72, 0.36], floor: 0.35 }] },
  { site: "j", time: 1, cam: cam(J, { dist: 300, el: 42, az: 0 }), sun: sunAt(J, 285, 26), regions: [1, 1, 0.6], texts: [{ text: "JUDAEA", at: [31.55, 35.02], heading: 90, wide: 62, col: [1, 0.8, 0.45], power: 1, reveal: 1, lift: 1.1 }] },
  { site: "r", time: 1, cam: cam(RA, { dist: 20, el: 30, az: 262 }), sun: sunAt(RA, 60, 30), tunnel: { travel: 6, depth: 0.12, spin: 0.2, speed: 0.6, blue: 0, power: 0 } },
  { site: "r", time: 1, cam: cam(RA, { dist: 20, el: 30, az: 262 }), sun: sunAt(RA, 60, 30), tunnel: { travel: 16, depth: 0.45, spin: 0.5, speed: 0.8, blue: 0, power: 0 } },
];
export const LOOK_COUNT = LOOKS.length;
export const Look: React.FC = () => {
  const f = useCurrentFrame();
  const scene = useMemo(() => LOOKS[f % LOOKS.length], [f]);
  return <Stage scene={scene} />;
};
