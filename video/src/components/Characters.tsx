import React from 'react';
import {getStaticFiles, Img, staticFile} from 'remotion';
import {sans} from '../lib/fonts';
import manifest from '../cast-manifest.json';

// ---------------------------------------------------------------------------------------------
// Drop-in artwork: put transparent PNGs in public/cast/ (names in CAST.md) and they replace the
// built-in SVG drawings automatically. Lookup order: <key>_<mood>.png → <key>.png → SVG fallback.
// ---------------------------------------------------------------------------------------------
let FILES: Set<string> | null = null;
const has = (name: string) => {
	if (!FILES) FILES = new Set(getStaticFiles().map((f) => f.name));
	return FILES.has(name);
};
/** First existing `cast/<key>.png` among the candidates, else null. */
export const castFile = (...keys: (string | undefined)[]) => {
	for (const k of keys) if (k && has(`cast/${k}.png`)) return `cast/${k}.png`;
	return null;
};

// tools/cast_prep.py normalises every cut-out so a STANDING adult is 1000 px tall and records each file's
// size here. Sizing from it (instead of the file's own width) keeps every character and pose at one scale:
// a kneeling figure is simply shorter, a waist-up crop shorter still.
const MANIFEST: Record<string, number[]> = manifest;
/** A standing adult is this many × the `width` prop tall on screen. */
const STANDING_PER_WIDTH = 1.7;

/** Nearest moods to fall back to when a person has no PNG for the requested one. */
const MOOD_ORDER: Record<Mood, Mood[]> = {
	neutral: ['neutral', 'happy', 'worried', 'sad', 'angry', 'shout'],
	happy: ['happy', 'neutral', 'worried', 'sad', 'shout', 'angry'],
	worried: ['worried', 'sad', 'neutral', 'shout', 'angry', 'happy'],
	sad: ['sad', 'worried', 'neutral', 'angry', 'shout', 'happy'],
	angry: ['angry', 'shout', 'worried', 'sad', 'neutral', 'happy'],
	shout: ['shout', 'angry', 'worried', 'neutral', 'sad', 'happy'],
};

/**
 * PNG for the first person in `people` that has any artwork: the mood asked for, then `<person>.png`, then
 * that person's nearest other mood. Returns the file and which person it came from, or null (→ SVG).
 */
export const castPick = (people: string[], mood: Mood = 'neutral') => {
	for (const [i, p] of people.entries()) {
		const order = MOOD_ORDER[mood];
		const file = castFile(`${p}_${order[0]}`, p, ...order.slice(1).map((m) => `${p}_${m}`));
		if (file) return {file, person: i};
	}
	return null;
};

/** A cut-out PNG, bottom-anchored like the SVG cast (feet on the bottom edge), with a soft contact shadow. */
const Cutout: React.FC<{file: string; width: number; flip?: boolean; style?: React.CSSProperties}> = ({file, width, flip, style}) => {
	const dims = MANIFEST[file.replace(/^cast\/|\.png$/g, '')];
	const s = (STANDING_PER_WIDTH * width) / 1000;
	return (
		<Img
			src={staticFile(file)}
			style={{
				display: 'block',
				width: dims ? dims[0] * s : width,
				height: dims ? dims[1] * s : 'auto',
				transform: flip ? 'scaleX(-1)' : undefined,
				filter: 'drop-shadow(0 8px 8px rgba(0,0,0,.35))',
				...style,
			}}
		/>
	);
};

/** PNG for a character (see castPick), else the SVG chibi. */
const Character: React.FC<{keys: string[]; mood?: Mood; width?: number; flip?: boolean; style?: React.CSSProperties; svg: React.ReactNode}> = ({
	keys,
	mood = 'neutral',
	width = 160,
	flip,
	style,
	svg,
}) => {
	const pick = castPick(keys, mood);
	return pick ? <Cutout file={pick.file} width={width} flip={flip} style={style} /> : <>{svg}</>;
};

const INK = '#2a1c12';

export type Mood = 'neutral' | 'happy' | 'worried' | 'angry' | 'shout' | 'sad';

export type ChibiProps = {
	width?: number;
	robe: string;
	skin?: string;
	wrap?: string; // head cloth colour
	beard?: string;
	helmet?: boolean;
	crown?: boolean;
	laurel?: boolean;
	spear?: boolean;
	mood?: Mood;
	blush?: boolean;
	flip?: boolean;
	style?: React.CSSProperties;
};

/** Original round-headed chibi character (our own cast, not the reference creator's). */
export const Chibi: React.FC<ChibiProps> = ({
	width = 160,
	robe,
	skin = '#e6b48a',
	wrap,
	beard,
	helmet,
	crown,
	laurel,
	spear,
	mood = 'neutral',
	blush = true,
	flip,
	style,
}) => {
	const brows: Record<Mood, string> = {
		neutral: 'M62 78 L88 76 M112 76 L138 78',
		happy: 'M62 76 Q75 68 88 74 M112 74 Q125 68 138 76',
		worried: 'M62 84 L88 72 M112 72 L138 84',
		angry: 'M60 70 L90 86 M110 86 L140 70',
		shout: 'M60 70 L90 84 M110 84 L140 70',
		sad: 'M62 82 L88 74 M112 74 L138 82',
	};
	return (
		<svg width={width} height={width * 1.25} viewBox="0 0 200 250" style={{overflow: 'visible', transform: flip ? 'scaleX(-1)' : undefined, ...style}}>
			<ellipse cx={100} cy={240} rx={52} ry={9} fill="rgba(0,0,0,.28)" />
			{spear ? (
				<g>
					<line x1={168} y1={40} x2={168} y2={238} stroke="#6b4a2b" strokeWidth={8} strokeLinecap="round" />
					<path d="M158 48 L168 10 L178 48 Z" fill="#c9d1d9" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
				</g>
			) : null}
			{/* body */}
			<path d="M58 152 Q100 136 142 152 L152 228 Q100 242 48 228 Z" fill={robe} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
			<path d="M100 150 L100 236" stroke="rgba(0,0,0,.15)" strokeWidth={5} />
			<ellipse cx={50} cy={182} rx={14} ry={24} fill={robe} stroke={INK} strokeWidth={5} />
			<ellipse cx={150} cy={182} rx={14} ry={24} fill={robe} stroke={INK} strokeWidth={5} />
			<circle cx={50} cy={204} r={11} fill={skin} stroke={INK} strokeWidth={4} />
			<circle cx={150} cy={204} r={11} fill={skin} stroke={INK} strokeWidth={4} />
			{/* head */}
			<circle cx={100} cy={95} r={68} fill={skin} stroke={INK} strokeWidth={5} />
			{beard ? (
				<path d="M40 104 Q44 172 100 178 Q156 172 160 104 Q146 136 100 136 Q54 136 40 104 Z" fill={beard} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
			) : null}
			{wrap ? (
				<g>
					<path d="M30 96 Q28 22 100 20 Q172 22 170 96 Q154 58 100 56 Q46 58 30 96 Z" fill={wrap} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
					<path d="M36 74 Q100 44 164 74" fill="none" stroke="rgba(0,0,0,.25)" strokeWidth={7} />
				</g>
			) : null}
			{helmet ? (
				<g>
					<path d="M34 80 Q100 -24 166 80 Z" fill="#9aa4ae" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
					<rect x={30} y={72} width={140} height={16} rx={6} fill="#7d8791" stroke={INK} strokeWidth={4} />
				</g>
			) : null}
			{crown ? (
				<path d="M52 44 L60 2 L80 28 L100 -6 L120 28 L140 2 L148 44 Z" fill="#f2c14e" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
			) : null}
			{laurel ? (
				<g fill="#7fae3c" stroke={INK} strokeWidth={3}>
					{[-60, -40, -20, 0, 20, 40, 60].map((a) => (
						<ellipse key={a} cx={100 + 62 * Math.sin((a * Math.PI) / 180)} cy={44 - 18 * Math.cos((a * Math.PI) / 180) + 18} rx={9} ry={15} transform={`rotate(${a} ${100 + 62 * Math.sin((a * Math.PI) / 180)} ${62 - 18 * Math.cos((a * Math.PI) / 180)})`} />
					))}
				</g>
			) : null}
			{/* face */}
			<path d={brows[mood]} stroke={INK} strokeWidth={6} strokeLinecap="round" fill="none" />
			<ellipse cx={75} cy={100} rx={9} ry={mood === 'shout' ? 13 : 12} fill={INK} />
			<ellipse cx={125} cy={100} rx={9} ry={mood === 'shout' ? 13 : 12} fill={INK} />
			<circle cx={78} cy={95} r={3.2} fill="white" />
			<circle cx={128} cy={95} r={3.2} fill="white" />
			{blush ? (
				<g fill="#ff7a7a" opacity={0.35}>
					<circle cx={58} cy={120} r={10} />
					<circle cx={142} cy={120} r={10} />
				</g>
			) : null}
			{mood === 'happy' || mood === 'neutral' ? (
				<path d={mood === 'happy' ? 'M84 126 Q100 142 116 126' : 'M88 130 Q100 136 112 130'} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
			) : null}
			{mood === 'shout' ? <ellipse cx={100} cy={132} rx={15} ry={17} fill="#5b1a1a" stroke={INK} strokeWidth={4} /> : null}
			{mood === 'worried' ? <path d="M86 134 Q93 128 100 134 Q107 140 114 134" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" /> : null}
			{mood === 'angry' || mood === 'sad' ? <path d="M86 138 Q100 124 114 138" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" /> : null}
		</svg>
	);
};

export const Jonah: React.FC<{width?: number; mood?: Mood; flip?: boolean; style?: React.CSSProperties}> = (p) => (
	<Character keys={['jonah']} {...p} svg={<Chibi robe="#3f7ec4" wrap="#d9c39a" beard="#6b4423" {...p} />} />
);
export const Soldier: React.FC<{width?: number; flip?: boolean; mood?: Mood}> = ({mood = 'angry', ...p}) => (
	<Character keys={['soldier']} mood={mood} {...p} svg={<Chibi robe="#b23a2e" beard="#2e2016" helmet spear mood={mood} {...p} />} />
);
export const King: React.FC<{width?: number; mood?: Mood}> = (p) => (
	<Character keys={['king']} {...p} svg={<Chibi robe="#6a3fa0" beard="#3a2a1e" crown {...p} />} />
);
/** `second` = the other sailor on deck (sailor2_*.png, falls back to sailor_*.png). */
export const Sailor: React.FC<{width?: number; mood?: Mood; flip?: boolean; color?: string; second?: boolean}> = ({color = '#d94f3d', second, ...p}) => (
	<Character keys={second ? ['sailor2', 'sailor'] : ['sailor']} {...p} svg={<Chibi robe="#3b5b7a" wrap={color} {...p} />} />
);
const CITIZEN_COLORS = ['#8c6b4a', '#7a8c4a', '#a0704a', '#5e6e8c', '#946a8c', '#8c5a4a'];
/**
 * Townspeople keys for slot i (0–5): own art first (citizen<i+1>_*), then citizen_*, then a stand-in.
 * Slots 3–6 reuse citizen1/citizen2; `CITIZEN_FLIP` mirrors the stand-ins so no two neighbours are clones.
 */
const CITIZEN_STANDIN = ['', '', 'citizen1', 'citizen2', 'citizen2', 'citizen1'];
const CITIZEN_FLIP = [false, false, true, true, true, false];
export const citizenKeys = (i: number) => [`citizen${i + 1}`, 'citizen', ...(CITIZEN_STANDIN[i] ? [CITIZEN_STANDIN[i]] : [])];
/** Six townspeople: citizen1…citizen6. */
export const Citizen: React.FC<{i: number; width?: number; mood?: Mood}> = ({i, ...p}) => {
	const keys = citizenKeys(i);
	const standin = castPick(keys, p.mood)?.person === keys.length - 1 && CITIZEN_STANDIN[i] !== '';
	return (
		<Character
			keys={keys}
			flip={standin && CITIZEN_FLIP[i]}
			{...p}
			svg={<Chibi robe={CITIZEN_COLORS[i % CITIZEN_COLORS.length]} wrap={i % 2 ? '#cbb994' : undefined} beard={i % 3 === 0 ? '#3a2a1e' : undefined} {...p} />}
		/>
	);
};

// ---------- Christmas reel cast (PNG slots: augustus_*, advisor_*, joseph_*, mary_*, micah_*) ----------
export const Augustus: React.FC<{width?: number; mood?: Mood; flip?: boolean}> = (p) => (
	<Character keys={['augustus']} {...p} svg={<Chibi robe="#f1ece0" laurel blush={false} {...p} />} />
);
export const Advisor: React.FC<{width?: number; mood?: Mood; flip?: boolean}> = (p) => (
	<Character keys={['advisor']} {...p} svg={<Chibi robe="#d9d2c0" {...p} />} />
);
export const Joseph: React.FC<{width?: number; mood?: Mood; flip?: boolean}> = (p) => (
	<Character keys={['joseph']} {...p} svg={<Chibi robe="#8b6a45" wrap="#c9b48a" beard="#5a3a1e" {...p} />} />
);
export const Mary: React.FC<{width?: number; mood?: Mood; flip?: boolean}> = (p) => (
	<Character keys={['mary']} {...p} svg={<Chibi robe="#e9dcc0" wrap="#3f6fb0" {...p} />} />
);
export const Herod: React.FC<{width?: number; mood?: Mood; flip?: boolean}> = (p) => (
	<Character keys={['herod']} {...p} svg={<Chibi robe="#7a1f3d" beard="#9a9a92" crown blush={false} {...p} />} />
);
export const Micah: React.FC<{width?: number; mood?: Mood; flip?: boolean}> = (p) => (
	<Character keys={['micah']} {...p} svg={<Chibi robe="#7a5f45" wrap="#9a9a92" beard="#c8c8c0" {...p} />} />
);

// ---------- Shipwreck reel (PNG slot: paul_<mood>.png; until then an SVG stand-in) ----------
export const Paul: React.FC<{width?: number; mood?: Mood; flip?: boolean}> = (p) => (
	<Character keys={['paul']} {...p} svg={<Chibi robe="#9a4a2e" beard="#4a3222" {...p} />} />
);

export const Centurion: React.FC<{width?: number; mood?: Mood; flip?: boolean}> = (p) => (
	<Character keys={['centurion']} {...p} svg={<Chibi robe="#b23a2e" helmet {...p} />} />
);
export const Captain: React.FC<{width?: number; mood?: Mood; flip?: boolean}> = (p) => (
	<Character keys={['captain']} {...p} svg={<Chibi robe="#3b5b7a" beard="#9a9a92" {...p} />} />
);
export const Smith: React.FC<{width?: number; mood?: Mood; flip?: boolean}> = (p) => (
	<Character keys={['smith']} {...p} svg={<Chibi robe="#1f2a44" blush={false} {...p} />} />
);

/** Wooden ship with sail; children (sailors) are placed on deck by the parent. */
export const Ship: React.FC<{width?: number; children?: React.ReactNode; style?: React.CSSProperties}> = ({width = 420, children, style}) => {
	const back = castFile('ship_back');
	const front = castFile('ship_front', 'ship');
	if (front) {
		// PNG ship, bottom-anchored in a width × 0.8·width box. The spec'd 5:4 canvas (ship_back + ship_front)
		// has the deck at 24 % of the width; a trimmed bare hull (any other shape) puts the crew's feet at
		// 30 % of the hull's height (the lower rail), so they stand behind the railing (top rail ≈ 52 %).
		const dims = MANIFEST[front.replace(/^cast\/|\.png$/g, '')];
		const hullH = dims ? Math.min(0.8, dims[1] / dims[0]) * width : width * 0.8;
		const spec = !dims || Math.abs(dims[1] / dims[0] - 0.8) < 0.02;
		const deck = spec ? width * 0.24 : hullH * 0.3;
		const fit: React.CSSProperties = {position: 'absolute', left: 0, bottom: 0, width, height: width * 0.8, objectFit: 'contain', objectPosition: '50% 100%'};
		return (
			<div style={{position: 'relative', width, height: width * 0.8, ...style}}>
				{back && spec ? (
					<Img src={staticFile(back)} style={fit} />
				) : back ? (
					// separate mast-and-sail art behind a bare hull: mast foot hidden behind the hull, centred mid-ship
					<BackOnHull file={back} width={width} hullH={hullH} />
				) : spec ? null : (
					<MastAndSail width={width} hullH={hullH} />
				)}
				<div style={{position: 'absolute', left: 0, right: 0, bottom: deck, display: 'flex', justifyContent: 'center', gap: 4}}>{children}</div>
				<Img src={staticFile(front)} style={{...fit, filter: 'drop-shadow(0 8px 8px rgba(0,0,0,.35))'}} />
			</div>
		);
	}
	return <ShipSvg width={width} style={style}>{children}</ShipSvg>;
};

/** ship_back.png drawn on its own (not on the hull's canvas): 62 % of the hull length wide, foot behind the rail. */
const BackOnHull: React.FC<{file: string; width: number; hullH: number}> = ({file, width: w, hullH}) => {
	const dims = MANIFEST[file.replace(/^cast\/|\.png$/g, '')];
	const bw = w * 0.62;
	const bh = dims ? (bw * dims[1]) / dims[0] : bw;
	return <Img src={staticFile(file)} style={{position: 'absolute', left: (w - bw) / 2, bottom: hullH * 0.34, width: bw, height: bh}} />;
};

/**
 * Mast, yard and square sail drawn behind the crew when the ship is a bare PNG hull and no ship_back.png
 * exists (ship_back.png replaces it). Shaded to sit with the 3D hull; geometry in px of the w × 0.8·w box.
 */
const MastAndSail: React.FC<{width: number; hullH: number}> = ({width: w, hullH}) => {
	const id = React.useId().replace(/:/g, '');
	const H = w * 0.8;
	const rail = H - hullH * 0.52; // top of the rail, mid-ship
	const top = -w * 0.06; // masthead (slightly above the box)
	const yard = w * 0.02;
	const foot = rail - w * 0.04; // sail foot, just above the rail
	const [l, r] = [w * 0.27, w * 0.73];
	const belly = w * 0.05; // how far the sail billows
	const sail = `M${l} ${yard} L${r} ${yard} Q${r + belly * 0.5} ${(yard + foot) / 2} ${r + belly * 0.2} ${foot} Q${w * 0.5} ${foot + belly} ${l - belly * 0.2} ${foot} Q${l - belly * 0.5} ${(yard + foot) / 2} ${l} ${yard} Z`;
	const line = Math.max(1, w * 0.004);
	return (
		<svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
			<defs>
				<linearGradient id={`${id}m`} x1="0" x2="1">
					<stop offset="0" stopColor="#5a3418" />
					<stop offset="0.45" stopColor="#a8682f" />
					<stop offset="1" stopColor="#4a2a12" />
				</linearGradient>
				<linearGradient id={`${id}c`} x1="0" x2="1">
					<stop offset="0" stopColor="#cdb48a" />
					<stop offset="0.3" stopColor="#f3e6c8" />
					<stop offset="0.6" stopColor="#efe0bf" />
					<stop offset="1" stopColor="#b89c70" />
				</linearGradient>
				<linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="rgba(0,0,0,0)" />
					<stop offset="1" stopColor="rgba(60,30,10,.28)" />
				</linearGradient>
				<clipPath id={`${id}k`}>
					<path d={sail} />
				</clipPath>
			</defs>
			{/* rigging: masthead to bow and stern */}
			<path d={`M${w * 0.5} ${top + w * 0.01} L${w * 0.06} ${H - hullH * 0.9} M${w * 0.5} ${top + w * 0.01} L${w * 0.96} ${H - hullH * 0.75}`} stroke="#3a2412" strokeWidth={line} fill="none" />
			<rect x={w * 0.488} y={top} width={w * 0.024} height={H - top - hullH * 0.3} rx={w * 0.006} fill={`url(#${id}m)`} />
			{/* sail: billows forward at the foot; two red stripes, shaded towards the foot */}
			<path d={sail} fill={`url(#${id}c)`} />
			<g clipPath={`url(#${id}k)`}>
				{[0.42, 0.58].map((k) => (
					<path key={k} d={`M${w * k} ${yard} Q${w * (k + (k - 0.5) * 0.2)} ${(yard + foot) / 2} ${w * (k + (k - 0.5) * 0.08)} ${foot + belly}`} stroke="#b8322a" strokeWidth={w * 0.045} fill="none" opacity={0.9} />
				))}
				<path d={sail} fill={`url(#${id}s)`} />
			</g>
			<path d={sail} fill="none" stroke="#6b4a2b" strokeWidth={line} />
			{/* yard */}
			<rect x={l - w * 0.03} y={yard - w * 0.012} width={r - l + w * 0.06} height={w * 0.022} rx={w * 0.011} fill={`url(#${id}m)`} />
		</svg>
	);
};

const ShipSvg: React.FC<{width: number; children?: React.ReactNode; style?: React.CSSProperties}> = ({width, children, style}) => (
	<div style={{position: 'relative', width, height: width * 0.8, ...style}}>
		<svg width={width} height={width * 0.8} viewBox="0 0 300 240" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
			<rect x={146} y={10} width={10} height={150} fill="#6b4a2b" stroke={INK} strokeWidth={4} />
			<path d="M156 22 Q246 76 156 136 Z" fill="#f4ead7" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
			<path d="M160 58 Q205 80 160 100" fill="none" stroke="#c0392b" strokeWidth={10} />
			<path d="M146 22 Q70 74 146 128 Z" fill="#efe2c8" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
			<path d="M151 10 L182 18 L151 26 Z" fill="#c0392b" stroke={INK} strokeWidth={3} />
		</svg>
		<div style={{position: 'absolute', left: 0, right: 0, bottom: width * 0.24, display: 'flex', justifyContent: 'center', gap: 4}}>{children}</div>
		<svg width={width} height={width * 0.8} viewBox="0 0 300 240" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
			<path d="M14 150 L286 150 L252 208 Q150 226 48 208 Z" fill="#8a5a2b" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
			<path d="M26 170 L274 170 M38 190 L262 190" stroke="rgba(0,0,0,.25)" strokeWidth={5} />
			{[70, 110, 150, 190, 230].map((x) => (
				<circle key={x} cx={x} cy={160} r={5} fill="#5a3a1b" />
			))}
		</svg>
	</div>
);

/** The great fish. `open` 0..1 controls the mouth. Faces left. */
export const Fish: React.FC<{width?: number; open?: number; style?: React.CSSProperties}> = ({width = 700, open = 0, style}) => {
	const closed = castFile('fish_closed', 'fish');
	const opened = castFile('fish_open');
	if (closed) {
		// PNG fish faces LEFT, mouth at the left-middle; canvas width × 0.65·width, art centred
		const fit: React.CSSProperties = {position: 'absolute', inset: 0, width, height: width * 0.65, objectFit: 'contain'};
		const k = opened ? Math.min(1, Math.max(0, (open - 0.25) / 0.35)) : 0;
		return (
			<div style={{position: 'relative', width, height: width * 0.65, filter: 'drop-shadow(0 10px 10px rgba(0,0,0,.35))', ...style}}>
				<Img src={staticFile(closed)} style={{...fit, opacity: 1 - k}} />
				{opened ? <Img src={staticFile(opened)} style={{...fit, opacity: k}} /> : null}
			</div>
		);
	}
	const m = 8 + open * 70;
	return (
		<svg width={width} height={width * 0.65} viewBox="0 0 400 260" style={{overflow: 'visible', ...style}}>
			<path d="M350 130 L398 66 Q404 130 398 194 Z" fill="#3c6d93" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
			<path d="M24 130 Q110 18 270 62 Q352 88 362 130 Q352 172 270 198 Q110 242 24 130 Z" fill="#4f86b0" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
			<path d="M60 150 Q150 220 280 186 Q200 196 120 178 Z" fill="#cfe3ef" opacity={0.85} />
			<path d="M190 60 Q215 20 250 64" fill="#3c6d93" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
			<path d="M170 170 Q190 210 225 182" fill="#3c6d93" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
			{[0, 1, 2].map((i) => (
				<path key={i} d={`M${130 + i * 16} ${108 + i * 2} Q${138 + i * 16} 130 ${130 + i * 16} ${152 - i * 2}`} fill="none" stroke="rgba(0,0,0,.3)" strokeWidth={4} />
			))}
			<circle cx={86} cy={100} r={19} fill="white" stroke={INK} strokeWidth={4} />
			<circle cx={80} cy={102} r={9} fill={INK} />
			<path d="M64 82 L104 88" stroke={INK} strokeWidth={5} strokeLinecap="round" />
			<path d={`M18 130 L104 ${130 - m * 0.55} Q112 130 104 ${130 + m * 0.55} Z`} fill="#3a1320" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
		</svg>
	);
};

/** Walled city icon (Nineveh). */
export const City: React.FC<{width?: number; glow?: number}> = ({width = 360, glow = 0}) => {
	const file = castFile('city');
	const filter = glow ? `drop-shadow(0 0 ${30 * glow}px rgba(255,215,100,${glow}))` : 'drop-shadow(0 10px 10px rgba(0,0,0,.5))';
	if (file) return <Img src={staticFile(file)} style={{display: 'block', width, height: 'auto', filter}} />;
	return <CitySvg width={width} glow={glow} />;
};

const CitySvg: React.FC<{width: number; glow: number}> = ({width, glow}) => (
	<svg width={width} height={width * 0.6} viewBox="0 0 300 180" style={{overflow: 'visible', filter: glow ? `drop-shadow(0 0 ${30 * glow}px rgba(255,215,100,${glow}))` : 'drop-shadow(0 10px 10px rgba(0,0,0,.5))'}}>
		<rect x={20} y={70} width={260} height={100} fill="#c9a26b" stroke={INK} strokeWidth={6} />
		{[20, 70, 120, 170, 220, 260].map((x) => (
			<rect key={x} x={x} y={58} width={20} height={16} fill="#c9a26b" stroke={INK} strokeWidth={5} />
		))}
		<rect x={0} y={40} width={50} height={130} fill="#b8915c" stroke={INK} strokeWidth={6} />
		<rect x={250} y={40} width={50} height={130} fill="#b8915c" stroke={INK} strokeWidth={6} />
		<path d="M120 170 L120 120 Q150 90 180 120 L180 170 Z" fill="#5a3a1b" stroke={INK} strokeWidth={6} />
		<path d="M30 110 L60 110 M240 110 L270 110 M80 100 L110 100 M190 100 L220 100" stroke="rgba(0,0,0,.25)" strokeWidth={6} />
	</svg>
);

/** One-way ticket. `stamp` 0..1 shows the destination stamp. */
/** One-way ticket. `stamp` 0..1 shows the destination stamp. With cast/ticket.png (520×230 design, any scale)
 * your artwork replaces the paper and its printed text; the animated red stamp stays on top. */
export const Ticket: React.FC<{stamp: number; dest: string}> = ({stamp, dest}) => {
	const file = castFile('ticket');
	return (
	<div style={{position: 'relative', width: 520, height: 230}}>
		{file ? (
			<Img src={staticFile(file)} style={{position: 'absolute', inset: 0, width: 520, height: 230, objectFit: 'contain'}} />
		) : (
			<>
				<svg width={520} height={230} viewBox="0 0 520 230" style={{position: 'absolute', inset: 0}}>
					<path d="M10 10 H510 V90 A25 25 0 0 0 510 140 V220 H10 V140 A25 25 0 0 0 10 90 Z" fill="#f3e3c3" stroke={INK} strokeWidth={6} />
					<path d="M380 20 V210" stroke={INK} strokeWidth={4} strokeDasharray="10 10" />
				</svg>
				<div style={{position: 'absolute', left: 40, top: 30, fontFamily: sans, fontWeight: 900, fontSize: 38, color: INK, letterSpacing: 3}}>
					ONE WAY
					<div style={{fontSize: 28, fontWeight: 700, opacity: 0.7, letterSpacing: 1}}>JOPPA PORT</div>
				</div>
			</>
		)}
		<div
			style={{
				position: 'absolute',
				// on the PNG ticket the printed title sits mid-left: stamp the drawing below it instead
				left: file ? 60 : 36,
				top: file ? 146 : 118,
				padding: '4px 16px',
				border: '6px solid #c0392b',
				borderRadius: 10,
				color: '#c0392b',
				fontFamily: sans,
				fontWeight: 900,
				fontSize: file ? 48 : 56,
				letterSpacing: 4,
				rotate: '-8deg',
				opacity: stamp > 0 ? 1 : 0,
				scale: String(1 + (1 - stamp) * 1.5),
			}}
		>
			{dest}
		</div>
	</div>
);
};
