import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, getStaticFiles, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {MapLayer} from '../components/MapLayer';
import {Pin, Region, Route} from '../components/MapOverlays';
import {Captions, GlowSlam, SerifSlam, SpeechBubble, VerseBadge, Watermark} from '../components/Text';
import {Captain, Centurion, Paul, Sailor, Ship, Smith} from '../components/Characters';
import {CloudWipe, LightRays, Ripples, Storm, Wake, wipeCover} from '../components/Effects';
import {cameraAt, Cam, Move, toScreen} from '../lib/camera';
import {pop, ramp, win, wobble} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans} from '../lib/fonts';
import {Chip, Place} from '../bethlehem/BethlehemReel';
import wordsJson from './words.json';
import regions from './regions.json';
import manifest from '../cast-manifest.json';

// "Why Malta celebrates a shipwreck" (Acts 27–28). Script: ./script.json, voice: Chatterbox + voice "B" EQ.
// Every graphic is keyed to a spoken word: F('word', nth, offsetMs). The last frame equals the first (loop).
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
const captions = buildCaptions(words);

export const DURATION_MS = words[words.length - 1].e + 900;

// ---------- geography (approximate ancient sites) ----------
type LL = [number, number];
const ST_PAULS_BAY: LL = [14.4, 35.955]; // traditional wreck site, Acts 28:1
const CAESAREA: LL = [34.89, 32.5];
const ROME: LL = [12.48, 41.89];
const FAIR_HAVENS: LL = [24.8, 34.93];
const CAUDA: LL = [24.08, 34.85];
const ISL = regions as Record<'Malta' | 'Crete' | 'Cyprus' | 'Cauda' | 'Sicily', LL[][]>;

// Acts 27:1-8: Caesarea → Sidon → under Cyprus → Myra → Cnidus → under Crete (Salmone) → Fair Havens
const LEG1: LL[] = [CAESAREA, [35.0, 33.2], [35.37, 33.56], [35.2, 35.0], [34.8, 35.95], [33.0, 36.25], [31.0, 36.15], [29.97, 36.2], [28.6, 36.45], [27.37, 36.69], [26.9, 35.8], [26.31, 35.3], [25.7, 34.86], FAIR_HAVENS];
// The plan: on to Rome (ghost route)
const PLAN: LL[] = [FAIR_HAVENS, [22.5, 35.9], [19.0, 37.4], [15.9, 38.2], [15.6, 38.9], [14.2, 40.7], ROME];
// Acts 27:13-16: the storm drives them past Cauda
const LEG2: LL[] = [FAIR_HAVENS, [24.6, 35.0], [24.35, 34.98], [24.12, 34.9], CAUDA];
// Acts 27:17-41: 14 days adrift to Malta (~476 miles, James Smith 1848)
const DRIFT: LL[] = [CAUDA, [22.5, 35.05], [20.5, 35.4], [18.2, 35.7], [16.2, 35.95], [15.0, 36.02], ST_PAULS_BAY];

// ---------- camera ----------
const START: Cam = {lon: 15.2, lat: 36.4, z: 70, tilt: 18}; // central Med; first frame = last frame
const OPEN: Cam = {lon: 14.41, lat: 35.86, z: 640, tilt: 34, bank: -6}; // Malta close
const MED: Cam = {lon: 23.5, lat: 37.2, z: 34, tilt: 28};
const EAST: Cam = {lon: 33.6, lat: 33.6, z: 120, tilt: 26, bank: 4};
const AEGEAN: Cam = {lon: 29.5, lat: 35.6, z: 62, tilt: 26};
const CRETE: Cam = {lon: 24.7, lat: 35.05, z: 130, tilt: 30, bank: -4};
const CAUDA_CAM: Cam = {lon: 24.25, lat: 34.8, z: 380, tilt: 30, bank: 6};
const SEA: Cam = {lon: 19.5, lat: 35.2, z: 70, tilt: 20};
const STORM_SEA: Cam = {lon: 20.0, lat: 35.6, z: 150, tilt: 24}; // open Ionian Sea, no land in frame
const DRIFT_CAM: Cam = {lon: 19.0, lat: 33.4, z: 46, tilt: 24}; // centred south so the route clears the notebook
const MALTA_CAM: Cam = {lon: 14.41, lat: 35.88, z: 600, tilt: 32, bank: 8};

const MOVES: Move[] = [
	{t0: 0, t1: 900, ...OPEN}, // reference hook: fast eased zoom onto the subject while it is named
	{t0: at('Why') - 200, t1: at('Why') + 500, ...OPEN, z: 420, tilt: 22},
	{t0: at('apostle') - 400, t1: at('Paul', 1) + 300, ...EAST},
	{t0: at('Rome', 1) - 300, t1: at('Rome', 1) + 500, ...MED},
	{t0: at('276', 1) - 300, t1: at('276', 1) + 500, ...AEGEAN},
	{t0: at('Crete') - 500, t1: at('Crete') + 300, ...CRETE},
	{t0: at('hurricane') - 250, t1: at('hurricane') + 450, ...CRETE, z: 115, bank: 4},
	{t0: at('Cauda', 1) - 400, t1: at('Cauda', 1) + 200, ...CAUDA_CAM},
	{t0: at('cargo') - 100, t1: at('cargo') + 500, ...SEA},
	{t0: at('sun') - 300, t1: at('die', 1) - 300, ...STORM_SEA},
	{t0: at('14th') - 300, t1: at('land', 1), ...MALTA_CAM},
	{t0: at('crazy') - 200, t1: at('math') + 200, ...DRIFT_CAM},
	{t0: at('13') - 200, t1: at('13') + 500, ...DRIFT_CAM, z: 50},
	{t0: at('So', 1) - 300, t1: at('Malta', 4), ...OPEN},
	{t0: at('shipwreck', 2) + 300, t1: DURATION_MS - 30, ...START}, // pull back out: the last frame is the first
];

// ---------- sound ([file, ms the sound should PEAK at, volume]) ----------
const PEAK_MS: Record<string, number> = {
	'earshot/flight-1': 1050, 'earshot/flight-2': 535, 'earshot/flight-3': 895, 'earshot/flight-4': 611,
	'earshot/thunder-1': 442, 'earshot/thunder-2': 424, 'earshot/bloom-major': 290, 'earshot/bloom-minor': 290,
	'earshot/deep-plunge': 330, 'earshot/deep-bubbles': 341,
};
let flightN = 0;
const flight = (peakMs: number, vol = 0.5): [string, number, number] => {
	const n = (flightN++ % 4) + 1;
	return [`earshot/flight-${n}`, peakMs, Math.min(1, (vol * [0.47, 0.44, 0.52, 0.44][n - 1]) / 0.5)];
};
let boomN = 0;
const boom = (ms: number, vol: number): [string, number, number] => [`earshot/boom-${(boomN++ % 3) + 1}`, ms, Math.min(1, (vol / 0.6) * 1.41)];
const bloom = (kind: 'major' | 'minor', ms: number, vol: number): [string, number, number] => [`earshot/bloom-${kind}`, ms + 150, Math.min(1, (0.65 * vol) / 0.4)];

const SFX: [string, number, number][] = [
	// hook
	['pop', at('Malta', 1) + 100, 0.45],
	['tick', at('February') + 80, 0.45],
	boom(at('shipwreck', 1), 0.6),
	bloom('minor', at('Why'), 0.4),
	['pop', at('Bible', 1) + 60, 0.4],
	// the voyage
	flight(at('apostle') - 100, 0.5),
	['pop', at('Caesarea') + 60, 0.45],
	flight(at('Rome', 1), 0.45),
	['pop', at('Rome', 1) + 200, 0.4],
	['tick', at('Caesar') + 50, 0.35],
	['pop', at('276', 1) - 100, 0.45],
	['tick', at('grain') + 50, 0.35],
	flight(at('Crete') - 300, 0.45),
	['pop', at('Crete') + 120, 0.45],
	['pop', at('voyage') - 150, 0.4],
	boom(at('disaster'), 0.5),
	// the storm
	['earshot/thunder-1', at('hurricane') + 80, 0.85],
	boom(at('Euroclydon'), 0.6),
	flight(at('Cauda', 1) - 300, 0.45),
	['pop', at('Cauda', 1) + 100, 0.45],
	['earshot/deep-plunge', at('overboard') + 50, 0.55],
	['earshot/deep-bubbles', at('overboard') + 500, 0.3],
	['earshot/thunder-2', at('sun') - 150, 0.6],
	boom(at('die', 1), 0.45),
	bloom('major', at('Not') + 100, 0.4),
	// landfall
	flight(at('14th') - 200, 0.5),
	['tick', at('sense') + 50, 0.35],
	boom(at('sandbar'), 0.6),
	['earshot/thunder-1', at('apart') + 50, 0.5],
	['pop', at('276', 2) + 100, 0.45],
	bloom('major', at('Malta', 2) + 60, 0.45),
	// the math
	flight(at('crazy') - 250, 0.5),
	boom(at('1848'), 0.5),
	['tick', at('36') + 60, 0.4],
	['tick', at('476') + 60, 0.4],
	boom(at('13'), 0.55),
	bloom('major', at('Bible', 3), 0.45),
	// new art pops (reference density ~45 accents/min)
	['pop', at('celebrate') - 150, 0.45],
	['pop', at('prisoner') - 100, 0.4],
	['pop', at('Caesar') - 100, 0.4],
	['pop', at('276', 1) - 100, 0.35],
	['pop', at('Nobody') - 150, 0.4],
	['tick', at('sun') + 30, 0.4],
	['tick', at('stars') + 30, 0.4],
	['earshot/deep-plunge', at('sense') + 300, 0.35],
	['tick', at('sense') - 100, 0.35],
	['pop', at('276', 2) - 150, 0.4],
	['pop', at('Malta', 2) - 50, 0.4],
	['pop', at('1848') - 100, 0.4],
	['tick', at('drifting') - 100, 0.35],
	// callback
	flight(at('So', 1) - 200, 0.5),
	['pop', at('celebrates') - 150, 0.45],
];

// Storm bed (earshot rain + wind + waves), ducked 10 dB under any spoken word, as in the Jonah reel.
const STORM = {start: F('hurricane', 1, -200), end: F('14th', 1, 400)};
const STORM_BED: [string, number][] = [['earshot/rain', 0.62], ['earshot/wind', 0.56], ['earshot/waves', 0.62]];
const STORM_DUCK = 0.316;
const SPEAKING = (() => {
	const n = fr(DURATION_MS) + 1;
	const raw = new Float32Array(n);
	for (const w of words) for (let f = Math.max(0, fr(w.s - 200)); f <= Math.min(n - 1, fr(w.e + 250)); f++) raw[f] = 1;
	return Array.from(raw, (_, f) => {
		let sum = 0;
		for (let k = -4; k <= 4; k++) sum += raw[Math.min(n - 1, Math.max(0, f + k))];
		return sum / 9;
	});
})();

// Music: the owner's "Ancient Map and Sea Storm II" cut by tools/music_cut.py, plan
// "24@start,95@hurricane-300,140@But#2-300,60@crazy-300,148@So-300": oud groove (hook, the voyage) → storm strings
// (Euroclydon, the drift) → piano (all 276 ashore) → the groove again (the 1848 maths) → the resolving chord.
// −15.7 LUFS → ×0.104 sits it 18 dB under the voice as mixed (VO_VOL 0.85), like the Herod bed.
const MUSIC_VOL = 0.104;
const VO_VOL = 0.85;

// Parchment (old-map) look only for the 1848 calculation; every switch hides under a cloud wipe.
const ERAS: [number, number][] = [[F('crazy', 1, 250), F('So', 1, 250)]];
const WIPES = ERAS.flat();
const parchmentAt = (f: number) => (ERAS.some(([a, b]) => f >= a && f < b) ? 1 : 0);

const SHAKES: [number, number, number][] = [
	[F('hurricane'), 12, 16],
	[F('sandbar'), 14, 20],
];

/** Island highlight (reference "slab" region) with its name. */
const Island: React.FC<{cam: Cam; name: keyof typeof ISL; color: string; frame: number; start: number; end: number; label?: string; labelAt?: LL; labelDy?: number}> = ({
	cam,
	name,
	color,
	frame,
	start,
	end,
	label,
	labelAt,
	labelDy = 0,
}) => {
	if (frame < start || frame > end) return null;
	const q = labelAt ? toScreen(labelAt[0], labelAt[1], cam) : null;
	return (
		<>
			<Region cam={cam} rings={ISL[name]} color={color} frame={frame} start={start} end={end} opacity={0.95} variant="slab" />
			{label && q ? (
				<div
					style={{
						position: 'absolute',
						left: q.x,
						top: q.y + labelDy,
						translate: '-50% -50%',
						opacity: win(frame, start + 4, end, 5),
						scale: String(pop(frame, start + 4, 8)),
						fontFamily: sans,
						fontWeight: 900,
						fontSize: 54,
						letterSpacing: 4,
						color: 'white',
						textShadow: '0 3px 10px rgba(0,0,0,.85), 0 0 2px rgba(0,0,0,.9)',
						whiteSpace: 'nowrap',
					}}
				>
					{label}
				</div>
			) : null}
		</>
	);
};

const DIMS = manifest as Record<string, number[]>;

/** One of the owner's prop PNGs (public/cast/<name>.png), sized by width. */
const Art: React.FC<{name: string; width: number; style?: React.CSSProperties}> = ({name, width, style}) => {
	const d = DIMS[name] ?? [1, 1];
	return <Img src={staticFile(`cast/${name}.png`)} style={{display: 'block', width, height: (width * d[1]) / d[0], filter: 'drop-shadow(0 12px 14px rgba(0,0,0,.45))', ...style}} />;
};

/** Prop that scale-pops in at (x, y) = its bottom centre, with a gentle bob, and fades out at `end`. */
const PopArt: React.FC<{name: string; width: number; x: number; y: number; frame: number; start: number; end: number; rotate?: number; bob?: number}> = ({name, width, x, y, frame, start, end, rotate = 0, bob = 6}) => {
	if (frame < start || frame > end) return null;
	return (
		<div style={{position: 'absolute', left: x, top: y + Math.sin(frame / 9) * bob, translate: '-50% -100%', scale: String(pop(frame, start, 8)), opacity: win(frame, start, end, 5), rotate: `${rotate}deg`, transformOrigin: '50% 100%'}}>
			<Art name={name} width={width} />
		</div>
	);
};

/** The owner's full scene pictures (public/cast/<name>.jpg) as a rounded card that pops over the map, slow push-in. */
const SceneCard: React.FC<{name: string; x: number; y: number; width: number; frame: number; start: number; end: number; rotate?: number}> = ({name, x, y, width, frame, start, end, rotate = -2}) => {
	if (frame < start || frame > end) return null;
	const d = DIMS[name] ?? [3, 2];
	const h = (width * d[1]) / d[0];
	const push = interpolate(frame, [start, end], [1.0, 1.08], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				width,
				height: h,
				translate: '-50% -50%',
				rotate: `${rotate}deg`,
				scale: String(pop(frame, start, 9)),
				opacity: win(frame, start, end, 5),
				borderRadius: 34,
				overflow: 'hidden',
				border: '7px solid rgba(255,255,255,.92)',
				boxShadow: '0 24px 50px rgba(0,0,0,.6)',
			}}
		>
			<Img src={staticFile(`cast/${name}.jpg`)} style={{width: '100%', height: '100%', objectFit: 'cover', scale: String(push)}} />
		</div>
	);
};

/** The cargo going overboard (Acts 27:18): sack, amphora and crate tumble off the ship into the sea. */
const Cargo: React.FC<{frame: number; start: number; x: number; y: number}> = ({frame, start, x, y}) => {
	if (frame < start || frame > start + 40) return null;
	return (
		<>
			{(['cargo_sack', 'cargo_amphora', 'cargo_crate'] as const).map((name, i) => {
				const t = interpolate(frame, [start + i * 5, start + i * 5 + 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
				if (t <= 0) return null;
				const cx = x + 40 + i * 90 + t * 150;
				const cy = y - 140 + t * t * 300 - Math.sin(t * Math.PI) * 150;
				return (
					<div key={name} style={{position: 'absolute', left: cx, top: cy, translate: '-50% -50%', rotate: `${t * 240 + i * 50}deg`, opacity: t < 0.92 ? 1 : 0}}>
						<Art name={name} width={[110, 80, 110][i]} />
					</div>
				);
			})}
		</>
	);
};

/** "No sun. No stars." (Acts 27:20): the two icons pop in, each struck through in red as it is named. */
const NoSky: React.FC<{frame: number; start: number; end: number; xSun: number; xStars: number}> = ({frame, start, end, xSun, xStars}) => {
	if (frame < start || frame > end) return null;
	const icon = (name: string, x: number, s: number) => (
		<div key={name} style={{position: 'absolute', left: x, top: 620, translate: '-50% -50%', scale: String(pop(frame, start, 8)), opacity: win(frame, start, end, 5)}}>
			<Art name={name} width={190} style={{filter: `drop-shadow(0 10px 12px rgba(0,0,0,.5)) saturate(${1 - 0.6 * ramp(frame, s, s + 6)})`}} />
			<svg width={210} height={210} viewBox="0 0 100 100" style={{position: 'absolute', left: '50%', top: '50%', translate: '-50% -50%', opacity: frame >= s ? 1 : 0, scale: String(pop(frame, s, 6))}}>
				<path d="M15 15 L85 85" stroke="#e23b2e" strokeWidth={11} strokeLinecap="round" />
			</svg>
		</div>
	);
	return (
		<>
			{icon('sun', xSun, F('sun'))}
			{icon('stars', xStars, F('stars'))}
		</>
	);
};

/** Four anchors dropped from the stern (Acts 27:29), each landing with rings on the water. */
const Anchors: React.FC<{frame: number; start: number; end: number; x: number; y: number}> = ({frame, start, end, x, y}) => {
	if (frame < start || frame > end) return null;
	return (
		<>
			{[0, 1, 2, 3].map((i) => {
				const s0 = start + i * 4;
				const t = interpolate(frame, [s0, s0 + 9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (k) => k * k});
				if (frame < s0) return null;
				const ax = x + i * 80;
				return (
					<React.Fragment key={i}>
						<div style={{position: 'absolute', left: ax, top: y - 320 + t * 320, translate: '-50% -100%', opacity: win(frame, s0, end, 4) * (1 - ramp(frame, s0 + 9, s0 + 14))}}>
							<Art name="anchor" width={88} />
						</div>
						<Ripples frame={frame} start={s0 + 9} x={ax} y={y} size={0.45} />
					</React.Fragment>
				);
			})}
		</>
	);
};

/** Counting number that lands on the exact value (MapOverlays' Counter rounds to tens: 276 would read 280). */
const ExactCounter: React.FC<{x: number; y: number; to: number; suffix: string; frame: number; start: number; countEnd: number; end: number; color?: string}> = ({x, y, to, suffix, frame, start, countEnd, end, color = '#ffd35c'}) => {
	if (frame < start || frame > end) return null;
	const v = Math.round(interpolate(frame, [start, countEnd], [0, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (t) => 1 - (1 - t) ** 3}));
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				translate: '-50% -50%',
				scale: String(pop(frame, start, 8)),
				opacity: win(frame, start, end, 5),
				fontFamily: sans,
				fontWeight: 900,
				fontSize: 104,
				color,
				textShadow: '0 4px 14px rgba(0,0,0,.85), 0 0 3px #000',
				whiteSpace: 'nowrap',
				fontVariantNumeric: 'tabular-nums',
			}}
		>
			{v} <span style={{fontSize: 60, color: 'white'}}>{suffix}</span>
		</div>
	);
};

/** Day counter during the drift: DAY 1 … DAY 14. */
const DayCounter: React.FC<{frame: number; start: number; countEnd: number; end: number}> = ({frame, start, countEnd, end}) => {
	if (frame < start || frame > end) return null;
	const d = Math.min(14, 1 + Math.floor(interpolate(frame, [start, countEnd], [0, 13.99], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})));
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center', opacity: win(frame, start, end, 5), scale: String(pop(frame, start, 8))}}>
			<div style={{fontFamily: sans, fontWeight: 800, fontSize: 34, letterSpacing: 10, color: 'rgba(255,255,255,.85)', textShadow: '0 2px 8px rgba(0,0,0,.9)'}}>ADRIFT</div>
			<div style={{fontFamily: sans, fontWeight: 900, fontSize: 150, lineHeight: 1, color: d === 14 ? '#ffd35c' : 'white', textShadow: '0 6px 20px rgba(0,0,0,.85)', fontVariantNumeric: 'tabular-nums'}}>
				DAY {d}
			</div>
		</div>
	);
};

export const ShipwreckReel: React.FC = () => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = cameraAt(ms, START, MOVES);
	// slow "breathing" drift so even holds keep moving
	const cam: Cam = {...base, z: base.z * Math.exp(0.012 * Math.sin(frame / 38))};
	const shake = SHAKES.reduce((acc, [s, d, amp]) => {
		if (frame < s || frame > s + d) return acc;
		const k = 1 - (frame - s) / d;
		return {x: acc.x + wobble(frame, 2.1, 1) * amp * k, y: acc.y + wobble(frame, 2.7, 5) * amp * k};
	}, {x: 0, y: 0});

	const stormK = interpolate(frame, [STORM.start, STORM.start + 10, STORM.end - 10, STORM.end], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const whyDim = interpolate(frame, [F('Why', 1, -100), F('Why'), F('answer') , F('Bible', 1, 300)], [0, 0.4, 0.4, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const darkDays = interpolate(frame, [F('days', 1, -200), F('days', 1, 200), F('14th', 1, -300), F('14th', 1, 300)], [0, 0.35, 0.35, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

	// the ship close-up on open sea (storm), screen space
	const SHIP = {x: 540, y: 1150};
	const shipScene = frame >= F('sun', 1, -200) && frame < F('14th', 1, -300);
	const wreck = ramp(frame, F('sandbar'), F('apart', 1, 300));

	return (
		<AbsoluteFill style={{backgroundColor: '#0b2741', overflow: 'hidden'}}>
			<AbsoluteFill style={{translate: `${shake.x}px ${shake.y}px`}}>
				<MapLayer cam={cam} dim={Math.max(whyDim, darkDays)} parchment={parchmentAt(frame)} />
				{/* storm tint, rain and lightning sit under the highlights, characters and bubbles */}
				<Storm frame={frame} start={STORM.start} end={STORM.end} flashes={[F('hurricane'), F('Euroclydon', 1, 200), F('sun', 1, -150), F('die', 1, -300)]} />

				{/* HOOK: Malta (settled from frame 0 so the loop frame matches) */}
				<Island cam={cam} name="Malta" color="#e0a42a" frame={frame} start={-30} end={F('apostle', 1, -300)} label="MALTA" labelAt={[14.47, 35.79]} labelDy={70} />
				<PopArt name="calendar" width={270} x={800} y={700} frame={frame} start={F('February', 1, -100)} end={F('celebrate', 1, -100)} rotate={-6} bob={4} />
				<SceneCard name="malta_feast" x={540} y={650} width={880} frame={frame} start={F('celebrate', 1, -150)} end={F('Why', 1, -150)} />
				<GlowSlam text="Shipwreck" frame={frame} start={F('shipwreck', 1)} end={F('Why', 1, -150)} y={175} size={130} color="#3fa9ff" rotate={-3} />
				<SerifSlam text="Why?" frame={frame} start={F('Why')} end={F('Bible', 1, -50)} y={600} size={260} />
				<LightRays frame={frame} start={F('Bible', 1, -80)} end={F('apostle', 1, -250)} />
				<PopArt name="bible" width={600} x={540} y={980} frame={frame} start={F('Bible', 1, -80)} end={F('apostle', 1, -250)} />
				<VerseBadge text="Acts 27–28" frame={frame} start={F('Bible', 1)} end={F('apostle', 1, -200)} />

				{/* THE PRISONER: Caesarea → Rome */}
				<Pin cam={cam} at={CAESAREA} label="CAESAREA" frame={frame} start={F('Caesarea', 1, 50)} end={F('276', 1, 300)} />
				{frame >= F('Paul', 1) && frame < F('Rome', 1, -300) ? (
					<>
						<Place cam={cam} at={[35.35, 31.95]}>
							<div style={{scale: String(pop(frame, F('Paul', 1), 8))}}>
								<Paul width={150} mood="neutral" />
							</div>
						</Place>
						<Place cam={cam} at={[36.0, 31.9]}>
							<div style={{scale: String(pop(frame, F('prisoner', 1, -100), 8))}}>
								<Centurion width={150} mood="neutral" />
							</div>
						</Place>
					</>
				) : null}
				<Chip text="PRISONER" x={540} y={330} frame={frame} start={F('prisoner', 1)} end={F('Rome', 1, -100)} color="#ff8a7a" />
				<Pin cam={cam} at={ROME} label="ROME" color="#b8322a" frame={frame} start={F('Rome', 1, 150)} end={F('276', 1, 300)} />
				<Route cam={cam} path={[CAESAREA, ...PLAN.slice(1)]} frame={frame} start={F('Rome', 1, -100)} drawEnd={F('Rome', 1, 700)} end={F('276', 1, 200)} color="#ffffff" />
				<Chip text="APPEALED TO CAESAR" x={540} y={330} frame={frame} start={F('Caesar', 1)} end={F('276', 1, -200)} />
				<PopArt name="caesar" width={250} x={250} y={1290} frame={frame} start={F('Caesar', 1, -100)} end={F('276', 1, -200)} bob={0} />
				<VerseBadge text="Acts 25:11 · 27:1" frame={frame} start={F('apostle')} end={F('276', 1, -200)} />

				{/* 276 PEOPLE, ONE GRAIN SHIP: the voyage to Crete */}
				<Route
					cam={cam}
					path={LEG1}
					frame={frame}
					start={F('276', 1, -100)}
					drawEnd={F('Crete', 1, 200)}
					end={F('hurricane', 1, -200)}
					color="#ffd35c"
					head={<Art name="grain_ship" width={150} />}
				/>
				<ExactCounter x={540} y={420} to={276} suffix="people" frame={frame} start={F('276', 1)} countEnd={F('people', 1, 300)} end={F('Crete', 1, -300)} />
				<PopArt name="grain_ship" width={760} x={540} y={1090} frame={frame} start={F('276', 1, -100)} end={F('Crete', 1, -400)} />
				<Chip text="GRAIN SHIP" x={540} y={1150} frame={frame} start={F('grain', 1)} end={F('Crete', 1, -400)} />
				<VerseBadge text="Acts 27:37" frame={frame} start={F('276', 1)} end={F('Crete', 1, -300)} />
				<Island cam={cam} name="Crete" color="#d9772b" frame={frame} start={F('Crete', 1)} end={F('Cauda', 1, -300)} label="CRETE" labelAt={[24.6, 34.62]} />
				<Pin cam={cam} at={FAIR_HAVENS} label="FAIR HAVENS" frame={frame} start={F('Crete', 1, 300)} end={F('hurricane', 1, -100)} labelLift={10} />
				{frame >= F('warns', 1, -200) && frame < F('hurricane', 1, -200) ? (
					<div style={{position: 'absolute', left: 250, top: 1290, translate: '-50% -100%', scale: String(pop(frame, F('warns', 1, -200), 8))}}>
						<Paul width={230} mood={frame >= F('Nobody') ? 'sad' : 'shout'} />
					</div>
				) : null}
				<SpeechBubble text="This voyage will end in disaster!" x={560} y={760} frame={frame} start={F('voyage', 1, -200)} end={F('Nobody', 1, -100)} shout width={600} />
				<VerseBadge text="Acts 27:10" frame={frame} start={F('warns')} end={F('Nobody', 1, -100)} />
				<VerseBadge text="Acts 27:11" frame={frame} start={F('Nobody')} end={F('hurricane', 1, -200)} />
				{frame >= F('Nobody', 1, -150) && frame < F('hurricane', 1, -200) ? (
					<>
						<div style={{position: 'absolute', left: 610, top: 1290, translate: '-50% -100%', scale: String(pop(frame, F('Nobody', 1, -50), 8))}}>
							<Centurion width={190} mood="neutral" />
						</div>
						<div style={{position: 'absolute', left: 850, top: 1290, translate: '-50% -100%', scale: String(pop(frame, F('Nobody', 1, -150), 8))}}>
							<Captain width={210} mood="happy" />
						</div>
					</>
				) : null}

				{/* THE STORM: Euroclydon, Cauda */}
				<GlowSlam text="Euroclydon" sub="the northeaster" frame={frame} start={F('Euroclydon')} end={F('Cauda', 1, -300)} y={320} size={130} color="#5aa9ff" rotate={-3} />
				<VerseBadge text="Acts 27:14" frame={frame} start={F('hurricane')} end={F('Cauda', 1, -300)} />
				<SceneCard name="storm" x={540} y={830} width={900} frame={frame} start={F('hurricane', 1, 150)} end={F('Cauda', 1, -500)} rotate={2} />
				<Route cam={cam} path={LEG2} frame={frame} start={F('hurricane', 1, 200)} drawEnd={F('Cauda', 1, 200)} end={F('sun', 1, -200)} color="#ff5a4e" head={<Art name="grain_ship" width={150} />} />
				<Island cam={cam} name="Cauda" color="#d63a2c" frame={frame} start={F('Cauda', 1, -50)} end={F('sun', 1, -200)} />
				<Pin cam={cam} at={CAUDA} label="CAUDA" sub="Acts 27:16" frame={frame} start={F('Cauda', 1, 100)} end={F('sun', 1, -200)} />
				{frame >= F('cargo', 1, -100) && frame < F('sun', 1, -200)
					? (() => {
							const s = toScreen(CAUDA[0], CAUDA[1], cam);
							return (
								<>
									<Cargo frame={frame} start={F('cargo', 1, -100)} x={s.x - 60} y={s.y} />
									<Ripples frame={frame} start={F('overboard', 1, 100)} x={s.x + 200} y={s.y + 120} />
								</>
							);
						})()
					: null}
				<VerseBadge text="Acts 27:18–20" frame={frame} start={F('cargo')} end={F('die', 1, -100)} />

				{/* ADRIFT: ship close-up on the open sea; the sailor panics, Paul stands up */}
				{shipScene ? <Wake frame={frame} x={SHIP.x + 250} y={SHIP.y - 55} strength={0.5 + stormK} length={280} /> : null}
				{shipScene ? (
					<div
						style={{
							position: 'absolute',
							left: SHIP.x,
							top: SHIP.y + wobble(frame, 0.12 + stormK * 0.2, 2) * (6 + stormK * 22),
							translate: '-50% -100%',
							rotate: `${wobble(frame, 0.1 + stormK * 0.18, 4) * (3 + stormK * 12)}deg`,
							scale: String(pop(frame, F('sun', 1, -200), 8)),
							transformOrigin: '50% 90%',
						}}
					>
						<Ship width={560}>
							<Sailor width={118} mood={frame >= F('die', 1, -600) && frame < F('Not') ? 'shout' : 'worried'} />
							<Paul width={118} mood={frame >= F('Not') ? 'neutral' : 'worried'} />
							<Sailor width={118} color="#e0a43a" second flip mood="worried" />
						</Ship>
					</div>
				) : null}
				<DayCounter frame={frame} start={F('days', 1, -100)} countEnd={F('14th', 1, -300)} end={F('14th', 1, -50)} />
				<NoSky frame={frame} start={F('sun', 1, -150)} end={F('die', 1, -750)} xSun={330} xStars={750} />
				<SpeechBubble text="We're all going to die!" x={380} y={760} frame={frame} start={F('die', 1, -700)} end={F('stands', 1, -150)} shout width={560} />
				<LightRays frame={frame} start={F('stands')} end={F('14th', 1, -300)} />
				<SpeechBubble text="Not one of you will die. Only the ship." x={600} y={760} frame={frame} start={F('Not', 1, -100)} end={F('14th', 1, -300)} tail="right" width={600} />
				<VerseBadge text="Acts 27:22" frame={frame} start={F('stands')} end={F('14th', 1, -300)} />

				{/* LANDFALL: the 14th night, the sandbar, Malta */}
				<Route cam={cam} path={DRIFT} frame={frame} start={F('days', 1, -100)} drawEnd={F('land', 1, -200)} end={F('crazy', 1, 200)} color="#8fd3ff" />
				<Island cam={cam} name="Malta" color="#e0a42a" frame={frame} start={F('land', 1, -200)} end={F('crazy', 1, 200)} label="MALTA" labelAt={[14.47, 35.79]} labelDy={70} />
				<GlowSlam text="14th night" frame={frame} start={F('14th')} end={F('sandbar', 1, -200)} y={330} size={120} color="#ffc93c" rotate={-3} />
				<VerseBadge text="Acts 27:27–29" frame={frame} start={F('14th')} end={F('sandbar', 1, -300)} />
				<VerseBadge text="Acts 27:41" frame={frame} start={F('sandbar', 1, -300)} end={F('276', 2, -200)} />
				{(() => {
					const b = toScreen(ST_PAULS_BAY[0], ST_PAULS_BAY[1], cam);
					return <Anchors frame={frame} start={F('sense', 1, -100)} end={F('sandbar', 1, -300)} x={b.x + 150} y={b.y + 60} />;
				})()}
				{frame >= F('sandbar', 1, -300) && frame < F('Malta', 2, 600)
					? (() => {
							const b = toScreen(ST_PAULS_BAY[0], ST_PAULS_BAY[1], cam);
							return (
								<div
									style={{
										position: 'absolute',
										left: b.x + 70,
										top: b.y + 30 + wreck * 12,
										translate: '-50% -100%',
										scale: String(pop(frame, F('sandbar', 1, -300), 8)),
										rotate: `${wreck * 6 + wobble(frame, 1.4) * (1 - wreck) * 4}deg`,
										opacity: 1 - ramp(frame, F('276', 2, 200), F('276', 2, 700)),
									}}
								>
									<Art name="ship_wreck" width={330} />
								</div>
							);
						})()
					: null}
				<Pin cam={cam} at={ST_PAULS_BAY} label="ST PAUL'S BAY" sub="Acts 28:1 · Melita" frame={frame} start={F('Malta', 2, -100)} end={F('crazy', 1, 200)} labelLift={20} />
				<ExactCounter x={540} y={420} to={276} suffix="safe" frame={frame} start={F('276', 2)} countEnd={F('shore', 1, 200)} end={F('crazy', 1, 200)} color="#5fe08a" />
				<VerseBadge text="Acts 27:44 · 28:1" frame={frame} start={F('276', 2)} end={F('crazy', 1, 200)} />
				<SceneCard name="shore" x={540} y={800} width={900} frame={frame} start={F('276', 2, -150)} end={F('Malta', 2, -150)} />
				<PopArt name="islanders" width={400} x={240} y={1300} frame={frame} start={F('Malta', 2, -50)} end={F('crazy', 1, 200)} bob={0} />
				{frame >= F('Malta', 2, 50) && frame < F('crazy', 1, 200) ? (
					<div style={{position: 'absolute', left: 820, top: 1300, translate: '-50% -100%', scale: String(pop(frame, F('Malta', 2, 50), 8)), opacity: win(frame, F('Malta', 2, 50), F('crazy', 1, 200), 5)}}>
						<Paul width={200} mood="happy" />
					</div>
				) : null}

				{/* THE MATH (parchment): James Smith, 1848 */}
				<SerifSlam text="1848" frame={frame} start={F('1848')} end={F('36', 1, -200)} y={380} size={240} />
				{frame >= F('1848', 1, -100) && frame < F('So', 1, 150) ? (
					<div style={{position: 'absolute', left: 190, top: 1310, translate: '-50% -100%', scale: String(pop(frame, F('1848', 1, -100), 8)), opacity: win(frame, F('1848', 1, -100), F('So', 1, 150), 5)}}>
						<Smith width={200} />
					</div>
				) : null}
				<Chip text="JAMES SMITH · SCOTTISH YACHTSMAN" x={540} y={650} frame={frame} start={F('Scottish', 1)} end={F('36', 1, -200)} color="#fff1c9" />
				<Route cam={cam} path={DRIFT} frame={frame} start={F('drifting', 1)} drawEnd={F('476', 1, 600)} end={F('So', 1, -200)} color="#b8322a" head={<Art name="grain_ship" width={130} />} />
				<Chip text="≈ 36 MILES / DAY" x={540} y={330} frame={frame} start={F('36', 1)} end={F('13', 1, -200)} />
				<PopArt name="notebook" width={480} x={700} y={1320} frame={frame} start={F('drifting', 1, -100)} end={F('So', 1, 150)} bob={0} />
				<ExactCounter x={700} y={1170} to={476} suffix="miles" frame={frame} start={F('476', 1)} countEnd={F('miles', 2, 200)} end={F('So', 1, -200)} color="#b8322a" />
				<GlowSlam text="≈ 13 days" frame={frame} start={F('13')} end={F('So', 1, 200)} y={330} size={130} color="#ffc93c" rotate={-3} />
				<Chip text="ACTS 27:27 · “THE FOURTEENTH NIGHT”" x={540} y={520} frame={frame} start={F('almost', 1, -100)} end={F('So', 1, 200)} color="#5fe08a" />

				<Pin cam={cam} at={CAUDA} label="CAUDA" frame={frame} start={F('drifting', 1, -200)} end={F('So', 1, 200)} />
				<Pin cam={cam} at={ST_PAULS_BAY} label="MALTA" frame={frame} start={F('Malta', 3, -100)} end={F('So', 1, 200)} />

				{/* CALLBACK: back to the opening frame */}
				<SceneCard name="malta_feast" x={540} y={650} width={880} frame={frame} start={F('celebrates', 1, -150)} end={F('shipwreck', 2, 350)} />
				<Island cam={cam} name="Malta" color="#e0a42a" frame={frame} start={F('So', 1)} end={fr(DURATION_MS) + 5} label="MALTA" labelAt={[14.47, 35.79]} labelDy={70} />

				{WIPES.map((w) => (
					<CloudWipe key={w} frame={frame} at={w} />
				))}
				<Captions chunks={captions} frame={frame} scrim={Math.max(...WIPES.map((w) => wipeCover(frame, w)))} />
			</AbsoluteFill>
			<Watermark />

			{/* AUDIO: voice, music bed 18 dB under the voice, storm bed ducked under speech, SFX accents */}
			<Audio src={staticFile('shipwreck/vo.wav')} volume={VO_VOL} />
			{getStaticFiles().some((f) => f.name === 'music/shipwreck-bed.wav') ? <Audio src={staticFile('music/shipwreck-bed.wav')} volume={MUSIC_VOL} /> : null}
			{STORM_BED.map(([file, vol]) => (
				<Sequence key={file} from={STORM.start} durationInFrames={STORM.end - STORM.start} layout="none">
					<Audio
						src={staticFile(`sfx/${file}.wav`)}
						loop
						volume={(f) => {
							const g = f + STORM.start;
							const env = interpolate(g, [STORM.start, STORM.start + 10, STORM.end - 15, STORM.end], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
							return vol * env * (1 - (1 - STORM_DUCK) * (SPEAKING[g] ?? 0));
						}}
					/>
				</Sequence>
			))}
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
