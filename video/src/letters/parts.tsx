import React from 'react';
import {Easing, Img, interpolate, spring, staticFile} from 'remotion';
import {GlobeCam, globePoint} from '../components/Globe';
import {H, W} from '../lib/camera';
import {sans, serif} from '../lib/fonts';
import manifest from '../cast-manifest.json';

// Pieces for the letters reel: the 27-book shelf, sealed letters (the owner's pl_letter_sealed.png when it exists,
// a CSS scroll until then), letters flying onto the globe, wax-seal stamps.
const DIMS = manifest as Record<string, number[]>;
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const GOLD = '#ffd27a';
export const SEAL = '#b3172a';
type LL = [number, number];
const vis = (frame: number, start: number, end: number, fin = 6, fout = 8) =>
	Math.min(interpolate(frame, [start, start + fin], [0, 1], K), interpolate(frame, [end - fout, end], [1, 0], K));

/** The 27 books of the New Testament: kind decides colour and what happens to it. */
export type Kind = 'gospel' | 'acts' | 'paul' | 'general' | 'rev';
export const BOOKS: {name: string; kind: Kind}[] = [
	...['Matthew', 'Mark', 'Luke', 'John'].map((name) => ({name, kind: 'gospel' as Kind})),
	{name: 'Acts', kind: 'acts'},
	...['Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon'].map((name) => ({name, kind: 'paul' as Kind})),
	...['Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude'].map((name) => ({name, kind: 'general' as Kind})),
	{name: 'Revelation', kind: 'rev'},
];
const SPINE: Record<Kind, [string, string]> = {
	gospel: ['#7a5a1a', '#c99a3a'],
	acts: ['#1f5a3a', '#3f8f60'],
	paul: ['#6e1420', '#a8303a'],
	general: ['#1d3a6e', '#3a63a8'],
	rev: ['#3d2366', '#6a46a0'],
};
/** Screen slot of book i on the shelf: 3 rows of 9. */
export const shelfSlot = (i: number, top = 330) => {
	const col = i % 9;
	const row = Math.floor(i / 9);
	return {x: 108 + col * 108, y: top + row * 250};
};

/** A sealed papyrus letter (pl_letter_sealed.png, or a CSS scroll until the art exists). */
export const Letter: React.FC<{size: number; rot?: number; glow?: number}> = ({size, rot = -18, glow = 0}) => {
	const d = DIMS.pl_letter_sealed;
	const shadow = `drop-shadow(0 0 ${10 + glow * 20}px rgba(255,210,122,${0.35 + glow * 0.5})) drop-shadow(0 8px 10px rgba(0,0,0,.55))`;
	if (d) return <Img src={staticFile('cast/pl_letter_sealed.png')} style={{display: 'block', width: size, height: (size * d[1]) / d[0], rotate: `${rot}deg`, filter: shadow}} />;
	const w = size;
	const h = size * 0.34;
	return (
		<div style={{position: 'relative', width: w, height: h, rotate: `${rot}deg`, filter: shadow}}>
			<div style={{position: 'absolute', inset: 0, borderRadius: h / 2, background: 'linear-gradient(180deg, #f3dc9e 0%, #e2bd72 45%, #b88a3e 100%)', border: '2px solid #8a6326'}} />
			<div style={{position: 'absolute', left: w * 0.06, top: 0, width: h * 0.55, height: h, borderRadius: '50%', background: 'radial-gradient(circle, #d9b064 0%, #a7792f 60%, #7a5420 100%)'}} />
			{[0.3, 0.7].map((x) => (
				<div key={x} style={{position: 'absolute', left: w * x, top: -2, width: 5, height: h + 4, background: '#6b4a22', borderRadius: 2}} />
			))}
			<div style={{position: 'absolute', left: w * 0.5 - h * 0.42, top: h * 0.08, width: h * 0.84, height: h * 0.84, borderRadius: '50%', background: `radial-gradient(circle at 35% 30%, #e0485a 0%, ${SEAL} 55%, #6e0b17 100%)`, boxShadow: 'inset 0 0 0 3px rgba(0,0,0,.18)'}} />
		</div>
	);
};

/**
 * The hook: the 27 books of the New Testament as spines on a shelf. At `flipAt` the 21 letters flip into sealed
 * scrolls; at `paulAt` Paul's 13 glow and the rest dim.
 */
export const Shelf: React.FC<{frame: number; start: number; flipAt: number; paulAt: number; end: number; top?: number; hideFlown?: (i: number) => boolean}> = ({
	frame,
	start,
	flipAt,
	paulAt,
	end,
	top = 330,
	hideFlown,
}) => {
	if (frame < start || frame > end) return null;
	const o = vis(frame, start, end, 6, 6);
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			{BOOKS.map((b, i) => {
				if (hideFlown?.(i)) return null;
				const {x, y} = shelfSlot(i, top);
				const isLetter = b.kind === 'paul' || b.kind === 'general';
				const inS = spring({frame: frame - start - i * 0.9, fps: 30, config: {damping: 12, stiffness: 160}});
				const flipT = isLetter ? interpolate(frame, [flipAt + i * 0.6, flipAt + i * 0.6 + 9], [0, 1], {...K, easing: Easing.inOut(Easing.cubic)}) : 0;
				const showLetter = flipT > 0.5;
				const sx = Math.abs(Math.cos(flipT * Math.PI));
				const dim = frame >= paulAt && b.kind !== 'paul' ? interpolate(frame, [paulAt, paulAt + 8], [1, 0.25], K) : 1;
				const glow = frame >= paulAt && b.kind === 'paul' ? 0.6 + 0.4 * Math.sin((frame - paulAt) / 5) : 0;
				const [c0, c1] = SPINE[b.kind];
				return (
					<div key={b.name} style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', opacity: dim, scale: `${inS * (showLetter ? 1 : sx || 0.02)} ${inS}`}}>
						{showLetter ? (
							<div style={{scale: `${sx} 1`}}>
								<Letter size={100} rot={-70} glow={glow} />
							</div>
						) : (
							<div
								style={{
									width: 86,
									height: 216,
									borderRadius: 8,
									background: `linear-gradient(90deg, ${c0} 0%, ${c1} 45%, ${c0} 100%)`,
									border: '2px solid rgba(255,220,150,.55)',
									boxShadow: '0 8px 16px rgba(0,0,0,.55), inset 0 0 0 4px rgba(0,0,0,.15)',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
								}}
							>
								<div style={{position: 'absolute', top: 16, left: 10, right: 10, height: 3, background: GOLD, opacity: 0.8}} />
								<div style={{position: 'absolute', bottom: 16, left: 10, right: 10, height: 3, background: GOLD, opacity: 0.8}} />
								<div style={{writingMode: 'vertical-rl', rotate: '180deg', fontFamily: serif, fontWeight: 700, fontSize: b.name.length > 10 ? 20 : 24, color: '#ffe9b8', letterSpacing: 1, whiteSpace: 'nowrap'}}>{b.name}</div>
							</div>
						)}
					</div>
				);
			})}
		</div>
	);
};

/** A big counter like "21 / 27" that counts up. */
export const Counter: React.FC<{frame: number; start: number; end: number; to: number; of: number; y: number; color?: string; label?: string}> = ({frame, start, end, to, of, y, color = GOLD, label}) => {
	if (frame < start || frame > end) return null;
	const n = Math.round(interpolate(frame, [start, start + 14], [0, to], {...K, easing: Easing.out(Easing.cubic)}));
	const pop = spring({frame: frame - start, fps: 30, config: {damping: 10, stiffness: 180}});
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', opacity: vis(frame, start, end, 4, 6), scale: String(0.6 + 0.4 * pop)}}>
			<span style={{fontFamily: sans, fontWeight: 900, fontSize: 150, color, textShadow: '0 0 30px rgba(255,210,122,.5), 0 6px 0 rgba(0,0,0,.6)'}}>{n}</span>
			<span style={{fontFamily: sans, fontWeight: 900, fontSize: 80, color: 'white', textShadow: '0 6px 0 rgba(0,0,0,.6)'}}> / {of}</span>
			{label ? <div style={{fontFamily: sans, fontWeight: 900, fontSize: 44, letterSpacing: 6, color: 'white', marginTop: -6, textShadow: '0 3px 10px rgba(0,0,0,.9)'}}>{label}</div> : null}
		</div>
	);
};

/**
 * A letter flying from a screen point onto a point of the globe along an arc (the target follows the camera), then
 * a red wax seal stamps down where it lands with the book's name and the city.
 */
export const Delivery: React.FC<{
	cam: GlobeCam;
	frame: number;
	start: number;
	end: number;
	from: {x: number; y: number};
	to: LL;
	book: string;
	city: string;
	dur?: number;
	side?: 1 | -1;
	labelDy?: number;
	labelEnd?: number;
}> = ({cam, frame, start, end, from, to, book, city, dur = 16, side = 1, labelDy = -120, labelEnd = 1e9}) => {
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, to);
	if (!p.visible) return null;
	const t = interpolate(frame, [start, start + dur], [0, 1], {...K, easing: Easing.inOut(Easing.cubic)});
	const lift = Math.sin(t * Math.PI) * 260;
	const x = from.x + (p.x - from.x) * t;
	const y = from.y + (p.y - from.y) * t - lift;
	const landed = frame - (start + dur);
	const stamp = landed >= 0 ? spring({frame: landed, fps: 30, config: {damping: 9, stiffness: 220}}) : 0;
	const o = vis(frame, start, end, 2, 8);
	const ring = landed >= 0 ? Math.min(1, landed / 14) : 0;
	const lab = interpolate(frame, [labelEnd - 6, labelEnd], [1, 0], K);
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			{t < 1 ? (
				<>
					{/* trail */}
					<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
						{Array.from({length: 8}, (_, k) => {
							const tt = Math.max(0, t - k * 0.035);
							const lx = from.x + (p.x - from.x) * tt;
							const ly = from.y + (p.y - from.y) * tt - Math.sin(tt * Math.PI) * 260;
							return <circle key={k} cx={lx} cy={ly} r={9 - k} fill={GOLD} opacity={0.5 - k * 0.06} />;
						})}
					</svg>
					<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', scale: String(1 - 0.45 * t)}}>
						<Letter size={120} rot={-18 + 360 * t * 0.15} glow={0.6} />
					</div>
				</>
			) : (
				<>
					{/* shock ring + wax seal */}
					<div style={{position: 'absolute', left: p.x, top: p.y, translate: '-50% -50%', width: 40 + ring * 150, height: (40 + ring * 150) * 0.55, borderRadius: '50%', border: `4px solid ${GOLD}`, opacity: 1 - ring}} />
					<div style={{position: 'absolute', left: p.x, top: p.y, translate: '-50% -50%', scale: String(Math.max(0, 1.6 - 0.6 * stamp)), opacity: Math.min(1, stamp * 2)}}>
						<div style={{width: 58, height: 58, borderRadius: '50%', background: `radial-gradient(circle at 35% 30%, #e0485a 0%, ${SEAL} 55%, #6e0b17 100%)`, border: '3px solid #ffd9a0', boxShadow: '0 0 16px rgba(255,80,80,.6), 0 6px 10px rgba(0,0,0,.6)'}} />
					</div>
					<div style={{position: 'absolute', left: p.x + side * 20, top: p.y + labelDy, translate: side > 0 ? '0 0' : '-100% 0', textAlign: side > 0 ? 'left' : 'right', opacity: interpolate(landed, [2, 8], [0, 1], K) * lab, whiteSpace: 'nowrap'}}>
						<div style={{fontFamily: serif, fontWeight: 900, fontSize: 52, color: GOLD, textShadow: '0 3px 10px rgba(0,0,0,.95), 0 0 2px #000'}}>{book}</div>
						<div style={{fontFamily: sans, fontWeight: 800, fontSize: 30, letterSpacing: 3, color: 'white', textShadow: '0 2px 8px rgba(0,0,0,.95)'}}>{city.toUpperCase()}</div>
					</div>
					<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
						<line x1={p.x} y1={p.y} x2={p.x + side * 16} y2={p.y + labelDy + 66} stroke={GOLD} strokeWidth={2.5} opacity={interpolate(landed, [0, 6], [0, 1], K) * lab} />
					</svg>
				</>
			)}
		</div>
	);
};

/**
 * A journey along several waypoints on the globe, drawn on progressively (dashed gold line, dark under-stroke) with a
 * sealed letter riding at its head. Hidden where it passes onto the far side.
 */
export const GeoTrail: React.FC<{cam: GlobeCam; pts: LL[]; frame: number; start: number; dur: number; end: number; color?: string; letter?: boolean; width?: number}> = ({
	cam,
	pts,
	frame,
	start,
	dur,
	end,
	color = GOLD,
	letter = true,
	width = 8,
}) => {
	if (frame < start || frame > end) return null;
	const t = interpolate(frame, [start, start + dur], [0, 1], {...K, easing: Easing.inOut(Easing.cubic)});
	// dense polyline in lon/lat, cut at t
	const dense: LL[] = [];
	for (let i = 0; i < pts.length - 1; i++) {
		for (let k = 0; k < 12; k++) {
			const u = k / 12;
			dense.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]);
		}
	}
	dense.push(pts[pts.length - 1]);
	const n = Math.max(1, Math.round((dense.length - 1) * t));
	const sp = dense.slice(0, n + 1).map((ll) => globePoint(cam, ll));
	const d = sp.filter((q) => q.visible).map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('');
	const head = sp[sp.length - 1];
	const o = vis(frame, start, end, 3, 8);
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
				<path d={d} fill="none" stroke="rgba(0,0,0,.55)" strokeWidth={width + 6} strokeLinecap="round" strokeLinejoin="round" />
				<path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${width * 2.4} ${width * 1.4}`} style={{filter: `drop-shadow(0 0 8px ${color})`}} />
			</svg>
			{letter && head && head.visible && t < 1 ? (
				<div style={{position: 'absolute', left: head.x, top: head.y, translate: '-50% -60%'}}>
					<Letter size={86} rot={-14} glow={0.7} />
				</div>
			) : null}
		</div>
	);
};

/** One of the owner's pl_* PNGs standing on (x, y) = its bottom centre, scale-pop in; nothing until the file exists. */
export const Art: React.FC<{name: string; width: number; x: number; y: number; frame: number; start: number; end: number; flip?: boolean; slideFrom?: number; fadeBottom?: number}> = ({name, width, x, y, frame, start, end, flip, slideFrom, fadeBottom}) => {
	if (frame < start || frame > end || !DIMS[name]) return null;
	const d = DIMS[name];
	const s = spring({frame: frame - start, fps: 30, config: {damping: 11, stiffness: 160}});
	const dx = slideFrom !== undefined ? (1 - Math.min(1, s)) * slideFrom : 0;
	return (
		<div style={{position: 'absolute', left: x + dx, top: y, translate: '-50% -100%', transformOrigin: '50% 100%', scale: String(slideFrom !== undefined ? 1 : s), opacity: vis(frame, start, end, 4, 8)}}>
			<Img
				src={staticFile(`cast/${name}.png`)}
				style={{
					display: 'block',
					width,
					height: (width * d[1]) / d[0],
					transform: flip ? 'scaleX(-1)' : undefined,
					filter: 'drop-shadow(0 12px 16px rgba(0,0,0,.55))',
					// soft bottom-edge fade for cut-outs cropped flat at the bottom (e.g. a crowd)
					maskImage: fadeBottom ? `linear-gradient(to bottom, black ${fadeBottom}%, transparent 100%)` : undefined,
					WebkitMaskImage: fadeBottom ? `linear-gradient(to bottom, black ${fadeBottom}%, transparent 100%)` : undefined,
				}}
			/>
		</div>
	);
};

/** A small first-century merchant ship (pl_merchant_ship.png when it exists, a vector ship until then). */
export const Ship: React.FC<{width: number}> = ({width}) => {
	const d = DIMS.pl_merchant_ship;
	if (d) return <Img src={staticFile('cast/pl_merchant_ship.png')} style={{display: 'block', width, height: (width * d[1]) / d[0], filter: 'drop-shadow(0 10px 12px rgba(0,0,0,.6))'}} />;
	return (
		<svg width={width} height={width * 0.75} viewBox="0 0 140 105" style={{display: 'block', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.6))'}}>
			<path d="M8 74 Q70 102 132 74 L120 90 Q70 108 20 90 Z" fill="#6b4423" stroke="#2c1b0c" strokeWidth={3} />
			<path d="M70 8 V76" stroke="#2c1b0c" strokeWidth={4} />
			<path d="M40 14 H100 Q104 44 96 66 H44 Q36 44 40 14 Z" fill="#f2e6c9" stroke="#8a6a2c" strokeWidth={3} />
		</svg>
	);
};

/** Two letters swapping back and forth between two labelled spots either side of a point (Colossians 4:16). */
export const Swap: React.FC<{cam: GlobeCam; at: LL; frame: number; start: number; end: number; left: string; right: string; dy?: number}> = ({cam, at, frame, start, end, left, right, dy = 0}) => {
	if (frame < start || frame > end) return null;
	const g = globePoint(cam, at);
	if (!g.visible) return null;
	const p = {x: g.x, y: g.y + dy};
	const o = vis(frame, start, end, 6, 8);
	const span = 230;
	const L = {x: p.x - span, y: p.y};
	const R = {x: p.x + span, y: p.y};
	const cyc = ((frame - start) % 36) / 36;
	const e = Easing.inOut(Easing.cubic)(cyc);
	const a = {x: L.x + (R.x - L.x) * e, y: L.y - Math.sin(e * Math.PI) * 150};
	const b = {x: R.x + (L.x - R.x) * e, y: R.y + Math.sin(e * Math.PI) * 110};
	const label = (txt: string, q: {x: number; y: number}) => (
		<div style={{position: 'absolute', left: q.x, top: q.y + 40, translate: '-50% 0', fontFamily: sans, fontWeight: 900, fontSize: 36, letterSpacing: 3, color: 'white', whiteSpace: 'nowrap', textShadow: '0 3px 10px rgba(0,0,0,.95), 0 0 2px #000'}}>{txt}</div>
	);
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
				<path d={`M${L.x} ${L.y} Q${p.x} ${p.y - 300} ${R.x} ${R.y}`} fill="none" stroke={GOLD} strokeWidth={3} strokeDasharray="10 10" opacity={0.7} />
				<path d={`M${R.x} ${R.y} Q${p.x} ${p.y + 220} ${L.x} ${L.y}`} fill="none" stroke={GOLD} strokeWidth={3} strokeDasharray="10 10" opacity={0.7} />
				{[L, R].map((q, i) => (
					<circle key={i} cx={q.x} cy={q.y} r={12} fill="#fff6d8" stroke={GOLD} strokeWidth={4} />
				))}
			</svg>
			{label(left, L)}
			{label(right, R)}
			<div style={{position: 'absolute', left: a.x, top: a.y, translate: '-50% -50%'}}>
				<Letter size={90} rot={-10} glow={0.6} />
			</div>
			<div style={{position: 'absolute', left: b.x, top: b.y, translate: '-50% -50%'}}>
				<Letter size={90} rot={170} glow={0.6} />
			</div>
		</div>
	);
};

/** A big red stamp (e.g. GOVERNMENT ONLY) slammed onto the screen at an angle. */
export const Stamp: React.FC<{text: string; sub?: string; x: number; y: number; frame: number; start: number; end: number; rot?: number; color?: string}> = ({text, sub, x, y, frame, start, end, rot = -8, color = '#e8242f'}) => {
	if (frame < start || frame > end) return null;
	const s = spring({frame: frame - start, fps: 30, config: {damping: 10, stiffness: 260}});
	return (
		<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', rotate: `${rot}deg`, scale: String(2.2 - 1.2 * s), opacity: Math.min(1, s * 2) * vis(frame, start, end, 1, 8), textAlign: 'center', padding: '10px 28px', border: `7px solid ${color}`, borderRadius: 14, background: 'rgba(20,4,6,.45)', boxShadow: `0 0 30px rgba(232,36,47,.35)`}}>
			<div style={{fontFamily: sans, fontWeight: 900, fontSize: 64, letterSpacing: 4, color, whiteSpace: 'nowrap', textShadow: '0 3px 10px rgba(0,0,0,.6)'}}>{text}</div>
			{sub ? <div style={{fontFamily: sans, fontWeight: 800, fontSize: 30, letterSpacing: 3, color: 'white', whiteSpace: 'nowrap'}}>{sub}</div> : null}
		</div>
	);
};
