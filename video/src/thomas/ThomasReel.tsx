import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {geoInterpolate} from 'd3-geo';
import {aim, GlobeBorders, GlobeCam, GlobeCountry3D, GlobeMove, GlobeRing, GlobeRoute, GlobeSurface, globeAt, globePoint} from '../components/Globe';
import {KeyCaptions, RedSlam, TitleBuild, YearCard} from '../components/Explainer';
import {Watermark} from '../components/Text';
import {pop, win, wobble} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {serif} from '../lib/fonts';
import manifest from '../cast-manifest.json';
import wordsJson from './words.json';
import peaks from '../../public/sfx/elevenlabs/norm/peaks.json';
import {bw, GeoCallout, GOLD, LightPillar, LineLabel, PopBuilding, Tag, Triptych, Vignette, WindStreaks} from './fx';

// "The apostle buried in India": only three churches stand over an apostle's tomb (Peter in Rome, James in Spain,
// Thomas in Chennai). Told on the 3D globe with a cinematic camera: oblique horizon shots, gold tomb rings lying flat
// on the Earth, pillars of light and the basilicas springing out of the ground as each place is named.
// Script and sources: ./script.json. Every graphic is keyed to a spoken word (ElevenLabs narration, words.json).
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
const captions = buildCaptions(words);
export const DURATION_MS = words[words.length - 1].e + 900;

type LL = [number, number];
const CYAN = '#7fdcff';
// raised 3D country tiles, each its own dark colour
const C3 = {spain: '#7a1426', italy: '#1d6a3c', india: '#9a4708', holy: '#4a2a78', egypt: '#0e5c5c'};
const P = {
	rome: [12.45, 41.9] as LL, // St Peter's, Vatican
	santiago: [-8.54, 42.88] as LL, // St James, Santiago de Compostela
	chennai: [80.27, 13.03] as LL, // San Thome, Mylapore
	jerusalem: [35.2, 31.78] as LL,
	berenike: [35.47, 23.91] as LL, // Roman Red Sea port
	muziris: [76.21, 10.18] as LL, // Kodungallur coast, Kerala
};

// ---------- camera: a shot list keyed to the narration (aim = oblique horizon shot on a point) ----------
const START = aim([-42, 26], 900, 14, 900);
const WIDE = aim([36, 30], 600, 8, 860);
const MOVES: GlobeMove[] = [
	{t0: 0, t1: 2700, ...WIDE}, // hook: the Earth swings round from the Atlantic; three beams of light fire up
	{t0: 2700, t1: at("Peter's") - 600, ...aim([37, 30], 640, 9, 860)}, // slow push while "two in Europe, one in India"
	{t0: at("Peter's") - 550, t1: at("Peter's") + 450, ...aim(P.rome, 1650, 36, 1060)}, // dive to Rome, horizon shot
	{t0: at("James's") - 450, t1: at("James's") + 450, ...aim(P.santiago, 1650, 36, 1060)}, // pan west to Santiago
	{t0: at('third') - 200, t1: at('belongs') + 250, ...aim([42, 30], 950, 16, 900)}, // pull out for the long flight
	{t0: at('belongs') + 250, t1: at('Chennai.') + 200, ...aim(P.chennai, 1600, 36, 1060)}, // ...and down onto Chennai
	{t0: at('Yes,') - 250, t1: at('Yes,') + 900, ...aim(P.jerusalem, 2000, 28, 1000)}, // Jerusalem, the doubter
	{t0: at('Yes,') + 900, t1: at('travelling.'), ...aim([35.6, 31.5], 2250, 32, 1020)}, // slow push
	{t0: at('East,') - 400, t1: at('East,') + 1300, ...aim([58, 22], 1050, 20, 960)}, // rise and turn east
	{t0: at('Roman') - 450, t1: at('Roman') + 800, ...aim([52, 18], 1050, 20, 980)}, // the monsoon route
	{t0: at('papyrus') - 300, t1: at('papyrus') + 900, ...aim([73, 13], 1500, 14, 900)}, // the papyrus over the Arabian Sea
	{t0: at('Tradition', 2) - 300, t1: at('Tradition', 2) + 900, ...aim(P.muziris, 1800, 34, 1060)}, // Muziris, horizon
	{t0: at('Churches', 2) - 300, t1: at('Churches', 2) + 900, ...aim([76.2, 10.1], 2150, 10, 940)}, // the Kerala coast
	{t0: at('Then') - 200, t1: at('Then') + 1500, ...aim([79.2, 12.2], 1500, 26, 1000)}, // across to Chennai
	{t0: at('Over', 2) - 400, t1: at('Over', 2) + 1000, ...aim(P.chennai, 1800, 42, 1100)}, // HERO: San Thome
	{t0: at('Over', 2) + 1000, t1: at('Bengal.'), ...aim([80.6, 13.03], 1900, 43, 1100)}, // slow push
	{t0: at('Rome', 2) - 400, t1: at('Rome', 2) + 500, ...aim([38, 28], 560, 6, 640)}, // the three together
	{t0: at('doubter') - 100, t1: at('farthest,') + 200, ...aim([52, 26], 820, 20, 930)}, // Jerusalem → India
	{t0: at('his') - 500, t1: DURATION_MS, ...aim(P.chennai, 1600, 40, 1080)}, // final push: his tomb is still there
];

// ---------- sound ----------
// The owner's ElevenLabs set (public/sfx/elevenlabs/norm, peak normalised; loudest moment in peaks.json) and a few
// earshot ticks. [name, ms the sound should PEAK at, volume]. riseAt() lines a rising sound's START up with a visual.
const PEAK_MS: Record<string, number> = {};
const EL = (n: string): string => `elevenlabs/norm/${n}`;
Object.entries(peaks as Record<string, {peak_ms: number}>).forEach(([n, v]) => (PEAK_MS[EL(n)] = v.peak_ms));
const el = (n: string, ms: number, vol: number): [string, number, number] => [EL(n), ms, vol];
const riseAt = (n: string, startMs: number, vol: number): [string, number, number] => [EL(n), startMs + (PEAK_MS[EL(n)] ?? 0), vol];
const SFX: [string, number, number][] = [
	// hook: the Earth swings round, three beams of light fire up, the slam
	el('swoosh-flyby', 700, 0.3),
	riseAt('light-pillar-rise', at('three'), 0.17),
	riseAt('light-pillar-rise', at('churches') + 100, 0.15),
	riseAt('light-pillar-rise', at('earth') + 0, 0.18),
	el('impact-sub-boom', at('tomb', 1) + 20, 0.55),
	el('ring-pulse', at('Europe,') + 80, 0.35),
	el('ring-pulse', at('India.', 1) + 80, 0.35),
	// the three basilicas spring up as each is named
	el('swoosh-flyby', at("Peter's") - 150, 0.4),
	riseAt('basilica-rise', at("Peter's") + 150, 0.5),
	el('swoosh-flyby', at("James's") - 100, 0.3),
	riseAt('basilica-rise', at("James's") + 100, 0.45),
	el('swoosh-flyby', at('belongs') + 150, 0.45),
	riseAt('basilica-rise', at('Thomas', 1) + 150, 0.5),
	el('sparkle-reveal', at('Chennai.', 1) + 40, 0.3),
	// Jerusalem, the doubter
	el('swoosh-flyby', at('Yes,') + 250, 0.4),
	['tick', at('nail') + 60, 0.35],
	el('paper-page-turn', at('week') + 220, 0.45),
	// east, 5,000 km; the monsoon route
	el('swoosh-flyby', at('East,') + 250, 0.45),
	['tick', at('5000') + 60, 0.4],
	el('reverse-suck-drop', at('Impossible?') - 40, 0.4),
	el('ship-bed', at('Roman') - 200, 0.5),
	el('storm-wind-sea-loop', at('monsoon') + 600, 0.12),
	// the papyrus and its cargo
	el('paper-page-turn', at('papyrus') + 200, 0.5),
	['pop', at('pepper,') + 60, 0.4],
	['pop', at('ivory,') + 60, 0.4],
	['pop', at('cloth,') + 60, 0.4],
	el('ring-pulse', at('Muziris.') + 60, 0.25),
	// AD 52, the coast lights up
	el('swoosh-flyby', at('Tradition', 2) + 200, 0.35),
	el('impact-sub-boom', at('year', 1) + 60, 0.4),
	el('church-bell', at('Churches', 2) + 60, 0.28),
	// AD 72, Mylapore, the basilica over the grave
	el('impact-sub-boom', at('year', 2) + 60, 0.35),
	['tick', at('Mylapore.') + 60, 0.35],
	el('swoosh-flyby', at('Over', 2) + 100, 0.4),
	riseAt('light-pillar-rise', at('stands') - 150, 0.5),
	riseAt('basilica-rise', at('stands'), 0.6),
	el('church-bell', at('Basilica,') + 200, 0.45),
	// the three together, the doubter
	el('swoosh-flyby', at('Rome', 2) - 100, 0.4),
	el('choir-end', at('Rome', 2) + 30, 0.26),
	riseAt('basilica-rise', at('Rome', 2), 0.3),
	riseAt('basilica-rise', at('Spain', 2), 0.3),
	el('ring-pulse', at('India', 3) + 60, 0.4),
	el('impact-sub-boom', at('farthest,') + 20, 0.5),
	el('swoosh-flyby', at('his') - 50, 0.35),
	el('church-bell', at('there.', 2) - 80, 0.38),
];
const MUSIC_VOL = 0.11; // "Ancient Map and Sea Storm II" bed, under the narration (VO_VOL 0.85)
const VO_VOL = 0.85;

const KEYWORDS = new Set(
	"three churches tomb apostle europe india peter's rome james's spain thomas chennai believe east 5000 kilometers monsoon papyrus vienna pepper ivory muziris 52 72 mylapore basilica bengal doubter farthest".split(' '),
);

const DIMS = manifest as Record<string, number[]>;
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/**
 * One of the owner's NEW PNGs (public/cast/th_<name>.png, prompts in CAST_PROMPTS_THOMAS.md) sized by width, standing
 * on (x, y) = its bottom centre, scale-pop in. Draws nothing until that file has been added (and is in cast-manifest.json).
 */
const Cast: React.FC<{name: string; width: number; x: number; y: number; frame: number; start: number; end: number; flip?: boolean; bob?: number; rot?: number}> = ({name, width, x, y, frame, start, end, flip, bob = 0, rot = 0}) => {
	if (frame < start || frame > end || !DIMS[name]) return null;
	const d = DIMS[name];
	return (
		<div style={{position: 'absolute', left: x, top: y + Math.sin(frame / 10) * bob, translate: '-50% -100%', rotate: `${rot}deg`, scale: String(pop(frame, start, 8)), opacity: win(frame, start, end, 5), transformOrigin: '50% 100%'}}>
			<Img src={staticFile(`cast/${name}.png`)} style={{display: 'block', width, height: (width * d[1]) / d[0], transform: flip ? 'scaleX(-1)' : undefined, filter: 'drop-shadow(0 12px 16px rgba(0,0,0,.55))'}} />
		</div>
	);
};

/** A Roman ship sailing along the same eased great-circle path as <GlobeRoute> (ship image shown while on the visible side). */
const RouteShip: React.FC<{cam: GlobeCam; from: LL; to: LL; frame: number; start: number; dur: number; end: number; width?: number}> = ({cam, from, to, frame, start, dur, end, width = 210}) => {
	if (frame < start || frame > end) return null;
	const t = interpolate(frame, [start, start + dur], [0, 1], {...K, easing: Easing.inOut(Easing.cubic)});
	const lon = from[0] + (to[0] - from[0]) * t; // short legs: a straight lon/lat blend sits on the great circle to within a pixel or two
	const lat = from[1] + (to[1] - from[1]) * t;
	const p = globePoint(cam, [lon, lat]);
	if (!p.visible) return null;
	const d = DIMS.th_roman_ship;
	return (
		<div style={{position: 'absolute', left: p.x, top: p.y + 14 + Math.sin(frame / 7) * 4, translate: '-50% -88%', rotate: `${Math.sin(frame / 9) * 2.5}deg`, opacity: win(frame, start, end, 6)}}>
			{d ? (
				<Img src={staticFile('cast/th_roman_ship.png')} style={{display: 'block', width, height: (width * d[1]) / d[0], filter: 'drop-shadow(0 10px 12px rgba(0,0,0,.6))'}} />
			) : (
				<svg width={width * 0.7} height={width * 0.6} viewBox="0 0 140 120" style={{display: 'block', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.6))'}}>
					<path d="M8 84 Q70 112 132 84 L120 100 Q70 118 20 100 Z" fill="#6b4423" stroke="#2c1b0c" strokeWidth={3} />
					<path d="M70 14 V84" stroke="#2c1b0c" strokeWidth={4} />
					<path d="M70 18 Q116 40 108 80 L70 80 Z" fill="#f2e6c9" stroke="#8a6a2c" strokeWidth={3} />
					<path d="M70 18 Q30 40 38 80 L70 80 Z" fill="#e9d6aa" stroke="#8a6a2c" strokeWidth={3} />
				</svg>
			)}
		</div>
	);
};

/** A papyrus sheet (drawn in CSS: the owner's parchment art is a calendar grid) with a short caption. */
const Papyrus: React.FC<{frame: number; start: number; end: number; x: number; y: number; width?: number}> = ({frame, start, end, x, y, width = 640}) => {
	if (frame < start || frame > end) return null;
	const art = DIMS.th_papyrus;
	const unroll = interpolate(frame, [start, start + 12], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	const h = width * 0.5;
	return (
		<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', rotate: '-3deg', opacity: win(frame, start, end, 5), filter: 'drop-shadow(0 18px 24px rgba(0,0,0,.65))'}}>
			<div
				style={{
					width: width * unroll,
					height: art ? (width * art[1]) / art[0] : h,
					margin: '0 auto',
					overflow: 'hidden',
					borderRadius: art ? 0 : 14,
					position: 'relative',
					background: art ? 'none' : 'linear-gradient(135deg, #e9d29a 0%, #d8bb78 45%, #c9a45e 100%)',
					border: art ? 'none' : '3px solid #8a6a2c',
					boxShadow: art ? 'none' : 'inset 0 0 40px rgba(110,70,20,.45)',
				}}
			>
				{art ? <Img src={staticFile('cast/th_papyrus.png')} style={{position: 'absolute', inset: 0, width, height: (width * art[1]) / art[0]}} /> : null}
				<div style={{position: 'relative', width, height: art ? (width * art[1]) / art[0] : h, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, fontFamily: serif, color: '#4a2f0e'}}>
					<div style={{fontWeight: 900, fontSize: 40, letterSpacing: 4}}>PAPYRUS · VIENNA</div>
					<div style={{height: 3, width: width * 0.7, background: 'rgba(74,47,14,.55)'}} />
					<div style={{fontWeight: 700, fontSize: 34}}>Cargo of one ship</div>
					<div style={{fontWeight: 700, fontSize: 34}}>from Muziris, India</div>
				</div>
			</div>
		</div>
	);
};

/** Ring + pillar + springing basilica at one of the three tombs, each with its own visibility windows (frames). */
type Win = [number, number];
const inWin = (f: number, ws: Win[]) => ws.find(([a, b]) => f >= a && f <= b);

export const ThomasReel: React.FC = () => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = globeAt(ms, START, MOVES);
	// a punch-in on "Impossible?" and a gentle handheld drift
	const punch = interpolate(frame, [F('Impossible?', 1, -60), F('Impossible?', 1, 120), F('Impossible?', 1, 600)], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
	const cam: GlobeCam = {...base, r: base.r * (1 + 0.07 * punch), lon: base.lon + 0.35 * wobble(frame, 0.02, 3), lat: base.lat + 0.2 * wobble(frame + 400, 0.017, 2)};
	const END = fr(DURATION_MS) + 10;
	const ringPx = Math.max(38, Math.min(105, cam.r * 0.058));
	const W1end = F('Roman');
	const H3 = Math.max(8, Math.min(18, cam.r * 0.008));
	const RAISE: Record<'spain' | 'italy' | 'india', Win[]> = {
		spain: [[F('Europe,'), F('Yes,', 1, -150)], [F('Spain', 2), END]],
		italy: [[F('Europe,', 1, 150), F('Yes,', 1, -150)], [F('Rome', 2), END]],
		india: [[F('India.', 1), F('Yes,', 1, -150)], [F('East,'), END]],
	};
	/** how far a point on a raised country sits above the ground right now (things standing on it move up with it) */
	const lift = (c: keyof typeof RAISE) => {
		const w = inWin(frame, RAISE[c]);
		if (!w) return 0;
		const k = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
		return H3 * interpolate(frame, [w[0], w[0] + 16], [0, 1], {...k, easing: Easing.out(Easing.back(1.6))}) * interpolate(frame, [w[1] - 8, w[1]], [1, 0], k);
	};

	const SITES: {at: LL; name: string; c: keyof typeof RAISE; ring: Win[]; pillar: Win[]; build: Win[]; k: number}[] = [
		{at: P.santiago, name: 'th_santiago', c: 'spain', ring: [[F('three'), F('Yes,', 1, -150)]], pillar: [[F('three'), W1end], [F('Rome', 2, -400), END]], build: [[F("James's", 1, 100), F('Yes,', 1, 200)]], k: 0.95},
		{at: P.rome, name: 'th_st_peters', c: 'italy', ring: [[F('churches', 1, 100), F('Yes,', 1, -150)]], pillar: [[F('churches', 1, 100), W1end], [F('Rome', 2, -400), END]], build: [[F("Peter's", 1, 150), F('Yes,', 1, 200)]], k: 1.15},
		{at: P.chennai, name: 'th_san_thome', c: 'india', ring: [[F('earth'), F('Yes,', 1, -150)]], pillar: [[F('earth'), W1end], [F('stands', 1, -150), END]], build: [[F('Thomas', 1, 150), W1end], [F('stands'), F('Rome', 2, 150)], [F('doubter', 1, 0), END]], k: 1.05},
	];
	const sitesByDepth = [...SITES].sort((a, b) => globePoint(cam, a.at).y - globePoint(cam, b.at).y);

	const routeMid = geoInterpolate(P.jerusalem, P.chennai)(0.5) as LL;

	return (
		<AbsoluteFill style={{background: '#02040a', overflow: 'hidden'}}>
			<GlobeSurface cam={cam} stars />
			<GlobeBorders cam={cam} opacity={0.16} />

			{/* countries raised as 3D tiles, each in its own dark colour */}
			{(Object.keys(RAISE) as (keyof typeof RAISE)[]).map((c) =>
				RAISE[c].map(([a, b], i) => <GlobeCountry3D key={`${c}${i}`} cam={cam} names={[c === 'spain' ? 'Spain' : c === 'italy' ? 'Italy' : 'India']} color={C3[c]} frame={frame} start={a} end={b} height={H3} />),
			)}
			<GlobeCountry3D cam={cam} names={['Israel', 'Palestine']} color={C3.holy} frame={frame} start={F('Yes,', 1, 200)} end={F('East,', 1, -100)} height={H3} />
			<GlobeCountry3D cam={cam} names={['Egypt']} color={C3.egypt} frame={frame} start={F('Roman', 1, 150)} end={F('papyrus', 1, -100)} height={H3} />

			{/* routes */}
			<GlobeRoute cam={cam} from={P.jerusalem} to={P.chennai} frame={frame} start={F('East,')} dur={F('India.', 2) - F('East,')} end={F('Roman', 1, -200)} color={GOLD} width={7} />
			<GlobeRoute cam={cam} from={P.berenike} to={P.muziris} frame={frame} start={F('Roman')} dur={F('winds.') - F('Roman') + 20} end={F('papyrus', 1, -100)} color={CYAN} width={7} />
			<WindStreaks cam={cam} frame={frame} start={F('monsoon', 1, -250)} end={F('papyrus', 1, -50)} />
			<GlobeRoute cam={cam} from={P.jerusalem} to={P.muziris} frame={frame} start={F('landed', 1, -150)} dur={45} end={F('Churches', 2, -100)} color={GOLD} width={7} />
			<GlobeRoute cam={cam} from={P.muziris} to={P.chennai} frame={frame} start={F('near')} dur={F('Chennai', 2) - F('near') + 10} end={F('Over', 2, 300)} color={GOLD} width={7} />
			<GlobeRoute cam={cam} from={P.jerusalem} to={P.chennai} frame={frame} start={F('doubter')} dur={40} end={F('his', 1, -200)} color={GOLD} width={7} />

			{/* rings flat on the ground: the three tombs, Jerusalem, the Red Sea port, Muziris, the Kerala coast */}
			{SITES.map((s) => {
				const w = inWin(frame, s.ring);
				return w ? (
					<div key={s.name} style={{position: 'absolute', inset: 0, translate: `0 ${-lift(s.c)}px`}}>
						<GlobeRing cam={cam} at={s.at} frame={frame} start={w[0]} end={w[1]} px={ringPx} />
					</div>
				) : null;
			})}
			{/* pillars of light, then the basilicas springing up out of the rings (back to front) */}
			{sitesByDepth.map((s) => {
				const w = inWin(frame, s.pillar);
				return w ? (
					<div key={s.name} style={{position: 'absolute', inset: 0, translate: `0 ${-lift(s.c)}px`}}>
						<LightPillar cam={cam} at={s.at} frame={frame} start={w[0]} end={w[1]} width={bw(cam, 0.42)} strength={frame < F('Yes,') ? 1 : 0.85} />
					</div>
				) : null;
			})}
			<div style={{position: 'absolute', inset: 0, translate: `0 ${-lift('india')}px`}}>
				<PopBuilding cam={cam} at={P.chennai} name="th_tomb" frame={frame} start={F('buried', 1, -100)} end={F('stands', 1, -100)} width={bw(cam, 0.95)} />
			</div>
			{sitesByDepth.map((s) => {
				const w = inWin(frame, s.build);
				return w ? (
					<div key={s.name} style={{position: 'absolute', inset: 0, translate: `0 ${-lift(s.c)}px`}}>
						<PopBuilding cam={cam} at={s.at} name={s.name} frame={frame} start={w[0]} end={w[1]} width={bw(cam, s.k)} />
					</div>
				) : null;
			})}
			<RouteShip cam={cam} from={P.berenike} to={P.muziris} frame={frame} start={F('Roman')} dur={F('winds.') - F('Roman') + 20} end={F('papyrus', 1, -100)} />

			{/* HOOK 0–3.6 s */}
			<TitleBuild
				words={[
					{w: 'Only', at: F('Only')},
					{w: '3', at: F('three'), hi: true},
					{w: 'churches', at: F('churches')},
				]}
				frame={frame}
				end={F('Two', 1, -100)}
				y={200}
			/>
			<RedSlam text="Over an apostle's tomb" frame={frame} start={F('tomb', 1)} end={F('Two', 1, -100)} y={305} size={96} />
			<GeoCallout cam={cam} at={[-4, 40.3]} title="Spain" frame={frame} start={F('Europe,', 1, 120)} end={F("Peter's", 1, -300)} dx={-30} dy={-170} run={10} size={36} />
			<GeoCallout cam={cam} at={[13.5, 42.6]} title="Italy" frame={frame} start={F('Europe,', 1, 220)} end={F("Peter's", 1, -300)} dx={30} dy={-210} run={30} size={36} />
			<GeoCallout cam={cam} at={[78.5, 22]} title="India" frame={frame} start={F('India.', 1, 120)} end={F("Peter's", 1, -300)} dx={-40} dy={-190} run={30} size={36} />

			{/* THE THREE, NAMED */}
			<GeoCallout cam={cam} at={P.rome} title="Peter · Rome" sub="St Peter's Basilica" frame={frame} start={F("Peter's", 1, 300)} end={F("James's", 1, -250)} dx={110} dy={95} run={30} size={38} dot={false} />
			<GeoCallout cam={cam} at={P.santiago} title="James · Spain" sub="Santiago de Compostela" frame={frame} start={F("James's", 1, 300)} end={F('third', 1, -100)} dx={110} dy={95} run={30} size={38} dot={false} />
			<GeoCallout cam={cam} at={P.chennai} title="Thomas · India" sub="San Thome · Chennai" frame={frame} start={F('Chennai.', 1, -150)} end={F('Yes,', 1, -150)} dx={110} dy={95} run={30} size={38} dot={false} />

			{/* JERUSALEM: the doubter (John 20) */}
			<Cast name="th_thomas_doubt" width={320} x={230} y={1240} frame={frame} start={F('Yes,', 1, 200)} end={F('tradition', 1, -150)} />
			<Cast name="th_gospel_scroll" width={400} x={800} y={1240} frame={frame} start={F('unless')} end={F('week', 1, -150)} />
			<GeoCallout cam={cam} at={P.jerusalem} title="Jerusalem" sub="John 20:24–29" frame={frame} start={F('Yes,', 1, 350)} end={F('week', 1, -100)} dx={60} dy={-300} run={30} size={40} />
			<GeoCallout cam={cam} at={P.jerusalem} title="8 days later" sub="John 20:26" frame={frame} start={F('week')} end={F('tradition', 1, -100)} dx={60} dy={-300} run={30} size={40} dot={false} />
			<Cast name="th_thomas_travel" width={320} x={230} y={1240} frame={frame} start={F('tradition', 1, -100)} end={F('East,', 1, 1400)} />
			<Tag text="TRADITION" y={560} frame={frame} start={F('tradition', 1, -50)} end={F('East,', 1, -100)} />

			{/* EAST: Jerusalem to Chennai, about 5,000 km */}
			<GeoCallout cam={cam} at={routeMid} title="≈ 5,000 km" sub="Jerusalem to Chennai" frame={frame} start={F('5000', 1, -60)} end={F('Impossible?', 1, -100)} dx={40} dy={-230} run={30} size={52} />

			{/* ROMAN SHIPS, THE MONSOON */}
			<GeoCallout cam={cam} at={P.berenike} title="Red Sea port" frame={frame} start={F('Roman', 1, 250)} end={F('papyrus', 1, -100)} dx={40} dy={-170} run={20} size={34} color={CYAN} />
			<GeoCallout cam={cam} at={[63, 13]} title="Monsoon winds" frame={frame} start={F('monsoon', 1, -100)} end={F('papyrus', 1, -100)} dx={-40} dy={-240} run={20} size={40} color={CYAN} />

			{/* THE VIENNA PAPYRUS: pepper, ivory, fine cloth */}
			<YearCard year="AD 100s" sub="The Muziris papyrus" frame={frame} start={F('papyrus', 1, -100)} end={F('Muziris.', 1, -150)} y={190} />
			<Papyrus frame={frame} start={F('papyrus', 1, -50)} end={F('Muziris.', 1, -150)} x={540} y={640} />
			<Cast name="th_pepper_sack" width={300} x={200} y={1245} frame={frame} start={F('pepper,')} end={F('Muziris.', 1, -150)} />
			<Cast name="th_ivory_tusks" width={320} x={540} y={1245} frame={frame} start={F('ivory,')} end={F('Muziris.', 1, -150)} />
			<Cast name="th_cloth_bolts" width={320} x={880} y={1245} frame={frame} start={F('cloth,')} end={F('Muziris.', 1, -150)} />
			<LineLabel text="PEPPER" x={200} y={925} frame={frame} start={F('pepper,')} end={F('Muziris.', 1, -150)} />
			<LineLabel text="IVORY" x={540} y={925} frame={frame} start={F('ivory,')} end={F('Muziris.', 1, -150)} />
			<LineLabel text="FINE CLOTH" x={880} y={925} frame={frame} start={F('cloth,')} end={F('Muziris.', 1, -150)} />
			<GeoCallout cam={cam} at={P.muziris} title="Muziris" sub="Kerala coast, India" frame={frame} start={F('Muziris.', 1, 80)} end={F('landed', 1, -150)} dx={-50} dy={-250} run={30} size={42} />
			<Cast name="th_muziris_port" width={430} x={830} y={1240} frame={frame} start={F('Muziris.', 1, 100)} end={F('Indian', 1, -40)} />

			{/* AD 52: THOMAS LANDS (TRADITION); INDIAN CHRISTIANS */}
			<Cast name="th_thomas_travel" width={300} x={210} y={1240} frame={frame} start={F('landed', 1, -150)} end={F('Churches', 2, -100)} />
			<YearCard year="AD 52" sub="Thomas lands at Muziris" frame={frame} start={F('around', 1, -50)} end={F('Churches', 2, -100)} y={190} />
			<Tag text="TRADITION" y={445} frame={frame} start={F('Tradition', 2, -50)} end={F('Churches', 2, -100)} />
			<GeoCallout cam={cam} at={[76.3, 10.4]} title="St Thomas Christians" sub="Kerala, India" frame={frame} start={F('Indian')} end={F('Then', 1, -100)} dx={-40} dy={-330} run={20} size={36} />
			<Cast name="th_nasrani_cross" width={230} x={930} y={1240} frame={frame} start={F('Indian')} end={F('Then', 1, -100)} />

			{/* AD 72: KILLED NEAR CHENNAI, BURIED AT MYLAPORE */}
			<YearCard year="AD 72" sub="Thomas is killed" frame={frame} start={F('year', 2, -100)} end={F('Over', 2, -100)} y={190} />
			<Tag text="TRADITION" y={445} frame={frame} start={F('tradition', 3, -50)} end={F('Over', 2, -100)} />
			<GeoCallout cam={cam} at={P.chennai} title="Mylapore" sub="Chennai" frame={frame} start={F('Mylapore.', 1, -100)} end={F('Over', 2, -50)} dx={-70} dy={-330} run={30} size={42} />

			{/* HERO: SAN THOME BASILICA, BESIDE THE BAY OF BENGAL */}
			<GeoCallout cam={cam} at={P.chennai} title="San Thome Basilica" sub="over St Thomas's tomb" frame={frame} start={F('San', 1, 100)} end={F('Rome', 2, -350)} dx={110} dy={95} run={24} size={34} dot={false} />
			<GeoCallout cam={cam} at={[82.6, 13.4]} title="Bay of Bengal" frame={frame} start={F('Bay', 1, -60)} end={F('Rome', 2, -350)} dx={-30} dy={-330} run={20} size={36} color={CYAN} />

			{/* THE THREE TOGETHER: a row of the three basilicas, each tied by a gold line to its beam on the globe */}
			<Triptych cam={cam} frame={frame} end={F('doubter', 1, -50)} items={[
				{at: P.rome, name: 'th_st_peters', label: 'PETER', sub: 'Rome', x: 190, width: 290, start: F('Rome', 2)},
				{at: P.santiago, name: 'th_santiago', label: 'JAMES', sub: 'Spain', x: 540, width: 205, start: F('Spain', 2)},
				{at: P.chennai, name: 'th_san_thome', label: 'THOMAS', sub: 'India', x: 890, width: 225, start: F('India', 3)},
			]} />

			{/* THE DOUBTER WENT THE FARTHEST */}
			<RedSlam text="The doubter" frame={frame} start={F('doubter')} end={END} y={230} size={112} />
			<RedSlam text="went the farthest" frame={frame} start={F('went')} end={END} y={360} size={100} />
			<Cast name="th_thomas_calm" width={230} x={170} y={1250} frame={frame} start={F('tomb', 2, -100)} end={END} />

			<Vignette />
			<KeyCaptions chunks={captions} frame={frame} keywords={KEYWORDS} />
			<Watermark placement="safe" />

			{/* AUDIO */}
			<Audio src={staticFile('thomas/vo.wav')} volume={VO_VOL} />
			<Audio src={staticFile('music/thomas-bed.wav')} volume={MUSIC_VOL} />
			{SFX.map(([name, t, vol], i) => {
				const start = fr(t - (PEAK_MS[name] ?? 0));
				return (
					<Sequence key={i} from={Math.max(0, start)} layout="none">
						<Audio src={staticFile(`sfx/${name}.wav`)} volume={vol} trimBefore={start < 0 ? -start : undefined} />
					</Sequence>
				);
			})}
		</AbsoluteFill>
	);
};
