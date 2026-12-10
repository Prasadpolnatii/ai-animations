import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {H, W} from '../theme';

const seeded = (n: number) => {
	const x = Math.sin(n * 91.7 + 17.3) * 43758.5453;
	return x - Math.floor(x);
};

/** Lightning flash strength at a frame, given strike frames. */
export const flashAt = (frame: number, bolts: number[]) =>
	bolts.reduce((m, b) => {
		const d = frame - b;
		if (d < 0 || d > 10) return m;
		// double-flicker: bright, dip, bright, fade
		const v = d < 2 ? 1 : d < 3 ? 0.3 : d < 5 ? 0.9 : interpolate(d, [5, 10], [0.6, 0]);
		return Math.max(m, v);
	}, 0);

const Bolt: React.FC<{seed: number; x: number}> = ({seed, x}) => {
	let px = x;
	let py = -20;
	const pts: string[] = [`M${px},${py}`];
	for (let k = 0; k < 9; k++) {
		px += (seeded(seed * 13 + k) - 0.5) * 160;
		py += 70 + seeded(seed * 7 + k) * 60;
		pts.push(`L${px.toFixed(0)},${py.toFixed(0)}`);
	}
	return (
		<g>
			<path d={pts.join(' ')} stroke="#bcd6ff" strokeWidth={22} fill="none" opacity={0.35} strokeLinejoin="round" />
			<path d={pts.join(' ')} stroke="#fff" strokeWidth={6} fill="none" strokeLinejoin="round" />
		</g>
	);
};

/**
 * Rain, darkness and lightning over whatever is underneath.
 * intensity 0..1 controls darkness and rain density.
 */
export const Storm: React.FC<{intensity: number; bolts: number[]}> = ({intensity, bolts}) => {
	const f = useCurrentFrame();
	if (intensity <= 0.001) return null;
	const flash = flashAt(f, bolts);
	const lastBolt = [...bolts].reverse().find((b) => f >= b && f - b <= 5);
	const drops = Math.floor(140 * intensity);
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, rgba(5,10,25,0.25), rgba(0,3,10,0.85))', opacity: intensity * 0.85}} />
			<svg width={W} height={H} style={{position: 'absolute'}}>
				{Array.from({length: drops}).map((_, k) => {
					const speed = 55 + seeded(k) * 35;
					const x0 = seeded(k + 500) * (W + 600);
					const y = ((seeded(k + 900) * (H + 200) + f * speed) % (H + 200)) - 100;
					const x = x0 - (y + 100) * 0.35;
					const len = 40 + seeded(k + 1200) * 50;
					return (
						<line
							key={k}
							x1={x}
							y1={y}
							x2={x - len * 0.35}
							y2={y + len}
							stroke="rgba(190,215,255,0.55)"
							strokeWidth={2 + seeded(k + 77) * 2}
							strokeLinecap="round"
						/>
					);
				})}
				{lastBolt !== undefined && <Bolt seed={lastBolt} x={180 + seeded(lastBolt) * 720} />}
			</svg>
			<AbsoluteFill style={{backgroundColor: '#dfe9ff', opacity: flash * 0.55 * Math.max(0.5, intensity)}} />
		</AbsoluteFill>
	);
};
