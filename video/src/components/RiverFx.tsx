import React from 'react';
import {Easing, interpolate} from 'remotion';
import {geoInterpolate} from 'd3-geo';
import {GlobeCam, globePoint} from './Globe';
import {H, W} from '../lib/camera';
import {condensed} from './DocFx';

// Map rivers with their own look (Eden reels):
//  • LivingRiver — a water ribbon that widens from source to mouth, a comet head that draws it, currents
//    flowing downstream, and the name written along the water.
//  • RadarRiver — a buried, dry river uncovered by a sweeping radar beam: amber dashed channel, trace hatching,
//    a ping at the scan head.
//  • RiverBloom — where rivers meet: water ripples and a column of light.
type LL = [number, number];
type Pt = {x: number; y: number};
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const sampleGeo = (pts: LL[], n = 140): LL[] => {
	const out: LL[] = [];
	const per = Math.max(2, Math.round(n / (pts.length - 1)));
	for (let i = 0; i + 1 < pts.length; i++) {
		const ip = geoInterpolate(pts[i], pts[i + 1]);
		for (let k = i === 0 ? 0 : 1; k <= per; k++) out.push(ip(k / per) as LL);
	}
	return out;
};
/** Smooth a screen polyline (Chaikin, 2 passes) so the projected river bends softly. */
const smooth = (p: Pt[]) => {
	let a = p;
	for (let r = 0; r < 2; r++) {
		const b: Pt[] = [a[0]];
		for (let i = 0; i + 1 < a.length; i++) {
			b.push({x: a[i].x * 0.75 + a[i + 1].x * 0.25, y: a[i].y * 0.75 + a[i + 1].y * 0.25});
			b.push({x: a[i].x * 0.25 + a[i + 1].x * 0.75, y: a[i].y * 0.25 + a[i + 1].y * 0.75});
		}
		b.push(a[a.length - 1]);
		a = b;
	}
	return a;
};
const lengths = (p: Pt[]) => {
	const l = [0];
	for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y));
	return l;
};
const dOf = (p: Pt[]) => p.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('');
/** A ribbon polygon around the polyline, width growing from w0 (source) to w1 (mouth). */
const ribbon = (p: Pt[], w0: number, w1: number, total: number, len: number[]) => {
	if (p.length < 2) return '';
	const L: Pt[] = [];
	const R: Pt[] = [];
	for (let i = 0; i < p.length; i++) {
		const a = p[Math.max(0, i - 1)];
		const b = p[Math.min(p.length - 1, i + 1)];
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		const n = Math.hypot(dx, dy) || 1;
		const w = (w0 + (w1 - w0) * (len[i] / (total || 1))) / 2;
		L.push({x: p[i].x - (dy / n) * w, y: p[i].y + (dx / n) * w});
		R.push({x: p[i].x + (dy / n) * w, y: p[i].y - (dx / n) * w});
	}
	return dOf([...L, ...R.reverse()]) + 'Z';
};

/** A smooth label arc (quadratic) through 15/50/85 % of the polyline, reading left to right. */
const labelArc = (p: Pt[], len: number[]) => {
	const total = len[len.length - 1];
	const at = (u: number) => p[Math.max(0, len.findIndex((l) => l >= total * u))] ?? p[p.length - 1];
	let a = at(0.15);
	let m = at(0.5);
	let b = at(0.85);
	if (a.x > b.x) [a, b] = [b, a];
	const cx = 2 * m.x - (a.x + b.x) / 2;
	const cy = 2 * m.y - (a.y + b.y) / 2;
	void m;
	m = {x: cx, y: cy};
	return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${m.x.toFixed(1)} ${m.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
};

/** Project, keep the visible run, smooth. */
const screenPath = (cam: GlobeCam, pts: LL[]) => {
	const s = sampleGeo(pts).map((ll) => globePoint(cam, ll));
	const vis = s.filter((q) => q.visible).map((q) => ({x: q.x, y: q.y}));
	return vis.length > 2 ? smooth(vis) : vis;
};

export const LivingRiver: React.FC<{
	id: string;
	cam: GlobeCam;
	pts: LL[];
	frame: number;
	start: number;
	dur: number;
	end?: number;
	color?: string;
	deep?: string;
	w0?: number;
	w1?: number;
	label?: string;
	labelSize?: number;
	labelSide?: 1 | -1;
}> = ({id, cam, pts, frame, start, dur, end = 1e9, color = '#6fdcff', deep = '#1a6fd1', w0 = 4, w1 = 16, label, labelSize = 36, labelSide = 1}) => {
	if (frame < start || frame > end) return null;
	const t = interpolate(frame, [start, start + dur], [0, 1], {...K, easing: Easing.inOut(Easing.cubic)});
	const o = interpolate(frame, [end - 8, end], [1, 0], K) * interpolate(frame, [start, start + 3], [0, 1], K);
	const full = screenPath(cam, pts);
	if (full.length < 3) return null;
	const lenAll = lengths(full);
	const total = lenAll[lenAll.length - 1];
	const n = Math.max(2, lenAll.findIndex((l) => l >= total * t) + 1 || full.length);
	const p = full.slice(0, n);
	const len = lenAll.slice(0, n);
	const d = dOf(p);
	const head = p[p.length - 1];
	const tailFrom = Math.max(0, len.findIndex((l) => l >= len[len.length - 1] - 160));
	const tail = p.slice(tailFrom);
	const flow = -((frame - start) * 2.6);
	const labelO = interpolate(t, [0.55, 0.85], [0, 1], K);
	const src = full[0];
	const mouth = full[full.length - 1];
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}} opacity={o}>
			<defs>
				<linearGradient id={`rg${id}`} gradientUnits="userSpaceOnUse" x1={src.x} y1={src.y} x2={mouth.x} y2={mouth.y}>
					<stop offset="0" stopColor={color} />
					<stop offset="1" stopColor={deep} />
				</linearGradient>
				<path id={`lp${id}`} d={labelArc(full, lenAll)} />
			</defs>
			{/* soft wet halo, then the ribbon of water */}
			<path d={d} fill="none" stroke={color} strokeOpacity={0.22} strokeWidth={w1 * 2.6} strokeLinecap="round" strokeLinejoin="round" style={{filter: 'blur(10px)'}} />
			<path d={ribbon(p, w0, w0 + (w1 - w0) * t, len[len.length - 1], len)} fill={`url(#rg${id})`} stroke="rgba(220,250,255,.55)" strokeWidth={1.2} />
			{/* currents: two streak layers moving downstream at different speeds */}
			<path d={d} fill="none" stroke="white" strokeOpacity={0.55} strokeWidth={Math.max(1.5, w1 * 0.18)} strokeLinecap="round" strokeDasharray="10 34" strokeDashoffset={flow} />
			<path d={d} fill="none" stroke="#e8fbff" strokeOpacity={0.3} strokeWidth={Math.max(1, w1 * 0.12)} strokeLinecap="round" strokeDasharray="4 22" strokeDashoffset={flow * 1.7 + 9} />
			{/* comet head while drawing */}
			{t < 1 ? (
				<>
					<path d={dOf(tail)} fill="none" stroke="white" strokeOpacity={0.75} strokeWidth={w1 * 0.9} strokeLinecap="round" style={{filter: 'blur(4px)'}} />
					<circle cx={head.x} cy={head.y} r={w1 * 1.1} fill="white" style={{filter: `drop-shadow(0 0 14px ${color}) drop-shadow(0 0 28px ${color})`}} />
				</>
			) : null}
			{label ? (
				<text fontFamily={condensed} fontWeight={700} fontSize={labelSize} letterSpacing={4} fill="white" stroke="rgba(2,10,24,.85)" strokeWidth={7} paintOrder="stroke" opacity={labelO} dy={labelSide > 0 ? -w1 - 12 : w1 + labelSize * 0.9}>
					<textPath href={`#lp${id}`} startOffset="50%" textAnchor="middle">
						{label}
					</textPath>
				</text>
			) : null}
		</svg>
	);
};

export const RadarRiver: React.FC<{
	id: string;
	cam: GlobeCam;
	pts: LL[];
	frame: number;
	start: number;
	dur: number;
	end?: number;
	color?: string;
	width?: number;
	label?: string;
	labelSize?: number;
	scan?: boolean;
}> = ({id, cam, pts, frame, start, dur, end = 1e9, color = '#ffc85a', width = 9, label, labelSize = 34, scan = true}) => {
	if (frame < start || frame > end) return null;
	const t = interpolate(frame, [start, start + dur], [0, 1], {...K, easing: Easing.inOut(Easing.quad)});
	const o = interpolate(frame, [end - 8, end], [1, 0], K) * interpolate(frame, [start, start + 3], [0, 1], K);
	const full = screenPath(cam, pts);
	if (full.length < 3) return null;
	const lenAll = lengths(full);
	const total = lenAll[lenAll.length - 1];
	const n = Math.max(2, lenAll.findIndex((l) => l >= total * t) + 1 || full.length);
	const p = full.slice(0, n);
	const d = dOf(p);
	const head = p[p.length - 1];
	const prev = p[Math.max(0, p.length - 4)];
	void prev;
	// radar trace hatching across the channel every ~22 px
	const ticks: React.ReactNode[] = [];
	const len = lenAll.slice(0, n);
	let next = 0;
	for (let i = 1; i < p.length; i++) {
		if (len[i] < next) continue;
		next = len[i] + 22;
		const a = p[i - 1];
		const b = p[i];
		const nx = -(b.y - a.y);
		const ny = b.x - a.x;
		const nn = Math.hypot(nx, ny) || 1;
		const s = width * 1.6 * (0.6 + 0.4 * Math.sin(i * 1.7));
		ticks.push(<line key={i} x1={b.x - (nx / nn) * s} y1={b.y - (ny / nn) * s} x2={b.x + (nx / nn) * s} y2={b.y + (ny / nn) * s} stroke={color} strokeOpacity={0.45} strokeWidth={1.6} />);
	}
	const labelO = interpolate(t, [0.6, 0.9], [0, 1], K);
	const ping = ((frame - start) % 18) / 18;
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}} opacity={o}>
			<defs>
				<path id={`rp${id}`} d={labelArc(full, lenAll)} />
				<linearGradient id={`cone${id}`} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor={color} stopOpacity={0} />
					<stop offset="0.75" stopColor={color} stopOpacity={0.18} />
					<stop offset="1" stopColor="#fff3cf" stopOpacity={0.55} />
				</linearGradient>
				<linearGradient id={`beam${id}`} x1="0" y1="0" x2="1" y2="0">
					<stop offset="0" stopColor={color} stopOpacity={0} />
					<stop offset="0.5" stopColor={color} stopOpacity={0.35} />
					<stop offset="1" stopColor={color} stopOpacity={0} />
				</linearGradient>
			</defs>
			{ticks}
			<path d={d} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth={width * 3} strokeLinecap="round" strokeLinejoin="round" style={{filter: 'blur(7px)'}} />
			<path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="butt" strokeLinejoin="round" strokeDasharray={`${width * 1.8} ${width * 1.1}`} />
			<path d={d} fill="none" stroke="#fff6dc" strokeOpacity={0.8} strokeWidth={width * 0.28} strokeLinecap="round" strokeDasharray={`${width * 1.8} ${width * 1.1}`} />
			{scan && t < 1 ? (
				<g>
					{/* the satellite's scanning cone, from the sky down to the scan head */}
					<polygon points={`${head.x * 0.55 + 540 * 0.45 - 6},-40 ${head.x * 0.55 + 540 * 0.45 + 6},-40 ${head.x + 110},${head.y} ${head.x - 110},${head.y}`} fill={`url(#cone${id})`} />
					{[0, 1, 2, 3, 4, 5].map((k) => {
						const yy = head.y - ((((frame - start) * 9 + k * 70) % 420));
						const f = (head.y - yy) / (head.y + 40);
						const half = 110 * (1 - f) + 6 * f;
						const cx = head.x + ((head.x * 0.55 + 540 * 0.45) - head.x) * f;
						return <line key={k} x1={cx - half} y1={yy} x2={cx + half} y2={yy} stroke="#fff3cf" strokeOpacity={0.35 * (1 - f)} strokeWidth={2} />;
					})}
					<ellipse cx={head.x} cy={head.y} rx={110} ry={34} fill="#fff3cf" fillOpacity={0.22} stroke="#fff3cf" strokeOpacity={0.7} strokeWidth={2} />
					<ellipse cx={head.x} cy={head.y} rx={20 + ping * 120} ry={(20 + ping * 120) * 0.32} fill="none" stroke="#fff3cf" strokeWidth={3 * (1 - ping)} opacity={1 - ping} />
					<circle cx={head.x} cy={head.y} r={7} fill="#fff6dc" style={{filter: `drop-shadow(0 0 12px ${color})`}} />
				</g>
			) : null}
			{label ? (
				<text fontFamily={condensed} fontWeight={700} fontSize={labelSize} letterSpacing={4} fill={color} stroke="rgba(20,10,0,.85)" strokeWidth={7} paintOrder="stroke" opacity={labelO} dy={-width - 16}>
					<textPath href={`#rp${id}`} startOffset="55%" textAnchor="middle">
						{label}
					</textPath>
				</text>
			) : null}
		</svg>
	);
};

/** Where rivers meet: water ripples spreading on the ground plane, a light column and a glowing core. */
export const RiverBloom: React.FC<{cam: GlobeCam; at: LL; frame: number; start: number; end: number; color?: string}> = ({cam, at, frame, start, end, color = '#9fe8ff'}) => {
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, at);
	if (!p.visible) return null;
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 1], K), interpolate(frame, [end - 8, end], [1, 0], K));
	const grow = interpolate(frame, [start, start + 12], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}} opacity={o}>
			<defs>
				<linearGradient id="bloomCol" x1="0" y1="1" x2="0" y2="0">
					<stop offset="0" stopColor="#fff4d6" stopOpacity={0.85} />
					<stop offset="1" stopColor="#fff4d6" stopOpacity={0} />
				</linearGradient>
				<radialGradient id="bloomCore">
					<stop offset="0" stopColor="white" />
					<stop offset="0.4" stopColor={color} stopOpacity={0.8} />
					<stop offset="1" stopColor={color} stopOpacity={0} />
				</radialGradient>
			</defs>
			{[0, 1, 2, 3].map((k) => {
				const ph = ((frame - start) / 36 + k / 4) % 1;
				const rx = 30 + ph * 220 * grow;
				return <ellipse key={k} cx={p.x} cy={p.y} rx={rx} ry={rx * 0.42} fill="none" stroke={color} strokeWidth={4 * (1 - ph)} opacity={(1 - ph) * 0.9} />;
			})}
			<rect x={p.x - 26 * grow} y={p.y - 420 * grow} width={52 * grow} height={420 * grow} fill="url(#bloomCol)" style={{filter: 'blur(6px)'}} />
			<circle cx={p.x} cy={p.y} r={60 * grow} fill="url(#bloomCore)" />
		</svg>
	);
};
