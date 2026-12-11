import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {GlobeBorders, GlobeCountries, GlobePin, GlobeSurface} from '../components/Globe';

/** Dev check of the globe engine: npx remotion still GlobeTest out/globe.png --frame=N */
export const GlobeTest: React.FC = () => {
	const frame = useCurrentFrame();
	const cam = frame < 30 ? {lon: 40, lat: 35, r: 520} : {lon: 30, lat: 45, r: 1400};
	return (
		<AbsoluteFill style={{background: '#02040a'}}>
			<GlobeSurface cam={cam} />
			<GlobeBorders cam={cam} />
			<GlobeCountries cam={cam} names={['Russia', 'Serbia', 'Georgia', 'Ethiopia', 'Egypt']} color="#e0322b" frame={60} start={0} />
			<GlobePin cam={cam} at={[37.6, 55.75]} flag="russia" label="Russia" frame={60} start={0} />
			<GlobePin cam={cam} at={[44.8, 41.7]} flag="georgia" frame={60} start={0} />
			<GlobePin cam={cam} at={[38.7, 9.0]} flag="ethiopia" frame={60} start={0} />
		</AbsoluteFill>
	);
};
