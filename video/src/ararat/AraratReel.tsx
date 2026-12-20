import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame} from 'remotion';
import {aim, GlobeBorders, GlobeCam, GlobeRoute, GlobeSurface, globePoint} from '../components/Globe';
import {KeyCaptions} from '../components/Explainer';
import {Watermark} from '../components/Text';
import {ChapterBadge, GroundLabel, NumberBox, OneWord, TiltShift, YearBadge} from '../components/RefFx';
import {CountUp} from '../components/DocFx';
import {wobble} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans, serif} from '../lib/fonts';
import {Cue, cueSheet, planMix, SfxMeta, Stem} from '../lib/sfxMix';
import {MixAudio} from '../components/MixAudio';
import wordsJson from './words.json';
import sfxMeta from '../../public/sfx/lufs20/meta.json';
import manifest from '../cast-manifest.json';
import {Vignette} from '../thomas/fx';
import {Art} from '../letters/parts';
import {GOLD, KindTag} from '../apostles/parts';

// "Lost in the Bible, part 3: Where did Noah's Ark land?" — our usual flow: hook ladder (the Bible says where →
// nobody agrees → "mountains", plural → a whole land → no peak named → 4 theories → strangest → comment your number
// → the rainbow returns in the Bible's last book → part 4 teaser), music bed with stop-downs. Sources: ./script.json.
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
export const DURATION_MS = words[words.length - 1].e + 1700;
const HOOK_END = at('Genesis') - 150;
const captions = buildCaptions(words).filter((c) => c.s >= HOOK_END - 50);
const DIMS = manifest as Record<string, number[]>;
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** ms when the nth occurrence of a word finishes */
const endOf = (word: string, nth = 1) => {
	const s = at(word, nth);
	return words.find((w) => w.s === s)!.e;
};

type LL = [number, number];
const P = {
	ararat: [44.3, 39.7] as LL, // Greater Ararat (Agri Dagi), 5,137 m
	judi: [42.45, 37.37] as LL, // Cudi Dagi, near Cizre
	boat: [44.23, 39.44] as LL, // Durupinar site, ~29 km S of Ararat
	anomaly: [44.27, 39.71] as LL, // NW corner of Ararat's Western Plateau
	van: [43.0, 38.6] as LL, // Lake Van, heart of Urartu
	sinai: [33.975, 28.539] as LL, // Jebel Musa, the traditional Sinai
};
// Urartu / the land of Ararat (schematic extent, 8th-7th c. BC): eastern Turkey, Armenia, NW Iran
const URARTU: LL[] = [[38.6, 38.9], [39.4, 40.2], [41.6, 41.2], [43.6, 41.5], [45.3, 41.1], [46.6, 39.9], [46.0, 38.0], [44.6, 37.3], [42.4, 37.4], [40.3, 37.9]];

// ---------- camera (shots blended in aim space) ----------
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
const START = shot([43.2, 38.2], 1700, 8, 900);
const HIGHLANDS = shot([43.4, 39.0], 5200, 22, 700);
const LAND = shot([42.8, 39.2], 3600, 16, 600);
const FOUR = shot([43.4, 38.6], 6200, 22, 700);
const MOVES: ShotMove[] = [
	{t0: at('Genesis') - 200, t1: at('rest') + 200, ...HIGHLANDS}, // the mountains of Ararat
	{t0: at('Ararat', 2) - 200, t1: at('land,') + 100, ...LAND}, // a whole ancient land
	{t0: at('So', 2) - 150, t1: at('theories.'), ...FOUR}, // four places
	{t0: at('One', 2) - 150, t1: at('itself,') + 200, ...shot(P.ararat, 16000, 32, 640)}, // 1 Ararat
	{t0: at('Two', 1) - 150, t1: at('miles') + 300, ...shot([43.35, 38.55], 10500, 28, 700)}, // 2 Judi, 200 miles south
	{t0: at('Babylonian') - 200, t1: at('priest') + 300, ...shot(P.judi, 11000, 30, 600)},
	{t0: at('Three') - 150, t1: at('near') + 200, ...shot(P.boat, 22000, 34, 620)}, // 3 the boat-shaped hill
	{t0: at('And', 2) - 60, t1: at('secret') + 300, ...shot(P.anomaly, 26000, 36, 640)}, // 4 the 1949 photo
	{t0: at('Which') - 200, t1: at('believe?'), ...FOUR},
	{t0: at('But') - 100, t1: at('flood,') + 300, ...shot(P.ararat, 9000, 28, 760)}, // after the flood
	{t0: at('And', 3) - 100, t1: at('heaven') + 300, ...shot([40, 20], 330, 0, 1520)}, // up into the stars
	{t0: at('Next') - 200, t1: at('Sinai?') + 200, ...shot(P.sinai, 5200, 24, 640)}, // part 4: Sinai
];

// ---------- scene cuts (audio scenes) and the music's silent drops ----------
const CUTS = [
	HOOK_END,
	at('not') - 100,
	at('Ararat', 2) - 100,
	at('So', 2) - 100,
	at('One', 2) - 100,
	at('Two', 1) - 100,
	at('Three') - 100,
	at('And', 2) - 60,
	at('Which') - 100,
	at('But') - 60,
	at('And', 3) - 100,
	at('Next') - 100,
	DURATION_MS - 300,
];
/** the 1949 camera shutter: sound, white flash and the photo print all land here (a measured pause in the voice) */
const SHUTTER_MS = 42280;
const DROPS: [number, number][] = [[8560, 8980], [37620, 38040], [47270, 47720]]; // music_cut stop-downs

// ---------- sound (mixing standard: CLAUDE.md, src/lib/sfxMix.ts) ----------
const CUES: Cue[] = [
	// hook: the flood
	{n: 'storm-wind-sea-loop', at: 0, anchor: 'start', db: -18},
	{n: 'ship-creak-waves', at: 0, anchor: 'start', db: -20},
	// Genesis 8:4: the Ark comes to rest
	{n: 'swoosh-flyby', at: at('Genesis') - 120},
	{n: 'boulder-seal', at: endOf('says,') + 50, anchor: 'start', db: -10, cap: 700}, // the Ark lands, in the pause after "Genesis says,"
	// "Mountains." lands after the drop; the land of Ararat
	{n: 'pin-drop-tick', at: at('Mountains', 2) + 10, db: -9},
	{n: 'mystery-drone', at: at('Ararat', 2) - 50, anchor: 'start', db: -20},
	{n: 'light-pillar-rise', at: at('whole') + 200, db: -14, cap: 1200},
	// four theories
	{n: 'swoosh-flyby', at: at('So', 2) - 100},
	...[0, 1, 2, 3].map((i): Cue => ({n: 'pin-drop-tick', at: at('There') + 100 + i * 130, db: -10})),
	// 1 Ararat: the ice cap
	{n: 'comet-streak', at: at('One', 2) + 50, cap: 900, fadeOut: 300},
	{n: 'desert-wind', at: at('Mount', 1) - 100, anchor: 'start', db: -19},
	{n: 'number-stamp', at: at('tallest') + 60, db: -10},
	// 2 Judi
	{n: 'comet-streak', at: at('Two', 1) + 50, cap: 900, fadeOut: 300},
	{n: 'scroll-flutter', at: at('Babylonian') + 60, cap: 900, fadeOut: 300},
	{n: 'pin-drop-tick', at: at('tar') + 30, db: -10},
	// 3 the boat-shaped hill, seen from the air
	{n: 'comet-streak', at: at('Three') + 50, cap: 900, fadeOut: 300},
	{n: 'whoosh-airy', at: at('air') + 100, db: -14, cap: 1000},
	{n: 'number-stamp', at: 35440, anchor: 'start', db: -10, cap: 320}, // measured silence 35.44-35.76 s after "1959."
	// 4 the 1949 photo
	{n: 'swoosh-flyby', at: at('secret') + 150, db: -14},
	{n: 'camera-shutter', at: SHUTTER_MS, anchor: 'start', cap: 200}, // measured silence 42.28-42.48 s
	{n: 'mystery-drone', at: at('something') - 100, anchor: 'start', db: -20},
	// comment bait
	...([['One', 4], ['two', 2], ['three', 2], ['four', 3]] as [string, number][]).map(([w, n]): Cue => ({n: 'bubble-pop', at: at(w, n) + 30, db: -10})),
	// the rainbow after the flood, and around the throne
	{n: 'sparkle-reveal', at: at('rainbow', 1) + 100, db: -14, cap: 1500},
	{n: 'choir-swell', at: at('And', 3) - 50, anchor: 'start', db: -20},
	{n: 'heaven-doors', at: at('heaven') + 300, db: -14},
	{n: 'sparkle-reveal', at: at('rainbow', 2) + 100, db: -14, cap: 1500},
	// part 4 teaser
	{n: 'comet-streak', at: at('Next') - 100, db: -14},
	{n: 'stone-tile-rise', at: at('Sinai?') + 60},
	{n: 'bubble-pop', at: at('Follow') - 90, db: -10},
	{n: 'ui-pop-click', at: at('Follow') + 420, db: -10},
];
export const CLIPS = planMix({cues: CUES, meta: sfxMeta as Record<string, SfxMeta>, cuts: CUTS, drops: DROPS, durationMs: DURATION_MS});
/** Cue sheet for tools/audio_audit.py (written by tools/cuesheet.mjs). */
export const AUDIO_CUES = cueSheet(CLIPS, CUTS, DROPS, DURATION_MS);
const KEYWORDS = new Set('noahs ark landed mountain genesis rest mountains ararat ancient land peak four theories tallest turkey ice 200 judi south oldest tradition babylonian priest tar lucky charms boat-shaped hill air 1959 geologists rock strangest secret photo 1949 buried believe flood rainbow promise heaven throne god sinai follow'.split(' '));

// ---------- local pieces ----------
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

/** Numbered map pin with a leader line. */
const NumPin: React.FC<{cam: GlobeCam; at: LL; n: number; frame: number; start: number; end: number; label?: string; dx?: number; dy?: number; side?: 'left' | 'right'}> = ({cam, at: ll, n, frame, start, end, label, dx = 0, dy = -100, side = 'right'}) => {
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

/** The land of Ararat (Urartu): a dashed gold outline that draws on, with a soft fill. */
const LandOutline: React.FC<{cam: GlobeCam; frame: number; start: number; end: number}> = ({cam, frame, start, end}) => {
	if (frame < start || frame > end) return null;
	const pts = URARTU.map((ll) => globePoint(cam, ll));
	if (pts.some((p) => !p.visible)) return null;
	const d = `M${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}Z`;
	const draw = interpolate(frame, [start, start + 24], [0, 1], {...K, easing: Easing.inOut(Easing.cubic)});
	const o = interpolate(frame, [end - 8, end], [1, 0], K);
	return (
		<svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: o}}>
			<path d={d} fill="rgba(255,210,122,.14)" opacity={draw} />
			<path d={d} fill="none" stroke="#1a1f2b" strokeWidth={9} pathLength={1} strokeDasharray={`${draw} 1`} strokeLinejoin="round" />
			<path d={d} fill="none" stroke={GOLD} strokeWidth={4} pathLength={1} strokeDasharray={`${draw} 1`} strokeLinejoin="round" style={{filter: 'drop-shadow(0 0 8px rgba(255,210,122,.8))'}} />
		</svg>
	);
};

/** A rainbow arc that sweeps on (seven bands). */
const RainbowArc: React.FC<{frame: number; start: number; end: number; cx: number; cy: number; r: number; full?: boolean}> = ({frame, start, end, cx, cy, r, full}) => {
	if (frame < start || frame > end) return null;
	const draw = interpolate(frame, [start, start + 20], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 0.85], K), interpolate(frame, [end - 8, end], [0.85, 0], K));
	const COLORS = ['#ff4d4d', '#ff9f43', '#ffd23f', '#5be37a', '#3fb6ff', '#5b6cff', '#b45bff'];
	return (
		<svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: o, mixBlendMode: 'screen', filter: 'blur(1.5px)'}}>
			{COLORS.map((c, i) => {
				const rr = r - i * 16;
				const d = full ? `M${cx - rr},${cy} a${rr},${rr} 0 1,1 ${rr * 2},0 a${rr},${rr} 0 1,1 ${-rr * 2},0` : `M${cx - rr},${cy} A${rr},${rr} 0 0,1 ${cx + rr},${cy}`;
				return <path key={c} d={d} fill="none" stroke={c} strokeWidth={17} pathLength={1} strokeDasharray={`${draw} 1`} strokeLinecap="round" />;
			})}
		</svg>
	);
};

/** A vintage 1949 photo print: the ice shape in sepia, film grain, a date on the border. */
const OldPhoto: React.FC<{frame: number; start: number; end: number}> = ({frame, start, end}) => {
	if (frame < start || frame > end) return null;
	const s = spring({frame: frame - start, fps: 30, config: {damping: 12, stiffness: 150}});
	const o = Math.min(interpolate(frame, [start, start + 4], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	const develop = interpolate(frame, [start, start + 30], [0.15, 1], K); // the print develops
	return (
		<div style={{position: 'absolute', left: 540, top: 1230, translate: '-50% -100%', rotate: `${-4 + 2 * (1 - s)}deg`, scale: String(0.6 + 0.4 * s), opacity: o}}>
			<div style={{width: 760, padding: '26px 26px 86px', background: '#efe6d2', borderRadius: 6, boxShadow: '0 30px 40px rgba(0,0,0,.6)'}}>
				<div style={{position: 'relative', width: 708, height: 470, overflow: 'hidden', background: '#2a2620'}}>
					<Img src={staticFile('cast/na_ice_anomaly.png')} style={{position: 'absolute', left: -40, top: -30, width: 790, filter: `grayscale(1) sepia(.55) contrast(1.15) brightness(${0.4 + 0.6 * develop})`}} />
					<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,.55))'}} />
					<div style={{position: 'absolute', inset: 0, opacity: 0.18, backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,.4) 0 1px, transparent 1px 3px)', translate: `0 ${(frame % 6) * 2}px`}} />
				</div>
				<div style={{position: 'absolute', left: 40, bottom: 22, fontFamily: serif, fontStyle: 'italic', fontWeight: 700, fontSize: 40, color: '#3a2f22'}}>Mt. Ararat · 17 June 1949</div>
			</div>
		</div>
	);
};

/** A labelled dot at a route end. */
const EndDot: React.FC<{cam: GlobeCam; at: LL; label: string; frame: number; start: number; end: number; below?: boolean}> = ({cam, at: ll, label, frame, start, end, below}) => {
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

const THEORIES: [string, string][] = [
	['na_ararat_peak', 'Mount Ararat'],
	['na_judi_mountain', 'Mount Judi'],
	['na_boat_hill', 'The boat-shaped hill'],
	['na_ice_anomaly', 'The 1949 photo'],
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

const Stamp: React.FC<{text: string; frame: number; start: number; end: number; x: number; y: number; rot?: number; color?: string; size?: number}> = ({text, frame, start, end, x, y, rot = -8, color = '#ff3b30', size = 64}) => {
	if (frame < start || frame > end) return null;
	const s = interpolate(frame, [start, start + 4, start + 7], [2.4, 0.92, 1], K);
	const o = Math.min(interpolate(frame, [start, start + 3], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	return (
		<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', rotate: `${rot}deg`, scale: String(s), opacity: o, padding: '6px 22px', border: `6px solid ${color}`, borderRadius: 10, fontFamily: sans, fontWeight: 900, fontSize: size, letterSpacing: 4, color, background: 'rgba(8,12,22,.55)', whiteSpace: 'nowrap', textShadow: '0 2px 0 rgba(0,0,0,.4)'}}>
			{text}
		</div>
	);
};

export const AraratReel: React.FC<{stems?: Stem}> = ({stems = 'all'}) => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = camAt(ms, START, MOVES);
	const cam: GlobeCam = {...base, lon: base.lon + 0.15 * wobble(frame, 0.02, 3), lat: base.lat + 0.08 * wobble(frame + 400, 0.017, 2)};
	const END = fr(DURATION_MS) + 10;

	const B = {
		gen: F('Genesis', 1, -100),
		not: F('not', 1, -100),
		land: F('Ararat', 2, -100),
		four: F('So', 2, -100),
		t1: F('One', 2, -100),
		t2: F('Two', 1, -100),
		t3: F('Three', 1, -100),
		t4: F('And', 2, -60),
		which: F('Which', 1, -100),
		after: F('But', 1, -60),
		heaven: F('And', 3, -100),
		next: F('Next', 1, -100),
	};
	const grey = interpolate(frame, [B.gen - 4, B.gen + 10], [1, 0.1], K);
	const stage = Math.max(
		interpolate(frame, [B.gen - 6, B.gen + 6], [0.7, 0], K),
		Math.min(interpolate(frame, [B.which - 6, B.which + 6], [0, 0.8], K), interpolate(frame, [B.after - 4, B.after + 6], [0.8, 0], K)),
	);
	const storm = interpolate(frame, [B.gen - 6, B.gen + 6], [1, 0], K);
	const heavenGlow = Math.min(interpolate(frame, [F('heaven', 1, -300), F('heaven', 1, 500)], [0, 1], K), interpolate(frame, [B.next - 6, B.next + 8], [1, 0], K));
	const iceTint = Math.min(interpolate(frame, [B.t1, B.t1 + 10], [0, 1], K), interpolate(frame, [B.t2 - 6, B.t2 + 4], [1, 0], K)) + Math.min(interpolate(frame, [B.t4, B.t4 + 10], [0, 1], K), interpolate(frame, [B.which - 6, B.which + 4], [1, 0], K));
	const shutter = fr(SHUTTER_MS);
	const flash = interpolate(frame, [shutter, shutter + 1, shutter + 7], [0, 0.9, 0], K);
	const mid = (a: LL, b: LL): LL => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

	return (
		<AbsoluteFill style={{background: '#03050b'}}>
			<div style={{position: 'absolute', inset: 0, filter: `grayscale(${grey}) contrast(${1 + grey * 0.15})`}}>
				<GlobeSurface cam={cam} dim={Math.min(0.9, 0.08 + stage * 0.85)} stars />
				<GlobeBorders cam={cam} opacity={0.2 * (1 - stage)} />
			</div>
			<div style={{position: 'absolute', inset: 0, opacity: storm * 0.7, background: 'radial-gradient(ellipse at 50% 30%, rgba(40,60,90,.2), rgba(4,8,18,.85) 70%)'}} />
			<div style={{position: 'absolute', inset: 0, opacity: iceTint * 0.35, background: 'linear-gradient(180deg, rgba(160,210,255,.35), transparent 45%)', mixBlendMode: 'screen'}} />
			<div style={{position: 'absolute', inset: 0, opacity: heavenGlow, background: 'radial-gradient(ellipse at 50% 18%, rgba(255,236,180,.85), rgba(255,210,120,.25) 35%, transparent 65%)'}} />

			{/* HOOK: the Ark on the flood */}
			<Art name="na_ark_flood" width={960} x={540} y={1180} frame={frame} start={0} end={B.gen + 6} />
			<Fade frame={frame} start={F('mountain?', 1, -100)} end={B.gen} style={{left: 540, top: 300, translate: '-50% 0', fontFamily: serif, fontWeight: 900, fontSize: 300, color: GOLD, textShadow: '0 0 60px rgba(255,210,122,.6), 0 10px 0 rgba(0,0,0,.6)'}}>
				?
			</Fade>

			{/* GENESIS 8:4: the Ark came to rest on the mountains of Ararat */}
			<Art name="na_ark_landing" width={860} x={540} y={1200} frame={frame} start={B.gen + 2} end={F('Mountains', 2, -30)} />
			<Fade frame={frame} start={F('came', 1, -100)} end={B.not} style={{left: 70, right: 70, top: 270, textAlign: 'center'}}>
				<div style={{fontFamily: serif, fontWeight: 900, fontSize: 62, lineHeight: 1.1, color: GOLD, textShadow: '0 4px 14px rgba(0,0,0,.95)'}}>“the ark came to rest on the mountains of Ararat”</div>
				<div style={{marginTop: 12}}>
					<KindTag kind="SCRIPTURE" refText="Genesis 8:4" size={22} />
				</div>
			</Fade>
			{/* not one mountain: MOUNTAINS (plural) */}
			<NumberBox text="1 MOUNTAIN?" x={540} y={520} frame={frame} start={B.not} end={F('Mountains', 2, -60)} rot={-3} size={80} />
			{frame >= F('Mountains', 2, -30) && frame < B.land + 4
				? (() => {
						const t0 = F('Mountains', 2, -30);
						const s = interpolate(frame, [t0, t0 + 4, t0 + 8], [2.2, 0.92, 1], K);
						const o = interpolate(frame, [B.land - 4, B.land + 4], [1, 0], K);
						return (
							<div style={{position: 'absolute', left: 0, right: 0, top: 420, textAlign: 'center', opacity: o}}>
								<div style={{fontFamily: sans, fontWeight: 900, fontSize: 120, letterSpacing: 4, color: 'white', scale: String(s), textShadow: '0 8px 0 rgba(0,0,0,.55), 0 0 40px rgba(0,0,0,.6)'}}>
									MOUNTAIN<span style={{color: '#ff3b30'}}>S</span>
								</div>
								<div style={{fontFamily: sans, fontWeight: 900, fontSize: 34, letterSpacing: 6, color: GOLD, textShadow: '0 3px 10px rgba(0,0,0,.9)'}}>PLURAL</div>
							</div>
						);
				  })()
				: null}
			<Art name="na_ararat_peak" width={360} x={300} y={1160} frame={frame} start={F('Mountains', 2, 60)} end={B.land + 4} />
			<Art name="na_judi_mountain" width={340} x={760} y={1150} frame={frame} start={F('Mountains', 2, 160)} end={B.land + 4} />

			{/* A WHOLE ANCIENT LAND: Urartu */}
			<LandOutline cam={cam} frame={frame} start={F('name', 1, -100)} end={B.four + 4} />
			<GroundLabel cam={cam} at={[43.0, 39.3]} text="URARTU" frame={frame} start={F('ancient', 1, 0)} end={B.four} size={66} color={GOLD} />
			<NumberBox text="ARARAT = A LAND" sub="THE ANCIENT KINGDOM OF URARTU" x={540} y={470} frame={frame} start={F('whole', 1, -60)} end={F('and', 1, -60)} rot={-2} size={70} />
			<Art name="na_urartu_fortress" width={540} x={540} y={1250} frame={frame} start={F('ancient', 1, -100)} end={F('and', 1, 200)} />
			<NumberBox text="NO PEAK NAMED" sub="GENESIS 8:4" x={540} y={470} frame={frame} start={F('never', 1, -60)} end={B.four} rot={3} size={76} />

			{/* FOUR THEORIES */}
			<NumPin cam={cam} at={P.ararat} n={1} frame={frame} start={F('There', 1, 0)} end={B.t1} dx={70} dy={-130} label="ARARAT" />
			<NumPin cam={cam} at={P.judi} n={2} frame={frame} start={F('There', 1, 130)} end={B.t1} dx={-60} dy={120} side="left" label="JUDI" />
			<NumPin cam={cam} at={P.boat} n={3} frame={frame} start={F('There', 1, 260)} end={B.t1} dx={90} dy={110} label="THE HILL" />
			<NumPin cam={cam} at={P.anomaly} n={4} frame={frame} start={F('There', 1, 390)} end={B.t1} dx={-90} dy={-120} side="left" label="THE ICE" />

			{/* 1 · Mount Ararat */}
			<ChapterBadge n={1} label="Mount Ararat" frame={frame} start={B.t1} end={B.t2} y={330} />
			<Art name="na_ararat_peak" width={840} x={540} y={1200} frame={frame} start={F('Mount', 1, -100)} end={B.t2 + 4} />
			<Fade frame={frame} start={F('itself,', 1, 0)} end={B.t2} style={{left: 60, top: 440}}>
				<KindTag kind="TRADITION" refText="named the landing site since the Middle Ages" size={22} />
			</Fade>
			<NumberBox text="5,137 M" sub="TURKEY'S HIGHEST PEAK" x={540} y={600} frame={frame} start={F('tallest', 1, -60)} end={F('Explorers', 1, -60)} rot={-3} size={80} />
			<CountUp to={200} suffix=" YEARS" sub="OF SEARCHING THE ICE" frame={frame} start={F('searched', 1, 0)} dur={22} end={B.t2} x={540} y={600} />

			{/* 2 · Mount Judi, the oldest tradition */}
			<ChapterBadge n={2} label="Mount Judi" frame={frame} start={B.t2} end={B.t3} y={330} />
			<Art name="na_judi_mountain" width={340} x={760} y={1150} frame={frame} start={F('Mountains', 2, 160)} end={B.land + 4} />

			{/* A WHOLE ANCIENT LAND: Urartu */}
			<LandOutline cam={cam} frame={frame} start={F('name', 1, -100)} end={B.four + 4} />
			<GroundLabel cam={cam} at={[43.0, 39.3]} text="URARTU" frame={frame} start={F('ancient', 1, 0)} end={B.four} size={66} color={GOLD} />
			<NumberBox text="ARARAT = A LAND" sub="THE ANCIENT KINGDOM OF URARTU" x={540} y={470} frame={frame} start={F('whole', 1, -60)} end={F('and', 1, -60)} rot={-2} size={70} />
			<Art name="na_urartu_fortress" width={540} x={540} y={1250} frame={frame} start={F('ancient', 1, -100)} end={F('and', 1, 200)} />
			<NumberBox text="NO PEAK NAMED" sub="GENESIS 8:4" x={540} y={470} frame={frame} start={F('never', 1, -60)} end={B.four} rot={3} size={76} />

			{/* FOUR THEORIES */}
			<NumPin cam={cam} at={P.ararat} n={1} frame={frame} start={F('There', 1, 0)} end={B.t1} dx={70} dy={-130} label="ARARAT" />
			<NumPin cam={cam} at={P.judi} n={2} frame={frame} start={F('There', 1, 130)} end={B.t1} dx={-60} dy={120} side="left" label="JUDI" />
			<NumPin cam={cam} at={P.boat} n={3} frame={frame} start={F('There', 1, 260)} end={B.t1} dx={90} dy={110} label="THE HILL" />
			<NumPin cam={cam} at={P.anomaly} n={4} frame={frame} start={F('There', 1, 390)} end={B.t1} dx={-90} dy={-120} side="left" label="THE ICE" />

			{/* 1 · Mount Ararat */}
			<ChapterBadge n={1} label="Mount Ararat" frame={frame} start={B.t1} end={B.t2} y={330} />
			<Art name="na_ararat_peak" width={840} x={540} y={1200} frame={frame} start={F('Mount', 1, -100)} end={B.t2 + 4} />
			<Fade frame={frame} start={F('itself,', 1, 0)} end={B.t2} style={{left: 60, top: 440}}>
				<KindTag kind="TRADITION" refText="named the landing site since the Middle Ages" size={22} />
			</Fade>
			<NumberBox text="5,137 M" sub="TURKEY'S HIGHEST PEAK" x={540} y={600} frame={frame} start={F('tallest', 1, -60)} end={F('Explorers', 1, -60)} rot={-3} size={80} />
			<CountUp to={200} suffix=" YEARS" sub="OF SEARCHING THE ICE" frame={frame} start={F('searched', 1, 0)} dur={22} end={B.t2} x={540} y={600} />

			{/* 2 · Mount Judi, the oldest tradition */}
			<ChapterBadge n={2} label="Mount Judi" frame={frame} start={B.t2} end={B.t3} y={330} />
			<GlobeRoute cam={cam} from={P.ararat} to={P.judi} frame={frame} start={F('about', 1, -100)} dur={22} end={F('oldest', 1, -100)} color={GOLD} width={8} />
			<GroundLabel cam={cam} at={[mid(P.ararat, P.judi)[0] + 0.75, mid(P.ararat, P.judi)[1]]} text="≈ 200 MILES" frame={frame} start={F('miles', 1, 0)} end={F('oldest', 1, -100)} size={50} color="white" dy={0} />
			<EndDot cam={cam} at={P.ararat} label="ARARAT" frame={frame} start={F('about', 1, -100)} end={F('oldest', 1, -100)} />
			<EndDot cam={cam} at={P.judi} label="JUDI" frame={frame} start={F('about', 1, 500)} end={F('oldest', 1, -100)} below />
			<Art name="na_judi_mountain" width={580} x={540} y={1250} frame={frame} start={F('oldest', 1, -150)} end={F('Babylonian', 1, -200)} />
			<Fade frame={frame} start={F('oldest', 1, 0)} end={B.t3} style={{left: 60, top: 440}}>
				<KindTag kind="TRADITION" refText="Berossus, quoted by Josephus · Antiquities 1.93" size={21} />
			</Fade>
			<NumberBox text="THE OLDEST" sub="TRADITION" x={540} y={620} frame={frame} start={F('oldest', 1, -60)} end={F('Babylonian', 1, -200)} rot={2} size={80} />
			<Art name="na_berossus" width={360} x={290} y={1230} frame={frame} start={F('Babylonian', 1, -100)} end={B.t3 + 4} slideFrom={-300} />
			<Art name="na_tar_charm" width={440} x={770} y={1180} frame={frame} start={F('tar', 1, -100)} end={B.t3 + 4} />
			<NumberBox text="LUCKY CHARMS" sub="TAR FROM THE ARK" x={700} y={640} frame={frame} start={F('lucky', 1, -60)} end={B.t3} rot={4} size={64} />

			{/* 3 · the boat-shaped hill */}
			<ChapterBadge n={3} label="The boat-shaped hill" frame={frame} start={B.t3} end={B.t4} y={330} />
			<Art name="na_boat_hill" width={860} x={540} y={1200} frame={frame} start={F('boat-shaped', 1, -100)} end={B.t4 + 4} />
			<YearBadge steps={[[F('1959.', 1, -60), '1959']]} frame={frame} end={F('Most', 1, -60)} y={620} />
			<Fade frame={frame} start={F('spotted', 1, 0)} end={B.t4} style={{left: 60, top: 440}}>
				<TheoryTag text="the Durupınar site" />
			</Fade>
			<Stamp text="NATURAL ROCK?" frame={frame} start={F('rock.', 1, -60)} end={B.t4} x={540} y={640} rot={-6} />

			{/* 4 · the 1949 photo */}
			<ChapterBadge n={4} label="The 1949 photo" frame={frame} start={B.t4} end={B.which} y={330} />
			{frame >= F('secret', 1, -100) && frame < shutter + 6
				? (() => {
						const t0 = F('secret', 1, -100);
						const x = interpolate(frame, [t0, shutter + 6], [1500, -500], K);
						return (
							<div style={{position: 'absolute', left: x, top: 640 + 30 * Math.sin((frame - t0) / 9), translate: '-50% -50%', rotate: '-6deg'}}>
								<Img src={staticFile('cast/na_recon_plane.png')} style={{width: 720, filter: 'drop-shadow(0 20px 18px rgba(0,0,0,.5))'}} />
							</div>
						);
				  })()
				: null}
			<Stamp text="CLASSIFIED" frame={frame} start={F('secret', 1, -60)} end={F('1949', 1, -60)} x={540} y={470} rot={-8} size={70} />
			<OldPhoto frame={frame} start={shutter} end={B.which + 4} />
			<YearBadge steps={[[F('1949', 1, -60), '1949']]} frame={frame} end={B.which} y={470} />
			<Fade frame={frame} start={F('something', 1, -100)} end={B.which} style={{left: 60, top: 600}}>
				<TheoryTag text="the “Ararat anomaly” · released 1995" />
			</Fade>
			<div style={{position: 'absolute', inset: 0, background: 'white', opacity: flash, pointerEvents: 'none'}} />

			{/* WHICH ONE DO YOU BELIEVE? */}
			<TheoryBoard frame={frame} start={B.which} end={B.after + 4} lit={[F('One', 4), F('two', 2), F('three', 2), F('four', 3)]} />
			<Fade frame={frame} start={F('believe?', 1, 0)} end={B.after} style={{left: 540, top: 1040, translate: '-50% 0', padding: '12px 30px', borderRadius: 999, background: '#e8242f', fontFamily: sans, fontWeight: 900, fontSize: 40, color: 'white', whiteSpace: 'nowrap', boxShadow: '0 10px 0 rgba(0,0,0,.35)'}}>
				COMMENT YOUR NUMBER 👇
			</Fade>

			{/* AFTER THE FLOOD: the rainbow */}
			<NumberBox text="THE STORY ENDS…" sub="SOMEWHERE ELSE" x={540} y={520} frame={frame} start={B.after + 2} end={F('After', 1, -60)} rot={-2} size={70} />
			<RainbowArc frame={frame} start={F('rainbow', 1, -150)} end={B.heaven + 4} cx={540} cy={1050} r={470} />
			<Art name="na_rainbow_altar" width={900} x={540} y={1220} frame={frame} start={F('After', 1, -100)} end={B.heaven + 4} />
			<Fade frame={frame} start={F('rainbow', 1, 0)} end={B.heaven} style={{left: 80, right: 80, top: 270, textAlign: 'center'}}>
				<div style={{fontFamily: serif, fontWeight: 900, fontSize: 60, lineHeight: 1.12, color: '#fff3cf', textShadow: '0 4px 14px rgba(0,0,0,.95)'}}>“I have set my bow in the cloud… the sign of the covenant”</div>
				<div style={{marginTop: 12}}>
					<KindTag kind="SCRIPTURE" refText="Genesis 9:13" size={22} />
				</div>
			</Fade>

			{/* THE BIBLE'S LAST BOOK: a rainbow around the throne */}
			<NumberBox text="REVELATION 4" sub="THE BIBLE'S LAST BOOK" x={540} y={520} frame={frame} start={F('last', 1, -80)} end={F('rainbow', 2, -100)} />
			<RainbowArc frame={frame} start={F('rainbow', 2, -100)} end={B.next + 4} cx={540} cy={860} r={330} full />
			<Art name="na_throne_rainbow" width={560} x={540} y={1240} frame={frame} start={F('rainbow', 2, -150)} end={B.next + 4} />
			<Fade frame={frame} start={F('circling', 1, -100)} end={B.next} style={{left: 90, right: 90, top: 250, textAlign: 'center'}}>
				<div style={{fontFamily: serif, fontWeight: 900, fontSize: 58, lineHeight: 1.12, color: '#fff3cf', textShadow: '0 0 24px rgba(255,220,150,.6), 0 4px 14px rgba(0,0,0,.9)'}}>“around the throne was a rainbow”</div>
				<div style={{marginTop: 14}}>
					<KindTag kind="SCRIPTURE" refText="Revelation 4:3" size={24} />
				</div>
			</Fade>

			{/* PART 4 TEASER: Mount Sinai */}
			<Art name="na_sinai_teaser" width={720} x={540} y={1190} frame={frame} start={F('real', 1, -100)} end={END} />
			<Fade frame={frame} start={F('Sinai?', 1, 0)} end={END} style={{left: 0, right: 0, top: 405, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 84, letterSpacing: 4, color: GOLD, textShadow: '0 6px 0 rgba(0,0,0,.55), 0 0 30px rgba(0,0,0,.6)'}}>
				SINAI?
			</Fade>
			<Fade frame={frame} start={B.next} end={END} style={{left: 540, top: 330, translate: '-50% 0', padding: '10px 30px', borderRadius: 14, border: `4px solid ${GOLD}`, background: 'rgba(8,12,22,.85)', fontFamily: sans, fontWeight: 900, fontSize: 44, letterSpacing: 3, color: GOLD, whiteSpace: 'nowrap'}}>
				NEXT · PART 4
			</Fade>
			{frame >= F('Follow', 1, -100)
				? (() => {
						const f0 = F('Follow', 1, -100);
						const s = 0.6 + 0.4 * spring({frame: frame - f0, fps: 30, config: {damping: 10, stiffness: 180}});
						const tap = frame >= F('Follow', 1, 400);
						return (
							<div style={{position: 'absolute', left: 540, top: 610, translate: '-50% -50%', scale: String(s), opacity: interpolate(frame - f0, [0, 4], [0, 1], K)}}>
								<div style={{padding: '18px 54px', borderRadius: 999, background: tap ? '#2b2f3a' : '#e8242f', border: '4px solid white', fontFamily: sans, fontWeight: 900, fontSize: 56, color: 'white', boxShadow: '0 12px 0 rgba(0,0,0,.35)', whiteSpace: 'nowrap'}}>{tap ? '✓ FOLLOWING' : '+ FOLLOW'}</div>
								<div style={{position: 'absolute', right: -40, bottom: -70, fontSize: 90, translate: `0 ${tap ? 0 : interpolate(frame - f0, [0, 12], [60, 0], K)}px`}}>👆</div>
							</div>
						);
				  })()
				: null}

			<Vignette />
			<TiltShift frame={frame} start={B.next + 6} strength={8} />
			<Fade frame={frame} start={B.gen} end={B.next} style={{left: 50, top: 200, padding: '6px 16px', borderRadius: 8, background: 'rgba(8,12,22,.75)', border: '2px solid rgba(255,210,122,.6)', fontFamily: sans, fontWeight: 900, fontSize: 24, letterSpacing: 3, color: GOLD, whiteSpace: 'nowrap'}}>
				LOST IN THE BIBLE · 3
			</Fade>
			<OneWord words={words.filter((w) => w.s < HOOK_END).map((w) => [fr(w.s), w.w.replace(/[?,.]/g, '').toUpperCase()] as [number, string])} frame={frame} end={fr(HOOK_END) + 2} y={1330} hot={["noah's", 'ark', 'nobody', 'mountain']} />
			<KeyCaptions chunks={captions} frame={frame} keywords={KEYWORDS} />
			<Watermark placement="safe" />

			{/* AUDIO */}
			<MixAudio clips={CLIPS} stem={stems} voice="ararat/vo.wav" music="music/ararat-bed.wav" />
		</AbsoluteFill>
	);
};
