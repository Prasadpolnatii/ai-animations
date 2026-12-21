// Shared pieces of the "Lost in the Bible" series (parts 3+): camera blending in aim space, numbered map pins,
// theory tags, the comment board, stamps and the follow button. Visual only; no Remotion audio here.
import React from 'react';
import {Easing, Img, interpolate, spring, staticFile} from 'remotion';
import {aim, GlobeCam, globePoint} from './Globe';
import {sans} from '../lib/fonts';
import {GOLD} from '../apostles/parts';
import manifest from '../cast-manifest.json';

const DIMS = manifest as Record<string, number[]>;
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export type LL = [number, number];

// ---------- camera: shots blended in aim space (the target never drifts) ----------
export type Shot = {at: LL; r: number; tilt: number; y: number};
export type ShotMove = Shot & {t0: number; t1: number};
export const shot = (ll: LL, r: number, tilt = 0, y = 900): Shot => ({at: ll, r, tilt, y});
const EASE = Easing.bezier(0.65, 0, 0.35, 1);
export const camAt = (ms: number, start: Shot, moves: ShotMove[]): GlobeCam => {
	const toCam = (s: Shot) => aim(s.at, s.r, s.tilt, s.y);
	let cur = start;
	for (const m of moves) {
		if (ms <= m.t0) return toCam(cur);
		const e = EASE(Math.min(1, (ms - m.t0) / Math.max(1, m.t1 - m.t0)));
		const l = (a: number, b: number) => a + (b - a) * e;
		const dLon = ((m.at[0] - cur.at[0] + 540) % 360) - 180; // the short way round, across the date line if need be
		const next: Shot = {at: [cur.at[0] + dLon * e, l(cur.at[1], m.at[1])], r: Math.exp(l(Math.log(cur.r), Math.log(m.r))), tilt: l(cur.tilt, m.tilt), y: l(cur.y, m.y)};
		if (e < 1) return toCam(next);
		cur = m;
	}
	return toCam(cur);
};

export const Fade: React.FC<{frame: number; start: number; end: number; children: React.ReactNode; style?: React.CSSProperties}> = ({frame, start, end, children, style}) => {
	if (frame < start || frame > end) return null;
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	return <div style={{position: 'absolute', opacity: o, ...style}}>{children}</div>;
};
export const TheoryTag: React.FC<{text: string}> = ({text}) => (
	<div style={{display: 'inline-flex', alignItems: 'center', gap: 10, padding: '4px 14px', border: '2px solid #ff9f43', borderRadius: 6, background: 'rgba(4,8,18,.66)', fontFamily: sans, fontWeight: 800, fontSize: 22, letterSpacing: 3, color: '#ff9f43', whiteSpace: 'nowrap'}}>
		THEORY <span style={{color: 'white', letterSpacing: 1}}>· {text}</span>
	</div>
);

/** Numbered map pin with a leader line. */
export const NumPin: React.FC<{cam: GlobeCam; at: LL; n: number; frame: number; start: number; end: number; label?: string; dx?: number; dy?: number; side?: 'left' | 'right'}> = ({cam, at: ll, n, frame, start, end, label, dx = 0, dy = -100, side = 'right'}) => {
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, ll);
	if (!p.visible) return null;
	const o = Math.min(interpolate(frame, [start, start + 3], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	const grow = interpolate(frame, [start, start + 6], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	const s = spring({frame: frame - start - 3, fps: 30, config: {damping: 11, stiffness: 190}});
	const hx = p.x + dx * grow;
	const hy = p.y + dy * grow;
	const R0 = 30;
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				<line x1={p.x} y1={p.y} x2={hx} y2={hy} stroke="#1a1f2b" strokeWidth={7} strokeLinecap="round" />
				<line x1={p.x} y1={p.y} x2={hx} y2={hy} stroke="#ffd27a" strokeWidth={3} strokeLinecap="round" />
				<circle cx={p.x} cy={p.y} r={8} fill="#fff6d8" stroke="#1a1f2b" strokeWidth={3} />
			</svg>
			<div style={{position: 'absolute', left: hx, top: hy, translate: '-50% -50%', scale: String(s), width: R0 * 2, height: R0 * 2, borderRadius: R0, background: 'radial-gradient(circle at 35% 30%,#ffe7a8,#e0a632 60%,#9c6a12)', border: '4px solid #1a1f2b', boxShadow: '0 5px 0 rgba(0,0,0,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 900, fontSize: 36, color: '#1d1305'}}>{n}</div>
			{label ? (
				<div style={{position: 'absolute', top: hy, ...(side === 'right' ? {left: hx + R0 + 12} : {left: hx - R0 - 12, translate: '-100% 0'}), marginTop: -18, opacity: interpolate(frame, [start + 5, start + 10], [0, 1], K), padding: '2px 12px', borderRadius: 8, background: 'rgba(8,12,22,.7)', fontFamily: sans, fontWeight: 900, fontSize: 28, letterSpacing: 2, color: 'white', whiteSpace: 'nowrap'}}>{label}</div>
			) : null}
		</div>
	);
};

/** A labelled dot at a route end. */
export const EndDot: React.FC<{cam: GlobeCam; at: LL; label: string; frame: number; start: number; end: number; below?: boolean}> = ({cam, at: ll, label, frame, start, end, below}) => {
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, ll);
	if (!p.visible) return null;
	const o = Math.min(interpolate(frame, [start, start + 5], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			<div style={{position: 'absolute', left: p.x, top: p.y, translate: '-50% -50%', width: 22, height: 22, borderRadius: 11, background: GOLD, border: '4px solid #1a1f2b', boxShadow: '0 0 18px rgba(255,210,122,.9)'}} />
			<div style={{position: 'absolute', left: p.x, top: below ? p.y + 22 : p.y - 22, translate: below ? '-50% 0' : '-50% -100%', padding: '4px 16px', borderRadius: 10, background: 'rgba(8,12,22,.82)', border: '2px solid rgba(255,210,122,.6)', fontFamily: sans, fontWeight: 900, fontSize: 32, letterSpacing: 3, color: 'white', whiteSpace: 'nowrap'}}>{label}</div>
		</div>
	);
};

/** The 2x2 "which one do you believe?" board: [art name, title] per theory; `lit` = frame each card flashes. */
export const TheoryBoard: React.FC<{theories: [string, string][]; frame: number; start: number; end: number; lit: number[]}> = ({theories, frame, start, end, lit}) => {
	if (frame < start || frame > end) return null;
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 1], K), interpolate(frame, [end - 8, end], [1, 0], K));
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			{theories.map(([art, title], i) => {
				const cx = i % 2 === 0 ? 320 : 760;
				const cy = i < 2 ? 470 : 830;
				const s = spring({frame: frame - start - i * 3, fps: 30, config: {damping: 12, stiffness: 170}});
				const hot = frame >= lit[i] && frame < lit[i] + 14;
				return (
					<div key={art} style={{position: 'absolute', left: cx, top: cy, width: 390, height: 320, translate: '-50% -50%', scale: String(Math.min(1.12, s) * (hot ? 1.08 : 1)), borderRadius: 22, background: 'linear-gradient(180deg,#1b2233,#0b0f19)', border: `5px solid ${hot ? '#ffd23f' : '#e0a632'}`, boxShadow: hot ? '0 0 40px rgba(255,210,63,.8)' : '0 12px 0 rgba(0,0,0,.45)', overflow: 'hidden'}}>
						{DIMS[art] ? <Img src={staticFile(`cast/${art}.png`)} style={{position: 'absolute', left: 10, top: 18, height: 220, width: 370, objectFit: 'contain'}} /> : null}
						<div style={{position: 'absolute', left: 14, top: 12, width: 64, height: 64, borderRadius: 32, background: 'radial-gradient(circle at 35% 30%,#ffe7a8,#e0a632 60%,#9c6a12)', border: '3px solid #1a1f2b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 900, fontSize: 40, color: '#1d1305'}}>{i + 1}</div>
						<div style={{position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 32, color: 'white', textShadow: '0 2px 8px rgba(0,0,0,.9)', whiteSpace: 'nowrap'}}>{title}</div>
					</div>
				);
			})}
		</div>
	);
};

export const Stamp: React.FC<{text: string; frame: number; start: number; end: number; x: number; y: number; rot?: number; color?: string; size?: number}> = ({text, frame, start, end, x, y, rot = -8, color = '#ff3b30', size = 64}) => {
	if (frame < start || frame > end) return null;
	const s = interpolate(frame, [start, start + 4, start + 7], [2.4, 0.92, 1], K);
	const o = Math.min(interpolate(frame, [start, start + 3], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	return (
		<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', rotate: `${rot}deg`, scale: String(s), opacity: o, padding: '6px 22px', border: `6px solid ${color}`, borderRadius: 10, fontFamily: sans, fontWeight: 900, fontSize: size, letterSpacing: 4, color, background: 'rgba(8,12,22,.55)', whiteSpace: 'nowrap', textShadow: '0 2px 0 rgba(0,0,0,.4)'}}>
			{text}
		</div>
	);
};


/** "+ FOLLOW" pill that pops in and flips to "FOLLOWING" when the hand taps it. */
export const FollowButton: React.FC<{frame: number; start: number; tap: number; y?: number}> = ({frame, start, tap, y = 610}) => {
	if (frame < start) return null;
	const s = 0.6 + 0.4 * spring({frame: frame - start, fps: 30, config: {damping: 10, stiffness: 180}});
	const tapped = frame >= tap;
	return (
		<div style={{position: 'absolute', left: 540, top: y, translate: '-50% -50%', scale: String(s), opacity: interpolate(frame - start, [0, 4], [0, 1], K)}}>
			<div style={{padding: '18px 54px', borderRadius: 999, background: tapped ? '#2b2f3a' : '#e8242f', border: '4px solid white', fontFamily: sans, fontWeight: 900, fontSize: 56, color: 'white', boxShadow: '0 12px 0 rgba(0,0,0,.35)', whiteSpace: 'nowrap'}}>{tapped ? '✓ FOLLOWING' : '+ FOLLOW'}</div>
			<div style={{position: 'absolute', right: -40, bottom: -70, fontSize: 90, translate: `0 ${tapped ? 0 : interpolate(frame - start, [0, 12], [60, 0], K)}px`}}>👆</div>
		</div>
	);
};
