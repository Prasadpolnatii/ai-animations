import React from 'react';
import {Easing, interpolate} from 'remotion';
import {geoInterpolate} from 'd3-geo';
import {GlobeCam, globePoint} from './Globe';
import {H, W} from '../lib/camera';
import {sans, serif} from '../lib/fonts';
import {pop, rand, wobble} from '../lib/anim';

// Techniques adopted from the reference map reels (see REFERENCE_STYLE_GUIDE.md): rolling year badge, chapter
// badge, pins raining onto a region, chunky 3D arrows, labels lying on the ground, black number boxes, earthquake
// shake and a tilt-shift ending.
type LL = [number, number];
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const vis = (frame: number, start: number, end: number, fin = 6, fout = 8) =>
	Math.min(interpolate(frame, [start, start + fin], [0, 1], K), interpolate(frame, [end - fout, end], [1, 0], K));

/**
 * Persistent date badge, top centre, that rolls like an odometer when the value changes.
 * steps: [frame, text] in time order; the badge appears at the first step and leaves at `end`.
 */
export const YearBadge: React.FC<{steps: [number, string][]; frame: number; end: number; y?: number; color?: string; /** pin to the right edge (px from it) instead of centring */ right?: number}> = ({
	steps,
	frame,
	end,
	y = 200,
	color = '#ffd27a',
	right,
}) => {
	if (!steps.length || frame < steps[0][0] || frame > end) return null;
	let i = 0;
	while (i + 1 < steps.length && frame >= steps[i + 1][0]) i++;
	const ROLL = 9;
	const t = i > 0 ? interpolate(frame, [steps[i][0], steps[i][0] + ROLL], [0, 1], {...K, easing: Easing.bezier(0.3, 0.9, 0.3, 1.15)}) : 1;
	const s = pop(frame, steps[0][0], 9);
	const o = interpolate(frame, [end - 8, end], [1, 0], K);
	const H0 = 92;
	const row = (text: string, dy: number) => (
		<div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `translateY(${dy}px)`}}>
			{text}
		</div>
	);
	return (
		<div style={{position: 'absolute', ...(right !== undefined ? {right, transformOrigin: '100% 50%'} : {left: W / 2, translate: '-50% 0'}), top: y, scale: String(s), opacity: o}}>
			<div
				style={{
					position: 'relative',
					minWidth: 300,
					height: H0,
					padding: '0 34px',
					overflow: 'hidden',
					borderRadius: 20,
					background: 'linear-gradient(180deg,#1b2233,#0b0f19)',
					border: `4px solid ${color}`,
					boxShadow: `0 10px 0 rgba(0,0,0,.45), 0 0 26px ${color}55`,
					fontFamily: sans,
					fontWeight: 900,
					fontSize: 58,
					letterSpacing: 1,
					color: 'white',
				}}
			>
				<div style={{visibility: 'hidden', lineHeight: `${H0}px`, whiteSpace: 'nowrap'}}>{steps[i][1]}</div>
				{i > 0 && t < 1 ? row(steps[i - 1][1], -t * H0) : null}
				{row(steps[i][1], (1 - t) * H0)}
			</div>
		</div>
	);
};

/** Numbered chapter badge, top left: a gold disc with the number and a short label sliding out. */
export const ChapterBadge: React.FC<{n: number; label: string; frame: number; start: number; end: number; y?: number}> = ({n, label, frame, start, end, y = 200}) => {
	if (frame < start || frame > end) return null;
	const o = vis(frame, start, end, 1, 8);
	const slide = interpolate(frame, [start + 4, start + 14], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{position: 'absolute', left: 60, top: y, display: 'flex', alignItems: 'center', opacity: o}}>
			<div
				style={{
					width: 92,
					height: 92,
					borderRadius: 46,
					background: 'radial-gradient(circle at 35% 30%,#ffe7a8,#e0a632 60%,#9c6a12)',
					boxShadow: '0 8px 0 rgba(0,0,0,.4)',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					fontFamily: sans,
					fontWeight: 900,
					fontSize: 56,
					color: '#2a1a05',
					scale: String(pop(frame, start, 8)),
					zIndex: 1,
				}}
			>
				{n}
			</div>
			<div
				style={{
					marginLeft: -20,
					paddingLeft: 36,
					paddingRight: 26,
					height: 64,
					display: 'flex',
					alignItems: 'center',
					background: 'rgba(8,12,22,.82)',
					border: '3px solid #e0a632',
					borderRadius: '0 16px 16px 0',
					fontFamily: sans,
					fontWeight: 800,
					fontSize: 38,
					color: 'white',
					whiteSpace: 'nowrap',
					clipPath: `inset(0 ${(1 - slide) * 100}% 0 0)`,
				}}
			>
				{label}
			</div>
		</div>
	);
};

/** Teardrop map pins dropping onto points with a stagger and a small bounce. Returns nothing before `start`. */
export const PinRain: React.FC<{cam: GlobeCam; pts: LL[]; frame: number; start: number; end: number; stagger?: number; size?: number; color?: string}> = ({
	cam,
	pts,
	frame,
	start,
	end,
	stagger = 2,
	size = 46,
	color = 'white',
}) => {
	if (frame < start || frame > end) return null;
	const o = interpolate(frame, [end - 8, end], [1, 0], K);
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0}} opacity={o}>
			{pts.map((ll, i) => {
				const f0 = start + i * stagger;
				if (frame < f0) return null;
				const p = globePoint(cam, ll);
				if (!p.visible) return null;
				const drop = interpolate(frame, [f0, f0 + 6, f0 + 9, f0 + 12], [-260, 0, -18, 0], {...K, easing: Easing.out(Easing.quad)});
				const a = interpolate(frame, [f0, f0 + 3], [0, 1], K);
				const s = size;
				return (
					<g key={i} transform={`translate(${p.x} ${p.y + drop})`} opacity={a}>
						<ellipse cx={0} cy={0} rx={s * 0.28} ry={s * 0.1} fill="rgba(0,0,0,.45)" transform={`translate(0 ${-drop})`} />
						<path
							d={`M0 0 C ${-s * 0.1} ${-s * 0.35} ${-s * 0.42} ${-s * 0.55} ${-s * 0.42} ${-s * 0.86} A ${s * 0.42} ${s * 0.42} 0 1 1 ${s * 0.42} ${-s * 0.86} C ${s * 0.42} ${-s * 0.55} ${s * 0.1} ${-s * 0.35} 0 0 Z`}
							fill={color}
							stroke="#1a1f2b"
							strokeWidth={4}
						/>
						<circle cx={0} cy={-s * 0.86} r={s * 0.16} fill="#1a1f2b" />
					</g>
				);
			})}
		</svg>
	);
};

/**
 * Chunky extruded arrow along a great-circle path (optionally bowed up into an arc), growing from `from` to `to`.
 * dashed = influence/sea route; solid = movement.
 */
export const Arrow3D: React.FC<{
	cam: GlobeCam;
	via: LL[];
	frame: number;
	start: number;
	dur: number;
	end?: number;
	color?: string;
	width?: number;
	dashed?: boolean;
	bow?: number;
}> = ({cam, via, frame, start, dur, end = 1e9, color = '#ffd23f', width = 26, dashed, bow = 0.12}) => {
	if (frame < start || frame > end) return null;
	const t = interpolate(frame, [start, start + dur], [0, 1], {...K, easing: Easing.inOut(Easing.cubic)});
	const o = interpolate(frame, [end - 8, end], [1, 0], K);
	// sample the polyline of great-circle legs
	const raw: {x: number; y: number; visible: boolean}[] = [];
	for (let l = 0; l + 1 < via.length; l++) {
		const ip = geoInterpolate(via[l], via[l + 1]);
		for (let i = l === 0 ? 0 : 1; i <= 40; i++) raw.push(globePoint(cam, ip(i / 40) as LL));
	}
	// bow: lift the middle of the path toward the top of the screen (a flight arc)
	const a0 = raw[0];
	const a1 = raw[raw.length - 1];
	const len = Math.hypot(a1.x - a0.x, a1.y - a0.y);
	const pts = raw.map((p, i) => {
		const u = i / (raw.length - 1);
		return {x: p.x, y: p.y - Math.sin(u * Math.PI) * len * bow, visible: p.visible};
	});
	const n = Math.max(2, Math.round(pts.length * t));
	const shown = pts.slice(0, n).filter((p) => p.visible);
	if (shown.length < 2) return null;
	const d = shown.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
	const h = shown[shown.length - 1];
	const g = shown[Math.max(0, shown.length - 4)];
	const ang = Math.atan2(h.y - g.y, h.x - g.x);
	const hw = width * 1.25;
	const hl = width * 1.6;
	const tip = `M${hl} 0 L${-hl * 0.3} ${-hw} L${-hl * 0.3} ${hw} Z`;
	const dash = dashed ? `${width * 1.3} ${width * 0.9}` : undefined;
	const ex = 9; // extrusion depth (px down)
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0}} opacity={o}>
			<path d={d} fill="none" stroke="rgba(0,0,0,.35)" strokeWidth={width + 4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} transform={`translate(6 ${ex + 10})`} style={{filter: 'blur(6px)'}} />
			<path d={d} fill="none" stroke="#7a5200" strokeWidth={width} strokeLinecap={dashed ? 'butt' : 'round'} strokeLinejoin="round" strokeDasharray={dash} transform={`translate(0 ${ex})`} />
			<path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap={dashed ? 'butt' : 'round'} strokeLinejoin="round" strokeDasharray={dash} />
			<path d={d} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth={width * 0.22} strokeLinecap="round" strokeDasharray={dash} transform={`translate(0 ${-width * 0.22})`} />
			<g transform={`translate(${h.x} ${h.y}) rotate(${(ang * 180) / Math.PI})`}>
				<path d={tip} fill="#7a5200" transform={`translate(0 ${ex})`} />
				<path d={tip} fill={color} stroke="rgba(255,255,255,.6)" strokeWidth={3} />
			</g>
		</svg>
	);
};

/** A 3D label lying on the map at a geo point, tilted to match an oblique camera; rises up out of the ground. */
export const GroundLabel: React.FC<{cam: GlobeCam; at: LL; text: string; frame: number; start: number; end: number; tilt?: number; size?: number; color?: string; dy?: number}> = ({
	cam,
	at,
	text,
	frame,
	start,
	end,
	tilt = 52,
	size = 96,
	color = 'white',
	dy = 0,
}) => {
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, at);
	if (!p.visible) return null;
	const rise = interpolate(frame, [start, start + 10], [90, tilt], {...K, easing: Easing.out(Easing.back(1.6))});
	const o = vis(frame, start, end, 4, 8);
	const shadow = Array.from({length: 8}, (_, i) => `0 ${i + 1}px 0 #6b4a12`).join(',');
	return (
		<div style={{position: 'absolute', left: p.x, top: p.y + dy, translate: '-50% -60%', perspective: 900, opacity: o}}>
			<div
				style={{
					transform: `rotateX(${rise}deg)`,
					transformOrigin: '50% 100%',
					fontFamily: sans,
					fontWeight: 900,
					fontSize: size,
					color,
					whiteSpace: 'nowrap',
					letterSpacing: 2,
					textShadow: `${shadow}, 0 14px 22px rgba(0,0,0,.6)`,
				}}
			>
				{text}
			</div>
		</div>
	);
};

/** Black slab with a big white number/word, stamps in (reference: "470 MILLION"). */
export const NumberBox: React.FC<{text: string; sub?: string; x: number; y: number; frame: number; start: number; end: number; rot?: number; size?: number}> = ({text, sub, x, y, frame, start, end, rot = -3, size = 84}) => {
	if (frame < start || frame > end) return null;
	const s = interpolate(frame, [start, start + 4, start + 8], [1.8, 0.94, 1], {...K, easing: Easing.out(Easing.quad)});
	const o = vis(frame, start, end, 2, 8);
	return (
		<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', rotate: `${rot}deg`, scale: String(s), opacity: o}}>
			<div style={{background: '#0a0a0c', padding: '14px 34px 18px', borderRadius: 10, boxShadow: '0 14px 0 rgba(0,0,0,.35)', textAlign: 'center'}}>
				<div style={{fontFamily: sans, fontWeight: 900, fontSize: size, color: 'white', lineHeight: 1, whiteSpace: 'nowrap'}}>{text}</div>
				{sub ? <div style={{fontFamily: sans, fontWeight: 800, fontSize: Math.round(size * 0.38), color: '#ffd27a', marginTop: 8, letterSpacing: 3}}>{sub}</div> : null}
			</div>
		</div>
	);
};

/** Earthquake: returns a CSS transform for a container, strongest at `start`, decaying over `dur` frames. */
export const quake = (frame: number, start: number, dur: number, amp = 34) => {
	if (frame < start || frame > start + dur) return 'none';
	const k = Math.pow(1 - (frame - start) / dur, 1.6);
	const x = wobble(frame, 2.7, 3) * amp * k;
	const y = wobble(frame, 3.3, 9) * amp * 0.7 * k;
	const r = wobble(frame, 1.9, 5) * 1.4 * k;
	return `translate(${x}px, ${y}px) rotate(${r}deg)`;
};

/** Dust specks falling from the top during a quake. */
export const QuakeDust: React.FC<{frame: number; start: number; dur: number; n?: number}> = ({frame, start, dur, n = 60}) => {
	if (frame < start || frame > start + dur) return null;
	const f = frame - start;
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
			{Array.from({length: n}, (_, i) => {
				const x = rand(i) * W;
				const v = 14 + rand(i + 99) * 30;
				const y = -40 + (f - rand(i + 7) * 10) * v;
				const o = interpolate(f, [0, 3, dur - 10, dur], [0, 0.9, 0.9, 0], K);
				return <circle key={i} cx={x + Math.sin(f * 0.3 + i) * 6} cy={y} r={2 + rand(i + 3) * 5} fill="#c9b79a" opacity={o} />;
			})}
		</svg>
	);
};

/** Miniature look for the last shot: blurred top and bottom bands. */
export const TiltShift: React.FC<{frame: number; start: number; strength?: number}> = ({frame, start, strength = 10}) => {
	if (frame < start) return null;
	const b = interpolate(frame, [start, start + 20], [0, strength], K);
	const band = (top: boolean) => (
		<div
			style={{
				position: 'absolute',
				left: 0,
				right: 0,
				[top ? 'top' : 'bottom']: 0,
				height: H * 0.34,
				backdropFilter: `blur(${b}px) saturate(1.25)`,
				WebkitMaskImage: `linear-gradient(${top ? 'to bottom' : 'to top'}, black 30%, transparent)`,
				maskImage: `linear-gradient(${top ? 'to bottom' : 'to top'}, black 30%, transparent)`,
			}}
		/>
	);
	return (
		<>
			{band(true)}
			{band(false)}
		</>
	);
};

/** Huge hook question shown one word at a time, centred (reference 64173). words: [frame, word][] */
export const OneWord: React.FC<{words: [number, string][]; frame: number; end: number; y?: number; hot?: string[]}> = ({words, frame, end, y = 1330, hot = []}) => {
	if (!words.length || frame < words[0][0] || frame > end) return null;
	let i = 0;
	while (i + 1 < words.length && frame >= words[i + 1][0]) i++;
	const [f0, w] = words[i];
	const s = interpolate(frame, [f0, f0 + 3, f0 + 6], [0.6, 1.12, 1], K);
	const isHot = hot.includes(w.toLowerCase().replace(/[^a-z']/g, ''));
	return (
		<div
			style={{
				position: 'absolute',
				left: W / 2,
				top: y,
				translate: '-50% -50%',
				scale: String(s),
				fontFamily: serif,
				fontWeight: 900,
				fontSize: isHot ? 150 : 120,
				color: isHot ? '#ffd23f' : 'white',
				whiteSpace: 'nowrap',
				WebkitTextStroke: '6px #0b0b0b',
				paintOrder: 'stroke fill',
				textShadow: '0 10px 0 rgba(0,0,0,.5), 0 0 40px rgba(0,0,0,.6)',
			}}
		>
			{w}
		</div>
	);
};
