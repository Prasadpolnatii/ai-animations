import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {MapLayer} from '../components/MapLayer';
import {Region} from '../components/MapOverlays';
import {GlowSlam, Watermark} from '../components/Text';
import {Paul} from '../components/Characters';
import {Cam, toScreen} from '../lib/camera';
import {sans} from '../lib/fonts';
import regions from './regions.json';
import manifest from '../cast-manifest.json';

/**
 * Cover / thumbnail for the Shipwreck reel (1080×1920; text inside the 3:4 profile-grid band, y 240–1680).
 *   npx remotion still Cover-shipwreck renders/covers/cover-shipwreck.png  [--scale=2 for 4K]
 * The hook in one frame: Malta's glowing gold slab, the wreck on its shore, Paul braced in the storm, FEB 10.
 */
type LL = [number, number];
const MALTA = (regions as unknown as Record<string, LL[][]>).Malta;
const ST_PAULS_BAY: LL = [14.4, 35.955];
const DIMS = manifest as Record<string, number[]>;

const Art: React.FC<{name: string; width: number; style?: React.CSSProperties}> = ({name, width, style}) => {
	const d = DIMS[name] ?? [1, 1];
	return <Img src={staticFile(`cast/${name}.png`)} style={{display: 'block', width, height: (width * d[1]) / d[0], filter: 'drop-shadow(0 14px 18px rgba(0,0,0,.55))', ...style}} />;
};

export const ShipwreckCover: React.FC = () => {
	const cam: Cam = {lon: 14.42, lat: 35.85, z: 980, tilt: 32, bank: -10};
	const bay = toScreen(ST_PAULS_BAY[0], ST_PAULS_BAY[1], cam);
	const label = toScreen(14.47, 35.79, cam);
	return (
		<AbsoluteFill style={{background: '#0b2741', overflow: 'hidden'}}>
			<MapLayer cam={cam} dim={0.12} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 40%, rgba(0,0,0,.55) 100%)'}} />
			{/* Malta, fully drawn and popped up (frame well past the draw-on), glow at its pulse peak */}
			<Region cam={cam} rings={MALTA} color="#f2b233" line="#ffe9a8" frame={70} start={0} end={1e9} opacity={0.62} variant="draw" />
			<div style={{position: 'absolute', left: label.x + 40, top: label.y + 40, translate: '-50% -50%', fontFamily: sans, fontWeight: 900, fontSize: 64, letterSpacing: 5, color: 'white', textShadow: '0 3px 12px rgba(0,0,0,.95)'}}>MALTA</div>
			{/* the wreck on St Paul's Bay */}
			<div style={{position: 'absolute', left: bay.x - 150, top: bay.y + 10, translate: '-50% -100%', rotate: '3deg'}}>
				<Art name="ship_wreck" width={340} />
			</div>
			{/* FEB 10 */}
			<div style={{position: 'absolute', left: 850, top: 1270, translate: '-50% -50%', rotate: '-7deg'}}>
				<Art name="calendar" width={290} />
			</div>
			{/* Paul, braced against the storm */}
			<div style={{position: 'absolute', left: 230, top: 1665, translate: '-50% -100%'}}>
				<Paul width={300} mood="worried" />
			</div>
			<div style={{position: 'absolute', top: 290, left: 0, right: 0, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 52, letterSpacing: 6, color: '#ffd35c', textShadow: '0 3px 12px rgba(0,0,0,.95)'}}>
				276 ON BOARD. ZERO DIED.
			</div>
			<div style={{position: 'absolute', top: 392, left: 0, right: 0, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 74, letterSpacing: 1, color: 'white', textShadow: '0 4px 14px rgba(0,0,0,.95)', rotate: '-3deg'}}>
				WHY MALTA CELEBRATES
			</div>
			<GlowSlam text="A shipwreck" frame={60} start={0} end={1e9} y={485} size={150} color="#3fa9ff" rotate={-3} />
			<div style={{position: 'absolute', top: 1555, left: 850, translate: '-50% 0', padding: '10px 26px', borderRadius: 999, border: '4px solid #e8b94a', background: 'rgba(24,16,6,.82)', fontFamily: sans, fontWeight: 800, fontSize: 40, color: '#f6d27a', whiteSpace: 'nowrap'}}>
				ACTS 27–28
			</div>
			<Watermark />
		</AbsoluteFill>
	);
};
