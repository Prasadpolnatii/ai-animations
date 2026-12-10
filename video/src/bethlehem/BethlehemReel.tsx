import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, getStaticFiles, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {MapLayer} from '../components/MapLayer';
import {Counter, Pin, Region, Route} from '../components/MapOverlays';
import {Captions, GlowSlam, SpeechBubble, VerseBadge, Watermark} from '../components/Text';
import {Augustus, Advisor, Joseph, Mary, Micah} from '../components/Characters';
import {Bread, Coin, Decree, HebrewWord, Manger, RomanRoad, Village, WalkCycle} from '../components/Nativity';
import {CloudWipe, LightRays, wipeCover} from '../components/Effects';
import {cameraAt, Cam, Move, project, toScreen} from '../lib/camera';
import {pop, ramp, win} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans, serif} from '../lib/fonts';
import wordsJson from './words.json';
import regionsJson from './regions.json';

// "How Rome Accidentally Fulfilled a 700-Year Prophecy" (script: ./script.json, voice: tools/tts_chatterbox.py).
// Every graphic is keyed to a spoken word: F('word', nth, offsetMs). The last frame is the first frame (loop).
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
const captions = buildCaptions(words);

// a tight cut after "He never knew—" so the loop runs straight into "A prophecy said…"
export const DURATION_MS = words[words.length - 1].e + 650;

// ---------- geography ----------
type LL = [number, number];
const NAZARETH: LL = [35.3, 32.7];
const BETHLEHEM: LL = [35.2, 31.705];
const JERUSALEM: LL = [35.23, 31.78];
const ROME: LL = [12.48, 41.89];
const MORESHETH: LL = [34.92, 31.6]; // Micah's home town (Micah 1:1)
const CAPERNAUM: LL = [35.575, 32.88]; // "I am the bread of life", taught in the synagogue at Capernaum (John 6:59)
// the ridge road south (as in "Before He Was Two", 112 km): Nazareth → En-Gannim → Shechem → Jerusalem → Bethlehem
const RIDGE_ROAD: LL[] = [NAZARETH, [35.3, 32.46], [35.27, 32.21], [35.23, 31.95], JERUSALEM, BETHLEHEM];
// the decree's flight across the Mediterranean (a gentle arc over the sea)
const DECREE_ARC: LL[] = [ROME, [18, 40.2], [24, 37.6], [30, 35.2], [34, 33.4], NAZARETH];

// Herod-era regions (c. 4 BC, after Josephus; borders follow the Jordan and are clipped to the real coastline),
// reused from "Before He Was Two" (scripts/build-regions.mjs there)
const REG = regionsJson as Record<'Galilee' | 'Samaria' | 'Judea' | 'Egypt' | 'Idumea', LL[][]>;
const REGION_COLOR = {Galilee: '#3a86e8', Samaria: '#c0569a', Judea: '#f0a020', Egypt: '#2fb37a', Idumea: '#d4573b'}; // saturated flat fills, as in the references
// name positions sit clear of the town pins (pin labels are drawn ~150 px above each pin)
const REGION_LABEL_AT: Record<keyof typeof REGION_COLOR, LL> = {Galilee: [35.33, 32.57], Samaria: [35.08, 32.34], Judea: [35.0, 31.55], Egypt: [30.9, 29.6], Idumea: [34.95, 31.2]};

// ---------- camera ----------
// 3D: `tilt` pitches the map into an oblique drone angle, `bank` rotates it (lib/camera). The hook, the Micah
// flashback (parchment graticule is flat) and the loop frame stay flat, so the reel still loops seamlessly.
const HOOK: Cam = {lon: 35.25, lat: 32.2, z: 380}; // Nazareth (top) and Bethlehem (bottom) both in frame
const MED: Cam = {lon: 24, lat: 37.2, z: 27, tilt: 34}; // "pagan emperor": the Mediterranean, Rome on the horizon
const JUDEA_PARCH: Cam = {lon: 35.05, lat: 31.68, z: 330};
const ROME_CLOSE: Cam = {lon: 12.6, lat: 41.75, z: 150, tilt: 32};
const DECREE: Cam = {lon: 24, lat: 37.4, z: 30, tilt: 40, bank: -18}; // chase angle: the scroll flies into the distance
const NAZ_CLOSE: Cam = {lon: 35.3, lat: 32.6, z: 420, tilt: 26};
// side-on drone shot of the walk: map banked so the road south runs down-right, the pair walking with it
const WALK: Cam = {lon: 35.27, lat: 32.2, z: 560, tilt: 38, bank: -24};
const BETH_CLOSE: Cam = {lon: 35.2, lat: 31.68, z: 520}; // flat: tilting this night shot at this zoom drops layers in the renderer
const GALILEE: Cam = {lon: 35.45, lat: 32.72, z: 300, tilt: 30, bank: 8};
const MOVES: Move[] = [
	{t0: at('pagan') - 200, t1: at('emperor') + 500, ...MED},
	{t0: at('700', 1) - 150, t1: at('700', 1) + 250, ...JUDEA_PARCH}, // under the cloud wipe
	{t0: at('700', 2) - 150, t1: at('Rome') + 200, ...ROME_CLOSE},
	{t0: at('decree') - 150, t1: at('decree') + 700, ...DECREE},
	{t0: at('lands') - 100, t1: at('Nazareth') + 300, ...NAZ_CLOSE},
	{t0: at('town', 2) - 400, t1: at('Bethlehem', 2), ...HOOK},
	{t0: at('So', 2) - 150, t1: at('So', 2) + 650, ...WALK},
	{t0: at('No') - 200, t1: at('No') + 600, ...BETH_CLOSE},
	{t0: at('30') - 200, t1: at('30') + 700, ...GALILEE},
	{t0: at('Caesar') - 250, t1: at('Caesar') + 300, ...ROME_CLOSE},
	{t0: at('knew') - 150, t1: DURATION_MS - 60, ...HOOK},
];

// the walk draws from "So"#2 to "No" − 300 ms; it enters Samaria ~25 % and Judea ~62 % of the way along
const WALK_SAMARIA = Math.round(F('So', 2) + 0.25 * (F('No', 1, -300) - F('So', 2)));
const WALK_JUDEA = Math.round(F('So', 2) + 0.62 * (F('No', 1, -300) - F('So', 2)));

// parchment only for Micah's prophecy, switched under cloud wipes
const ERAS: [number, number][] = [[F('700', 1), F('700', 2)]];
const WIPES = ERAS.flat();
const parchmentAt = (f: number) => (ERAS.some(([a, b]) => f >= a && f < b) ? 1 : 0);

// music bed: "Imperial Tension to Peace" (Flow Music) cut by tools/music_cut.py with plan
// "24@start,61@Rome-300,116@No-300" (oud → imperial percussion on "Rome" → solo piano on "No room", blooming on
// "House of Bread"). −15.8 LUFS → ×0.123 (−34.0) sits it 18 dB under the voice as it plays in the mix (−16.0).
const MUSIC_VOL = 0.123 * 0.85;
// headroom: the voice file peaks at 0.89, so SFX on loud words clipped the 16-bit mix; voice and music both drop
// 1.4 dB here (same 18 dB gap) and the master gain puts the level back
const VO_VOL = 0.85;

// ---------- sound (earshot kit; [file, ms the sound should PEAK at, volume]) ----------
const PEAK_MS: Record<string, number> = {
	'earshot/flight-1': 1050, 'earshot/flight-2': 535, 'earshot/flight-3': 895, 'earshot/flight-4': 611,
	'earshot/bloom-major': 290, 'earshot/bloom-minor': 290,
};
let flightN = 0;
const flight = (peakMs: number, vol = 0.5): [string, number, number] => {
	const n = (flightN++ % 4) + 1;
	return [`earshot/flight-${n}`, peakMs, Math.min(1, (vol * [0.47, 0.44, 0.52, 0.44][n - 1]) / 0.5)];
};
const SFX: [string, number, number][] = [
	['pop', at('here') + 60, 0.5],
	['pop', at('parents') + 60, 0.5],
	['tick', at('kilometers'), 0.4],
	flight(at('emperor'), 0.55),
	['pop', at('emperor') + 150, 0.45],
	flight(at('700', 1), 0.4), // cloud wipe → parchment
	['earshot/bloom-minor', at('ruler') + 150, 0.55],
	flight(at('700', 2) + 150, 0.6), // whip to Rome
	['earshot/boom-2', at('Rome'), 0.6],
	['pop', at('Rome') + 400, 0.4],
	['earshot/boom-1', at('decree'), 0.7],
	flight(at('decree') + 400, 0.4),
	['pop', at('Nazareth') + 80, 0.5],
	flight(at('town', 2) - 100, 0.45),
	['earshot/bloom-major', at('Bethlehem', 2) + 150, 0.45],
	['tick', at('set') + 300, 0.4],
	flight(at('No') + 200, 0.45),
	['earshot/bloom-minor', at('manger') + 150, 0.5],
	['earshot/bloom-major', at('House', 1) + 150, 0.75],
	flight(at('30') + 300, 0.45),
	['earshot/bloom-major', at('Life') + 150, 0.42],
	flight(at('Caesar'), 0.6),
	flight(at('knew') + 300, 0.6),
	// accents, toward the reference density (35–53 hits/min; this reel ≈ 50): pops when things appear, ticks on chips and the counter
	['tick', at('100') + 100, 0.4], // "100+ KM" chip
	['pop', at('Micah') - 100, 0.45],
	['tick', at('700', 1) + 200, 0.35], // "c. 700 BC"
	['pop', at('Rome') + 120, 0.4], // the coin lands
	['pop', at('Register') - 150, 0.45],
	['pop', at('Even') - 100, 0.45],
	['pop', at('Nazareth') + 180, 0.4], // Joseph and Mary
	['tick', at('David'), 0.4], // "HOUSE OF DAVID"
	['pop', at('Bethlehem', 2) + 30, 0.45],
	['pop', (WALK_SAMARIA / 30) * 1000, 0.35],
	['pop', (WALK_JUDEA / 30) * 1000, 0.35],
	...[0, 1, 2, 3].map((i): [string, number, number] => ['tick', at('So', 2) + 250 + i * 560, 0.25]), // km counter
	['pop', at('baby') - 100, 0.45], // the manger appears
	['pop', at('name') + 200, 0.4], // BETHLEHEM title
	['pop', at('Hebrew'), 0.45],
	['earshot/boom-3', at('House', 1), 0.45], // low hit under "House of Bread"
	['pop', at('30') + 400, 0.4], // Capernaum
];

/** Stands a character/prop upright on the map point; on a tilted map it shrinks with distance (perspective). */
export const Place: React.FC<{cam: Cam; at: LL; children: React.ReactNode; dx?: number; dy?: number}> = ({cam, at: ll, children, dx = 0, dy = 0}) => {
	const p = project(ll[0], ll[1], cam);
	const k = Math.min(1.3, Math.max(0.6, p.s));
	return <div style={{position: 'absolute', left: p.x + dx * k, top: p.y + dy * k, translate: '-50% -100%', scale: String(k), transformOrigin: '50% 100%'}}>{children}</div>;
};

/** Region highlight (fill, white border, 3D lift, glow) with its name, as in the reference reels. */
export const Area: React.FC<{cam: Cam; name: keyof typeof REGION_COLOR; frame: number; start: number; end: number; opacity?: number; label?: boolean}> = ({cam, name, frame, start, end, opacity = 0.5, label = true}) => {
	if (frame < start || frame > end) return null;
	const q = toScreen(REGION_LABEL_AT[name][0], REGION_LABEL_AT[name][1], cam);
	return (
		<>
			<Region cam={cam} rings={REG[name]} color={REGION_COLOR[name]} frame={frame} start={start} end={end} opacity={Math.max(0.9, opacity)} variant="slab" />
			{label ? (
				<div
					style={{
						position: 'absolute',
						left: q.x,
						top: q.y,
						translate: '-50% -50%',
						opacity: win(frame, start + 4, end, 5) * 0.92,
						fontFamily: sans,
						fontWeight: 900,
						fontSize: 34,
						letterSpacing: 6,
						color: 'white',
						textShadow: '0 2px 8px rgba(0,0,0,.85)',
						whiteSpace: 'nowrap',
					}}
				>
					{name.toUpperCase()}
				</div>
			) : null}
		</>
	);
};

/** Small gold pill, e.g. "c. 700 BC" or "HOUSE OF DAVID". */
export const Chip: React.FC<{text: string; x: number; y: number; frame: number; start: number; end: number; color?: string}> = ({text, x, y, frame, start, end, color = '#ffd35c'}) => {
	if (frame < start || frame > end) return null;
	return (
		<div
			style={{
				position: 'absolute',
				left: x,
				top: y,
				translate: '-50% -50%',
				scale: String(pop(frame, start, 8)),
				opacity: win(frame, start, end, 4),
				padding: '8px 22px',
				borderRadius: 999,
				border: `4px solid ${color}`,
				background: 'rgba(20,14,6,.72)',
				fontFamily: sans,
				fontWeight: 900,
				fontSize: 40,
				letterSpacing: 2,
				color,
				whiteSpace: 'nowrap',
				boxShadow: '0 6px 18px rgba(0,0,0,.5)',
			}}
		>
			{text}
		</div>
	);
};

/** Quote card (serif), for Micah 5:2 and John 6:35. */
export const Quote: React.FC<{lines: string[]; y: number; frame: number; start: number; end: number; size?: number}> = ({lines, y, frame, start, end, size = 58}) => {
	if (frame < start || frame > end) return null;
	return (
		<div
			style={{
				position: 'absolute',
				left: 70,
				right: 70,
				top: y,
				opacity: win(frame, start, end, 6),
				translate: `0 ${(1 - ramp(frame, start, start + 10)) * 30}px`,
				textAlign: 'center',
				fontFamily: serif,
				fontWeight: 900,
				fontSize: size,
				lineHeight: 1.15,
				color: '#fff6dc',
				textShadow: '0 4px 18px rgba(0,0,0,.9)',
			}}
		>
			{lines.map((l, i) => (
				<div key={i} style={{opacity: ramp(frame, start + i * 8, start + i * 8 + 8)}}>
					{l}
				</div>
			))}
		</div>
	);
};

/** Expanding rings from Rome: the decree going out to the whole empire. */
const Shockwave: React.FC<{cam: Cam; frame: number; start: number; end: number}> = ({cam, frame, start, end}) => {
	if (frame < start || frame > end) return null;
	const c = toScreen(ROME[0], ROME[1], cam);
	return (
		<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
			{[0, 7, 14].map((d) => {
				const t = Math.max(0, Math.min(1, (frame - start - d) / 26));
				if (t <= 0) return null;
				return <circle key={d} cx={c.x} cy={c.y} r={40 + t * 1100} fill="none" stroke="#ffd35c" strokeWidth={10 * (1 - t) + 2} opacity={(1 - t) * 0.9} />;
			})}
		</svg>
	);
};

export const BethlehemReel: React.FC = () => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const cam = cameraAt(ms, HOOK, MOVES);
	const night = interpolate(frame, [F('No', 1, -200), F('No', 1, 300), F('name', 1, 400), F('name', 1, 900)], [0, 0.42, 0.42, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const nameZoom = frame >= F('name') && frame < F('Born', 2);

	return (
		<AbsoluteFill style={{backgroundColor: '#0b2741', overflow: 'hidden'}}>
			<MapLayer cam={cam} dim={night} parchment={parchmentAt(frame)} />

			{/* REGION HIGHLIGHTS (Herod-era Galilee / Samaria / Judea), drawn first so pins, routes and characters sit on top;
			    on the walk they lift in turn as Joseph and Mary cross them */}
			<Area cam={cam} name="Judea" frame={frame} start={F('here', 1, -80)} end={F('pagan', 1, 200)} />
			<Area cam={cam} name="Galilee" frame={frame} start={F('parents', 1, 50)} end={F('pagan', 1, 200)} />
			<Area cam={cam} name="Judea" frame={frame} start={F('Bethlehem', 1)} end={F('700', 2)} opacity={0.42} />
			<Area cam={cam} name="Galilee" frame={frame} start={F('Nazareth')} end={F('town', 2, -300)} />
			<Area cam={cam} name="Judea" frame={frame} start={F('Bethlehem', 2)} end={F('So', 2, 150)} opacity={0.6} label={false} />
			<Area cam={cam} name="Galilee" frame={frame} start={F('So', 2)} end={F('No', 1, -150)} opacity={0.4} />
			<Area cam={cam} name="Samaria" frame={frame} start={WALK_SAMARIA} end={F('No', 1, -150)} opacity={0.45} />
			<Area cam={cam} name="Judea" frame={frame} start={WALK_JUDEA} end={F('No', 1, -150)} opacity={0.5} />
			<Area cam={cam} name="Galilee" frame={frame} start={F('30', 1, 300)} end={F('Caesar', 1, -250)} opacity={0.42} />

			{/* HOOK: the prophecy's town vs. where the parents lived */}
			<Pin cam={cam} at={BETHLEHEM} label="BETHLEHEM" color="#e0a42a" frame={frame} start={F('here', 1, -80)} end={F('pagan', 1, 200)} />
			<Pin cam={cam} at={NAZARETH} label="NAZARETH" color="#2f7de1" frame={frame} start={F('parents', 1, 50)} end={F('pagan', 1, 200)} />
			<Route cam={cam} path={[NAZARETH, BETHLEHEM]} frame={frame} start={F('over')} drawEnd={F('kilometers')} end={F('pagan', 1, 200)} color="#ff5a4e" />
			<Chip text="100+ KM" x={toScreen(35.62, 32.2, cam).x} y={toScreen(35.62, 32.2, cam).y} frame={frame} start={F('100', 1, 100)} end={F('pagan', 1, 200)} color="#ff7a6e" />

			{/* "…with a pagan emperor": pull out, Rome appears far to the west */}
			<Pin cam={cam} at={ROME} label="ROME" color="#b8322a" frame={frame} start={F('emperor', 1, 100)} end={F('700', 1)} />

			{/* MICAH, ~700 BC, parchment */}
			{frame >= F('700', 1) && frame < F('700', 2) ? (
				<>
					<Pin cam={cam} at={BETHLEHEM} label="BETHLEHEM" color="#a8742a" frame={frame} start={F('700', 1, 300)} end={F('700', 2)} />
					<Place cam={cam} at={MORESHETH} dx={-190} dy={60}>
						<div style={{scale: String(pop(frame, F('Micah', 1, -100), 8))}}>
							<Micah width={250} />
						</div>
					</Place>
					<Chip text="c. 700 BC" x={540} y={330} frame={frame} start={F('700', 1, 200)} end={F('700', 2) - 2} />
					<Quote lines={['“Bethlehem… too small', 'among the clans of Judah…', 'out of you will come a ruler.”']} y={430} frame={frame} start={F('Bethlehem', 1)} end={F('700', 2) - 2} />
				</>
			) : null}

			{/* ROME, ~5 BC: the coin, then the skit */}
			{frame >= F('700', 2) && frame < F('decree', 1, 600) ? (
				<>
					<Chip text="c. 5 BC" x={540} y={330} frame={frame} start={F('later', 1)} end={F('Register') - 2} />
					{frame >= F('Rome', 1, 100) && frame < F('decree', 1, -100) ? (
						// the coin lands big on "Rome", then shrinks to the top for the skit
						<div
							style={{
								position: 'absolute',
								left: 540,
								top: interpolate(frame, [F('Register', 1, -250), F('Register', 1, 50)], [470, 280], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
								translate: '-50% 0',
								scale: String(pop(frame, F('Rome', 1, 100), 9) * interpolate(frame, [F('Register', 1, -250), F('Register', 1, 50)], [1, 0.78], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})),
								transformOrigin: '50% 0',
								rotate: '-6deg',
							}}
						>
							<Coin size={330} />
						</div>
					) : null}
					{frame >= F('Rome', 1, 100) ? (
						// the Via Romana as a stage for the skit; it rises in on "Rome"
						<div style={{position: 'absolute', left: 540, top: 1400, translate: '-50% -100%', opacity: ramp(frame, F('Rome', 1, 100), F('Rome', 1, 400)), scale: String(0.9 + 0.1 * ramp(frame, F('Rome', 1, 100), F('Rome', 1, 400)))}}>
							<RomanRoad width={1060} />
						</div>
					) : null}
					{frame >= F('Register', 1, -200) ? (
						<>
							<div style={{position: 'absolute', left: 330, top: 1300, translate: '-50% -100%', scale: String(pop(frame, F('Register', 1, -200), 8))}}>
								<Augustus width={250} mood={frame >= F('Especially') ? 'happy' : 'neutral'} flip />
							</div>
							<div style={{position: 'absolute', left: 760, top: 1300, translate: '-50% -100%', scale: String(pop(frame, F('Even', 1, -150), 8)), opacity: frame >= F('Even', 1, -150) ? 1 : 0}}>
								<Advisor width={210} flip />
							</div>
						</>
					) : null}
					<SpeechBubble text="Register the whole empire." x={540} y={800} frame={frame} start={F('Register')} end={F('Even') - 2} width={560} />
					<SpeechBubble text="Even the tiny villages?" x={600} y={830} frame={frame} start={F('Even')} end={F('Especially') - 2} tail="right" width={520} />
					<SpeechBubble text="Especially the tiny villages." x={540} y={800} frame={frame} start={F('Especially')} end={F('decree', 1, -100)} width={600} />
					<VerseBadge text="Luke 2:1" frame={frame} start={F('Register')} end={F('decree', 1, 500)} />
				</>
			) : null}

			{/* THE DECREE: shockwave out of Rome, the scroll flies to Nazareth */}
			<Shockwave cam={cam} frame={frame} start={F('decree')} end={F('decree', 1, 1400)} />
			<Route
				cam={cam}
				path={DECREE_ARC}
				frame={frame}
				start={F('decree', 1, 150)}
				drawEnd={F('Nazareth', 1, -100)}
				end={F('Nazareth', 1, 250)}
				color="#ffd35c"
				head={<Decree width={150} />}
			/>

			{/* NAZARETH: Joseph and Mary; the line of David */}
			<Pin cam={cam} at={NAZARETH} label="NAZARETH" color="#2f7de1" frame={frame} start={F('Nazareth', 1, 50)} end={F('town', 2, -300)} />
			{frame >= F('Nazareth', 1, 150) && frame < F('town', 2, -300) ? (
				<Place cam={cam} at={NAZARETH} dy={420}>
					<div style={{display: 'flex', alignItems: 'flex-end', gap: 26, scale: String(pop(frame, F('Nazareth', 1, 150), 8))}}>
						<Joseph width={200} />
						<Mary width={185} />
					</div>
				</Place>
			) : null}
			<VerseBadge text="Luke 2:3" frame={frame} start={F('Everyone')} end={F('family', 1, -100)} />
			<Chip text="♛ HOUSE OF DAVID" x={540} y={560} frame={frame} start={F('David', 1)} end={F('town', 2, -300)} />
			<VerseBadge text="Luke 2:4" frame={frame} start={F('family')} end={F('set', 1, 600)} />

			{/* "David's town? … Bethlehem." */}
			<Pin cam={cam} at={BETHLEHEM} label="BETHLEHEM" color="#e0a42a" frame={frame} start={F('town', 2, 100)} end={F('No', 1, -200)} />
			<Pin cam={cam} at={NAZARETH} label="NAZARETH" color="#2f7de1" frame={frame} start={F('town', 2, 100)} end={F('No', 1, -200)} />
			{frame >= F('Bethlehem', 2) && frame < F('So', 2) ? (
				<Place cam={cam} at={BETHLEHEM} dy={70}>
					<div style={{scale: String(pop(frame, F('Bethlehem', 2), 8))}}>
						<Village width={330} glow={ramp(frame, F('Bethlehem', 2), F('Bethlehem', 2) + 10)} />
					</div>
				</Place>
			) : null}
			<GlowSlam text="Bethlehem" frame={frame} start={F('Bethlehem', 2)} end={F('So', 2) - 2} y={330} size={140} color="#ffc93c" rotate={-3} />

			{/* THE WALK: ridge road south, 112 km (same figure as "Before He Was Two") */}
			<Route
				cam={cam}
				path={RIDGE_ROAD}
				frame={frame}
				start={F('So', 2)}
				drawEnd={F('No', 1, -300)}
				end={F('No', 1, -100)}
				color="#ffd35c"
				head={
					<WalkCycle
						frame={frame}
						width={118}
						fallback={
							<div style={{display: 'flex', alignItems: 'flex-end', gap: 6}}>
								<Joseph width={135} mood="worried" flip />
								<Mary width={125} mood="worried" />
							</div>
						}
					/>
				}
			/>
			<Counter x={830} y={560} to={112} suffix="km" frame={frame} start={F('So', 2)} countEnd={F('No', 1, -300)} end={F('No', 1, -100)} />
			<Chip text="The Bible never mentions a donkey." x={540} y={430} frame={frame} start={F('set', 1, 200)} end={F('No', 1, -150)} color="#e9dcc0" />

			{/* BETHLEHEM at night: no room; the manger (light, never a face) */}
			{frame >= F('No', 1, 200) && frame < F('name', 1, 500) ? (
				<>
					<Place cam={cam} at={BETHLEHEM} dy={-140}>
						<div style={{opacity: 1 - ramp(frame, F('manger', 1, -300), F('manger'))}}>
							<Village width={360} />
						</div>
					</Place>
					{frame >= F('baby', 1, -100) ? (
						<div style={{position: 'absolute', left: 540, top: 1180, translate: '-50% -100%', scale: String(pop(frame, F('baby', 1, -100), 10))}}>
							<div style={{display: 'flex', alignItems: 'flex-end', gap: 0}}>
								<Joseph width={215} mood="happy" />
								<Manger width={300} glow={0.6 + 0.4 * ramp(frame, F('manger'), F('trough'))} />
								<Mary width={205} mood="happy" flip />
							</div>
						</div>
					) : null}
					<LightRays frame={frame} start={F('manger', 1, -200)} end={F('name', 1, 500)} />
					<Chip text="manger = feeding trough" x={540} y={1300} frame={frame} start={F('trough', 1, -100)} end={F('name', 1, 300)} color="#ffe29a" />
					<VerseBadge text="Luke 2:7" frame={frame} start={F('No')} end={F('name', 1, 300)} />
				</>
			) : null}

			{/* THE NAME: Bethlehem → בית לחם → House of Bread */}
			{nameZoom ? (
				<>
					<Pin cam={cam} at={BETHLEHEM} color="#e0a42a" frame={frame} start={F('name', 1, 300)} end={F('Born', 2) - 1} />
					<div
						style={{
							position: 'absolute',
							left: 0,
							right: 0,
							top: 520,
							textAlign: 'center',
							fontFamily: serif,
							fontWeight: 900,
							fontSize: 118,
							letterSpacing: 4,
							color: 'white',
							textShadow: '0 6px 22px rgba(0,0,0,.9)',
							opacity: win(frame, F('name', 1, 200), F('Born', 2), 5),
							scale: String(interpolate(frame, [F('name', 1, 200), F('House', 1)], [0.8, 1.08], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})),
						}}
					>
						BETHLEHEM
					</div>
					{frame >= F('Hebrew') ? (
						<div style={{position: 'absolute', left: 0, right: 0, top: 690, textAlign: 'center', opacity: win(frame, F('Hebrew'), F('Born', 2), 5), scale: String(pop(frame, F('Hebrew'), 9))}}>
							<HebrewWord text="בית לחם" size={150} />
						</div>
					) : null}
					{frame >= F('House', 1, -100) ? (
						<div style={{position: 'absolute', left: 540, top: 1180, translate: '-50% -50%', scale: String(pop(frame, F('House', 1, -100), 9))}}>
							<Bread width={260} />
						</div>
					) : null}
					<GlowSlam text="House of Bread" frame={frame} start={F('House', 1)} end={F('Born', 2) - 2} y={960} size={120} color="#ffc93c" rotate={-3} />
				</>
			) : null}

			{/* BORN IN THE HOUSE OF BREAD … "I am the Bread of Life" (Capernaum) */}
			<Quote lines={['Born in the House of Bread.', 'Laid where animals eat.']} y={470} frame={frame} start={F('Born', 2)} end={F('30') - 2} size={66} />
			<Pin cam={cam} at={CAPERNAUM} label="CAPERNAUM" color="#2f7de1" frame={frame} start={F('30', 1, 400)} end={F('Caesar', 1, -250)} />
			<Quote lines={['“I am the', 'Bread of Life.”']} y={430} frame={frame} start={F('I', 1)} end={F('Caesar', 1, -250)} size={92} />
			<VerseBadge text="John 6:35" frame={frame} start={F('30')} end={F('Caesar', 1, -250)} />

			{/* ROME again: "He never knew—" then the loop */}
			{frame >= F('Caesar') && frame < F('knew', 1, 200) ? (
				<div style={{position: 'absolute', left: 540, top: 1400, translate: '-50% -100%', opacity: win(frame, F('Caesar'), F('knew', 1, 200), 4)}}>
					<RomanRoad width={1060} />
				</div>
			) : null}
			{frame >= F('Caesar') && frame < F('knew', 1, 200) ? (
				<div style={{position: 'absolute', left: 540, top: 1300, translate: '-50% -100%', scale: String(pop(frame, F('Caesar'), 8))}}>
					<Augustus width={270} mood="happy" flip />
				</div>
			) : null}
			<Pin cam={cam} at={ROME} label="ROME" color="#b8322a" frame={frame} start={F('Caesar')} end={F('knew', 1, 200)} />

			{WIPES.map((w) => (
				<CloudWipe key={w} frame={frame} at={w} />
			))}
			<Captions chunks={captions} frame={frame} scrim={Math.max(...WIPES.map((w) => wipeCover(frame, w)))} />
			<Watermark />

			{/* AUDIO: voice, optional music bed (public/music/bethlehem-bed.wav), SFX */}
			<Audio src={staticFile('bethlehem/vo.wav')} volume={VO_VOL} />
			{getStaticFiles().some((f) => f.name === 'music/bethlehem-bed.wav') ? <Audio src={staticFile('music/bethlehem-bed.wav')} volume={MUSIC_VOL} /> : null}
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
