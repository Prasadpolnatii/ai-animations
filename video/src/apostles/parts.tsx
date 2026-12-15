import React from 'react';
import {Easing, Img, interpolate, spring, staticFile} from 'remotion';
import {geoInterpolate} from 'd3-geo';
import {GlobeCam, globePoint} from '../components/Globe';
import {H, W} from '../lib/camera';
import {sans, serif} from '../lib/fonts';
import manifest from '../cast-manifest.json';

// Pieces for the apostles reel: portrait medallions (the owner's ap_* PNGs, initials until they exist), the hook ring
// of twelve, a medallion that rides a great-circle route from Jerusalem and lands with its name and a
// SCRIPTURE / TRADITION tag.
const DIMS = manifest as Record<string, number[]>;
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const GOLD = '#ffd27a';
export const SCRIPTURE = '#7fdcff';
export const TRADITION = '#ffb35c';
type LL = [number, number];
const vis = (frame: number, start: number, end: number, fin = 6, fout = 8) =>
	Math.min(interpolate(frame, [start, start + fin], [0, 1], K), interpolate(frame, [end - fout, end], [1, 0], K));

/** A round portrait: the owner's ap_<id>.png when it exists, else initials on a warm gradient. */
export const Medallion: React.FC<{id: string; name: string; size: number; dim?: number; glow?: number; mystery?: boolean; ring?: string}> = ({id, name, size, dim = 0, glow = 0, mystery, ring = GOLD}) => {
	const art = DIMS[`ap_${id}`];
	return (
		<div
			style={{
				width: size,
				height: size,
				borderRadius: '50%',
				overflow: 'hidden',
				position: 'relative',
				border: `${Math.max(3, size * 0.05)}px solid ${ring}`,
				background: 'radial-gradient(circle at 40% 30%, #6b4a2a 0%, #3a2414 70%, #1d120a 100%)',
				boxShadow: `0 0 ${12 + glow * 40}px rgba(255,210,122,${0.25 + glow * 0.7}), 0 8px 14px rgba(0,0,0,.6)`,
				filter: `grayscale(${dim}) brightness(${1 - dim * 0.55})`,
			}}
		>
			{id === 'judas' && !art ? (
				<svg viewBox="0 0 100 100" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
					<rect width="100" height="100" fill="#1a1410" />
					<path d="M50 18 C36 18 30 30 31 42 C32 52 38 58 42 60 C30 63 20 72 16 100 L84 100 C80 72 70 63 58 60 C62 58 68 52 69 42 C70 30 64 18 50 18 Z" fill="#050403" />
					<path d="M50 14 C30 14 24 34 26 50 L20 100 L80 100 L74 50 C76 34 70 14 50 14 Z" fill="none" stroke="#3a2e22" strokeWidth="3" />
				</svg>
			) : mystery ? (
				<div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: serif, fontWeight: 900, fontSize: size * 0.6, color: GOLD, textShadow: '0 0 20px rgba(255,210,122,.8)'}}>?</div>
			) : art ? (
				<Img src={staticFile(`cast/ap_${id}.png`)} style={{position: 'absolute', left: '50%', top: '6%', width: size * 1.15, translate: '-50% 0'}} />
			) : (
				<div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: serif, fontWeight: 900, fontSize: size * 0.34, color: '#ffe9b8'}}>
					{name
						.split(' ')
						.map((w) => w[0])
						.join('')
						.slice(0, 2)}
				</div>
			)}
		</div>
	);
};

/** A small outlined SCRIPTURE / TRADITION tag with an optional reference. */
export const KindTag: React.FC<{kind: 'SCRIPTURE' | 'TRADITION'; refText?: string; size?: number}> = ({kind, refText, size = 26}) => {
	const c = kind === 'SCRIPTURE' ? SCRIPTURE : TRADITION;
	return (
		<div style={{display: 'inline-flex', alignItems: 'center', gap: 10, padding: '4px 14px', border: `2px solid ${c}`, borderRadius: 6, background: 'rgba(4,8,18,.6)', fontFamily: sans, fontWeight: 800, fontSize: size, letterSpacing: 3, color: c, whiteSpace: 'nowrap'}}>
			{kind}
			{refText ? <span style={{color: 'white', letterSpacing: 1}}>· {refText}</span> : null}
		</div>
	);
};

/**
 * The hook: twelve medallions in a ring. At `dimAt` all but the mystery one dim; the mystery one turns into a glowing
 * "?" (we reveal who it is at the end).
 */
export const Ring: React.FC<{frame: number; start: number; dimAt: number; end: number; people: {id: string; name: string}[]; mysteryIndex: number; cx?: number; cy?: number; radius?: number}> = ({
	frame,
	start,
	dimAt,
	end,
	people,
	mysteryIndex,
	cx = W / 2,
	cy = 760,
	radius = 330,
}) => {
	if (frame < start || frame > end) return null;
	const o = vis(frame, start, end, 4, 8);
	const turn = interpolate(frame, [start, end], [0, 0.25], K);
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			{people.map((p, i) => {
				const a = (i / people.length) * Math.PI * 2 - Math.PI / 2 + turn;
				const inS = spring({frame: frame - start - i * 1.2, fps: 30, config: {damping: 11, stiffness: 170}});
				const isM = i === mysteryIndex;
				const d = frame >= dimAt && !isM ? interpolate(frame, [dimAt, dimAt + 10], [0, 1], K) : 0;
				const mys = isM && frame >= dimAt;
				const pulse = mys ? 0.6 + 0.4 * Math.sin((frame - dimAt) / 4) : 0;
				const grow = mys ? 1 + 0.35 * interpolate(frame, [dimAt, dimAt + 12], [0, 1], {...K, easing: Easing.out(Easing.back(2))}) : 1;
				return (
					<div key={p.id} style={{position: 'absolute', left: cx + Math.cos(a) * radius, top: cy + Math.sin(a) * radius, translate: '-50% -50%', scale: String(inS * grow), zIndex: isM ? 2 : 1}}>
						<Medallion id={p.id} name={p.name} size={150} dim={d} glow={pulse} mystery={mys} />
					</div>
				);
			})}
		</div>
	);
};

/**
 * An apostle's journey: a dashed great-circle line from Jerusalem that draws on, his medallion riding its head, and on
 * landing a pin with his name, the place and a SCRIPTURE / TRADITION tag. `side` puts the label left or right.
 */
export const Journey: React.FC<{
	cam: GlobeCam;
	frame: number;
	start: number;
	dur: number;
	end: number;
	from: LL;
	to: LL;
	id: string;
	name: string;
	place: string;
	kind: 'SCRIPTURE' | 'TRADITION';
	refText?: string;
	side?: 1 | -1;
	dy?: number;
	labelEnd?: number;
	dashed?: boolean;
	color?: string;
	/** extra label offset in px (moves the label clear of other medallions; a leader line joins it to the pin) */
	labelDx?: number;
	/** 'body' = line, medallion and pin; 'label' = only the label (drawn in a top layer above every medallion) */
	layer?: 'all' | 'body' | 'label';
}> = ({cam, frame, start, dur, end, from, to, id, name, place, kind, refText, side = 1, dy = -40, labelEnd = 1e9, dashed = true, color = GOLD, labelDx = 0, layer = 'all'}) => {
	if (frame < start || frame > end) return null;
	const t = interpolate(frame, [start, start + dur], [0, 1], {...K, easing: Easing.inOut(Easing.cubic)});
	const ip = geoInterpolate(from, to);
	const n = 60;
	const pts = Array.from({length: Math.round(n * t) + 1}, (_, i) => globePoint(cam, ip(i / n) as LL));
	let d = '';
	let pen = false;
	for (const q of pts) {
		if (q.visible) {
			d += `${pen ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
			pen = true;
		} else pen = false;
	}
	const head = pts[pts.length - 1];
	const landed = frame - (start + dur);
	const o = vis(frame, start, end, 3, 8);
	const lab = landed >= 0 ? interpolate(landed, [0, 8], [0, 1], K) * interpolate(frame, [labelEnd - 6, labelEnd], [1, 0], K) : 0;
	const pin = globePoint(cam, to);
	const ms = landed >= 0 ? 0.62 : 0.8;
	const body = layer !== 'label';
	const label = layer !== 'body';
	const lx = pin.x + side * 70 + labelDx;
	const ly = pin.y + dy - 60;
	const lead = Math.hypot(lx - pin.x, ly + 60 - pin.y) > 140;
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			{body ? <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
				<path d={d} fill="none" stroke="rgba(0,0,0,.55)" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
				<path d={d} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? '16 10' : undefined} style={{filter: `drop-shadow(0 0 8px ${color})`}} />
			</svg> : null}
			{body && head && head.visible ? (
				<div style={{position: 'absolute', left: landed >= 0 ? pin.x : head.x, top: (landed >= 0 ? pin.y : head.y) - 70 * ms, translate: '-50% -50%'}}>
					<Medallion id={id} name={name} size={130 * ms} glow={landed >= 0 ? 0.3 : 0.7} />
				</div>
			) : null}
			{body && landed >= 0 && pin.visible ? (
				<div style={{position: 'absolute', left: pin.x, top: pin.y, translate: '-50% -50%', width: 18, height: 18, borderRadius: '50%', background: '#fff6d8', border: `4px solid ${kind === 'SCRIPTURE' ? SCRIPTURE : TRADITION}`, boxShadow: '0 0 12px rgba(0,0,0,.6)'}} />
			) : null}
			{label && landed >= 0 && pin.visible && name && lab > 0 ? (
				<>
					{lead ? (
						<svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: lab}}>
							<line x1={pin.x} y1={pin.y} x2={lx} y2={ly + 60} stroke="rgba(0,0,0,.55)" strokeWidth={5} />
							<line x1={pin.x} y1={pin.y} x2={lx} y2={ly + 60} stroke={GOLD} strokeWidth={2.4} style={{filter: `drop-shadow(0 0 4px ${GOLD})`}} />
						</svg>
					) : null}
					{/* label on a soft dark backing pill so it reads over any slab, sea or medallion */}
					<div
						style={{
							position: 'absolute',
							left: lx,
							top: ly,
							translate: side > 0 ? '0 0' : '-100% 0',
							textAlign: side > 0 ? 'left' : 'right',
							opacity: lab,
							whiteSpace: 'nowrap',
							padding: '8px 16px 10px',
							borderRadius: 16,
							background: 'rgba(4,8,18,.66)',
							border: '1.5px solid rgba(255,210,122,.4)',
							boxShadow: '0 8px 20px rgba(0,0,0,.45)',
						}}
					>
						<div style={{fontFamily: serif, fontWeight: 900, fontSize: 48, color: GOLD, lineHeight: 1.05, textShadow: '0 3px 10px rgba(0,0,0,.95), 0 0 2px #000'}}>{name}</div>
						<div style={{fontFamily: sans, fontWeight: 900, fontSize: 30, letterSpacing: 2, color: 'white', textShadow: '0 2px 8px rgba(0,0,0,.95)', margin: '2px 0 8px'}}>{place.toUpperCase()}</div>
						<KindTag kind={kind} refText={refText} size={22} />
					</div>
				</>
			) : null}
		</div>
	);
};
