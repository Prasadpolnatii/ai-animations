import React from 'react';
import {Easing, Img, interpolate, staticFile} from 'remotion';
import {geoInterpolate} from 'd3-geo';
import '@fontsource/barlow-condensed/700.css';
import {GlobeCam, globePoint} from './Globe';
import {H, W} from '../lib/camera';
import {sans, serif} from '../lib/fonts';
import type {Word} from '../lib/timing';

// Documentary pieces adopted from the "Hezekiah's Tunnel" reference (REFERENCE_HEZEKIAH.md): calm 2–3-word
// captions with the last word in gold, serif chapter titles, full-frame real photos with credits, a glowing river
// that draws itself with a distance counter, and the black silent beat.
export const condensed = "'Barlow Condensed', 'Inter', Arial, sans-serif";
export const DOC_GOLD = '#f2c46b';
type LL = [number, number];
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const win = (frame: number, a: number, b: number, fin = 6, fout = 6) =>
	Math.min(interpolate(frame, [a, a + fin], [0, 1], K), interpolate(frame, [b - fout, b], [1, 0], K));

/** Caption chunks of at most `max` words, broken after punctuation (times in ms). */
export type DocChunk = {s: number; e: number; text: string};
export const docChunks = (words: Word[], max = 3): DocChunk[] => {
	const out: DocChunk[] = [];
	let cur: Word[] = [];
	const flush = (next?: Word) => {
		if (!cur.length) return;
		out.push({s: cur[0].s, e: next ? Math.min(next.s, cur[cur.length - 1].e + 600) : cur[cur.length - 1].e + 600, text: cur.map((w) => w.w).join(' ')});
		cur = [];
	};
	words.forEach((w, i) => {
		cur.push(w);
		const stop = /[.,?!:;]$/.test(w.w) || cur.length >= max;
		if (stop) flush(words[i + 1]);
	});
	flush();
	return out;
};

/** Reference captions: ALL CAPS condensed, last word gold, centred low on a dark gradient. */
export const DocCaptions: React.FC<{chunks: DocChunk[]; frame: number; hidden?: boolean; y?: number}> = ({chunks, frame, hidden, y = 1400}) => {
	const ms = (frame / 30) * 1000;
	const c = chunks.find((x) => ms >= x.s && ms < x.e);
	return (
		<>
			<div style={{position: 'absolute', left: 0, right: 0, top: 1140, bottom: 0, background: 'linear-gradient(180deg, rgba(2,6,12,0) 0%, rgba(2,6,12,.84) 52%, rgba(2,6,12,.84) 100%)', opacity: hidden ? 0 : 1}} />
			{!hidden && c
				? (() => {
						const text = c.text.toUpperCase().replace(/[.,;:]$/, '');
						const parts = text.split(' ');
						const key = parts.pop()!;
						const lead = parts.join(' ');
						const size = Math.min(94, 934 / Math.max(1, text.length * 0.44));
						const rise = 18 * Math.pow(1 - interpolate(ms, [c.s, c.s + 120], [0, 1], K), 2);
						return (
							<div style={{position: 'absolute', left: 60, right: 60, top: y + rise, translate: '0 -50%', textAlign: 'center', fontFamily: condensed, fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: 0.5, whiteSpace: 'nowrap', textShadow: '0 4px 14px rgba(0,0,0,.8)'}}>
								{lead ? <span style={{color: 'white'}}>{lead} </span> : null}
								<span style={{color: DOC_GOLD}}>{key}</span>
							</div>
						);
				  })()
				: null}
		</>
	);
};

/** Chapter card: big serif title, a short gold rule, small gold all-caps subtitle. */
export const ChapterTitle: React.FC<{title: string; sub?: string; frame: number; start: number; end: number; y?: number; size?: number; color?: string; kicker?: string}> = ({
	title,
	sub,
	frame,
	start,
	end,
	y = 300,
	size = 104,
	color = 'white',
	kicker,
}) => {
	if (frame < start || frame > end) return null;
	const o = win(frame, start, end, 8, 8);
	const t = interpolate(frame, [start, start + 14], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{position: 'absolute', left: 60, right: 60, top: y, textAlign: 'center', opacity: o, translate: `0 ${(1 - t) * 24}px`}}>
			{kicker ? <div style={{fontFamily: sans, fontWeight: 900, fontSize: 40, letterSpacing: 3, color: 'white', marginBottom: 4, textShadow: '0 3px 12px rgba(0,0,0,.85)'}}>{kicker}</div> : null}
			<div style={{fontFamily: serif, fontWeight: 900, fontSize: size, lineHeight: 1.04, color, textShadow: '0 4px 18px rgba(0,0,0,.85)'}}>{title}</div>
			{sub ? (
				<>
					<div style={{width: 120 * t, height: 3, background: DOC_GOLD, margin: '18px auto 12px'}} />
					<div style={{fontFamily: sans, fontWeight: 800, fontSize: 28, letterSpacing: 5, color: DOC_GOLD, textShadow: '0 2px 10px rgba(0,0,0,.85)'}}>{sub}</div>
				</>
			) : null}
		</div>
	);
};

/**
 * A real photo filling the frame with a slow Ken Burns move (scale/offset from → to), a soft vignette and an optional
 * small credit line at the very bottom.
 */
export const PhotoReveal: React.FC<{
	src: string;
	frame: number;
	start: number;
	end: number;
	from?: {s: number; x: number; y: number};
	to?: {s: number; x: number; y: number};
	credit?: string;
	fit?: 'cover' | 'contain';
	dim?: number;
}> = ({src, frame, start, end, from = {s: 1.05, x: 0, y: 0}, to = {s: 1.18, x: 0, y: 0}, credit, fit = 'cover', dim = 0}) => {
	if (frame < start || frame > end) return null;
	const o = win(frame, start, end, 6, 6);
	const t = interpolate(frame, [start, end], [0, 1], {...K, easing: Easing.inOut(Easing.quad)});
	const l = (a: number, b: number) => a + (b - a) * t;
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o, overflow: 'hidden', background: '#05070c'}}>
			<Img src={staticFile(src)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: fit, transform: `translate(${l(from.x, to.x)}px, ${l(from.y, to.y)}px) scale(${l(from.s, to.s)})`, filter: `brightness(${1 - dim})`}} />
			<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,.55) 100%)'}} />
			<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 700, background: 'linear-gradient(180deg, rgba(2,6,12,.72), rgba(2,6,12,0))'}} />
			{credit ? <div style={{position: 'absolute', left: 0, right: 0, bottom: 28, textAlign: 'center', fontFamily: sans, fontWeight: 600, fontSize: 20, color: 'rgba(255,255,255,.62)', letterSpacing: 0.5}}>{credit}</div> : null}
		</div>
	);
};

/** Small framed photo card (a "polaroid" inset) with a credit underneath. */
export const PhotoCard: React.FC<{src: string; frame: number; start: number; end: number; x: number; y: number; w: number; h: number; label?: string; credit?: string; rot?: number}> = ({
	src,
	frame,
	start,
	end,
	x,
	y,
	w,
	h,
	label,
	credit,
	rot = 2,
}) => {
	if (frame < start || frame > end) return null;
	const o = win(frame, start, end, 6, 6);
	const s = interpolate(frame, [start, start + 8], [0.86, 1], {...K, easing: Easing.out(Easing.back(1.4))});
	return (
		<div style={{position: 'absolute', left: x, top: y, width: w, translate: '-50% 0', rotate: `${rot}deg`, scale: String(s), opacity: o}}>
			<div style={{padding: 10, background: '#f3ece0', borderRadius: 6, boxShadow: '0 18px 40px rgba(0,0,0,.6)'}}>
				<Img src={staticFile(src)} style={{display: 'block', width: w - 20, height: h, objectFit: 'cover'}} />
				{label ? <div style={{fontFamily: condensed, fontWeight: 700, fontSize: 30, color: '#2b1d0e', marginTop: 8, textAlign: 'center', letterSpacing: 1}}>{label}</div> : null}
			</div>
			{credit ? <div style={{marginTop: 8, textAlign: 'center', fontFamily: sans, fontWeight: 600, fontSize: 18, color: 'rgba(255,255,255,.7)', textShadow: '0 2px 6px rgba(0,0,0,.9)'}}>{credit}</div> : null}
		</div>
	);
};

/** Sample a multi-leg geo path into n points along great circles. */
const samplePath = (pts: LL[], n = 120): LL[] => {
	const out: LL[] = [];
	const per = Math.max(2, Math.round(n / (pts.length - 1)));
	for (let i = 0; i + 1 < pts.length; i++) {
		const ip = geoInterpolate(pts[i], pts[i + 1]);
		for (let k = i === 0 ? 0 : 1; k <= per; k++) out.push(ip(k / per) as LL);
	}
	return out;
};

/** A river drawn on the globe as a glowing line that grows from its source; optional dashed style for a dry river. */
export const GlowRiver: React.FC<{cam: GlobeCam; pts: LL[]; frame: number; start: number; dur: number; end?: number; color?: string; width?: number; dashed?: boolean; label?: string; labelAt?: number; labelDx?: number; labelDy?: number}> = ({
	cam,
	pts,
	frame,
	start,
	dur,
	end = 1e9,
	color = '#59d2ff',
	width = 7,
	dashed,
	label,
	labelAt = 0.5,
	labelDx = 0,
	labelDy = -30,
}) => {
	if (frame < start || frame > end) return null;
	const t = interpolate(frame, [start, start + dur], [0, 1], {...K, easing: Easing.inOut(Easing.cubic)});
	const o = interpolate(frame, [end - 8, end], [1, 0], K) * interpolate(frame, [start, start + 3], [0, 1], K);
	const all = samplePath(pts);
	const shown = all.slice(0, Math.max(2, Math.round(all.length * t))).map((ll) => globePoint(cam, ll));
	const vis = shown.filter((p) => p.visible);
	if (vis.length < 2) return null;
	const d = vis.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
	const head = vis[vis.length - 1];
	const lp = globePoint(cam, all[Math.min(all.length - 1, Math.round(all.length * labelAt))]);
	return (
		<svg width={W} height={H} style={{position: 'absolute', inset: 0}} opacity={o}>
			<path d={d} fill="none" stroke={color} strokeOpacity={0.35} strokeWidth={width * 3.2} strokeLinecap="round" strokeLinejoin="round" style={{filter: 'blur(6px)'}} />
			<path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? `${width * 2.4} ${width * 1.6}` : undefined} />
			<path d={d} fill="none" stroke="white" strokeOpacity={0.7} strokeWidth={width * 0.3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? `${width * 2.4} ${width * 1.6}` : undefined} />
			{t < 1 ? <circle cx={head.x} cy={head.y} r={width * 1.6} fill="white" style={{filter: `drop-shadow(0 0 10px ${color})`}} /> : null}
			{label && t > labelAt && lp.visible ? (
				<text x={lp.x + labelDx} y={lp.y + labelDy} textAnchor="middle" fontFamily={condensed} fontWeight={700} fontSize={40} letterSpacing={2} fill="white" stroke="rgba(0,0,0,.75)" strokeWidth={6} paintOrder="stroke" opacity={interpolate(t, [labelAt, Math.min(1, labelAt + 0.15)], [0, 1], K)}>
					{label}
				</text>
			) : null}
		</svg>
	);
};

/** Big number that counts up (e.g. a river's length), with a small caption under it. */
export const CountUp: React.FC<{to: number; suffix?: string; sub?: string; frame: number; start: number; dur: number; end: number; x?: number; y?: number; plus?: boolean}> = ({
	to,
	suffix = '',
	sub,
	frame,
	start,
	dur,
	end,
	x = W / 2,
	y = 280,
	plus,
}) => {
	if (frame < start || frame > end) return null;
	const v = interpolate(frame, [start, start + dur], [0, to], {...K, easing: Easing.out(Easing.cubic)});
	const o = win(frame, start, end, 5, 8);
	return (
		<div style={{position: 'absolute', left: x, top: y, translate: '-50% 0', textAlign: 'center', opacity: o}}>
			<div style={{fontFamily: serif, fontWeight: 900, fontSize: 130, lineHeight: 1, color: DOC_GOLD, textShadow: '0 6px 24px rgba(0,0,0,.8)', whiteSpace: 'nowrap'}}>
				{Math.round(v).toLocaleString('en-US')}
				{plus && v >= to ? '+' : ''}
				<span style={{fontSize: 64}}>{suffix}</span>
			</div>
			{sub ? <div style={{fontFamily: sans, fontWeight: 800, fontSize: 28, letterSpacing: 5, color: 'white', marginTop: 6, whiteSpace: 'nowrap', textShadow: '0 2px 10px rgba(0,0,0,.9)'}}>{sub}</div> : null}
		</div>
	);
};

/** Full-frame black for the silent beat. */
export const BlackBeat: React.FC<{frame: number; start: number; end: number}> = ({frame, start, end}) => {
	if (frame < start - 2 || frame > end + 2) return null;
	const o = Math.min(interpolate(frame, [start - 2, start], [0, 1], K), interpolate(frame, [end, end + 2], [1, 0], K));
	return <div style={{position: 'absolute', inset: 0, background: 'black', opacity: o}} />;
};
