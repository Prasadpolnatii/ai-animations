import React from 'react';
import {Easing, interpolate} from 'remotion';
import {pop} from '../lib/anim';
import {Cam, H, toScreen, W} from '../lib/camera';
import {sans} from '../lib/fonts';

type LonLat = [number, number];

/**
 * Territory highlight (reference style): clean colour fill, crisp thin white border, a darker extruded
 * "slab" underneath for a subtle 3D lift, a soft outer glow, and optional rivers drawn on top.
 * `rings` are [lon,lat] rings (outer + holes such as lakes), filled even-odd.
 */
export const Region: React.FC<{
	cam: Cam;
	rings: LonLat[][];
	rivers?: LonLat[][];
	color: string;
	frame: number;
	start: number;
	end?: number;
	opacity?: number;
	/** 'slab' = reference-reel look: solid fill, dark ink outline, thick extruded sides, deep shadow.
	 *  'draw' = the archaeology film's highlight: a four-layer glowing border draws itself on, then the shape fills
	 *  with colour + a halftone dot texture; the glow pulses slowly while it stays up. */
	variant?: 'glow' | 'slab' | 'draw';
	/** 'draw' only: the border colour (defaults to a light tint of `color`) */
	line?: string;
}> = ({cam, rings, rivers = [], color, frame, start, end = 1e9, opacity = 0.62, variant = 'glow', line}) => {
	const uid = React.useId().replace(/:/g, '');
	if (frame < start || frame > end) return null;
	const p = pop(frame, start, 9);
	const out = interpolate(frame, [end - 6, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const scr = rings.map((r) => r.map(([lo, la]) => toScreen(lo, la, cam)));
	const outer = scr.reduce((a, r) => (r.length > a.length ? r : a), scr[0]);
	const cx = outer.reduce((a, b) => a + b.x, 0) / outer.length;
	const cy = outer.reduce((a, b) => a + b.y, 0) / outer.length;
	const d = scr.map((r) => r.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ') + 'Z').join(' ');
	const rv = rivers.map((r) => r.map(([lo, la], i) => {
		const q = toScreen(lo, la, cam);
		return `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`;
	}).join(' '));
	const lift = 7 * Math.min(1, p);
	if (variant === 'draw') {
		// 1) the glowing border draws itself on (0–36 f), 2) colour + halftone fill (18–46 f),
		// 3) pop-up: the shape lifts into a thick 3D slab with a scale pop and a pulse ring (34–50 f), 4) glow keeps pulsing
		const ease = Easing.bezier(0.16, 1, 0.3, 1);
		const k = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
		const draw = interpolate(frame, [start, start + 36], [0, 1], {...k, easing: ease});
		const fill = interpolate(frame, [start + 18, start + 46], [0, 1], {...k, easing: ease});
		const up = interpolate(frame, [start + 34, start + 46], [0, 1], {...k, easing: ease});
		const popS = interpolate(frame, [start + 34, start + 41, start + 50], [1, 1.14, 1], k);
		const ring = interpolate(frame, [start + 36, start + 60], [0, 1], k);
		const pulse = 0.85 + 0.15 * Math.sin((frame - start) / 18);
		const depth = Math.round(14 * up);
		const ringD = scr.map((r) => r.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ') + 'Z');
		const stroke = {pathLength: 1, strokeDasharray: `${draw} 1`, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const, fill: 'none'};
		const glow = line ?? '#fff1c4';
		const rx = Math.max(...outer.map((q) => Math.abs(q.x - cx))) + 30;
		return (
			<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<defs>
					<pattern id={`ht${uid}`} width={11} height={11} patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
						<circle cx={5.5} cy={5.5} r={2.3} fill="rgba(40,20,5,.5)" />
					</pattern>
				</defs>
				<g opacity={out}>
					{ring > 0 && ring < 1 ? <ellipse cx={cx} cy={cy} rx={rx * (1 + ring * 1.6)} ry={rx * 0.62 * (1 + ring * 1.6)} fill="none" stroke={glow} strokeWidth={8 * (1 - ring)} opacity={1 - ring} /> : null}
					<g style={{transformOrigin: `${cx}px ${cy}px`, scale: String(popS)}} transform={`translate(0 ${-depth})`}>
						{/* shadow + extruded sides appear as it lifts */}
						{depth > 0 ? <path d={d} fillRule="evenodd" fill="rgba(0,0,0,.55)" transform={`translate(5 ${depth + 10})`} style={{filter: 'blur(9px)'}} /> : null}
						{Array.from({length: depth}, (_, i) => (
							<path key={i} d={d} fillRule="evenodd" fill={color} transform={`translate(0 ${depth - i})`} style={{filter: 'brightness(.5)'}} />
						))}
						<path d={d} fillRule="evenodd" fill={color} fillOpacity={(opacity + (1 - opacity) * up) * fill} />
						<path d={d} fillRule="evenodd" fill={`url(#ht${uid})`} opacity={0.6 * fill} />
						{ringD.map((rd, i) => (
							<g key={i}>
								<path d={rd} {...stroke} stroke={glow} strokeOpacity={0.18 * pulse} strokeWidth={44} />
								<path d={rd} {...stroke} stroke={glow} strokeOpacity={0.35 * pulse} strokeWidth={22} />
								<path d={rd} {...stroke} stroke={glow} strokeOpacity={0.75} strokeWidth={9} />
								<path d={rd} {...stroke} stroke="white" strokeWidth={3.5} />
							</g>
						))}
					</g>
				</g>
			</svg>
		);
	}
	if (variant === 'slab') {
		const depth = Math.round(16 * Math.min(1, p)); // extrusion height in px
		return (
			<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<g style={{transformOrigin: `${cx}px ${cy}px`, scale: String(p), opacity: Math.min(1, p) * out}}>
					{/* shadow on the map */}
					<path d={d} fillRule="evenodd" fill="rgba(0,0,0,.6)" transform={`translate(4 ${depth + 10})`} style={{filter: 'blur(9px)'}} />
					{/* extruded sides: the shape stacked 1 px at a time in a darker shade, outlined in ink */}
					{Array.from({length: depth}, (_, i) => (
						<path key={i} d={d} fillRule="evenodd" fill={color} transform={`translate(0 ${depth - i})`} style={{filter: 'brightness(.5)'}} />
					))}
					<path d={d} fillRule="evenodd" fill="none" stroke="#1a120a" strokeWidth={3} strokeLinejoin="round" transform={`translate(0 ${depth})`} />
					{/* top face: solid colour, light rim on the upper edge, dark ink outline */}
					<path d={d} fillRule="evenodd" fill={color} fillOpacity={opacity} />
					<path d={d} fillRule="evenodd" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth={2} strokeLinejoin="round" transform="translate(0 1.5)" />
					<path d={d} fillRule="evenodd" fill="none" stroke="#1a120a" strokeWidth={3.5} strokeLinejoin="round" />
				</g>
			</svg>
		);
	}
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
			<g style={{transformOrigin: `${cx}px ${cy}px`, scale: String(p), opacity: Math.min(1, p) * out}}>
				{/* soft cast shadow + extruded slab */}
				<path d={d} fillRule="evenodd" fill="rgba(0,0,0,.55)" transform={`translate(0 ${lift + 6})`} style={{filter: 'blur(10px)'}} />
				<path d={d} fillRule="evenodd" fill={color} transform={`translate(0 ${lift})`} style={{filter: 'brightness(.45)'}} />
				{/* glow + fill + crisp border, lifted */}
				<g style={{filter: `drop-shadow(0 0 16px ${color})`}}>
					<path d={d} fillRule="evenodd" fill={color} fillOpacity={opacity} />
				</g>
				<path d={d} fillRule="evenodd" fill="none" stroke="white" strokeWidth={3} strokeLinejoin="round" />
				{rv.map((r, i) => (
					<path key={i} d={r} fill="none" stroke="#bfe8ff" strokeOpacity={0.9} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
				))}
			</g>
		</svg>
	);
};

/** Red map pin that drops in with a bounce, plus a white bold label above it. */
export const Pin: React.FC<{
	cam: Cam;
	at: LonLat;
	label?: string;
	sub?: string;
	frame: number;
	start: number;
	end?: number;
	color?: string;
	/** raise the label this many px (e.g. to clear characters standing below the pin) */
	labelLift?: number;
}> = ({cam, at, label, sub, frame, start, end = 1e9, color = '#e63b2e', labelLift = 0}) => {
	if (frame < start || frame > end) return null;
	const {x, y} = toScreen(at[0], at[1], cam);
	const drop = interpolate(frame, [start, start + 5, start + 8, start + 10], [-80, 0, -14, 0], {
		extrapolateRight: 'clamp',
	});
	const o = interpolate(frame, [start, start + 3, end - 5, end], [0, 1, 1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const lp = pop(frame, start + 3, 8);
	// keep the label inside the frame even when the pin sits near an edge
	const labelShift = Math.max(170 - x, Math.min(0, W - 170 - x));
	return (
		<div style={{position: 'absolute', left: x, top: y, opacity: o}}>
			<svg width={56} height={76} viewBox="0 0 56 76" style={{position: 'absolute', left: -28, top: -74 + drop, filter: 'drop-shadow(0 6px 6px rgba(0,0,0,.5))'}}>
				<path d="M28 74 C28 74 4 44 4 27 A24 24 0 1 1 52 27 C52 44 28 74 28 74Z" fill={color} stroke="white" strokeWidth={4} />
				<circle cx={28} cy={27} r={9} fill="white" />
			</svg>
			{label ? (
				<div
					style={{
						position: 'absolute',
						left: labelShift,
						top: -150 - labelLift,
						translate: '-50% 0',
						scale: String(lp),
						fontFamily: sans,
						fontWeight: 900,
						fontSize: 52,
						letterSpacing: 2,
						color: 'white',
						whiteSpace: 'nowrap',
						textAlign: 'center',
						textShadow: '0 3px 10px rgba(0,0,0,.8), 0 0 2px rgba(0,0,0,.9)',
						lineHeight: 1,
					}}
				>
					{label}
					{sub ? <div style={{fontSize: 34, fontWeight: 700, color: '#ffd35c', marginTop: 6, letterSpacing: 0}}>{sub}</div> : null}
				</div>
			) : null}
		</div>
	);
};

const cumulative = (pts: {x: number; y: number}[]) => {
	const acc = [0];
	for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
	return acc;
};

/** Dashed route that draws itself from 0→1 between start and end frames, with an arrowhead. */
export const Route: React.FC<{
	cam: Cam;
	path: LonLat[];
	frame: number;
	start: number;
	drawEnd: number;
	end?: number;
	color?: string;
	head?: React.ReactNode;
	/** CSS translate of the head relative to the route tip; default sits it on the line ('-50% -70%') */
	headAnchor?: string;
}> = ({cam, path, frame, start, drawEnd, end = 1e9, color = '#ffd35c', head, headAnchor = '-50% -70%'}) => {
	if (frame < start || frame > end) return null;
	const p = interpolate(frame, [start, drawEnd], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const o = interpolate(frame, [end - 6, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const pts = path.map(([lo, la]) => toScreen(lo, la, cam));
	const acc = cumulative(pts);
	const total = acc[acc.length - 1];
	const target = total * p;
	const shown = [pts[0]];
	let tip = pts[0];
	let angle = 0;
	for (let i = 1; i < pts.length; i++) {
		if (acc[i] <= target) {
			shown.push(pts[i]);
			tip = pts[i];
			angle = Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x);
		} else {
			const f = (target - acc[i - 1]) / (acc[i] - acc[i - 1]);
			tip = {x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f};
			angle = Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x);
			shown.push(tip);
			break;
		}
	}
	const d = shown.map((q, i) => `${i ? 'L' : 'M'}${q.x},${q.y}`).join(' ');
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<path d={d} fill="none" stroke="rgba(0,0,0,.45)" strokeWidth={14} strokeLinecap="round" strokeDasharray="2 26" />
				<path d={d} fill="none" stroke={color} strokeWidth={10} strokeLinecap="round" strokeDasharray="2 26" />
				{p > 0.02 && !head ? (
					<g transform={`translate(${tip.x},${tip.y}) rotate(${(angle * 180) / Math.PI})`}>
						<path d="M-6,-20 L26,0 L-6,20 Z" fill={color} stroke="rgba(0,0,0,.5)" strokeWidth={3} />
					</g>
				) : null}
			</svg>
			{head && p > 0.01 ? (
				<div style={{position: 'absolute', left: tip.x, top: tip.y, translate: headAnchor}}>{head}</div>
			) : null}
		</div>
	);
};

/** Big counting number badge, e.g. "900 km". */
export const Counter: React.FC<{
	x: number;
	y: number;
	to: number;
	suffix: string;
	frame: number;
	start: number;
	countEnd: number;
	end: number;
	color?: string;
}> = ({x, y, to, suffix, frame, start, countEnd, end, color = '#ffd35c'}) => {
	if (frame < start || frame > end) return null;
	const v = interpolate(frame, [start, countEnd], [0, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const rounded = to >= 1000 ? Math.round(v / 50) * 50 : Math.round(v / 10) * 10;
	const o = interpolate(frame, [end - 5, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				translate: '-50% -50%',
				scale: String(pop(frame, start, 8)),
				opacity: o,
				fontFamily: sans,
				fontWeight: 900,
				fontSize: 92,
				color,
				textShadow: '0 4px 14px rgba(0,0,0,.85), 0 0 3px #000',
				whiteSpace: 'nowrap',
			}}
		>
			{rounded.toLocaleString('en-US')} <span style={{fontSize: 56, color: 'white'}}>{suffix}</span>
		</div>
	);
};
