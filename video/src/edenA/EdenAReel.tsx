import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {aim, GlobeBorders, GlobeCam, GlobeSurface, globePoint} from '../components/Globe';
import {Watermark} from '../components/Text';
import {BlackBeat, ChapterTitle, condensed, CountUp, DOC_GOLD, DocCaptions, docChunks, PhotoCard, PhotoReveal} from '../components/DocFx';
import {LivingRiver, RadarRiver, RiverBloom} from '../components/RiverFx';
import {fr, makeAt, Word} from '../lib/timing';
import {sans, serif} from '../lib/fonts';
import wordsJson from './words.json';
import peaks from '../../public/sfx/elevenlabs/norm/peaks.json';
import {Art} from '../letters/parts';
import {KindTag} from '../apostles/parts';

// Eden A: the "reference style" test (REFERENCE_HEZEKIAH.md). One question ("where is the lost river?"), one exact
// answer ("the Cradle of Gold"), real photos as proof, no music, a black silent second before the answer, calm
// condensed captions with the last word in gold, serif chapter titles. Script and sources: ./script.json.
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
export const DURATION_MS = words[words.length - 1].e + 1700;
const chunks = docChunks(words, 3);
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type LL = [number, number];
// rivers (approximate courses, schematic)
const TIGRIS: LL[] = [[42.6, 37.1], [43.1, 36.35], [43.6, 35.0], [43.9, 34.2], [44.4, 33.3], [45.8, 32.5], [46.6, 31.6], [47.43, 31.0]];
const EUPHRATES: LL[] = [[38.0, 36.8], [39.0, 35.95], [40.1, 35.3], [40.9, 34.45], [42.4, 34.1], [43.8, 33.35], [44.42, 32.48], [45.3, 31.3], [46.26, 31.05], [47.43, 31.0]];
const SHATT: LL[] = [[47.43, 31.0], [47.8, 30.5], [48.5, 29.95]];
const KARUN: LL[] = [[49.9, 32.0], [49.0, 31.8], [48.67, 31.32], [48.4, 30.8], [48.18, 30.43]];
const KUWAIT_RIVER: LL[] = [[39.9, 25.2], [41.5, 25.6], [42.8, 25.9], [44.0, 26.1], [45.0, 26.9], [45.9, 27.9], [46.6, 28.9], [47.4, 29.4], [48.0, 29.6]];
const MINE: LL = [40.86, 23.5];
const GULF_HEAD: LL = [48.2, 29.9];

// ---------- camera: shots blended in "aim space" (see ArkReel) ----------
type Shot = {at: LL; r: number; tilt: number; y: number};
type ShotMove = Shot & {t0: number; t1: number};
const shot = (ll: LL, r: number, tilt = 0, y = 900): Shot => ({at: ll, r, tilt, y});
const EASE = Easing.bezier(0.65, 0, 0.35, 1);
const camAt = (ms: number, start: Shot, moves: ShotMove[]): GlobeCam => {
	const toCam = (s: Shot) => aim(s.at, s.r, s.tilt, s.y);
	let cur = start;
	for (const m of moves) {
		if (ms <= m.t0) return toCam(cur);
		const e = EASE(Math.min(1, (ms - m.t0) / Math.max(1, m.t1 - m.t0)));
		const l = (a: number, b: number) => a + (b - a) * e;
		const next: Shot = {at: [l(cur.at[0], m.at[0]), l(cur.at[1], m.at[1])], r: Math.exp(l(Math.log(cur.r), Math.log(m.r))), tilt: l(cur.tilt, m.tilt), y: l(cur.y, m.y)};
		if (e < 1) return toCam(next);
		cur = m;
	}
	return toCam(cur);
};
const START = shot([44, 30], 700, 8, 900);
const MOVES: ShotMove[] = [
	{t0: at('Two') - 300, t1: at('Tigris') + 200, ...shot([44.0, 33.6], 3200, 18, 860)}, // Mesopotamia, the two rivers
	{t0: at('From') - 200, t1: at('space') + 400, ...shot([44, 27], 900, 6, 900)}, // pull back to space
	{t0: at('hundreds') - 300, t1: at('kilometres') + 300, ...shot([44.0, 27.2], 2600, 18, 900)}, // across Arabia
	{t0: at('And', 3) - 100, t1: at('begins'), ...shot([41.2, 24.4], 5200, 24, 760)}, // the Hijaz, where it begins
	{t0: at('If') - 100, t1: at('here') + 200, ...shot([47.2, 30.4], 4200, 14, 820)}, // head of the Gulf: four rivers meet
];

// ---------- sound (no music: voice + effects only) ----------
const PEAK_MS: Record<string, number> = {};
const EL = (n: string): string => `elevenlabs/norm/${n}`;
Object.entries(peaks as Record<string, {peak_ms: number}>).forEach(([n, v]) => (PEAK_MS[EL(n)] = v.peak_ms));
type S = [string, number, number, number?];
// beds start at a time (not a peak): place by start using a negative peak offset
const bed = (n: string, startMs: number, vol: number, len: number): S => [EL(n), startMs + (PEAK_MS[EL(n)] ?? 0), vol, len];
const el = (n: string, ms: number, vol: number, cap?: number): S => [EL(n), ms, vol, cap];
const SFX: S[] = [
	bed('garden-river', 0, 0.3, at('Two') + 600),
	el('sparkle-reveal', at('directions') + 100, 0.25),
	...[0, 1, 2, 3].map((i): S => el('pin-drop-tick', at('split') + 150 + i * 160, 0.35)),
	el('swoosh-flyby', at('Two') - 250, 0.22),
	el('pin-drop-tick', at('Tigris') + 40, 0.4),
	el('pin-drop-tick', at('Euphrates') + 40, 0.4),
	el('reverse-suck-drop', at('vanished') + 300, 0.28),
	el('ring-pulse', at('lost') + 60, 0.3),
	el('radar-sweep', at('satellites') + 40, 0.42),
	el('radar-sweep', at('buried') + 40, 0.3),
	bed('desert-wind', at('From'), 0.22, at('mountains') - at('From')),
	el('odometer-roll', at('hundreds') + 200, 0.35),
	el('coin-spill', at('gold') + 100, 0.35),
	el('sparkle-reveal', at('gold') + 200, 0.3),
	el('pin-drop-tick', at('begins') + 40, 0.4),
	el('stone-tile-rise', at('ancient') + 60, 0.4),
	el('reverse-suck-drop', at('name') + 250, 0.32), // ends on the cut to black, then silence
	el('impact-sub-boom', at('Cradle') + 40, 0.55),
	el('sparkle-reveal', at('Cradle') + 250, 0.4),
	...[0, 1, 2, 3].map((i): S => el('pin-drop-tick', at('four', 2) + 100 + i * 150, 0.32)),
	el('ring-pulse', at('here') + 60, 0.35),
	bed('sea-shore', at('sea') - 500, 0.34, 3800),
];
const VO_VOL = 0.9;


// ---------- the split: one river out of the spring, four streams along the garden's own channels ----------
type Pt = {x: number; y: number};
/** Points along a Catmull-Rom spline through pts (dense polyline), with cumulative length. */
const spline = (pts: Pt[], per = 14) => {
	const out: Pt[] = [];
	for (let i = 0; i + 1 < pts.length; i++) {
		const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
		for (let k = i === 0 ? 0 : 1; k <= per; k++) {
			const t = k / per, t2 = t * t, t3 = t2 * t;
			const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
			out.push({x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y)});
		}
	}
	const len = [0];
	for (let i = 1; i < out.length; i++) len.push(len[i - 1] + Math.hypot(out[i].x - out[i - 1].x, out[i].y - out[i - 1].y));
	return {pts: out, len, total: len[len.length - 1]};
};
const pointAt = (sp: ReturnType<typeof spline>, u: number): Pt => {
	const d = Math.max(0, Math.min(1, u)) * sp.total;
	let i = 1;
	while (i < sp.len.length - 1 && sp.len[i] < d) i++;
	const a = sp.pts[i - 1], b = sp.pts[i], seg = sp.len[i] - sp.len[i - 1] || 1, f = (d - sp.len[i - 1]) / seg;
	return {x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f};
};
// art pixel → screen (ea_garden_rivers at width 900, bottom-centre at 540, 1240)
const G = (sx: number, sy: number): Pt => ({x: 90 + sx * 0.6912, y: 623 + sy * 0.6912});
const SPRING = G(720, 300);
const STREAMS: {n: string; name: string; ref: string; path: Pt[]; label: Pt; align: 'center'}[] = [
	{n: '01', name: 'PISHON', ref: 'GEN 2:11', path: [SPRING, G(620, 330), G(520, 400), G(470, 500), G(440, 600), G(430, 770)], label: {x: 380, y: 1172}, align: 'center'},
	{n: '02', name: 'GIHON', ref: 'GEN 2:13', path: [SPRING, G(600, 300), G(420, 330), G(250, 420), G(110, 440), G(75, 560)], label: {x: 175, y: 1040}, align: 'center'},
	{n: '03', name: 'TIGRIS', ref: 'GEN 2:14', path: [SPRING, G(820, 330), G(1000, 380), G(1150, 400), G(1215, 430), G(1225, 580)], label: {x: 900, y: 1050}, align: 'center'},
	{n: '04', name: 'EUPHRATES', ref: 'GEN 2:14', path: [SPRING, G(800, 380), G(870, 470), G(930, 560), G(965, 610), G(975, 770)], label: {x: 770, y: 1172}, align: 'center'},
];
const SPLINES = STREAMS.map((s) => spline(s.path));

const RiverSplit: React.FC<{frame: number; rise: number; split: number; tag: number; end: number}> = ({frame, rise, split, tag, end}) => {
	const KK = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
	const fadeOut = interpolate(frame, [end - 8, end], [1, 0], KK);
	// the spring wakes up: ripples and a glow
	const spring = interpolate(frame, [rise, rise + 8], [0, 1], KK);
	return (
		<div style={{position: 'absolute', inset: 0, opacity: fadeOut}}>
			<svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				<defs>
					<radialGradient id="springGlow">
						<stop offset="0" stopColor="#e9fbff" stopOpacity={0.95} />
						<stop offset="0.35" stopColor="#7fe0ff" stopOpacity={0.55} />
						<stop offset="1" stopColor="#7fe0ff" stopOpacity={0} />
					</radialGradient>
				</defs>
				{spring > 0 ? (
					<g>
						<circle cx={SPRING.x} cy={SPRING.y} r={70 * spring} fill="url(#springGlow)" />
						{[0, 1, 2].map((k) => {
							const ph = ((frame - rise) / 24 + k / 3) % 1;
							return <ellipse key={k} cx={SPRING.x} cy={SPRING.y} rx={20 + ph * 90} ry={(20 + ph * 90) * 0.45} fill="none" stroke="#bff3ff" strokeWidth={3 * (1 - ph)} opacity={spring * (1 - ph)} />;
						})}
					</g>
				) : null}
				{SPLINES.map((sp, i) => {
					const t0 = split + i * 4;
					const t = interpolate(frame, [t0, t0 + 14], [0, 1], {...KK, easing: Easing.out(Easing.cubic)});
					if (t <= 0) return null;
					const n = Math.max(2, Math.round(sp.pts.length * t));
					const d = sp.pts.slice(0, n).map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
					const head = sp.pts[n - 1];
					// light pulses travelling down the stream (only on the drawn part)
					const pulses = [0, 1, 2, 3].map((k) => ((frame - t0) / 40 + k / 4) % 1).filter((u) => u < t);
					return (
						<g key={i}>
							<path d={d} fill="none" stroke="#38c8ff" strokeOpacity={0.32} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" style={{filter: 'blur(8px)'}} />
							<path d={d} fill="none" stroke="#6fd8ff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
							<path d={d} fill="none" stroke="white" strokeOpacity={0.9} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
							{pulses.map((u, k) => {
								const p = pointAt(sp, u);
								return <circle key={k} cx={p.x} cy={p.y} r={6} fill="white" style={{filter: 'drop-shadow(0 0 8px #9fe8ff)'}} />;
							})}
							{t < 1 ? <circle cx={head.x} cy={head.y} r={9} fill="white" style={{filter: 'drop-shadow(0 0 12px #9fe8ff)'}} /> : <circle cx={head.x} cy={head.y} r={7 + 2 * Math.sin(frame / 4 + i)} fill="#e9fbff" style={{filter: 'drop-shadow(0 0 10px #9fe8ff)'}} />}
						</g>
					);
				})}
			</svg>
			{/* numbered glass labels at the four waterfalls */}
			{STREAMS.map((st, i) => {
				const t0 = tag + i * 4;
				const s = interpolate(frame, [t0, t0 + 6, t0 + 9], [0.6, 1.06, 1], KK);
				const o = interpolate(frame, [t0, t0 + 4], [0, 1], KK);
				if (o <= 0) return null;
				return (
					<div key={st.n} style={{position: 'absolute', left: st.label.x, top: st.label.y, translate: '-50% 0', scale: String(s), opacity: o, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px 8px 10px', borderRadius: 16, background: 'rgba(8,16,28,.58)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', border: '1.5px solid rgba(190,240,255,.45)', boxShadow: '0 10px 30px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.18)', whiteSpace: 'nowrap'}}>
						<div style={{width: 46, height: 46, borderRadius: 12, background: 'linear-gradient(160deg,#ffe2a6,#d79a2b)', color: '#2a1a05', fontFamily: condensed, fontWeight: 700, fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{st.n}</div>
						<div style={{lineHeight: 1}}>
							<div style={{fontFamily: condensed, fontWeight: 700, fontSize: 40, letterSpacing: 1.5, color: 'white'}}>{st.name}</div>
							<div style={{fontFamily: sans, fontWeight: 700, fontSize: 16, letterSpacing: 2.5, color: 'rgba(190,240,255,.85)', marginTop: 4}}>{st.ref}</div>
						</div>
					</div>
				);
			})}
		</div>
	);
};

/** "1 RIVER" → "4 RIVERS": the number flips over like a split-flap counter. */
const SplitCounter: React.FC<{frame: number; start: number; flip: number; end: number}> = ({frame, start, flip, end}) => {
	if (frame < start || frame > end) return null;
	const KK = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 1], KK), interpolate(frame, [end - 6, end], [1, 0], KK));
	const ft = interpolate(frame, [flip, flip + 8], [0, 1], {...KK, easing: Easing.inOut(Easing.cubic)});
	const showFour = ft >= 0.5;
	const angle = showFour ? (1 - ft) * 90 : ft * 90;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 210, textAlign: 'center', opacity: o}}>
			<div style={{display: 'inline-block', perspective: 600}}>
				<div style={{fontFamily: serif, fontWeight: 900, fontSize: 190, lineHeight: 1, color: DOC_GOLD, textShadow: '0 0 40px rgba(242,196,107,.35), 0 8px 24px rgba(0,0,0,.85)', transform: `rotateX(${angle}deg)`}}>{showFour ? '4' : '1'}</div>
			</div>
			<div style={{fontFamily: condensed, fontWeight: 700, fontSize: 54, letterSpacing: 10, color: 'white', marginTop: 4, textShadow: '0 3px 12px rgba(0,0,0,.9)'}}>{showFour ? 'RIVERS' : 'RIVER'}</div>
		</div>
	);
};

const Dim: React.FC<{o: number}> = ({o}) => <div style={{position: 'absolute', inset: 0, background: '#03050a', opacity: o}} />;

export const EdenAReel: React.FC = () => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const cam = camAt(ms, START, MOVES);
	const END = fr(DURATION_MS) + 10;
	const black = {a: F('name', 1, 350), b: F('Cradle', 1, -330)}; // the silent second
	const cradleEnd = F('If', 1, -80);

	// scene windows (frames)
	const S1 = [0, F('Two', 1, 250)]; // the garden and the four rivers
	const S3 = [F('Two', 1, 250), F('So', 1, -100)]; // Mesopotamia, the two that still flow + photo
	const S4 = [F('So', 1, -100), F('From', 1, -60)]; // the question card
	const S5 = [F('From', 1, -60), F('hundreds', 1, -150)]; // space radar photos
	const S6 = [F('hundreds', 1, -150), F('Genesis', 1, -100)]; // the dry river across Arabia
	const S7 = [F('Genesis', 1, -100), F('And', 3, -100)]; // land of gold
	const S8 = [F('And', 3, -100), black.a]; // the mine in the Hijaz
	const S11 = [cradleEnd, END];
	const globeDim = frame < S3[0] ? 1 : frame < S4[0] ? 0 : frame < S5[0] ? 0.55 : frame < S6[0] ? 1 : frame < S7[0] ? 0 : frame < S8[0] ? 0.86 : 0;

	const garden = (() => {
		const t = interpolate(frame, [S1[0], S1[1]], [0, 1], K);
		return {s: 1 + 0.08 * t};
	})();
	const mine = globePoint(cam, MINE);
	const head = globePoint(cam, GULF_HEAD);

	return (
		<AbsoluteFill style={{background: '#03050a'}}>
			{/* the globe (behind everything); dimmed when a card or photo scene takes over */}
			<GlobeSurface cam={cam} dim={0.12} stars />
			<GlobeBorders cam={cam} opacity={0.18} />
			<Dim o={interpolate(globeDim, [0, 1], [0, 0.94])} />

			{/* S1 · HOOK: the garden, one river splits into four */}
			{frame < S1[1] + 8 ? (
				<div style={{position: 'absolute', inset: 0, opacity: interpolate(frame, [S1[1] - 6, S1[1] + 8], [1, 0], K), transform: `scale(${garden.s})`, transformOrigin: '540px 930px'}}>
					<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 52%, rgba(60,90,60,.35), transparent 60%)'}} />
					<Art name="ea_garden_rivers" width={900} x={540} y={1240} frame={frame} start={0} end={S1[1] + 8} />
					<RiverSplit frame={frame} rise={F('river', 1, -100)} split={F('split', 1, 0)} tag={F('four', 1, 0)} end={S1[1] + 8} />
				</div>
			) : null}
			<ChapterTitle kicker="THE BIBLE GIVES" title="Directions to Eden" frame={frame} start={0} end={F('river', 1, -150)} y={250} size={108} color={DOC_GOLD} />
			<SplitCounter frame={frame} start={F('river', 1, -150)} flip={F('split', 1, 0)} end={S1[1]} />
			{frame >= F('four', 1, 200) && frame < S1[1] ? (
				<div style={{position: 'absolute', left: 540, top: 530, translate: '-50% 0', opacity: interpolate(frame, [F('four', 1, 200), F('four', 1, 400)], [0, 1], K)}}>
					<KindTag kind="SCRIPTURE" refText="Genesis 2:10-14" size={26} />
				</div>
			) : null}

			{/* S3 · the two that still flow: drawn on the globe, then the real place they meet */}
			<LivingRiver id="t1" cam={cam} pts={TIGRIS} frame={frame} start={F('Tigris', 1, -300)} dur={20} end={F('Euphrates', 1, 500)} label="TIGRIS" w0={6} w1={22} labelSize={42} />
			<LivingRiver id="e1" cam={cam} pts={EUPHRATES} frame={frame} start={F('Euphrates', 1, -350)} dur={20} end={F('Euphrates', 1, 500)} label="EUPHRATES" w0={6} w1={24} labelSize={42} labelSide={-1} />
			<PhotoReveal
				src="edenA/photos/confluence.jpg"
				frame={frame}
				start={F('Euphrates', 1, 450)}
				end={S3[1]}
				from={{s: 1.0, x: 0, y: 0}}
				to={{s: 1.12, x: -30, y: 0}}
				credit="Where the Tigris and Euphrates meet · Al-Qurnah, Iraq · NASA ISS067-E-169929 (public domain)"
			/>
			{frame >= F('Euphrates', 1, 450) && frame < S3[1] ? (
				<>
					<ChapterTitle title="Where they meet" sub="AL-QURNAH · IRAQ" frame={frame} start={F('Euphrates', 1, 500)} end={F('other', 1, -50)} y={230} size={86} />
					{/* the two lost rivers: names appear, then blur away */}
					{['PISHON', 'GIHON'].map((n, i) => {
						const a = F('other', 1, i * 120);
						const v = F('vanished', 1, 150);
						const o = Math.min(interpolate(frame, [a, a + 6], [0, 1], K), interpolate(frame, [v, v + 14], [1, 0], K));
						const blur = interpolate(frame, [v, v + 14], [0, 18], K);
						return (
							<div key={n} style={{position: 'absolute', left: i ? 720 : 360, top: 520, translate: '-50% 0', opacity: o, filter: `blur(${blur}px)`, fontFamily: serif, fontWeight: 900, fontSize: 96, color: 'white', textShadow: '0 6px 24px rgba(0,0,0,.9)'}}>
								{n.charAt(0) + n.slice(1).toLowerCase()}?
							</div>
						);
					})}
				</>
			) : null}

			{/* S4 · THE QUESTION */}
			<ChapterTitle title="The lost river" sub="PISHON · GENESIS 2:11-12" frame={frame} start={S4[0]} end={S4[1]} y={560} size={120} />
			{frame >= S4[0] && frame < S4[1] ? (
				<div style={{position: 'absolute', left: 540, top: 820, translate: '-50% 0', fontFamily: serif, fontWeight: 900, fontSize: 220, color: DOC_GOLD, opacity: interpolate(frame, [S4[0] + 4, S4[0] + 12], [0, 0.9], K), textShadow: '0 0 40px rgba(242,196,107,.4)'}}>?</div>
			) : null}

			{/* S5 · FROM SPACE: the shuttle radar, then what it sees under the sand */}
			<PhotoReveal
				src="edenA/photos/radar_shuttle.jpg"
				frame={frame}
				start={S5[0]}
				end={F('dry', 1, -60)}
				from={{s: 1.08, x: 0, y: 30}}
				to={{s: 1.2, x: 0, y: -10}}
				credit="Imaging radar in Space Shuttle Endeavour's payload bay, 1994 · NASA/JPL (public domain)"
			/>
			<ChapterTitle title="Seen from space" sub="SHUTTLE IMAGING RADAR · 1994" frame={frame} start={S5[0] + 4} end={F('dry', 1, -60)} y={240} size={92} />
			<PhotoReveal
				src="edenA/photos/radar_sand.jpg"
				frame={frame}
				start={F('dry', 1, -60)}
				end={S5[1]}
				fit="contain"
				from={{s: 1.6, x: 0, y: 0}}
				to={{s: 1.75, x: -40, y: 0}}
				credit="Space radar sees old river channels under the sand (Sahara, Egypt) · NASA/JPL SIR-C (public domain)"
			/>
			{frame >= F('dry', 1, 0) && frame < S5[1] ? (
				<>
					<div style={{position: 'absolute', left: 280, top: 470, translate: '-50% 0', fontFamily: condensed, fontWeight: 700, fontSize: 40, letterSpacing: 2, color: 'white', textShadow: '0 3px 10px rgba(0,0,0,.9)'}}>WHAT WE SEE</div>
					<div style={{position: 'absolute', left: 800, top: 470, translate: '-50% 0', fontFamily: condensed, fontWeight: 700, fontSize: 40, letterSpacing: 2, color: DOC_GOLD, textShadow: '0 3px 10px rgba(0,0,0,.9)', opacity: interpolate(frame, [F('buried', 1, 0), F('buried', 1, 200)], [0, 1], K)}}>WHAT RADAR SEES</div>
				</>
			) : null}

			{/* S6 · the dry river across Arabia, with its length */}
			<RadarRiver id="k1" cam={cam} pts={KUWAIT_RIVER} frame={frame} start={S6[0] + 6} dur={40} end={S8[1]} width={12} label="THE DRY RIVER" labelSize={40} />
			<CountUp to={600} suffix=" km" sub="WADI AL-RUMMAH → THE GULF" frame={frame} start={S6[0] + 6} dur={40} end={S6[1]} y={230} plus />
			<PhotoCard src="edenA/photos/rummah_valley.jpg" frame={frame} start={F('running', 1, -150)} end={S6[1]} x={790} y={1010} w={320} h={300} label="WADI AL-RUMMAH TODAY" credit="Photo: Slayym, CC BY-SA 4.0" rot={3} />
			{frame >= S6[0] + 20 && frame < S6[1] ? (
				<div style={{position: 'absolute', left: 540, top: 560, translate: '-50% 0', opacity: interpolate(frame, [S6[0] + 20, S6[0] + 30], [0, 1], K)}}>
					<div style={{display: 'inline-flex', gap: 10, padding: '4px 14px', border: '2px solid #ff9f43', borderRadius: 6, background: 'rgba(4,8,18,.66)', fontFamily: sans, fontWeight: 800, fontSize: 22, letterSpacing: 3, color: '#ff9f43', whiteSpace: 'nowrap'}}>
						THEORY <span style={{color: 'white', letterSpacing: 1}}>· the Pishon? (J. Sauer, F. El-Baz)</span>
					</div>
				</div>
			) : null}

			{/* S7 · A LAND OF GOLD */}
			{frame >= S7[0] && frame < S7[1] ? (
				<>
					<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 62%, rgba(242,196,107,.18), transparent 55%)', opacity: interpolate(frame, [S7[0], S7[0] + 10], [0, 1], K)}} />
					<ChapterTitle title="“The land of Havilah, where there is gold”" sub="GENESIS 2:11" frame={frame} start={S7[0]} end={S7[1]} y={330} size={76} />
				</>
			) : null}
			<Art name="ea_gold" width={620} x={540} y={1180} frame={frame} start={F('gold', 1, -200)} end={S7[1] + 4} />

			{/* S8 · the mountains where the dry river begins: an ancient gold mine */}
			{frame >= S8[0] && frame < S8[1] && mine.visible ? (
				<div style={{position: 'absolute', left: mine.x, top: mine.y, translate: '-50% -50%', width: 26, height: 26, borderRadius: 13, background: DOC_GOLD, boxShadow: `0 0 ${20 + 10 * Math.sin(frame / 4)}px ${DOC_GOLD}`, border: '3px solid #2a1a06', opacity: interpolate(frame, [F('begins', 1, -100), F('begins', 1, 100)], [0, 1], K)}} />
			) : null}
			<ChapterTitle title="Hijaz mountains" sub="WHERE THE DRY RIVER BEGINS" frame={frame} start={F('mountains', 1, 0)} end={F('there', 1, 0)} y={240} size={92} />
			<Art name="ea_gold_mine" width={820} x={540} y={1190} frame={frame} start={F('there', 1, -100)} end={S8[1]} />
			<ChapterTitle title="An ancient gold mine" frame={frame} start={F('ancient', 1, -50)} end={S8[1]} y={260} size={86} color={DOC_GOLD} />

			{/* S9 · the black silent second, then S10 · the answer */}
			<BlackBeat frame={frame} start={black.a} end={black.b} />
			{frame >= black.b && frame < cradleEnd + 8 ? (
				<div style={{position: 'absolute', inset: 0, opacity: interpolate(frame, [cradleEnd - 2, cradleEnd + 8], [1, 0], K)}}>
					<div style={{position: 'absolute', inset: 0, background: '#05040a'}} />
					<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 58%, rgba(242,196,107,.35), transparent 55%)'}} />
					<Art name="ea_gold_mine" width={760} x={540} y={1330} frame={frame} start={black.b} end={cradleEnd + 8} />
					<div style={{position: 'absolute', left: 60, right: 60, top: 230, textAlign: 'center'}}>
						<div style={{fontFamily: serif, fontWeight: 900, fontSize: 118, lineHeight: 1, color: DOC_GOLD, textShadow: '0 0 40px rgba(242,196,107,.45), 0 6px 20px rgba(0,0,0,.8)', scale: String(interpolate(frame, [black.b, black.b + 8], [1.25, 1], {...K, easing: Easing.out(Easing.cubic)}))}}>
							The Cradle of Gold
						</div>
						<div style={{width: 140, height: 3, background: DOC_GOLD, margin: '22px auto 14px'}} />
						<div style={{fontFamily: sans, fontWeight: 800, fontSize: 30, letterSpacing: 5, color: 'white'}}>MAHD ADH-DHAHAB · WORKED c. 950 BC</div>
					</div>
				</div>
			) : null}

			{/* S11 · if the four met: the head of the Gulf; the sea now covers the land */}
			{frame >= S11[0] ? (
				<>
					<LivingRiver id="t2" cam={cam} pts={TIGRIS} frame={frame} start={S11[0]} dur={18} end={F('sea', 1, -150)} label="TIGRIS" w0={5} w1={20} labelSize={36} />
					<LivingRiver id="e2" cam={cam} pts={EUPHRATES} frame={frame} start={S11[0] + 3} dur={18} end={F('sea', 1, -150)} label="EUPHRATES" w0={5} w1={22} labelSize={36} labelSide={-1} />
					<LivingRiver id="g2" cam={cam} pts={KARUN} frame={frame} start={S11[0] + 6} dur={16} end={F('sea', 1, -150)} color="#9ff0b4" deep="#1f8f6a" label="GIHON?" w0={4} w1={16} labelSize={34} />
					<RadarRiver id="k2" cam={cam} pts={KUWAIT_RIVER} frame={frame} start={S11[0] + 6} dur={20} end={F('sea', 1, -150)} label="PISHON?" labelSize={34} width={11} scan={false} />
					<LivingRiver id="s2" cam={cam} pts={SHATT} frame={frame} start={S11[0] + 18} dur={8} end={F('sea', 1, -150)} w0={20} w1={30} />
					<RiverBloom cam={cam} at={GULF_HEAD} frame={frame} start={F('here', 1, -300)} end={F('sea', 1, -150)} />
					{head.visible && frame >= F('here', 1, -150) && frame < F('sea', 1, -150) ? (
						<div style={{position: 'absolute', left: head.x, top: head.y, translate: '-50% -50%'}}>
							<div style={{width: 40, height: 40, borderRadius: 20, background: 'rgba(242,196,107,.9)', boxShadow: `0 0 ${30 + 14 * Math.sin(frame / 3)}px ${DOC_GOLD}`, border: '4px solid white'}} />
							<div style={{position: 'absolute', left: '50%', top: -120, translate: '-50% 0', fontFamily: serif, fontWeight: 900, fontSize: 96, color: DOC_GOLD, textShadow: '0 6px 20px rgba(0,0,0,.9)'}}>Eden?</div>
						</div>
					) : null}
				</>
			) : null}
			<PhotoReveal
				src="edenA/photos/gulf_karun.jpg"
				frame={frame}
				start={F('sea', 1, -250)}
				end={END}
				from={{s: 1.05, x: 0, y: 40}}
				to={{s: 1.22, x: 20, y: -20}}
				credit="Head of the Persian Gulf, Shatt al-Arab and the Karun · NASA ISS059-E-113878 (public domain)"
			/>
			<ChapterTitle title="Under the sea?" sub="THEORY · J. ZARINS" frame={frame} start={F('sea', 1, -100)} end={END} y={250} size={100} />
			{frame >= F('land', 2, 300) ? (
				<div style={{position: 'absolute', left: 0, right: 0, top: 1700, textAlign: 'center', fontFamily: serif, fontSize: 34, color: 'rgba(255,255,255,.8)', opacity: interpolate(frame, [F('land', 2, 300), F('land', 2, 600)], [0, 1], K)}}>
					Genesis 2:10-14 · 3:24
				</div>
			) : null}

			<DocCaptions chunks={chunks} frame={frame} hidden={frame >= black.a - 2 && frame < cradleEnd} />
			{frame >= black.a - 2 && frame < black.b + 2 ? null : <Watermark placement="safe" />}

			{/* AUDIO: voice + effects, no music */}
			<Audio src={staticFile('edenA/vo.wav')} volume={VO_VOL} />
			{SFX.map(([name, t, vol, cap], i) => {
				const start = fr(t - (PEAK_MS[name] ?? 0));
				const len = cap ? fr(cap) : undefined;
				return (
					<Sequence key={i} from={Math.max(0, start)} durationInFrames={len} layout="none">
						<Audio src={staticFile(`sfx/${name}.wav`)} volume={(f) => (len ? vol * Math.min(interpolate(f, [0, 10], [0, 1], K), interpolate(f, [len - 15, len], [1, 0], K)) : vol)} trimBefore={start < 0 ? -start : undefined} />
					</Sequence>
				);
			})}
		</AbsoluteFill>
	);
};
