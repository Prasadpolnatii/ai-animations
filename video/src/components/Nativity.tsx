import React from 'react';
import {Img, staticFile} from 'remotion';
import {castFile} from './Characters';
import {hebrew, sans, serif} from '../lib/fonts';
import walkManifest from '../cast-manifest.json';

// Props for the Christmas reel. Each has a PNG slot in public/cast/ (manger, coin, decree, bethlehem, bread)
// and a simple built-in stand-in until the art arrives.
const INK = '#2a1c12';

/** Hebrew text, isolated right-to-left so the letters never reverse: one string, dir="rtl", bidi isolate. */
export const HebrewWord: React.FC<{text: string; size: number; color?: string; style?: React.CSSProperties}> = ({text, size, color = '#ffe29a', style}) => (
	<span
		dir="rtl"
		lang="he"
		style={{
			unicodeBidi: 'isolate',
			direction: 'rtl',
			fontFamily: hebrew,
			fontWeight: 900,
			fontSize: size,
			color,
			whiteSpace: 'nowrap',
			textShadow: '0 4px 18px rgba(0,0,0,.85), 0 0 30px rgba(255,200,90,.45)',
			...style,
		}}
	>
		{text}
	</span>
);

/** Augustus's denarius. The legend is always drawn in code (generated coin art has no letters). */
export const Coin: React.FC<{size?: number}> = ({size = 300}) => {
	const file = castFile('coin');
	const r = size / 2;
	return (
		<div style={{position: 'relative', width: size, height: size, filter: 'drop-shadow(0 10px 14px rgba(0,0,0,.55))'}}>
			{file ? (
				<Img src={staticFile(file)} style={{position: 'absolute', inset: 0, width: size, height: size, objectFit: 'contain'}} />
			) : (
				<svg width={size} height={size} viewBox="0 0 200 200" style={{position: 'absolute', inset: 0}}>
					<defs>
						<radialGradient id="silver" cx="40%" cy="35%" r="70%">
							<stop offset="0" stopColor="#f4f4f2" />
							<stop offset="0.6" stopColor="#b9bcbf" />
							<stop offset="1" stopColor="#7d8186" />
						</radialGradient>
					</defs>
					<circle cx={100} cy={100} r={96} fill="url(#silver)" stroke="#5f6368" strokeWidth={4} />
					<circle cx={100} cy={100} r={78} fill="none" stroke="rgba(60,60,60,.35)" strokeWidth={2} strokeDasharray="3 4" />
					{/* laureate head in profile (stand-in) */}
					<path d="M78 140 Q70 112 84 92 Q86 70 106 62 Q128 58 134 80 Q138 92 132 98 L138 108 L130 110 Q132 122 122 126 L120 140 Z" fill="#9ea2a6" stroke="#5f6368" strokeWidth={3} />
					<path d="M86 84 Q104 60 132 74" fill="none" stroke="#6f8f4a" strokeWidth={6} strokeDasharray="6 5" />
				</svg>
			)}
			{/* legend around the rim: CAESAR AVGVSTVS DIVI F */}
			<svg width={size} height={size} viewBox="0 0 200 200" style={{position: 'absolute', inset: 0}}>
				<defs>
					<path id="rim" d="M 100 100 m -82 0 a 82 82 0 1 1 164 0 a 82 82 0 1 1 -164 0" />
				</defs>
				<text fontFamily={serif} fontWeight={900} fontSize={15} letterSpacing={2} fill="#3d3f42">
					<textPath href="#rim" startOffset="2%">
						CAESAR · AVGVSTVS · DIVI · F
					</textPath>
				</text>
			</svg>
			<div style={{position: 'absolute', left: r, top: size + 18, translate: '-50% 0', fontFamily: sans, fontWeight: 900, fontSize: size * 0.13, color: 'white', whiteSpace: 'nowrap', textShadow: '0 3px 10px rgba(0,0,0,.9)'}}>
				DIVI FILIUS = <span style={{color: '#ffd35c'}}>“son of a god”</span>
			</div>
		</div>
	);
};

/** Rolled decree with a red wax seal. */
export const Decree: React.FC<{width?: number}> = ({width = 220}) => {
	const file = castFile('decree');
	if (file) return <Img src={staticFile(file)} style={{display: 'block', width, height: 'auto', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.5))'}} />;
	return (
		<svg width={width} height={width * 0.62} viewBox="0 0 220 136" style={{overflow: 'visible', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.5))'}}>
			<rect x={22} y={14} width={176} height={108} rx={6} fill="#f1e2bd" stroke={INK} strokeWidth={4} />
			{[34, 50, 66, 82].map((y) => (
				<path key={y} d={`M40 ${y} H${y === 82 ? 130 : 180}`} stroke="rgba(80,50,20,.45)" strokeWidth={5} strokeLinecap="round" />
			))}
			<rect x={8} y={8} width={22} height={120} rx={11} fill="#d8c08c" stroke={INK} strokeWidth={4} />
			<rect x={190} y={8} width={22} height={120} rx={11} fill="#d8c08c" stroke={INK} strokeWidth={4} />
			<circle cx={160} cy={104} r={15} fill="#b8322a" stroke={INK} strokeWidth={3} />
			<path d="M156 116 L150 134 M164 116 L170 134" stroke="#b8322a" strokeWidth={5} strokeLinecap="round" />
		</svg>
	);
};

/** The manger: a stone feeding trough, the swaddled baby as a bundle of light (never a face). */
export const Manger: React.FC<{width?: number; glow?: number}> = ({width = 420, glow = 1}) => {
	const file = castFile('manger');
	const h = width * 0.66;
	return (
		<div style={{position: 'relative', width, height: h}}>
			<div
				style={{
					position: 'absolute',
					left: '50%',
					top: '40%',
					width: width * 1.6,
					height: width * 1.6,
					translate: '-50% -50%',
					background: `radial-gradient(circle, rgba(255,214,120,${0.75 * glow}) 0%, rgba(255,190,80,${0.3 * glow}) 30%, rgba(255,170,60,0) 62%)`,
				}}
			/>
			{file ? (
				<Img src={staticFile(file)} style={{position: 'absolute', inset: 0, width, height: h, objectFit: 'contain', filter: 'drop-shadow(0 10px 12px rgba(0,0,0,.5))'}} />
			) : (
				<svg width={width} height={h} viewBox="0 0 300 198" style={{position: 'absolute', inset: 0, overflow: 'visible', filter: 'drop-shadow(0 10px 12px rgba(0,0,0,.5))'}}>
					<path d="M30 70 L270 70 L250 170 L50 170 Z" fill="#a69a86" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
					<path d="M44 92 H256 M50 120 H250 M56 148 H244" stroke="rgba(0,0,0,.18)" strokeWidth={5} />
					<path d="M26 72 Q60 40 96 66 Q120 36 150 62 Q182 34 206 64 Q238 40 274 72 Z" fill="#e0b85a" stroke="#8a6a22" strokeWidth={3} />
					{/* swaddled bundle, no face */}
					<ellipse cx={150} cy={56} rx={58} ry={24} fill="#fffaf0" stroke="#d9cfb8" strokeWidth={3} />
					<path d="M104 52 Q150 30 196 52 M112 64 Q150 48 190 64" fill="none" stroke="#e8dfcc" strokeWidth={4} />
				</svg>
			)}
		</div>
	);
};

/** Bethlehem: a small hilltop village. */
export const Village: React.FC<{width?: number; glow?: number}> = ({width = 300, glow = 0}) => {
	const file = castFile('bethlehem');
	const filter = glow ? `drop-shadow(0 0 ${28 * glow}px rgba(255,215,100,${glow}))` : 'drop-shadow(0 10px 10px rgba(0,0,0,.5))';
	if (file) return <Img src={staticFile(file)} style={{display: 'block', width, height: 'auto', filter}} />;
	return (
		<svg width={width} height={width * 0.55} viewBox="0 0 300 165" style={{overflow: 'visible', filter}}>
			<path d="M0 165 Q70 70 150 64 Q230 70 300 165 Z" fill="#b59b6c" stroke={INK} strokeWidth={4} />
			{[
				[70, 102, 34, 26],
				[104, 86, 40, 30],
				[146, 74, 38, 34],
				[186, 88, 36, 28],
				[120, 112, 34, 24],
				[164, 110, 40, 26],
				[208, 112, 30, 22],
			].map(([x, y, w, h], i) => (
				<g key={i}>
					<rect x={x} y={y} width={w} height={h} fill="#e9dcc0" stroke={INK} strokeWidth={3} />
					<rect x={x + w * 0.4} y={y + h * 0.35} width={w * 0.2} height={h * 0.3} fill="#ffcf6a" />
				</g>
			))}
		</svg>
	);
};

/** A round loaf ("House of Bread"). */
export const Bread: React.FC<{width?: number}> = ({width = 200}) => {
	const file = castFile('bread');
	if (file) return <Img src={staticFile(file)} style={{display: 'block', width, height: 'auto', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.5))'}} />;
	return (
		<svg width={width} height={width * 0.7} viewBox="0 0 200 140" style={{overflow: 'visible', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.5))'}}>
			<ellipse cx={100} cy={84} rx={92} ry={50} fill="#c7863f" stroke={INK} strokeWidth={5} />
			<ellipse cx={100} cy={72} rx={80} ry={38} fill="#dda25a" />
			<path d="M54 64 Q80 50 100 64 Q120 50 146 64" fill="none" stroke="#8a5320" strokeWidth={6} strokeLinecap="round" />
		</svg>
	);
};

/** Roman road (cast/roman_road.png): a stage for the Rome scenes. Nothing is drawn without the PNG. */
export const RomanRoad: React.FC<{width?: number; style?: React.CSSProperties}> = ({width = 1000, style}) => {
	const file = castFile('roman_road');
	if (!file) return null;
	return <Img src={staticFile(file)} style={{display: 'block', width, height: 'auto', filter: 'drop-shadow(0 14px 16px rgba(0,0,0,.55))', ...style}} />;
};

/**
 * Joseph and Mary walking (cast/walk_1..5.png, registered by tools/walk_align.py): cycles the poses ~8 a second
 * with a small step bob. Sized like the other cut-outs (standing adult = 1.7 × width). Faces right.
 * Without the PNGs it falls back to `fallback`.
 */
export const WalkCycle: React.FC<{frame: number; width?: number; flip?: boolean; prefix?: string; fallback?: React.ReactNode}> = ({frame, width = 135, flip, prefix = 'walk', fallback = null}) => {
	const files = [1, 2, 3, 4, 5].map((i) => castFile(`${prefix}_${i}`));
	if (files.some((f) => !f)) return <>{fallback}</>;
	const i = Math.floor(frame / 4) % files.length;
	const dims = (walkManifest as Record<string, number[]>)[`${prefix}_${i + 1}`];
	const s = (1.7 * width) / 1000;
	const bob = Math.abs(Math.sin((frame / 4) * Math.PI)) * 3;
	return (
		<Img
			src={staticFile(files[i] as string)}
			style={{
				display: 'block',
				width: dims[0] * s,
				height: dims[1] * s,
				translate: `0 ${-bob}px`,
				transform: flip ? 'scaleX(-1)' : undefined,
				filter: 'drop-shadow(0 8px 8px rgba(0,0,0,.35))',
			}}
		/>
	);
};

/** Herod's fortress (cast/herodium.png): cone hill with the round fortress on top. `dead` 0..1 drains its colour. */
export const Fortress: React.FC<{width?: number; dead?: number}> = ({width = 460, dead = 0}) => {
	const file = castFile('herodium');
	const filter = `grayscale(${dead}) brightness(${1 - 0.35 * dead}) drop-shadow(0 14px 16px rgba(0,0,0,.55))`;
	if (file) return <Img src={staticFile(file)} style={{display: 'block', width, height: 'auto', filter}} />;
	return (
		<svg width={width} height={width * 0.62} viewBox="0 0 300 186" style={{overflow: 'visible', filter}}>
			<path d="M10 186 L112 46 L188 46 L290 186 Z" fill="#c9a56e" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
			<path d="M60 186 L118 70 M240 186 L182 70" stroke="rgba(0,0,0,.18)" strokeWidth={6} />
			<path d="M146 186 L146 60" stroke="#e8d9b8" strokeWidth={8} strokeDasharray="6 6" />
			<rect x={108} y={22} width={84} height={30} rx={4} fill="#d9c08f" stroke={INK} strokeWidth={4} />
			<rect x={100} y={8} width={20} height={44} rx={3} fill="#cdb07a" stroke={INK} strokeWidth={4} />
			<rect x={180} y={14} width={18} height={38} rx={3} fill="#cdb07a" stroke={INK} strokeWidth={4} />
			<rect x={140} y={-6} width={22} height={58} rx={3} fill="#cdb07a" stroke={INK} strokeWidth={4} />
		</svg>
	);
};

/** The Magi caravan (cast/magi.png), walking to the viewer's left. */
export const Magi: React.FC<{width?: number}> = ({width = 260}) => {
	const file = castFile('magi');
	if (file) return <Img src={staticFile(file)} style={{display: 'block', width, height: 'auto', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.5))'}} />;
	return (
		<svg width={width} height={width * 0.45} viewBox="0 0 260 117" style={{overflow: 'visible', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.5))'}}>
			{[0, 80, 160].map((x, i) => (
				<g key={x} transform={`translate(${x} 0)`}>
					<path d="M8 70 Q18 40 40 52 Q58 34 70 56 L70 100 M24 70 L22 112 M56 70 L58 112" fill="#b48a52" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
					<path d="M8 70 Q2 56 10 46" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
					<circle cx={42} cy={30} r={11} fill="#e6b48a" stroke={INK} strokeWidth={3} />
					<path d="M31 24 L42 4 L53 24 Z" fill={['#2f5fb0', '#b8322a', '#d9a520'][i]} stroke={INK} strokeWidth={3} />
				</g>
			))}
		</svg>
	);
};

/** A smug pig (cast/pig.png). */
export const Pig: React.FC<{width?: number}> = ({width = 220}) => {
	const file = castFile('pig');
	if (file) return <Img src={staticFile(file)} style={{display: 'block', width, height: 'auto', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.45))'}} />;
	return (
		<svg width={width} height={width * 0.7} viewBox="0 0 200 140" style={{overflow: 'visible', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.45))'}}>
			<ellipse cx={100} cy={78} rx={78} ry={46} fill="#f2a5b3" stroke={INK} strokeWidth={5} />
			{[50, 80, 120, 150].map((x) => (
				<rect key={x} x={x - 7} y={110} width={14} height={26} rx={5} fill="#e48f9f" stroke={INK} strokeWidth={4} />
			))}
			<circle cx={168} cy={62} r={30} fill="#f2a5b3" stroke={INK} strokeWidth={5} />
			<ellipse cx={190} cy={70} rx={13} ry={10} fill="#e48f9f" stroke={INK} strokeWidth={4} />
			<path d="M160 50 L166 52 M176 50 L182 52" stroke={INK} strokeWidth={4} strokeLinecap="round" />
			<path d="M154 36 L160 18 L172 34 Z" fill="#e48f9f" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
			<path d="M22 70 Q8 60 16 50 Q24 44 18 36" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
		</svg>
	);
};
