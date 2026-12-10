import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {SeaBackground} from '../components/SeaBackground';
import {C, FONT_HEAD, FONT_UI} from '../theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const pop = Easing.bezier(0.34, 1.56, 0.64, 1);

export const CtaScene: React.FC = () => {
	const f = useCurrentFrame();
	const a = interpolate(f, [0, 12], [0, 1], {...clamp, easing: pop});
	const b = interpolate(f, [10, 22], [0, 1], {...clamp, easing: pop});
	const c = interpolate(f, [22, 34], [0, 1], {...clamp, easing: pop});
	const pulse = 1 + 0.04 * Math.sin(f / 3);
	const fadeOut = interpolate(f, [80, 90], [1, 0], clamp);

	return (
		<AbsoluteFill style={{opacity: fadeOut}}>
			<SeaBackground />
			<AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: 40}}>
				{/* open book with a route on it */}
				<svg width={300} height={220} viewBox="-150 -110 300 220" style={{scale: a, translate: `0px ${Math.sin(f / 6) * 10}px`}}>
					<path d="M0,-80 Q-70,-110 -140,-80 L-140,90 Q-70,60 0,90 Z" fill="#f2e6c9" stroke="#000" strokeWidth={6} />
					<path d="M0,-80 Q70,-110 140,-80 L140,90 Q70,60 0,90 Z" fill="#efe0bd" stroke="#000" strokeWidth={6} />
					<path d="M-110,40 Q-80,-40 -40,0 T30,-20 T110,-50" fill="none" stroke={C.red} strokeWidth={6} strokeDasharray="10 10" strokeDashoffset={-f * 2} />
					<circle cx={110} cy={-50} r={12} fill={C.red} />
				</svg>
				<div
					style={{
						fontFamily: FONT_HEAD,
						fontSize: 110,
						color: '#fff',
						textAlign: 'center',
						lineHeight: 1.05,
						opacity: b,
						scale: interpolate(b, [0, 1], [0.6, 1]),
						WebkitTextStroke: '12px #000',
						paintOrder: 'stroke fill',
					}}
				>
					MORE HIDDEN
					<br />
					<span style={{color: C.yellow}}>BIBLE MAPS</span>
				</div>
				<div
					style={{
						fontFamily: FONT_UI,
						fontWeight: 800,
						fontSize: 56,
						color: '#000',
						background: C.yellow,
						padding: '22px 70px',
						borderRadius: 999,
						letterSpacing: 4,
						opacity: c,
						scale: interpolate(c, [0, 1], [0.4, 1]) * pulse,
						boxShadow: '0 0 60px rgba(255,210,63,0.5)',
					}}
				>
					FOLLOW FOR MORE →
				</div>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
