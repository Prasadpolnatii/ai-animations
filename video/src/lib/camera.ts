// Equirectangular map camera. z = screen pixels per degree.
import {Easing} from 'remotion';

export const W = 1080;
export const H = 1920;

export type Cam = {lon: number; lat: number; z: number};
export type Move = Cam & {t0: number; t1: number; ease?: (n: number) => number};

const smooth = Easing.bezier(0.65, 0, 0.35, 1);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const blend = (a: Cam, b: Cam, e: number): Cam => {
	const z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), e));
	// keep the zoom target visually stable while zooming (van Wijk-style weighting)
	const zoomRatio = Math.abs(Math.log(b.z / a.z));
	const w = zoomRatio > 0.15 ? (1 / a.z - 1 / z) / (1 / a.z - 1 / b.z) : e;
	return {lon: lerp(a.lon, b.lon, w), lat: lerp(a.lat, b.lat, w), z};
};

/** Camera position at time `ms`, given a start position and a list of moves (each eased). */
export const cameraAt = (ms: number, start: Cam, moves: Move[]): Cam => {
	let cur = start;
	for (const m of moves) {
		if (ms <= m.t0) return cur;
		const p = Math.min(1, (ms - m.t0) / Math.max(1, m.t1 - m.t0));
		const target = {lon: m.lon, lat: m.lat, z: m.z};
		if (p >= 1) {
			cur = target;
			continue;
		}
		return blend(cur, target, (m.ease ?? smooth)(p));
	}
	return cur;
};

export const toScreen = (lon: number, lat: number, c: Cam) => ({
	x: W / 2 + (lon - c.lon) * c.z,
	y: H / 2 - (lat - c.lat) * c.z,
});

/** Minimum zoom so the 180°-tall world image always fills the 1920px frame. */
export const MIN_Z = H / 180 + 0.2;
