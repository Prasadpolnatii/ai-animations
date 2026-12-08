import React from 'react';
import {AbsoluteFill} from 'remotion';
import {MapLayer} from '../components/MapLayer';
import {Pin} from '../components/MapOverlays';
import {GlowSlam, Watermark} from '../components/Text';
import {Herod} from '../components/Characters';
import {Fortress} from '../components/Nativity';
import {Area} from '../bethlehem/BethlehemReel';
import {Cam, toScreen} from '../lib/camera';
import {sans} from '../lib/fonts';
import {BETHLEHEM} from './HerodReel';

/**
 * Cover for the Herod Short (1080×1920; text inside the 3:4 profile-grid band, y 240–1680).
 *   npx remotion still Cover-herod out/cover-herod.png [--scale=2 for 4K]
 * The contrast from the reel's hook: a huge fortress, a tiny Bethlehem, "5 KM" between them.
 */
export const HerodCover: React.FC = () => {
	const cam: Cam = {lon: 35.22, lat: 31.66, z: 620, tilt: 30, bank: -8};
	const b = toScreen(BETHLEHEM[0], BETHLEHEM[1], cam);
	const f = {x: b.x + 250, y: b.y + 620}; // fortress foot, down-right (it lies south-east of Bethlehem)
	const a = {x: f.x - 170, y: f.y - 250};
	return (
		<AbsoluteFill style={{background: '#0b2741', overflow: 'hidden'}}>
			<MapLayer cam={cam} dim={0.18} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 40%, rgba(0,0,0,.55) 100%)'}} />
			<Area cam={cam} name="Judea" frame={60} start={0} end={1e9} label={false} />
			<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				<path d={`M${a.x} ${a.y} L${b.x} ${b.y}`} stroke="#ffd35c" strokeWidth={10} strokeDasharray="24 16" strokeLinecap="round" style={{filter: 'drop-shadow(0 3px 6px rgba(0,0,0,.8))'}} />
			</svg>
			<Pin cam={cam} at={BETHLEHEM} label="BETHLEHEM" color="#e0a42a" frame={60} start={0} end={1e9} />
			<div style={{position: 'absolute', left: (a.x + b.x) / 2 - 130, top: (a.y + b.y) / 2, translate: '-50% -50%', padding: '10px 28px', borderRadius: 999, border: '5px solid #ffd35c', background: 'rgba(20,14,6,.82)', fontFamily: sans, fontWeight: 900, fontSize: 64, color: '#ffd35c'}}>5 KM</div>
			<div style={{position: 'absolute', left: f.x, top: f.y + 40, translate: '-50% -100%'}}>
				<Fortress width={560} />
			</div>
			<div style={{position: 'absolute', left: f.x, top: f.y + 54, translate: '-50% 0', fontFamily: sans, fontWeight: 900, fontSize: 46, letterSpacing: 3, color: 'white', textShadow: '0 3px 10px rgba(0,0,0,.95)', whiteSpace: 'nowrap'}}>HEROD&apos;S FORTRESS</div>
			<div style={{position: 'absolute', left: 200, top: 1660, translate: '-50% -100%'}}>
				<Herod width={300} mood="worried" />
			</div>
			<div style={{position: 'absolute', top: 290, left: 0, right: 0, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 50, letterSpacing: 6, color: '#ffd35c', textShadow: '0 3px 12px rgba(0,0,0,.95)'}}>
				HE KILLED HIS OWN SONS.
			</div>
			<GlowSlam text="Terrified of a baby" frame={60} start={0} end={1e9} y={430} size={104} color="#ff3b30" rotate={-3} />
			<Watermark />
		</AbsoluteFill>
	);
};
