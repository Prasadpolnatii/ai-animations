import React from 'react';
import {Easing, Img, interpolate, staticFile} from 'remotion';
import {castFile} from './Characters';
import manifest from '../cast-manifest.json';
import {pop, win} from '../lib/anim';
import {fr, CaptionChunk} from '../lib/timing';
import {sans, serif} from '../lib/fonts';

// Text pieces in the style of the "only 5 countries" reference reel: a title that builds word by word at the top,
// gold serif year cards, small captions with one keyword in yellow, and flip calendar pages.

const k = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const OUTLINE = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => `${x}px ${y}px 0 rgba(0,0,0,.9)`).join(', ');

/** Top title that builds word by word (each word keyed to a frame); `hi` words are yellow. */
export const TitleBuild: React.FC<{words: {w: string; at: number; hi?: boolean}[]; frame: number; end: number; y?: number; size?: number}> = ({words, frame, end, y = 150, size = 64}) => {
	if (frame < words[0].at || frame > end) return null;
	return (
		<div
			style={{
				position: 'absolute',
				top: y,
				left: 50,
				right: 50,
				textAlign: 'center',
				fontFamily: sans,
				fontWeight: 900,
				fontSize: size,
				letterSpacing: 1,
				textTransform: 'uppercase',
				lineHeight: 1.1,
				opacity: win(frame, words[0].at, end, 6),
			}}
		>
			{words.map((w, i) => {
				const o = interpolate(frame, [w.at, w.at + 4], [0, 1], k);
				return (
					<span key={i} style={{opacity: o, color: w.hi ? '#ffd23f' : 'white', textShadow: `${OUTLINE}, 0 6px 16px rgba(0,0,0,.6)`, marginRight: '0.28em', display: 'inline-block', translate: `0 ${(1 - o) * 10}px`}}>
						{w.w}
					</span>
				);
			})}
		</div>
	);
};

/** Big red slam with a white outline under the title (reference: "STILL COMMUNIST"). */
export const RedSlam: React.FC<{text: string; frame: number; start: number; end: number; y?: number; size?: number}> = ({text, frame, start, end, y = 240, size = 104}) => {
	if (frame < start || frame > end) return null;
	const s = interpolate(frame, [start, start + 4, start + 7], [1.9, 0.94, 1], k);
	const fit = Math.min(1, 980 / (text.length * size * 0.62));
	return (
		<div
			style={{
				position: 'absolute',
				top: y,
				left: 0,
				right: 0,
				textAlign: 'center',
				fontFamily: sans,
				fontWeight: 900,
				fontSize: size * fit,
				letterSpacing: -1,
				textTransform: 'uppercase',
				color: '#e8242f',
				WebkitTextStroke: '5px white',
				paintOrder: 'stroke fill',
				textShadow: '0 8px 20px rgba(0,0,0,.55)',
				scale: String(s),
				opacity: win(frame, start, end, 5),
				rotate: '-2deg',
				whiteSpace: 'nowrap',
			}}
		>
			{text}
		</div>
	);
};

/** Gold serif year with a small-caps line under it (reference: "1945 / THE SOVIET UNION"). */
export const YearCard: React.FC<{year: string; sub?: string; frame: number; start: number; end: number; y?: number}> = ({year, sub, frame, start, end, y = 150}) => {
	if (frame < start || frame > end) return null;
	const p = interpolate(frame, [start, start + 10], [0, 1], {...k, easing: Easing.bezier(0.16, 1, 0.3, 1)});
	return (
		<div style={{position: 'absolute', top: y, left: 0, right: 0, textAlign: 'center', opacity: win(frame, start, end, 6), perspective: 900}}>
			<div
				style={{
					fontFamily: serif,
					fontWeight: 900,
					fontSize: 150,
					lineHeight: 1,
					background: 'linear-gradient(180deg, #fff1c2 0%, #e9be5c 45%, #a8741f 100%)',
					WebkitBackgroundClip: 'text',
					color: 'transparent',
					filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.7))',
					transform: `translateZ(${(1 - p) * 300}px) rotateX(${(1 - p) * 40}deg)`,
				}}
			>
				{year}
			</div>
			{sub ? (
				<div style={{marginTop: 6, fontFamily: serif, fontWeight: 700, fontSize: 34, letterSpacing: 6, color: '#f3dfae', textTransform: 'uppercase', textShadow: '0 2px 8px rgba(0,0,0,.9)', opacity: interpolate(frame, [start + 6, start + 14], [0, 1], k)}}>
					{sub}
				</div>
			) : null}
		</div>
	);
};

/**
 * Captions in the reference style: 1–3 words, white, bold, thin dark outline; one keyword in yellow
 * (numbers, names and anything in `keywords`).
 */
export const KeyCaptions: React.FC<{chunks: CaptionChunk[]; frame: number; keywords: Set<string>; y?: number}> = ({chunks, frame, keywords, y = 1250}) => {
	const c = chunks.find((x) => frame >= fr(x.s) && frame < fr(x.e));
	if (!c) return null;
	const local = frame - fr(c.s);
	const ws = c.text.split(' ');
	const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
	let hi = ws.findIndex((w) => keywords.has(norm(w)));
	if (hi < 0) hi = ws.findIndex((w) => /\d/.test(w));
	return (
		<div
			style={{
				position: 'absolute',
				left: 80,
				right: 80,
				top: y,
				textAlign: 'center',
				fontFamily: sans,
				fontWeight: 800,
				fontSize: 50,
				color: 'white',
				opacity: interpolate(local, [0, 2], [0, 1], k),
				translate: `0 ${interpolate(local, [0, 3], [8, 0], k)}px`,
				textShadow: `${OUTLINE}, 0 4px 12px rgba(0,0,0,.8)`,
			}}
		>
			{ws.map((w, i) => (
				<span key={i} style={{color: i === hi ? '#ffd23f' : 'white'}}>
					{w}
					{i < ws.length - 1 ? ' ' : ''}
				</span>
			))}
		</div>
	);
};

// The owner's blank 3D calendar art (public/cast/calendar_blank_<colour>.png), keyed by band colour.
const CAL_ART: Record<string, string> = {'#d63a2c': 'calendar_blank_red', '#2f7de1': 'calendar_blank_blue', '#7a5a2e': 'calendar_blank_brown'};
const DIMS = manifest as Record<string, number[]>;

/** Month + day set on a calendar: the owner's 3D blank page when there is one for that band colour, else a CSS page. */
const CalendarFace: React.FC<{month: string; day: string; band: string; width: number; flip: number}> = ({month, day, band, width, flip}) => {
	const art = CAL_ART[band] ? castFile(CAL_ART[band]) : null;
	if (art) {
		const d = DIMS[CAL_ART[band]] ?? [1256, 1400];
		const h = (width * d[1]) / d[0];
		return (
			<div style={{position: 'relative', width, height: h, transform: `perspective(700px) rotateX(${flip}deg)`, transformOrigin: '50% 30%'}}>
				<Img src={staticFile(art)} style={{position: 'absolute', inset: 0, width, height: h}} />
				<div style={{position: 'absolute', left: '8%', right: '1%', top: '13%', height: '17%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 900, fontSize: width * 0.15, letterSpacing: width * 0.02, color: 'white', textShadow: '0 2px 4px rgba(0,0,0,.35)', rotate: '-2deg'}}>{month}</div>
				<div style={{position: 'absolute', left: '2%', right: '10%', top: '36%', height: '52%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 900, fontSize: width * 0.46, color: '#1f1611', rotate: '-2deg'}}>{day}</div>
			</div>
		);
	}
	return (
		<div style={{width, borderRadius: width * 0.1, overflow: 'hidden', background: 'white', transform: `perspective(600px) rotateX(${flip}deg)`}}>
			<div style={{background: band, color: 'white', fontFamily: sans, fontWeight: 900, fontSize: width * 0.16, letterSpacing: 6, textAlign: 'center', padding: `${width * 0.03}px 0`}}>{month}</div>
			<div style={{fontFamily: sans, fontWeight: 900, fontSize: width * 0.56, lineHeight: 1.15, color: '#1f1611', textAlign: 'center'}}>{day}</div>
		</div>
	);
};

/** A calendar page (month band + big day); `to` flips it to a second date (and band colour). */
export const CalendarPage: React.FC<{
	month: string;
	day: string;
	to?: {month: string; day: string; at: number; color?: string};
	sub?: string;
	x: number;
	y: number;
	frame: number;
	start: number;
	end: number;
	width?: number;
	band?: string;
	rotate?: number;
	/** Draw `sub` as a dark pill (same style as Pill) so it reads over bright map colours. */
	subPill?: string;
}> = ({month, day, to, sub, x, y, frame, start, end, width = 260, band = '#d63a2c', rotate = -5, subPill}) => {
	if (frame < start || frame > end) return null;
	const flipped = to && frame >= to.at + 4;
	const flip = to ? interpolate(frame, [to.at, to.at + 4, to.at + 8], [0, 90, 0], k) : 0;
	return (
		<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', scale: String(pop(frame, start, 8)), opacity: win(frame, start, end, 5), rotate: `${rotate}deg`, filter: 'drop-shadow(0 16px 24px rgba(0,0,0,.6))'}}>
			<CalendarFace month={flipped ? to.month : month} day={flipped ? to.day : day} band={flipped && to?.color ? to.color : band} width={width} flip={flip} />
			{sub && subPill ? (
				<div style={{marginTop: 14, textAlign: 'center'}}>
					<span style={{display: 'inline-block', padding: '6px 22px', borderRadius: 999, border: `4px solid ${subPill}`, background: 'rgba(12,10,20,.78)', fontFamily: sans, fontWeight: 900, fontSize: 32, letterSpacing: 1, color: subPill, whiteSpace: 'nowrap', boxShadow: '0 6px 18px rgba(0,0,0,.55)'}}>{sub}</span>
				</div>
			) : sub ? (
				<div style={{marginTop: 12, textAlign: 'center', fontFamily: sans, fontWeight: 800, fontSize: 30, color: 'white', textShadow: OUTLINE}}>{sub}</div>
			) : null}
		</div>
	);
};

/** Small gold pill (e.g. "LUKE 2", "+11 MINUTES A YEAR"). */
export const Pill: React.FC<{text: string; x?: number; y: number; frame: number; start: number; end: number; color?: string; size?: number}> = ({text, x = 540, y, frame, start, end, color = '#ffd35c', size = 40}) => {
	if (frame < start || frame > end) return null;
	return (
		<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', scale: String(pop(frame, start, 8)), opacity: win(frame, start, end, 4), padding: '8px 24px', borderRadius: 999, border: `4px solid ${color}`, background: 'rgba(12,10,20,.78)', fontFamily: sans, fontWeight: 900, fontSize: size, letterSpacing: 1, color, whiteSpace: 'nowrap', boxShadow: '0 6px 18px rgba(0,0,0,.55)'}}>
			{text}
		</div>
	);
};

/** Orthodox church icon (onion domes, three-bar crosses), drawn flat with soft shading. Bottom-centred. */
export const OrthodoxChurch: React.FC<{width?: number}> = ({width = 220}) => {
	const cross = (x: number, y: number, s: number) => (
		<g transform={`translate(${x} ${y}) scale(${s})`} stroke="#f6d27a" strokeWidth={3} strokeLinecap="round">
			<path d="M0 -26 V0 M-6 -20 H6 M-9 -13 H9 M-6 -4 L6 -8" />
		</g>
	);
	const dome = (x: number, y: number, w: number, c: string) => (
		<path d={`M${x} ${y - w * 1.25} C${x + w * 0.15} ${y - w * 0.9} ${x + w * 0.7} ${y - w * 0.7} ${x + w * 0.55} ${y - w * 0.15} Q${x + w * 0.5} ${y} ${x} ${y} Q${x - w * 0.5} ${y} ${x - w * 0.55} ${y - w * 0.15} C${x - w * 0.7} ${y - w * 0.7} ${x - w * 0.15} ${y - w * 0.9} ${x} ${y - w * 1.25} Z`} fill={c} stroke="#5a3a10" strokeWidth={2.5} />
	);
	return (
		<svg width={width} height={width * 1.05} viewBox="0 0 220 230" style={{display: 'block', overflow: 'visible', filter: 'drop-shadow(0 10px 14px rgba(0,0,0,.6))'}}>
			{/* drums */}
			<rect x={40} y={112} width={30} height={38} fill="#f3ead8" stroke="#5a3a10" strokeWidth={2.5} />
			<rect x={150} y={112} width={30} height={38} fill="#f3ead8" stroke="#5a3a10" strokeWidth={2.5} />
			<rect x={88} y={92} width={44} height={50} fill="#f3ead8" stroke="#5a3a10" strokeWidth={2.5} />
			{/* body */}
			<rect x={30} y={146} width={160} height={82} rx={4} fill="#fbf5e8" stroke="#5a3a10" strokeWidth={3} />
			<path d="M100 228 V188 Q110 172 120 188 V228 Z" fill="#7a4b1e" stroke="#5a3a10" strokeWidth={2.5} />
			{[52, 160].map((x) => (
				<path key={x} d={`M${x} 200 V178 Q${x + 4} 170 ${x + 8} 178 V200 Z`} fill="#3c5a8a" />
			))}
			{/* domes: blue sides, gold centre */}
			{dome(55, 114, 30, '#2f6fc4')}
			{dome(165, 114, 30, '#2f6fc4')}
			{dome(110, 94, 44, '#e9b949')}
			{cross(55, 76, 0.8)}
			{cross(165, 76, 0.8)}
			{cross(110, 38, 1.05)}
		</svg>
	);
};
