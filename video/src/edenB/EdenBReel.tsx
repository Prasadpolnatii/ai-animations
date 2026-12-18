import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import {aim, GlobeBorders, GlobeCam, GlobeSurface, globePoint} from '../components/Globe';
import {KeyCaptions} from '../components/Explainer';
import {Watermark} from '../components/Text';
import {ChapterBadge, GroundLabel, NumberBox, OneWord, TiltShift} from '../components/RefFx';
import {LivingRiver, RadarRiver, RiverBloom} from '../components/RiverFx';
import {wobble} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans, serif} from '../lib/fonts';
import {cueSheet, sfxRole, Stem, stemHas} from '../lib/sfxMix';
import wordsJson from './words.json';
import peaks from '../../public/sfx/elevenlabs/norm/peaks.json';
import manifest from '../cast-manifest.json';
import {Vignette} from '../thomas/fx';
import {Art} from '../letters/parts';
import {GOLD, KindTag} from '../apostles/parts';

// "Lost in the Bible, part 2: Where was the Garden of Eden?" — our usual flow: a hook ladder (directions → why
// never found → two rivers vanished → guarded → 4 theories → strangest → comment your number → the Bible's last
// page → part 3 teaser), music bed with stop-downs. Script and sources: ./script.json.
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
export const DURATION_MS = words[words.length - 1].e + 1700;
const HOOK_END = at('Genesis') - 150;
const captions = buildCaptions(words).filter((c) => c.s >= HOOK_END - 50);
const DIMS = manifest as Record<string, number[]>;
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type LL = [number, number];
const P = {
	gulf: [48.2, 29.9] as LL,
	turkey: [40.3, 38.9] as LL,
	cairo: [31.24, 30.04] as LL,
	jerusalem: [35.23, 31.78] as LL,
	ararat: [44.3, 39.7] as LL,
};
// rivers (schematic courses)
const TIGRIS: LL[] = [[39.6, 38.6], [41.2, 37.9], [42.6, 37.1], [43.1, 36.35], [43.6, 35.0], [43.9, 34.2], [44.4, 33.3], [45.8, 32.5], [46.6, 31.6], [47.43, 31.0]];
const EUPHRATES: LL[] = [[41.3, 39.9], [39.5, 39.3], [38.6, 38.1], [38.0, 36.8], [39.0, 35.95], [40.1, 35.3], [40.9, 34.45], [42.4, 34.1], [43.8, 33.35], [44.42, 32.48], [45.3, 31.3], [46.26, 31.05], [47.43, 31.0]];
const KARUN: LL[] = [[49.9, 32.0], [49.0, 31.8], [48.67, 31.32], [48.4, 30.8], [48.18, 30.43]];
const KUWAIT_RIVER: LL[] = [[39.9, 25.2], [41.5, 25.6], [42.8, 25.9], [44.0, 26.1], [45.0, 26.9], [45.9, 27.9], [46.6, 28.9], [47.4, 29.4], [48.0, 29.6]];
const NILE: LL[] = [[32.5, 15.6], [33.9, 17.7], [33.3, 19.5], [30.5, 19.2], [31.35, 21.8], [32.9, 24.1], [32.64, 25.7], [31.2, 27.2], [31.24, 30.04], [30.4, 31.46]];
const GANGES: LL[] = [[78.3, 30.1], [78.9, 29.0], [80.3, 26.45], [81.85, 25.45], [83.0, 25.3], [85.1, 25.6], [87.3, 25.2], [88.3, 24.2], [88.4, 22.6], [88.6, 21.7]];
// out of Eden (Genesis 2:10): the same rivers drawn FROM the head of the Gulf outward
const rev = (a: LL[]) => [...a].reverse();
const FROM_EDEN = {tigris: [P.gulf, ...rev(TIGRIS)] as LL[], euphrates: [P.gulf, ...rev(EUPHRATES)] as LL[], gihon: [P.gulf, ...rev(KARUN)] as LL[], pishon: [P.gulf, ...rev(KUWAIT_RIVER)] as LL[]};

// ---------- camera (shots blended in aim space: the target never drifts) ----------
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
const WIDE = shot([38.5, 31.5], 1500, 6, 860);
const START = shot([44, 32], 1300, 10, 900);
const MOVES: ShotMove[] = [
	{t0: at('Genesis') - 200, t1: at('river') + 200, ...shot([45.0, 32.6], 2400, 14, 880)}, // rivers out of Eden
	{t0: at('So', 2) - 200, t1: at('theories.'), ...WIDE}, // four places
	{t0: at('One', 2) - 150, t1: at('sea') + 200, ...shot(P.gulf, 5600, 24, 640)}, // 1 under the sea
	{t0: at('Two', 3) - 150, t1: at('mountains') + 200, ...shot([40.6, 38.3], 4200, 22, 640)}, // 2 Turkey
	{t0: at('Three') - 150, t1: at('historian') + 300, ...shot([59, 24.0], 900, 4, 800)}, // 3 Nile and Ganges
	{t0: at('And', 8) - 100, t1: at('Jerusalem') + 300, ...shot(P.jerusalem, 12500, 30, 560)}, // 4 Jerusalem
	{t0: at('Which') - 200, t1: at('believe?'), ...WIDE},
	{t0: at('But', 2) - 100, t1: at('surprise') + 300, ...shot([40, 20], 330, 0, 1520)}, // up into the stars
	{t0: at('Next') - 200, t1: at('Ark') + 200, ...shot(P.ararat, 4200, 22, 640)}, // part 3: Ararat
];

// ---------- sound ----------
// Every effect is clamped to its scene: it reaches exactly zero at the first scene cut after its peak (with a fade),
// is muted inside the music's silent drops, and never rings into the next scene.
const PEAKS = peaks as Record<string, {peak_ms: number; dur_ms: number}>;
const CUTS = [at('Genesis') - 150, at('Two') - 100, at('And', 4) - 100, 18000, at('One', 2) - 100, 24500, 28000, 33600, 39400, 52100, DURATION_MS - 300];
const DROPS: [number, number][] = [[10580, 10960], [33260, 33680], [42790, 43240]]; // music stop-downs: keep them silent
type Fx = {n: string; peak: number; vol: number; cap?: number; fade?: number; endAt?: number; pre?: number; ref?: number};
const fx = (n: string, peak: number, vol: number, o: Partial<Fx> = {}): Fx => ({n, peak, vol, ...o});
/** a bed placed by its start time instead of its loudest moment */
const bedFx = (n: string, startMs: number, vol: number, o: Partial<Fx> = {}): Fx => ({n, peak: startMs + PEAKS[n].peak_ms, vol, ref: startMs, ...o});
const DB = (db: number) => Math.pow(10, db / 20);
const SFX: Fx[] = [
	// hook
	bedFx('garden-river', 0, 0.22, {cap: at('Genesis') + 200}),
	fx('sparkle-reveal', at('directions') + 100, 0.3),
	fx('reverse-suck-drop', at('found') - 250, 0.35),
	fx('impact-sub-boom', at('found') + 80, 0.45),
	// rivers out of Eden, two known, two vanished
	fx('swoosh-flyby', at('Genesis') - 120, 0.28 * DB(-4)),
	...[0, 1, 2, 3].map((i) => fx('pin-drop-tick', at('split') + 120 + i * 140, 0.35 * DB(-5), {pre: 300})),
	fx('medallion-chime', at('Tigris') + 40, 0.32 * DB(-4)),
	fx('medallion-chime', at('Euphrates') + 40, 0.32 * DB(-4)),
	fx('radar-sweep', at('vanished') + 60, 0.3, {cap: 1600}),
	fx('number-stamp', at('Gihon') + 120, 0.45),
	// guarded: wings and the flaming sword, gone by the map at 18.0 s
	fx('angel-wings', at('placed') + 150, 0.5, {fade: 500}),
	fx('flaming-sword', at('cherubim') + 250, 0.55 * DB(-4), {fade: 600}),
	// four theories
	fx('swoosh-flyby', at('So', 2) - 100, 0.3 * DB(-4)),
	...[0, 1, 2, 3].map((i) => fx('pin-drop-tick', at('There') + 100 + i * 130, 0.42 * DB(-3))),
	fx('comet-streak', at('One', 2) + 50, 0.3 * DB(-5), {cap: 900, pre: 300}),
	fx('flood-surge', at('sea') + 800, 0.45 * DB(-9.5), {endAt: 24500, fade: 700}), // −9.5 dB, faded out 23.8→24.5
	fx('comet-streak', at('Two', 3) + 50, 0.3 * DB(-5), {cap: 900, pre: 300}),
	bedFx('mountain-spring', at('mountains') - 200, 0.35 * DB(-5), {pre: 300, fade: 500}),
	fx('comet-streak', at('Three') + 50, 0.3 * DB(-5), {cap: 900, pre: 300}),
	fx('scroll-flutter', at('historian') + 60, 0.45 * DB(-4), {cap: 900, pre: 300}),
	fx('pin-drop-tick', at('Nile') + 40, 0.42 * DB(-5), {pre: 300}),
	fx('pin-drop-tick', at('Ganges') + 40, 0.42 * DB(-5), {pre: 300}),
	// (silent drop before "And four") — no riser crossing it
	fx('impact-sub-boom', at('strangest') + 300, 0.4),
	fx('comet-streak', at('Jerusalem') - 200, 0.3 * DB(-5), {cap: 900}),
	bedFx('garden-river', at('spring'), 0.2, {endAt: 39400, fade: 600}), // the Gihon spring's water, out 38.8→39.4
	fx('number-stamp', at('Gihon', 3) + 80, 0.5),
	// comment bait
	...['One', 'two', 'three', 'four'].map((w, i) => fx('bubble-pop', at(w, [4, 4, 2, 4][i]) + 30, 0.4)),
	// (silent drop before "But the Bible's last page") the surprise; all of it out 51.3→52.1
	fx('swoosh-flyby', at('But', 2) + 100, 0.35),
	fx('heaven-doors', at('throne') + 700, 0.55, {endAt: 52100, fade: 800}),
	fx('choir-swell', at('Tree') + 400, 0.25, {endAt: 52100, fade: 800}),
	fx('sparkle-reveal', at('coming') + 200, 0.4, {endAt: 52100, fade: 800}),
	// part 3 teaser
	fx('comet-streak', at('Next') - 100, 0.3),
	fx('stone-tile-rise', at('Ark') + 60, 0.4),
	fx('bubble-pop', at('Follow') + 40, 0.5),
	fx('ui-pop-click', at('Follow') + 420, 0.5),
];
/** Start, end and gain curve of one effect (all ms on the reel clock). */
const plan = (e: Fx) => {
	const p = PEAKS[e.n];
	const start = e.peak - p.peak_ms;
	const ref = e.ref ?? e.peak; // the moment that decides the effect's scene: its peak, or a bed's start
	const cut = CUTS.find((c) => c > ref) ?? DURATION_MS;
	const prev = [...CUTS].reverse().find((c) => c <= ref) ?? -Infinity; // nothing leaks back across the previous cut
	const end = Math.min(start + p.dur_ms, e.cap !== undefined ? start + e.cap : Infinity, (e.endAt ?? Infinity) - 150, cut - Math.max(150, e.pre ?? 0));
	const fade = Math.min(e.fade ?? 400, Math.max(60, (end - start) * 0.5));
	const gain = (t: number) => {
		let g = e.vol * Math.max(0, Math.min(1, (end - t) / fade)) * Math.max(0, Math.min(1, (t - prev) / 60));
		for (const [a, b] of DROPS) if (t > a - 150 && t < b) g *= Math.max(0, Math.min(1, (a - t) / 150));
		return g;
	};
	return {start, end, gain};
};
export const SFX_PLAN = SFX.map((e) => ({name: e.n, ...plan(e)}));
/** Cue sheet for tools/audio_audit.py (written by tools/cuesheet.mjs). */
export const AUDIO_CUES = cueSheet(
	SFX.map((e) => {
		const {start, end} = plan(e);
		return {n: e.n, role: sfxRole(e.n, PEAKS[e.n].dur_ms), start, end, fadeOut: Math.min(e.fade ?? 400, Math.max(60, (end - start) * 0.5)), db: 0, sceneStart: [...CUTS].reverse().find((c) => c <= (e.ref ?? e.peak)) ?? 0};
	}),
	CUTS,
	DROPS,
	DURATION_MS,
);
const MUSIC_VOL = 0.12;
const VO_VOL = 0.85;
const KEYWORDS = new Set('directions eden found river four tigris euphrates vanished pishon gihon cherubim guard theories sea gulf turkey mountains josephus nile ganges jerusalem spring temple believe surprise throne tree life lost back noahs ark follow'.split(' '));

const Fade: React.FC<{frame: number; start: number; end: number; children: React.ReactNode; style?: React.CSSProperties}> = ({frame, start, end, children, style}) => {
	if (frame < start || frame > end) return null;
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	return <div style={{position: 'absolute', opacity: o, ...style}}>{children}</div>;
};
const TheoryTag: React.FC<{text: string}> = ({text}) => (
	<div style={{display: 'inline-flex', alignItems: 'center', gap: 10, padding: '4px 14px', border: '2px solid #ff9f43', borderRadius: 6, background: 'rgba(4,8,18,.66)', fontFamily: sans, fontWeight: 800, fontSize: 22, letterSpacing: 3, color: '#ff9f43', whiteSpace: 'nowrap'}}>
		THEORY <span style={{color: 'white', letterSpacing: 1}}>· {text}</span>
	</div>
);

/** Numbered map pin with a leader line (as in the Ark reel). */
const NumPin: React.FC<{cam: GlobeCam; at: LL; n: number; frame: number; start: number; end: number; label?: string; dx?: number; dy?: number; side?: 'left' | 'right'; hot?: boolean}> = ({cam, at: ll, n, frame, start, end, label, dx = 0, dy = -100, side = 'right', hot}) => {
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, ll);
	if (!p.visible) return null;
	const o = Math.min(interpolate(frame, [start, start + 3], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	const grow = interpolate(frame, [start, start + 6], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	const s = spring({frame: frame - start - 3, fps: 30, config: {damping: 11, stiffness: 190}}) * (hot ? 1.2 : 1);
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
			<div style={{position: 'absolute', left: hx, top: hy, translate: '-50% -50%', scale: String(s), width: R0 * 2, height: R0 * 2, borderRadius: R0, background: 'radial-gradient(circle at 35% 30%,#ffe7a8,#e0a632 60%,#9c6a12)', border: '4px solid #1a1f2b', boxShadow: hot ? '0 0 30px rgba(255,210,90,.9)' : '0 5px 0 rgba(0,0,0,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 900, fontSize: 36, color: '#1d1305'}}>{n}</div>
			{label ? (
				<div style={{position: 'absolute', top: hy, ...(side === 'right' ? {left: hx + R0 + 12} : {left: hx - R0 - 12, translate: '-100% 0'}), marginTop: -18, opacity: interpolate(frame, [start + 5, start + 10], [0, 1], K), padding: '2px 12px', borderRadius: 8, background: 'rgba(8,12,22,.7)', fontFamily: sans, fontWeight: 900, fontSize: 28, letterSpacing: 2, color: 'white', whiteSpace: 'nowrap'}}>{label}</div>
			) : null}
		</div>
	);
};

const THEORIES: [string, string][] = [
	['eb_gulf_flooded', 'Under the sea'],
	['eb_turkey_mountains', 'Mountains of Turkey'],
	['eb_josephus', 'Nile & Ganges'],
	['eb_gihon_spring', 'Jerusalem'],
];
const TheoryBoard: React.FC<{frame: number; start: number; end: number; lit: number[]}> = ({frame, start, end, lit}) => {
	if (frame < start || frame > end) return null;
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 1], K), interpolate(frame, [end - 8, end], [1, 0], K));
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			{THEORIES.map(([art, title], i) => {
				const cx = i % 2 === 0 ? 320 : 760;
				const cy = i < 2 ? 470 : 830;
				const s = spring({frame: frame - start - i * 3, fps: 30, config: {damping: 12, stiffness: 170}});
				const hot = frame >= lit[i] && frame < lit[i] + 14;
				const d = DIMS[art];
				return (
					<div key={art} style={{position: 'absolute', left: cx, top: cy, width: 390, height: 320, translate: '-50% -50%', scale: String(Math.min(1.12, s) * (hot ? 1.08 : 1)), borderRadius: 22, background: 'linear-gradient(180deg,#1b2233,#0b0f19)', border: `5px solid ${hot ? '#ffd23f' : '#e0a632'}`, boxShadow: hot ? '0 0 40px rgba(255,210,63,.8)' : '0 12px 0 rgba(0,0,0,.45)', overflow: 'hidden'}}>
						{d ? <Img src={staticFile(`cast/${art}.png`)} style={{position: 'absolute', left: 10, top: 18, height: 220, width: 370, objectFit: 'contain'}} /> : null}
						<div style={{position: 'absolute', left: 14, top: 12, width: 64, height: 64, borderRadius: 32, background: 'radial-gradient(circle at 35% 30%,#ffe7a8,#e0a632 60%,#9c6a12)', border: '3px solid #1a1f2b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 900, fontSize: 40, color: '#1d1305'}}>{i + 1}</div>
						<div style={{position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 32, color: 'white', textShadow: '0 2px 8px rgba(0,0,0,.9)'}}>{title}</div>
					</div>
				);
			})}
		</div>
	);
};

export const EdenBReel: React.FC<{stems?: Stem}> = ({stems = 'all'}) => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = camAt(ms, START, MOVES);
	const cam: GlobeCam = {...base, lon: base.lon + 0.2 * wobble(frame, 0.02, 3), lat: base.lat + 0.1 * wobble(frame + 400, 0.017, 2)};
	const END = fr(DURATION_MS) + 10;

	const B = {
		rivers: F('Genesis', 1, -100),
		known: F('Two', 1, -100),
		lost: F('But', 1, 0),
		guard: F('And', 4, -100),
		four: F('So', 2, -150),
		t1: F('One', 2, -100),
		t2: F('Two', 3, -100),
		t3: F('Three', 1, -100),
		t4: F('And', 8, -60),
		which: F('Which', 1, -150),
		heaven: F('But', 2, 0),
		back: F('Eden', 4, -100),
		next: F('Next', 1, -150),
	};
	const grey = interpolate(frame, [B.rivers - 4, B.rivers + 10], [1, 0.1], K);
	// dark stage: hook, the guarded gate, the board, heaven
	const stage = Math.max(
		interpolate(frame, [B.rivers - 6, B.rivers + 6], [0.75, 0], K),
		Math.min(interpolate(frame, [B.guard - 6, B.guard + 6], [0, 0.85], K), interpolate(frame, [B.four - 4, B.four + 6], [0.85, 0], K)),
		Math.min(interpolate(frame, [B.which - 6, B.which + 6], [0, 0.8], K), interpolate(frame, [B.heaven - 4, B.heaven + 6], [0.8, 0], K)),
	);
	const heavenGlow = Math.min(interpolate(frame, [F('throne', 1, -300), F('throne', 1, 500)], [0, 1], K), interpolate(frame, [B.next - 6, B.next + 8], [1, 0], K));
	const fireGlow = Math.min(interpolate(frame, [F('cherubim', 1, 100), F('cherubim', 1, 400)], [0, 1], K), interpolate(frame, [B.four - 4, B.four + 4], [1, 0], K));
	const known = frame >= B.known && frame < B.guard;
	const lostFade = interpolate(frame, [F('vanished', 1, 0), F('Gihon', 1, 300)], [1, 0.25], K);

	return (
		<AbsoluteFill style={{background: '#03050b'}}>
			<div style={{position: 'absolute', inset: 0, filter: `grayscale(${grey}) contrast(${1 + grey * 0.15})`}}>
				<GlobeSurface cam={cam} dim={Math.min(0.9, 0.08 + stage * 0.85)} stars />
				<GlobeBorders cam={cam} opacity={0.2 * (1 - stage)} />
			</div>
			<div style={{position: 'absolute', inset: 0, opacity: heavenGlow, background: 'radial-gradient(ellipse at 50% 18%, rgba(255,236,180,.85), rgba(255,210,120,.25) 35%, transparent 65%)'}} />
			<div style={{position: 'absolute', inset: 0, opacity: fireGlow * 0.6, background: 'radial-gradient(ellipse at 50% 60%, rgba(255,120,40,.5), transparent 55%)', mixBlendMode: 'screen'}} />

			{/* HOOK: the garden, a question */}
			<Art name="eb_eden_garden" width={920} x={540} y={1150} frame={frame} start={0} end={B.rivers + 6} />
			<Fade frame={frame} start={F('found', 1, -100)} end={B.rivers} style={{left: 540, top: 300, translate: '-50% 0', fontFamily: serif, fontWeight: 900, fontSize: 300, color: GOLD, textShadow: '0 0 60px rgba(255,210,122,.6), 0 10px 0 rgba(0,0,0,.6)'}}>
				?
			</Fade>

			{/* RIVERS OUT OF EDEN: four streams leave the head of the Gulf */}
			<LivingRiver id="bt" cam={cam} pts={FROM_EDEN.tigris} frame={frame} start={F('split', 1, 0)} dur={20} end={B.guard + 4} label="TIGRIS" w0={20} w1={6} labelSize={38} />
			<LivingRiver id="be" cam={cam} pts={FROM_EDEN.euphrates} frame={frame} start={F('split', 1, 120)} dur={22} end={B.guard + 4} label="EUPHRATES" w0={22} w1={6} labelSize={38} labelSide={-1} />
			<div style={{position: 'absolute', inset: 0, opacity: known ? lostFade : 1}}>
				<LivingRiver id="bg" cam={cam} pts={FROM_EDEN.gihon} frame={frame} start={F('split', 1, 240)} dur={14} end={B.guard + 4} color="#9ff0b4" deep="#1f8f6a" label="GIHON" w0={16} w1={5} labelSize={34} />
				<RadarRiver id="bp" cam={cam} pts={FROM_EDEN.pishon} frame={frame} start={F('split', 1, 360)} dur={18} end={B.guard + 4} label="PISHON" labelSize={34} width={11} scan={false} />
			</div>
			<RiverBloom cam={cam} at={P.gulf} frame={frame} start={F('river', 1, 0)} end={F('four', 1, 600)} />
			<Fade frame={frame} start={F('river', 1, 100)} end={B.known} style={{left: 540, top: 1200, translate: '-50% 0'}}>
				<KindTag kind="SCRIPTURE" refText="Genesis 2:10-14" size={22} />
			</Fade>
			<NumberBox text="2 KNOWN" sub="STILL FLOWING TODAY" x={540} y={430} frame={frame} start={F('know', 1, -60)} end={B.lost} rot={-2} />
			<NumberBox text="2 LOST" sub="PISHON · GIHON" x={540} y={430} frame={frame} start={F('vanished', 1, -60)} end={B.guard} rot={3} />

			{/* GUARDED: Adam and Eve leave, cherubim and the flaming sword */}
			<Art name="eb_adam_eve_leaving" width={380} x={250} y={1190} frame={frame} start={B.guard} end={F('placed', 1, -500)} />
			<Art name="eb_cherubim_gate" width={900} x={540} y={1180} frame={frame} start={F('placed', 1, -100)} end={B.four + 6} />
			<Fade frame={frame} start={F('cherubim', 1, 200)} end={B.four} style={{left: 540, top: 270, translate: '-50% 0', textAlign: 'center'}}>
				<div style={{fontFamily: serif, fontWeight: 900, fontSize: 66, lineHeight: 1.1, color: GOLD, textShadow: '0 4px 14px rgba(0,0,0,.95)'}}>“cherubim, and a flaming sword…<br />to guard the way”</div>
				<div style={{marginTop: 12}}>
					<KindTag kind="SCRIPTURE" refText="Genesis 3:24" size={22} />
				</div>
			</Fade>

			{/* FOUR THEORIES */}
			<NumPin cam={cam} at={P.gulf} n={1} frame={frame} start={F('There', 1, 0)} end={F('sea', 1, -100)} dx={30} dy={-120} side="left" label="PERSIAN GULF" />
			<NumPin cam={cam} at={P.turkey} n={2} frame={frame} start={F('There', 1, 130)} end={B.t1} dx={40} dy={-110} label="TURKEY" />
			<NumPin cam={cam} at={P.cairo} n={3} frame={frame} start={F('There', 1, 260)} end={B.t1} dx={-50} dy={110} side="left" label="THE NILE" />
			<NumPin cam={cam} at={P.jerusalem} n={4} frame={frame} start={F('There', 1, 390)} end={B.t1} dx={-80} dy={-110} side="left" label="JERUSALEM" />

			{/* 1 · under the sea */}
			<ChapterBadge n={1} label="Under the sea" frame={frame} start={B.t1} end={B.t2} y={330} />
			<RiverBloom cam={cam} at={P.gulf} frame={frame} start={F('met', 1, -300)} end={B.t2 + 4} />
			<Art name="eb_gulf_flooded" width={820} x={540} y={1180} frame={frame} start={F('sea', 1, -100)} end={B.t2 + 4} />
			<Fade frame={frame} start={F('Persian', 1, 0)} end={B.t2} style={{left: 60, top: 440}}>
				<TheoryTag text="J. Zarins" />
			</Fade>

			{/* 2 · the mountains of Turkey, where both rivers begin */}
			<ChapterBadge n={2} label="Mountains of Turkey" frame={frame} start={B.t2} end={B.t3} y={330} />
			<LivingRiver id="t2" cam={cam} pts={TIGRIS} frame={frame} start={F('Tigris', 2, -250)} dur={18} end={B.t3 + 4} label="TIGRIS" w0={5} w1={18} labelSize={36} />
			<LivingRiver id="e2" cam={cam} pts={EUPHRATES} frame={frame} start={F('Euphrates', 2, -250)} dur={18} end={B.t3 + 4} label="EUPHRATES" w0={5} w1={20} labelSize={36} labelSide={-1} />
			<Art name="eb_turkey_mountains" width={520} x={745} y={735} frame={frame} start={F('mountains', 1, -100)} end={B.t3 + 4} />
			<Fade frame={frame} start={F('begin', 1, -200)} end={B.t3} style={{left: 60, top: 440}}>
				<TheoryTag text="where both rivers begin" />
			</Fade>

			{/* 3 · Josephus: the Nile and the Ganges */}
			<ChapterBadge n={3} label="The Nile & the Ganges" frame={frame} start={B.t3} end={B.t4} y={330} />
			<LivingRiver id="nl" cam={cam} pts={NILE} frame={frame} start={F('Gihon', 2, -100)} dur={20} end={B.t4 + 4} color="#9ff0b4" deep="#1f8f6a" w0={6} w1={18} />
			<LivingRiver id="gg" cam={cam} pts={GANGES} frame={frame} start={F('Pishon', 2, -100)} dur={20} end={B.t4 + 4} color="#ffd27a" deep="#c27b12" w0={6} w1={18} />
			{[['NILE', 'GIHON?', [31.24, 30.04] as LL, F('Gihon', 2, 300), 1], ['GANGES', 'PISHON?', [86.5, 25.4] as LL, F('Pishon', 2, 300), -1]].map(([a, b, ll, t0, side]) => {
				const p = globePoint(cam, ll as LL);
				if (frame < (t0 as number) || frame > B.t4 || !p.visible) return null;
				const o = interpolate(frame, [t0 as number, (t0 as number) + 6], [0, 1], K);
				return (
					<div key={a as string} style={{position: 'absolute', left: p.x + (side as number) * 20, top: p.y - 120, translate: (side as number) < 0 ? '-100% 0' : '0 0', opacity: o, rotate: `${(side as number) * -3}deg`, scale: String(interpolate(frame, [t0 as number, (t0 as number) + 6], [0.7, 1], K)), padding: '8px 18px', borderRadius: 12, background: 'rgba(8,12,22,.88)', border: '2px solid rgba(255,210,122,.8)', boxShadow: '0 10px 0 rgba(0,0,0,.35)', whiteSpace: 'nowrap', fontFamily: sans, fontWeight: 900, fontSize: 34, letterSpacing: 1.5}}>
						<span style={{color: 'white'}}>{a as string}</span>
						<span style={{color: GOLD}}> = {b as string}</span>
					</div>
				);
			})}
			<Art name="eb_josephus" width={380} x={540} y={1190} frame={frame} start={F('historian', 1, -100)} end={B.t4 + 4} />
			<Fade frame={frame} start={F('Josephus', 1, 200)} end={B.t4} style={{left: 60, top: 440}}>
				<KindTag kind="TRADITION" refText="Josephus, Antiquities 1.1.3" size={22} />
			</Fade>

			{/* 4 · Jerusalem: the spring called Gihon */}
			<ChapterBadge n={4} label="Jerusalem" frame={frame} start={B.t4} end={B.which} y={330} />
			{(() => {
				const j = globePoint(cam, P.jerusalem);
				const t0 = F('Jerusalem', 1, 400);
				if (frame < t0 || frame > B.which || !j.visible) return null;
				const o = Math.min(interpolate(frame, [t0, t0 + 6], [0, 1], K), interpolate(frame, [B.which - 6, B.which], [1, 0], K));
				return (
					<div style={{position: 'absolute', inset: 0, opacity: o}}>
						<div style={{position: 'absolute', left: j.x, top: j.y, translate: '-50% -50%', width: 18, height: 18, borderRadius: 9, background: GOLD, border: '3px solid #1a1f2b', boxShadow: '0 0 16px rgba(255,210,122,.9)'}} />
						<div style={{position: 'absolute', left: j.x, top: j.y - 26, translate: '-50% -100%', padding: '6px 18px', borderRadius: 10, background: 'rgba(8,12,22,.82)', border: '2px solid rgba(255,210,122,.6)', fontFamily: sans, fontWeight: 900, fontSize: 34, letterSpacing: 3, color: 'white', whiteSpace: 'nowrap'}}>TEMPLE MOUNT</div>
					</div>
				);
			})()}
			<Art name="eb_gihon_spring" width={760} x={540} y={1190} frame={frame} start={F('spring', 1, -150)} end={B.which + 4} />
			<NumberBox text="“GIHON”" sub="THE SAME NAME" x={820} y={760} frame={frame} start={F('Gihon', 3, -60)} end={B.which} rot={4} size={64} />
			<Fade frame={frame} start={F('called', 1, 0)} end={B.which} style={{left: 60, top: 440}}>
				<KindTag kind="SCRIPTURE" refText="Gihon Spring · 1 Kings 1:33" size={22} />
			</Fade>

			{/* WHICH ONE DO YOU BELIEVE? */}
			<TheoryBoard frame={frame} start={B.which} end={B.heaven + 4} lit={[F('One', 4), F('two', 4), F('three', 2), F('four', 4)]} />
			<Fade frame={frame} start={F('believe', 1, 0)} end={B.heaven} style={{left: 540, top: 1040, translate: '-50% 0', padding: '12px 30px', borderRadius: 999, background: '#e8242f', fontFamily: sans, fontWeight: 900, fontSize: 40, color: 'white', whiteSpace: 'nowrap', boxShadow: '0 10px 0 rgba(0,0,0,.35)'}}>
				COMMENT YOUR NUMBER 👇
			</Fade>

			{/* THE BIBLE'S LAST PAGE: the river of life */}
			<NumberBox text="REVELATION 22" sub="THE BIBLE'S LAST PAGE" x={540} y={520} frame={frame} start={F('last', 1, -80)} end={F('river', 2, -100)} />
			<Art name="eb_river_of_life" width={560} x={540} y={1190} frame={frame} start={F('river', 2, -100)} end={B.next + 4} />
			<Fade frame={frame} start={F('Tree', 1, -100)} end={B.back} style={{left: 90, right: 90, top: 260, textAlign: 'center'}}>
				<div style={{fontFamily: serif, fontWeight: 900, fontSize: 54, lineHeight: 1.15, color: '#fff3cf', textShadow: '0 0 24px rgba(255,220,150,.6), 0 4px 14px rgba(0,0,0,.9)'}}>“the river of the water of life… and on either side, the tree of life”</div>
				<div style={{marginTop: 14}}>
					<KindTag kind="SCRIPTURE" refText="Revelation 22:1-2" size={24} />
				</div>
			</Fade>
			{frame >= B.back && frame < B.next
				? (() => {
						const s = interpolate(frame, [F('coming', 1, -60), F('coming', 1, -60) + 5, F('coming', 1, -60) + 9], [2.2, 0.92, 1], K);
						return (
							<div style={{position: 'absolute', left: 0, right: 0, top: 300, textAlign: 'center', opacity: interpolate(frame, [B.back, B.back + 6], [0, 1], K)}}>
								<div style={{fontFamily: sans, fontWeight: 900, fontSize: 44, letterSpacing: 6, color: 'white', textShadow: '0 3px 12px rgba(0,0,0,.9)'}}>EDEN IS NOT ONLY LOST</div>
								{frame >= F('coming', 1, -60) ? <div style={{fontFamily: serif, fontWeight: 900, fontSize: 128, color: GOLD, scale: String(s), textShadow: '0 0 50px rgba(255,210,122,.6), 0 8px 0 rgba(0,0,0,.55)'}}>It’s coming back</div> : null}
							</div>
						);
				  })()
				: null}

			{/* PART 3 TEASER: Noah's Ark */}
			<Art name="eb_noah_ark" width={760} x={540} y={1180} frame={frame} start={F('Noah\'s', 1, -100)} end={END} />
			<GroundLabel cam={cam} at={[44.3, 40.1]} text="ARARAT?" frame={frame} start={F('Ark', 1, 0)} end={END} size={80} color={GOLD} dy={-150} />
			<Fade frame={frame} start={B.next} end={END} style={{left: 540, top: 330, translate: '-50% 0', padding: '10px 30px', borderRadius: 14, border: `4px solid ${GOLD}`, background: 'rgba(8,12,22,.85)', fontFamily: sans, fontWeight: 900, fontSize: 44, letterSpacing: 3, color: GOLD, whiteSpace: 'nowrap'}}>
				NEXT · PART 3
			</Fade>
			{frame >= F('Follow', 1, -100)
				? (() => {
						const f0 = F('Follow', 1, -100);
						const s = 0.6 + 0.4 * spring({frame: frame - f0, fps: 30, config: {damping: 10, stiffness: 180}});
						const tap = frame >= F('Follow', 1, 400);
						return (
							<div style={{position: 'absolute', left: 540, top: 595, translate: '-50% -50%', scale: String(s), opacity: interpolate(frame - f0, [0, 4], [0, 1], K)}}>
								<div style={{padding: '18px 54px', borderRadius: 999, background: tap ? '#2b2f3a' : '#e8242f', border: '4px solid white', fontFamily: sans, fontWeight: 900, fontSize: 56, color: 'white', boxShadow: '0 12px 0 rgba(0,0,0,.35)', whiteSpace: 'nowrap'}}>{tap ? '✓ FOLLOWING' : '+ FOLLOW'}</div>
								<div style={{position: 'absolute', right: -40, bottom: -70, fontSize: 90, translate: `0 ${tap ? 0 : interpolate(frame - f0, [0, 12], [60, 0], K)}px`}}>👆</div>
							</div>
						);
				  })()
				: null}

			<Vignette />
			<TiltShift frame={frame} start={B.next + 6} strength={8} />
			<Fade frame={frame} start={B.rivers} end={B.next} style={{left: 50, top: 200, padding: '6px 16px', borderRadius: 8, background: 'rgba(8,12,22,.75)', border: '2px solid rgba(255,210,122,.6)', fontFamily: sans, fontWeight: 900, fontSize: 24, letterSpacing: 3, color: GOLD, whiteSpace: 'nowrap'}}>
				LOST IN THE BIBLE · 2
			</Fade>
			<OneWord words={words.filter((w) => w.s < HOOK_END).map((w) => [fr(w.s), w.w.replace(/[?,.]/g, '').toUpperCase()] as [number, string])} frame={frame} end={fr(HOOK_END) + 2} y={1330} hot={['directions', 'eden', 'never', 'found']} />
			<KeyCaptions chunks={captions} frame={frame} keywords={KEYWORDS} />
			<Watermark placement="safe" />

			{/* AUDIO */}
			{(stems === 'all' || stems === 'voice') && <Audio src={staticFile('edenB/vo.wav')} volume={VO_VOL} />}
			{(stems === 'all' || stems === 'music') && <Audio src={staticFile('music/edenB-bed.wav')} volume={MUSIC_VOL} />}
			{SFX.map((e, i) => {
				if (!stemHas(stems, sfxRole(e.n, PEAKS[e.n].dur_ms))) return null;
				const {start, end, gain} = plan(e);
				const from = fr(start);
				const len = Math.max(1, fr(end) - from);
				return (
					<Sequence key={i} from={Math.max(0, from)} durationInFrames={len} layout="none">
						<Audio src={staticFile(`sfx/elevenlabs/norm/${e.n}.wav`)} volume={(f) => gain(((Math.max(0, from) + f) / 30) * 1000)} trimBefore={from < 0 ? -from : undefined} />
					</Sequence>
				);
			})}
		</AbsoluteFill>
	);
};
