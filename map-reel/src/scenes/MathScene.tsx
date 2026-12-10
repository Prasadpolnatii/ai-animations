import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {C, FONT_HEAD, FONT_UI, H, W} from '../theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const pop = Easing.bezier(0.34, 1.56, 0.64, 1);

// James Smith of Jordanhill, "The Voyage and Shipwreck of St. Paul" (1848):
// Cauda -> Malta ~476 miles, a ship lying-to in a gale drifts ~36 miles a day -> ~13 days.
export const MATH_BEATS = {miles: 20, rate: 50, result: 85, bible: 120, match: 150};

const Row: React.FC<{at: number; children: React.ReactNode; note?: string}> = ({at, children, note}) => {
	const f = useCurrentFrame();
	const p = interpolate(f, [at, at + 10], [0, 1], {...clamp, easing: pop});
	return (
		<div style={{opacity: interpolate(p, [0, 0.3], [0, 1], clamp), translate: `${interpolate(p, [0, 1], [-80, 0])}px 0px`, textAlign: 'center'}}>
			<div style={{fontFamily: FONT_HEAD, fontSize: 120, lineHeight: 1, color: '#fff', textShadow: '0 6px 0 #000'}}>{children}</div>
			{note && <div style={{fontFamily: FONT_UI, fontWeight: 600, fontSize: 32, color: '#b9c7d6', marginTop: 6, letterSpacing: 2}}>{note}</div>}
		</div>
	);
};

export const MathScene: React.FC = () => {
	const f = useCurrentFrame();
	const days = interpolate(f, [MATH_BEATS.result, MATH_BEATS.result + 20], [0, 13.2], clamp);
	const match = interpolate(f, [MATH_BEATS.match, MATH_BEATS.match + 10], [0, 1], {...clamp, easing: pop});
	const bible = interpolate(f, [MATH_BEATS.bible, MATH_BEATS.bible + 10], [0, 1], {...clamp, easing: pop});
	const enter = interpolate(f, [0, 12], [0, 1], clamp);
	const exit = interpolate(f, [228, 240], [1, 0], clamp);

	return (
		<AbsoluteFill style={{backgroundColor: C.bg, opacity: Math.min(enter, exit)}}>
			{/* parchment grid */}
			<svg width={W} height={H} style={{position: 'absolute', opacity: 0.5}}>
				<defs>
					<pattern id="mgrid" width={60} height={60} patternUnits="userSpaceOnUse" x={f * 0.5}>
						<path d="M60 0 L0 0 0 60" fill="none" stroke="rgba(232,184,96,0.12)" strokeWidth={2} />
					</pattern>
				</defs>
				<rect width={W} height={H} fill="url(#mgrid)" />
			</svg>

			<div style={{position: 'absolute', top: 170, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34}}>
				<div style={{fontFamily: FONT_UI, fontWeight: 800, fontSize: 30, letterSpacing: 8, color: C.gold}}>JAMES SMITH · 1848</div>
				<Row at={MATH_BEATS.miles} note="CAUDA → MALTA">476 MILES</Row>
				<Row at={MATH_BEATS.rate} note="DRIFT OF A SHIP IN A GALE">÷ 36 / DAY</Row>
				<div style={{width: 700, height: 8, background: C.gold, borderRadius: 4, scale: `${interpolate(f, [MATH_BEATS.result - 8, MATH_BEATS.result], [0, 1], clamp)} 1`}} />
				<div
					style={{
						fontFamily: FONT_HEAD,
						fontSize: 170,
						lineHeight: 1,
						color: C.yellow,
						opacity: f >= MATH_BEATS.result ? 1 : 0,
						textShadow: '0 8px 0 #000, 0 0 50px rgba(255,210,63,0.4)',
						fontVariantNumeric: 'tabular-nums',
					}}
				>
					≈ {days.toFixed(1)} DAYS
				</div>
				<div
					style={{
						opacity: bible,
						scale: interpolate(bible, [0, 1], [0.6, 1]),
						display: 'flex',
						alignItems: 'center',
						gap: 26,
						background: 'rgba(232,184,96,0.12)',
						border: `4px solid ${C.gold}`,
						borderRadius: 20,
						padding: '18px 34px',
					}}
				>
					<div style={{fontFamily: FONT_HEAD, fontSize: 64, color: '#fff'}}>BIBLE: “THE 14TH NIGHT”</div>
					<svg width={90} height={90} viewBox="0 0 90 90" style={{scale: match, opacity: match}}>
						<circle cx={45} cy={45} r={42} fill={C.green} />
						<path d="M24 46 L39 61 L67 31" stroke="#fff" strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
					</svg>
				</div>
				<div style={{fontFamily: FONT_UI, fontWeight: 600, fontSize: 30, color: C.gold, letterSpacing: 4, opacity: bible}}>ACTS 27:27</div>
			</div>
		</AbsoluteFill>
	);
};
