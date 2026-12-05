import React from 'react';
import {interpolate} from 'remotion';
import {rand} from '../lib/anim';
import {H, W} from '../lib/camera';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Dark storm: tint, slanted rain, lightning flashes at given frames. */
export const Storm: React.FC<{frame: number; start: number; end: number; flashes: number[]}> = ({frame, start, end, flashes}) => {
	if (frame < start || frame > end) return null;
	const k = interpolate(frame, [start, start + 12, end - 10, end], [0, 1, 1, 0], clamp);
	const flash = Math.max(0, ...flashes.map((f) => interpolate(frame, [f, f + 1, f + 3, f + 4, f + 9], [0, 0.9, 0.2, 0.7, 0], clamp)));
	const drops = Array.from({length: 140}, (_, i) => {
		const x = rand(i) * (W + 400) - 200;
		const speed = 70 + rand(i + 99) * 40;
		const y = ((rand(i + 7) * (H + 200) + frame * speed) % (H + 200)) - 100;
		return <line key={i} x1={x} y1={y} x2={x - 26} y2={y + 70} stroke="rgba(200,220,255,.55)" strokeWidth={3} />;
	});
	const boltFrame = flashes.find((f) => frame >= f && frame < f + 5);
	return (
		<div style={{position: 'absolute', inset: 0, opacity: k}}>
			<div style={{position: 'absolute', inset: 0, background: 'linear-gradient(rgba(8,12,28,.78), rgba(10,18,40,.55))'}} />
			<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
				{drops}
				{boltFrame !== undefined ? (
					<path d="M640 0 L585 330 L660 320 L560 720 L700 380 L620 390 L700 0 Z" fill="#fffbe0" style={{filter: 'drop-shadow(0 0 30px #fff7b0)'}} />
				) : null}
			</svg>
			<div style={{position: 'absolute', inset: 0, backgroundColor: `rgba(235,240,255,${flash * 0.7})`}} />
		</div>
	);
};

/** Golden light rays from the top (used when God speaks; no depiction of God). */
export const LightRays: React.FC<{frame: number; start: number; end: number}> = ({frame, start, end}) => {
	if (frame < start || frame > end) return null;
	const o = interpolate(frame, [start, start + 8, end - 10, end], [0, 1, 1, 0], clamp);
	return (
		<div
			style={{
				position: 'absolute',
				left: -600,
				right: -600,
				top: -900,
				height: 2200,
				opacity: o * 0.75,
				background:
					'repeating-conic-gradient(from 160deg at 50% 0%, rgba(255,226,140,.55) 0deg 4deg, transparent 4deg 11deg)',
				maskImage: 'radial-gradient(ellipse at 50% 0%, black 0%, transparent 70%)',
				rotate: `${Math.sin(frame / 25) * 2}deg`,
				mixBlendMode: 'screen',
			}}
		/>
	);
};

/** Cartoon waves strip (for sea close-ups). */
export const Waves: React.FC<{frame: number; y: number; color?: string; amp?: number; speed?: number}> = ({
	frame,
	y,
	color = '#1d4f7a',
	amp = 26,
	speed = 4,
}) => {
	const pts: string[] = [];
	for (let x = -40; x <= W + 40; x += 20) {
		pts.push(`${x},${y + Math.sin((x + frame * speed) / 60) * amp + Math.sin((x - frame * speed * 1.7) / 31) * amp * 0.4}`);
	}
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
			<polygon points={`${pts.join(' ')} ${W + 40},${H} -40,${H}`} fill={color} stroke="#cfe6f5" strokeWidth={6} strokeOpacity={0.6} />
		</svg>
	);
};

/** Rising steam puffs (anger). */
export const Steam: React.FC<{frame: number; start: number; x: number; y: number}> = ({frame, start, x, y}) => {
	if (frame < start) return null;
	return (
		<>
			{Array.from({length: 6}, (_, i) => {
				const t = ((frame - start + i * 6) % 36) / 36;
				const side = i % 2 ? 1 : -1;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: x + side * (90 + t * 60),
							top: y - t * 180,
							width: 50 + t * 50,
							height: 50 + t * 50,
							borderRadius: '50%',
							background: 'rgba(255,255,255,.85)',
							opacity: 1 - t,
							translate: '-50% -50%',
						}}
					/>
				);
			})}
		</>
	);
};
