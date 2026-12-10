import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Ship} from '../components/MedMap';
import {Storm} from '../components/Storm';
import {C, FONT_HEAD, FONT_UI, H, W} from '../theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const pop = Easing.bezier(0.34, 1.56, 0.64, 1);

export const HOOK_BEATS = {people: 2, days: 14, zero: 40, bible: 72};
export const HOOK_BOLTS = [0, 40, 88];

const Line: React.FC<{text: string; at: number; color: string; size: number; stamp?: boolean}> = ({text, at, color, size, stamp}) => {
	const f = useCurrentFrame();
	const p = interpolate(f, [at, at + (stamp ? 6 : 10)], [0, 1], {...clamp, easing: stamp ? Easing.out(Easing.cubic) : pop});
	return (
		<div
			style={{
				fontFamily: FONT_HEAD,
				fontSize: size,
				lineHeight: 1.05,
				color,
				textAlign: 'center',
				opacity: interpolate(p, [0, 0.3], [0, 1], clamp),
				scale: stamp ? interpolate(p, [0, 1], [3, 1]) : interpolate(p, [0, 1], [0.6, 1]),
				WebkitTextStroke: '12px #000',
				paintOrder: 'stroke fill',
				textShadow: '0 10px 0 rgba(0,0,0,0.6)',
			}}
		>
			{text}
		</div>
	);
};

const Waves: React.FC<{layer: number}> = ({layer}) => {
	const f = useCurrentFrame();
	const y0 = 1180 + layer * 150;
	const amp = 70 - layer * 12;
	const pts = Array.from({length: 25}, (_, j) => {
		const x = j * 50 - 50;
		const y = y0 + Math.sin(j * 0.55 + f / (9 - layer) + layer * 2) * amp + Math.sin(j * 1.3 - f / 6) * amp * 0.3;
		return `L${x},${y.toFixed(1)}`;
	}).join(' ');
	const shade = ['#0b2a45', '#082139', '#05182b', '#031020'][layer];
	return (
		<path d={`M-50,${H} ${pts} L${W + 50},${H} Z`} fill={shade} stroke="rgba(170,210,255,0.35)" strokeWidth={4} />
	);
};

export const HookScene: React.FC = () => {
	const f = useCurrentFrame();
	const enter = interpolate(f, [0, 10], [1.4, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const kick = interpolate(f, [HOOK_BEATS.zero, HOOK_BEATS.zero + 3, HOOK_BEATS.zero + 12], [0, 0.07, 0], clamp);
	const shake = f >= HOOK_BEATS.zero && f < HOOK_BEATS.zero + 12 ? Math.sin(f * 3.3) * 16 : Math.sin(f * 1.7) * 4;
	const exit = interpolate(f, [108, 120], [0, 1], clamp);
	const roll = Math.sin(f / 6) * 16;
	const heave = Math.sin(f / 8) * 40;
	const bible = interpolate(f, [HOOK_BEATS.bible, HOOK_BEATS.bible + 10], [0, 1], {...clamp, easing: pop});

	return (
		<AbsoluteFill style={{backgroundColor: '#020a14', opacity: 1 - exit * 0.9}}>
			<AbsoluteFill style={{scale: enter + kick + exit * 0.5, translate: `${shake}px 0px`}}>
				<svg width={W} height={H} style={{position: 'absolute'}}>
					<defs>
						<linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
							<stop offset="0%" stopColor="#0a1426" />
							<stop offset="60%" stopColor="#13284a" />
						</linearGradient>
					</defs>
					<rect width={W} height={H} fill="url(#sky)" />
					<Waves layer={0} />
					<g transform={`translate(${W / 2} ${1230 + heave}) rotate(${roll})`}>
						<Ship s={5.2} />
					</g>
					<Waves layer={1} />
					<Waves layer={2} />
					<Waves layer={3} />
				</svg>
			</AbsoluteFill>

			<Storm intensity={0.9} bolts={HOOK_BOLTS} />

			<div
				style={{
					position: 'absolute',
					top: 150,
					width: '100%',
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					gap: 8,
					padding: '0 60px',
					boxSizing: 'border-box',
				}}
			>
				<Line at={HOOK_BEATS.people} text="276 PEOPLE" color="#fff" size={130} />
				<Line at={HOOK_BEATS.days} text="14 DAYS LOST AT SEA" color="#fff" size={96} />
				<Line at={HOOK_BEATS.zero} text="ZERO DEATHS" color={C.yellow} size={160} stamp />
			</div>

			<div
				style={{
					position: 'absolute',
					top: 1470,
					width: '100%',
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					opacity: bible,
					scale: interpolate(bible, [0, 1], [0.5, 1]),
				}}
			>
				<div
					style={{
						fontFamily: FONT_HEAD,
						fontSize: 84,
						color: '#000',
						background: C.gold,
						padding: '10px 40px',
						borderRadius: 16,
						boxShadow: '0 0 60px rgba(232,184,96,0.6)',
					}}
				>
					AND IT&apos;S IN THE BIBLE
				</div>
				<div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 40, letterSpacing: 10, color: C.gold, marginTop: 18, textShadow: '0 3px 0 #000'}}>
					ACTS 27
				</div>
			</div>
		</AbsoluteFill>
	);
};
