import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Fish, Jonah, Ship, Sailor} from './components/Characters';
import {MapLayer} from './components/MapLayer';
import {GlowSlam, Watermark} from './components/Text';
import {Cam, toScreen} from './lib/camera';
import {sans, serif} from './lib/fonts';

/**
 * Instagram cover options for the Jonah reel (1080×1920). Everything important sits inside the centre
 * 1080×1440 band (y 240–1680), which is what the profile grid shows (3:4 crop).
 *   npx remotion still Cover-run out/cover-run.png   (also Cover-fish, Cover-furious)
 */
type Variant = 'run' | 'fish' | 'furious';

const NINEVEH: [number, number] = [43.15, 36.36];
const JOPPA: [number, number] = [34.75, 32.05];
const TARSHISH: [number, number] = [-6.95, 37.26];

const Kicker: React.FC<{children: React.ReactNode; y: number}> = ({children, y}) => (
	<div style={{position: 'absolute', top: y, left: 0, right: 0, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 46, letterSpacing: 6, color: '#ffd35c', textShadow: '0 3px 12px rgba(0,0,0,.9)'}}>
		{children}
	</div>
);

const Label: React.FC<{x: number; y: number; text: string; color: string}> = ({x, y, text, color}) => (
	<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', fontFamily: sans, fontWeight: 900, fontSize: 44, letterSpacing: 2, color: 'white', padding: '6px 18px', borderRadius: 12, background: color, boxShadow: '0 6px 16px rgba(0,0,0,.5)'}}>
		{text}
	</div>
);

const Arrow: React.FC<{from: {x: number; y: number}; to: {x: number; y: number}; color: string}> = ({from, to, color}) => {
	const a = Math.atan2(to.y - from.y, to.x - from.x);
	const h = 46;
	const p1 = {x: to.x - h * Math.cos(a - 0.5), y: to.y - h * Math.sin(a - 0.5)};
	const p2 = {x: to.x - h * Math.cos(a + 0.5), y: to.y - h * Math.sin(a + 0.5)};
	return (
		<svg width={1080} height={1920} style={{position: 'absolute', inset: 0, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,.6))'}}>
			<path d={`M${from.x} ${from.y} L${to.x} ${to.y}`} stroke={color} strokeWidth={16} strokeDasharray="34 18" strokeLinecap="round" />
			<path d={`M${to.x} ${to.y} L${p1.x} ${p1.y} L${p2.x} ${p2.y} Z`} fill={color} stroke={color} strokeWidth={6} strokeLinejoin="round" />
		</svg>
	);
};

export const Cover: React.FC<{variant: Variant}> = ({variant}) => {
	if (variant === 'run') {
		const cam: Cam = {lon: 17, lat: 36.5, z: 18};
		const n = toScreen(NINEVEH[0], NINEVEH[1], cam);
		const j = toScreen(JOPPA[0], JOPPA[1], cam);
		const t = toScreen(TARSHISH[0], TARSHISH[1], cam);
		return (
			<AbsoluteFill style={{background: '#0b2741', overflow: 'hidden'}}>
				<MapLayer cam={cam} dim={0.25} />
				<Arrow from={{x: j.x + 10, y: j.y - 40}} to={{x: n.x - 30, y: n.y + 10}} color="#ffd35c" />
				<Arrow from={{x: j.x - 40, y: j.y - 20}} to={{x: t.x + 60, y: t.y + 10}} color="#ff3b30" />
				<Label x={Math.min(900, n.x)} y={n.y - 70} text="NINEVEH" color="rgba(214,160,30,.92)" />
				<Label x={Math.max(150, t.x + 80)} y={t.y - 70} text="TARSHISH" color="rgba(214,58,44,.92)" />
				<div style={{position: 'absolute', left: j.x - 120, top: j.y + 330, translate: '-50% -100%'}}>
					<Jonah width={170} mood="worried" />
				</div>
				<Kicker y={300}>GOD SAID EAST.</Kicker>
				<GlowSlam text="He ran west" frame={60} start={0} end={1e9} y={470} size={150} color="#ff3b30" rotate={-3} />
				<div style={{position: 'absolute', top: 1380, left: 60, right: 60, textAlign: 'center', fontFamily: serif, fontWeight: 900, fontSize: 78, lineHeight: 1.05, color: 'white', textShadow: '0 4px 18px rgba(0,0,0,.95)'}}>
					Why did Jonah run?
				</div>
				<Watermark />
			</AbsoluteFill>
		);
	}
	if (variant === 'fish') {
		const cam: Cam = {lon: 30, lat: 33.5, z: 60};
		return (
			<AbsoluteFill style={{background: '#0b2741', overflow: 'hidden'}}>
				<MapLayer cam={cam} dim={0.45} />
				<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, rgba(30,90,140,.15), rgba(0,10,25,.65))'}} />
				<div style={{position: 'absolute', left: 540, top: 1000, translate: '-50% -50%', rotate: '-4deg'}}>
					<Fish width={980} open={1} style={{transform: 'scaleX(-1)'}} />
				</div>
				<div style={{position: 'absolute', left: 820, top: 860, translate: '-50% -100%', rotate: '24deg'}}>
					<Jonah width={110} mood="shout" />
				</div>
				<div style={{position: 'absolute', left: 230, top: 760, translate: '-50% -100%', rotate: '-6deg'}}>
					<Ship width={300}>
						<Sailor width={52} mood="worried" />
						<Sailor width={52} mood="worried" second flip color="#e0a43a" />
					</Ship>
				</div>
				<Kicker y={300}>3 DAYS. 3 NIGHTS.</Kicker>
				<GlowSlam text="Swallowed" frame={60} start={0} end={1e9} y={460} size={140} color="#3fa9ff" rotate={-3} />
				<div style={{position: 'absolute', top: 1380, left: 60, right: 60, textAlign: 'center', fontFamily: serif, fontWeight: 900, fontSize: 74, lineHeight: 1.05, color: 'white', textShadow: '0 4px 18px rgba(0,0,0,.95)'}}>
					The prophet who
					<br />
					ran from God
				</div>
				<Watermark />
			</AbsoluteFill>
		);
	}
	const cam: Cam = {lon: 43.15, lat: 36.0, z: 170};
	return (
		<AbsoluteFill style={{background: '#0b2741', overflow: 'hidden'}}>
			<MapLayer cam={cam} dim={0.4} blur={14} parchment={1} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(255,60,40,.18), rgba(0,0,0,.55))'}} />
			<div style={{position: 'absolute', left: 540, top: 1640, translate: '-50% -100%'}}>
				<Jonah width={520} mood="angry" />
			</div>
			<Kicker y={290}>GOD SPARED THE CITY.</Kicker>
			<GlowSlam text="Furious" frame={60} start={0} end={1e9} y={450} size={170} color="#ff3b30" rotate={-3} />
			<div style={{position: 'absolute', top: 645, left: 80, right: 80, textAlign: 'center', fontFamily: serif, fontWeight: 900, fontSize: 84, lineHeight: 1.08, color: 'white', textShadow: '0 4px 18px rgba(0,0,0,.95)'}}>
				Why?
			</div>
			<Watermark />
		</AbsoluteFill>
	);
};
