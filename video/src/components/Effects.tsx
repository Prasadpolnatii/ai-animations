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
/** Steam puffs from `start`; with `end` they fade out over 8 frames and stop. */
export const Steam: React.FC<{frame: number; start: number; end?: number; x: number; y: number}> = ({frame, start, end = 1e9, x, y}) => {
	if (frame < start || frame >= end) return null;
	const fadeOut = Math.min(1, (end - frame) / 8);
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
							opacity: (1 - t) * fadeOut,
							translate: '-50% -50%',
						}}
					/>
				);
			})}
		</>
	);
};

/**
 * Cloud fly-through wipe (reference transition). Peaks at frame `at`, fully covering the
 * frame for a few frames so a map-style switch can happen underneath it.
 */
/** How much a cloud wipe centred on `at` covers the frame (0..1). */
export const wipeCover = (frame: number, at: number, half = 9) =>
	interpolate(frame, [at - half, at - 2, at + 2, at + half], [0, 1, 1, 0], clamp);

export const CloudWipe: React.FC<{frame: number; at: number; half?: number}> = ({frame, at, half = 9}) => {
	if (frame < at - half || frame > at + half) return null;
	const t = (frame - (at - half)) / (2 * half); // 0..1 across the wipe
	const cover = interpolate(frame, [at - half, at - 2, at + 2, at + half], [0, 1, 1, 0], clamp);
	return (
		<div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
			{Array.from({length: 14}, (_, i) => {
				const size = 700 + rand(i + 3) * 900;
				const y = rand(i + 11) * (H + 400) - 200;
				const speed = 0.8 + rand(i + 21) * 0.6;
				const x = W + 600 - t * (W + 1400) * speed + (rand(i + 31) - 0.5) * 600;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: x,
							top: y,
							width: size,
							height: size * 0.7,
							translate: '-50% -50%',
							borderRadius: '50%',
							background: 'radial-gradient(closest-side, rgba(255,255,255,.95), rgba(240,244,250,.75) 55%, rgba(255,255,255,0))',
							opacity: cover,
						}}
					/>
				);
			})}
			<div style={{position: 'absolute', inset: 0, backgroundColor: `rgba(246,248,252,${Math.max(0, cover - 0.15)})`}} />
		</div>
	);
};

/** Foamy wake trailing a ship along the waterline (to the right = behind a west-bound ship). */
export const Wake: React.FC<{frame: number; x: number; y: number; strength?: number; length?: number}> = ({frame, x, y, strength = 1, length = 430}) => (
	<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
		{Array.from({length: 9}, (_, i) => {
			const d = ((i * (length / 9) + frame * (3 + strength * 3)) % length) / length; // 0 near ship → 1 far behind
			return (
				<ellipse
					key={i}
					cx={x + d * length}
					cy={y + Math.sin(i * 1.7 + frame * 0.2) * 6 * strength + d * 10}
					rx={(26 + d * 50) * (0.8 + strength * 0.4)}
					ry={(7 + d * 9) * (0.8 + strength * 0.4)}
					fill="white"
					opacity={(1 - d) * 0.75}
				/>
			);
		})}
		{/* bow spray */}
		<ellipse cx={x - 520 + 40} cy={y + 2} rx={30 + strength * 25} ry={8 + strength * 6} fill="white" opacity={0.55 + Math.sin(frame * 0.5) * 0.15} />
	</svg>
);

/** Expanding white rings on water (splash / surfacing). */
export const Ripples: React.FC<{frame: number; start: number; x: number; y: number; size?: number}> = ({frame, start, x, y, size = 1}) => {
	if (frame < start || frame > start + 30) return null;
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
			{[0, 6, 12].map((d) => {
				const t = interpolate(frame, [start + d, start + d + 18], [0, 1], clamp);
				return t > 0 ? (
					<ellipse key={d} cx={x} cy={y} rx={(20 + t * 160) * size} ry={(6 + t * 45) * size} fill="none" stroke="white" strokeWidth={8 * (1 - t) + 1} opacity={1 - t} />
				) : null;
			})}
			{interpolate(frame, [start, start + 3, start + 12], [0, 1, 0], clamp) > 0 ? (
				<g opacity={interpolate(frame, [start, start + 3, start + 12], [0, 1, 0], clamp)}>
					{[-60, -25, 0, 25, 60].map((dx, i) => (
						<ellipse key={i} cx={x + dx * size} cy={y - (30 + (i % 2) * 30) * size * interpolate(frame, [start, start + 10], [0.3, 1.2], clamp)} rx={10 * size} ry={22 * size} fill="white" />
					))}
				</g>
			) : null}
		</svg>
	);
};
