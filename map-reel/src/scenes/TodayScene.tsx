import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {MedMap} from '../components/MedMap';
import {P} from '../geo';
import {C, FONT_HEAD, FONT_UI} from '../theme';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const pop = Easing.bezier(0.34, 1.56, 0.64, 1);

export const TodayScene: React.FC = () => {
	const f = useCurrentFrame();
	const scale = interpolate(f, [0, 120], [90000, 120000], clamp);
	const card = interpolate(f, [10, 22], [0, 1], {...clamp, easing: pop});
	const flip = interpolate(f, [22, 34], [90, 0], {...clamp, easing: Easing.out(Easing.back(2))});
	const enter = interpolate(f, [0, 10], [0, 1], clamp);

	return (
		<AbsoluteFill style={{opacity: enter}}>
			<MedMap
				lon={P.malta[0] - 0.01}
				lat={P.malta[1] - 0.04}
				scale={scale}
				routes={[]}
				pins={[{at: P.malta, o: 1, color: C.red}]}
				labels={[
					{text: "ST PAUL'S BAY", at: P.malta, o: interpolate(f, [16, 28], [0, 1], clamp), dy: 70, size: 56, color: C.yellow},
					{text: 'MALTA', at: [14.47, 35.86], o: 1, dy: 60, size: 90, color: C.gold},
				]}
			/>
			{/* calendar card */}
			<div style={{position: 'absolute', top: 170, width: '100%', display: 'flex', justifyContent: 'center', opacity: card, scale: interpolate(card, [0, 1], [0.5, 1])}}>
				<div style={{width: 300, borderRadius: 26, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.7)', perspective: 600}}>
					<div style={{background: C.red, color: '#fff', fontFamily: FONT_UI, fontWeight: 800, fontSize: 44, textAlign: 'center', padding: '12px 0', letterSpacing: 6}}>
						FEB
					</div>
					<div
						style={{
							background: '#fff',
							color: '#111',
							fontFamily: FONT_HEAD,
							fontSize: 170,
							lineHeight: 1.1,
							textAlign: 'center',
							rotate: `x ${flip}deg`,
							transformOrigin: 'top',
						}}
					>
						10
					</div>
				</div>
			</div>
		</AbsoluteFill>
	);
};
