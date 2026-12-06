// Equirectangular map camera. z = screen pixels per degree.
import {Easing} from 'remotion';

export const W = 1080;
export const H = 1920;

/**
 * lon/lat = the point at the centre of the screen, z = px per degree there.
 * Optional 3D: `tilt` pitches the map away from the viewer (deg, 0 = straight down, ~35–55 = drone angle) and `bank`
 * rotates it (deg, clockwise on screen). Both pivot on the screen centre, so the camera target stays centred.
 */
export type Cam = {lon: number; lat: number; z: number; tilt?: number; bank?: number};

/** CSS perspective distance used by MapLayer; toScreen projects with the same value. */
export const PERSPECTIVE = 1600;
export type Move = Cam & {t0: number; t1: number; ease?: (n: number) => number};

const smooth = Easing.bezier(0.65, 0, 0.35, 1);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const blend = (a: Cam, b: Cam, e: number): Cam => {
	const z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), e));
	// keep the zoom target visually stable while zooming (van Wijk-style weighting)
	const zoomRatio = Math.abs(Math.log(b.z / a.z));
	const w = zoomRatio > 0.15 ? (1 / a.z - 1 / z) / (1 / a.z - 1 / b.z) : e;
	return {lon: lerp(a.lon, b.lon, w), lat: lerp(a.lat, b.lat, w), z, tilt: lerp(a.tilt ?? 0, b.tilt ?? 0, e), bank: lerp(a.bank ?? 0, b.bank ?? 0, e)};
};

/** Camera position at time `ms`, given a start position and a list of moves (each eased). */
export const cameraAt = (ms: number, start: Cam, moves: Move[]): Cam => {
	let cur = start;
	for (const m of moves) {
		if (ms <= m.t0) return cur;
		const p = Math.min(1, (ms - m.t0) / Math.max(1, m.t1 - m.t0));
		const target: Cam = {lon: m.lon, lat: m.lat, z: m.z, tilt: m.tilt ?? 0, bank: m.bank ?? 0};
		if (p >= 1) {
			cur = target;
			continue;
		}
		return blend(cur, target, (m.ease ?? smooth)(p));
	}
	return cur;
};

/**
 * Screen position of a map point, plus `s`, its perspective scale (1 on a flat map; >1 nearer the viewer, <1 farther).
 * Same maths as MapLayer's CSS `perspective(P) rotateX(tilt) rotateZ(bank)` about the screen centre.
 */
export const project = (lon: number, lat: number, c: Cam) => {
	const fx = (lon - c.lon) * c.z;
	const fy = -(lat - c.lat) * c.z;
	const t = c.tilt ?? 0;
	const b = c.bank ?? 0;
	if (!t && !b) return {x: W / 2 + fx, y: H / 2 + fy, s: 1};
	const rb = (b * Math.PI) / 180;
	const ra = (t * Math.PI) / 180;
	const x1 = fx * Math.cos(rb) - fy * Math.sin(rb);
	const y1 = fx * Math.sin(rb) + fy * Math.cos(rb);
	const z2 = y1 * Math.sin(ra);
	const s = PERSPECTIVE / Math.max(PERSPECTIVE - z2, PERSPECTIVE * 0.15);
	return {x: W / 2 + x1 * s, y: H / 2 + y1 * Math.cos(ra) * s, s};
};

export const toScreen = (lon: number, lat: number, c: Cam) => {
	const p = project(lon, lat, c);
	return {x: p.x, y: p.y};
};

/** Minimum zoom so the 180°-tall world image always fills the 1920px frame. */
export const MIN_Z = H / 180 + 0.2;
