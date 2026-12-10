import {Easing, interpolate} from 'remotion';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Scale-pop with overshoot: 0 → 1.15 → 1 over `dur` frames (reference: 200–300 ms). */
export const pop = (frame: number, start: number, dur = 8) =>
	interpolate(frame, [start, start + dur * 0.65, start + dur], [0, 1.15, 1], {
		...clamp,
		easing: Easing.bezier(0.2, 0.8, 0.3, 1),
	});

/** Opacity window: fades in at `s`, out at `e` (frames). */
export const win = (frame: number, s: number, e: number, fade = 5) =>
	interpolate(frame, [s, s + fade, e - fade, e], [0, 1, 1, 0], clamp);

export const ramp = (frame: number, s: number, e: number, from = 0, to = 1, ease = Easing.bezier(0.65, 0, 0.35, 1)) =>
	interpolate(frame, [s, e], [from, to], {...clamp, easing: ease});

/** Deterministic pseudo-random in [0,1). */
export const rand = (seed: number) => {
	const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
	return x - Math.floor(x);
};

/** Smooth noise for shakes/bobs. */
export const wobble = (frame: number, speed = 0.3, seed = 1) =>
	Math.sin(frame * speed + seed) * 0.6 + Math.sin(frame * speed * 2.3 + seed * 3) * 0.4;
