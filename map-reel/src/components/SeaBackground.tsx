import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, H, W} from '../theme';

// Dark nautical-chart background: drifting grid, slow wave lines, vignette.
export const SeaBackground: React.FC = () => {
	const f = useCurrentFrame();
	const gx = (f * 0.6) % 120;
	return (
		<AbsoluteFill style={{backgroundColor: C.sea}}>
			<svg width={W} height={H}>
				<defs>
					<pattern id="grid" width={120} height={120} patternUnits="userSpaceOnUse" x={gx} y={gx * 0.5}>
						<path d="M120 0 L0 0 0 120" fill="none" stroke={C.seaLine} strokeWidth={2} />
					</pattern>
					<radialGradient id="sea-vig" cx="50%" cy="45%" r="75%">
						<stop offset="50%" stopColor="#000" stopOpacity="0" />
						<stop offset="100%" stopColor="#000" stopOpacity="0.8" />
					</radialGradient>
				</defs>
				<rect width={W} height={H} fill="url(#grid)" />
				{Array.from({length: 14}).map((_, k) => {
					const y = 80 + k * 135;
					const ph = f / 20 + k;
					const d = Array.from({length: 13})
						.map((__, j) => {
							const x = j * 90;
							return `${j ? 'L' : 'M'}${x},${y + Math.sin(ph + j * 0.8) * 10}`;
						})
						.join(' ');
					return <path key={k} d={d} fill="none" stroke="rgba(120,190,255,0.07)" strokeWidth={3} />;
				})}
				<rect width={W} height={H} fill="url(#sea-vig)" />
			</svg>
		</AbsoluteFill>
	);
};
