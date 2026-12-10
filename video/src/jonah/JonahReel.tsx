import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {MapLayer} from '../components/MapLayer';
import {Counter, Pin, Region, Route} from '../components/MapOverlays';
import {Captions, GlowSlam, SerifSlam, SpeechBubble, VerseBadge, Watermark} from '../components/Text';
import {castPick, Citizen, citizenKeys, City, Fish, Jonah, King, Sailor, Ship, Soldier, Ticket} from '../components/Characters';
import {CloudWipe, LightRays, Ripples, Steam, Storm, Wake, wipeCover} from '../components/Effects';
import {cameraAt, Cam, Move, toScreen} from '../lib/camera';
import {pop, ramp, wobble} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import wordsJson from './words.json';
import geo from './geo.json';

const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
const captions = buildCaptions(words);

// the reel ends 1.5 s after the last spoken word (follows the voice-over when it is re-recorded)
export const DURATION_MS = words[words.length - 1].e + 1520;

// ---------- geography ----------
type LL = [number, number];
const NINEVEH: LL = [43.15, 36.36];
const JOPPA: LL = [34.75, 32.05];
const GATH_HEPHER: LL = [35.33, 32.74];
const TARSHISH: LL = [-6.95, 37.26]; // Tartessos region, SW Spain (commonly proposed location)
// Real borders: ancient frontiers cut by Natural Earth 10m coastline, lakes and the Euphrates (tools/geo.py)
const ASSYRIA = geo.assyria as LL[][];
const ISRAEL = geo.israel as LL[][];
const SEA_WEST: LL[] = [
	JOPPA, [32.2, 33.1], [28.0, 34.0], [23.0, 34.6], [18.0, 36.0], [12.6, 37.0], [10.0, 37.8],
	[5.0, 37.6], [0.0, 36.8], [-4.0, 36.2], [-5.6, 35.95], [-6.6, 36.6], TARSHISH,
];
const ROAD_EAST: LL[] = [JOPPA, [35.4, 32.9], [36.3, 33.5], [37.1, 35.2], [37.2, 36.2], [38.0, 36.8], [40.5, 36.9], NINEVEH];

// ---------- camera (every move keyed to narration) ----------
const START: Cam = {lon: 30, lat: 6, z: 11};
const NINEVEH_CLOSE: Cam = {lon: 43.15, lat: 36.0, z: 170};
const BOTH: Cam = {lon: 39.2, lat: 34.3, z: 52};
const MOVES: Move[] = [
	{t0: 0, t1: 950, lon: NINEVEH[0], lat: NINEVEH[1], z: 95},
	{t0: at('Assyria') - 150, t1: at('Assyria') + 700, lon: 42, lat: 35.6, z: 62},
	{t0: at('And', 1), t1: at('Jonah', 1) + 300, lon: 35.6, lat: 33.2, z: 115},
	{t0: at('go', 1) - 250, t1: at('go', 1) + 650, ...BOTH},
	{t0: at('So', 1), t1: at('Joppa') - 50, lon: 34.9, lat: 32.2, z: 150},
	{t0: at('probably') - 120, t1: at('probably') + 700, lon: 18, lat: 35, z: 17.5},
	{t0: at('exact'), t1: at('direction') + 400, lon: 18, lat: 35, z: 19},
	{t0: at('Well'), t1: at('ship') + 400, lon: 32.2, lat: 32.9, z: 150},
	{t0: at('And', 5) - 100, t1: at('go', 2) - 150, ...BOTH},
	{t0: at('walks') - 150, t1: at('walks') + 650, ...NINEVEH_CLOSE},
	{t0: at('book') + 200, t1: DURATION_MS - 900, ...START},
];

// ---------- sound effects (ms) ----------
// Sound effects: earshot kit + the older Jonah film's underwater set (public/sfx/earshot), plus the small
// synthesized pin pops / counter ticks. [file, ms the sound should PEAK at, volume]. PEAK_MS shifts each file so
// its loudest moment lands on the cue (whooshes and thunder build up first). Volumes are set against the voice
// (−15.8 LUFS in the stereo mix; the mono file reads −18.8): whooshes ≈ −8 dB, booms ≈ −7 dB, thunder ≈ −6 dB,
// blooms ≈ −8 dB under it.
const PEAK_MS: Record<string, number> = {
	'earshot/flight-1': 1050, 'earshot/flight-2': 535, 'earshot/flight-3': 895, 'earshot/flight-4': 611,
	'earshot/thunder-1': 442, 'earshot/thunder-2': 424, 'earshot/bloom-major': 290, 'earshot/bloom-minor': 290,
	'earshot/deep-bubbles': 341, 'earshot/deep-gulp': 89,
};
let flightN = 0;
const flight = (peakMs: number, vol: number): [string, number, number] => {
	const n = (flightN++ % 4) + 1;
	return [`earshot/flight-${n}`, peakMs, Math.min(1, (vol * [0.47, 0.44, 0.52, 0.44][n - 1]) / 0.5)];
};
let boomN = 0;
const boom = (ms: number, vol: number): [string, number, number] => [`earshot/boom-${(boomN++ % 3) + 1}`, ms, Math.min(1, (vol / 0.6) * 1.41)];
const bloom = (kind: 'major' | 'minor', ms: number, vol: number): [string, number, number] => [`earshot/bloom-${kind}`, ms + 150, Math.min(1, (0.65 * vol) / 0.4)];
const SFX: [string, number, number][] = [
	flight(275, 0.6),
	flight(at('One') - 150 + 275, 0.55), // cloud wipe → parchment (God's call)
	['pop', at('Nineveh', 1) + 100, 0.5],
	flight(at('Assyria') - 150 + 275, 0.35),
	boom(at('feared'), 0.6),
	flight(at('And', 1) + 275, 0.4),
	['pop', at('Jonah', 1) + 80, 0.5],
	['pop', at('Israel'), 0.4],
	bloom('minor', at('God', 1), 0.35),
	flight(at('So', 1) - 400 + 275, 0.5), // cloud wipe → satellite (Joppa)
	['pop', at('Joppa') + 50, 0.5],
	['pop', at('ticket'), 0.5],
	boom(at('Tarshish', 1), 0.45),
	flight(at('probably') - 150 + 275, 0.7),
	['pop', at('Spain') + 50, 0.5],
	['tick', at('900'), 0.5],
	['tick', at('4'), 0.5],
	boom(at('opposite'), 0.5),
	bloom('minor', at('why'), 0.4),
	flight(at('Well') + 275, 0.5),
	['earshot/thunder-1', at('hits') + 352, 0.87],
	['earshot/thunder-2', at('panic') - 300 + 352, 0.51], // lands before the sailor speaks, not on top of him
	['earshot/deep-plunge', at('do') + 330, 0.93], // thrown overboard
	['earshot/deep-bubbles', at('do') + 330 + 450, 0.48],
	['earshot/deep-gulp', at('swallows') + 20 + 89, 0.35],
	boom(at('three', 1), 0.5),
	['earshot/deep-bubbles', at('spits') - 150, 0.42],
	['earshot/deep-plunge', at('spits') + 60, 0.64], // spat out onto the shore
	bloom('major', at('God', 3), 0.35),
	flight(at('walks') - 550 + 275, 0.55), // cloud wipe → parchment (Nineveh)
	boom(at('overthrown'), 0.7),
	['pop', at('city', 2), 0.4],
	['pop', at('King'), 0.5],
	bloom('major', at('spares'), 0.45),
	flight(at('Jonah', 4) - 530 + 275, 0.5), // cloud wipe → satellite (close-up)
	boom(at('furious'), 0.6),
	bloom('major', at('forgive'), 0.45),
	flight(at('book') + 200 + 275, 0.5),
	bloom('minor', at('question'), 0.4),
];

const STORM = {start: F('storm'), end: F('do', 1, 600)};
// storm bed (earshot rain + wind + waves loops) ≈ 8 dB under the voice, ducked a further 10 dB (×0.316) whenever
// someone is speaking; it swells back in the pauses. SPEAKING[f] = 0..1 per frame, smoothed over ±4 frames.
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

// music bed: tools/music_cut.py cuts "Ancient Map and Sea Storm II" into three sections (oud → strings on the
// storm → piano on the repentance) crossfaded on cue words; −16.6 LUFS → ×0.138 (−33.8) sits it 18 dB under the
// voice as it plays in the stereo mix (−15.8 LUFS).
const MUSIC_VOL = 0.138;

// era switch: full-colour satellite most of the time; the engraved parchment map only for God's call
// (~0:07–0:09) and Nineveh's warning & repentance (~0:41–0:48). Every switch hides under a cloud wipe.
const CLOSE_UP = {start: F('Jonah', 4) - 4, end: F('The', 8)};
const ERAS: [number, number][] = [
	[F('One', 1, 250), F('So', 1)],
	[F('walks', 1, -150), CLOSE_UP.start],
];
const WIPES = ERAS.flat();
const parchmentAt = (f: number) => (ERAS.some(([a, b]) => f >= a && f < b) ? 1 : 0);

// storm scene layout (screen px, camera {32.2, 32.9, z150})
const SHIP = {x: 480, y: 1000};
const SPLASH = {x: 650, y: 1050};
const FISH = {x: 360, y: 1060};
const MOUTH = {x: 640, y: 1070};
const SHORE: LL = [35.0, 32.1]; // spat out on the coast by Joppa; the road east starts here
const SHAKES: [number, number, number][] = [
	[F('hits'), 10, 14],
	[F('overthrown'), 12, 18],
	[F('furious'), 10, 16],
];

const Place: React.FC<{cam: Cam; at: LL; children: React.ReactNode; dx?: number; dy?: number}> = ({cam, at: ll, children, dx = 0, dy = 0}) => {
	const p = toScreen(ll[0], ll[1], cam);
	return <div style={{position: 'absolute', left: p.x + dx, top: p.y + dy, translate: '-50% -100%'}}>{children}</div>;
};

export const JonahReel: React.FC = () => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = cameraAt(ms, START, MOVES);
	// slow "breathing" drift so even holds keep moving (reference: camera never fully still)
	const cam: Cam = {...base, z: base.z * Math.exp(0.012 * Math.sin(frame / 38))};

	const shake = SHAKES.reduce((acc, [s, d, amp]) => {
		if (frame < s || frame > s + d) return acc;
		const k = 1 - (frame - s) / d;
		return {x: acc.x + wobble(frame, 2.1, 1) * amp * k, y: acc.y + wobble(frame, 2.7, 5) * amp * k};
	}, {x: 0, y: 0});

	const closeUp = frame >= CLOSE_UP.start && frame < CLOSE_UP.end;
	// the close-up dissolves back into the (sharp) world map instead of cutting
	const closeK = interpolate(frame, [CLOSE_UP.end - 8, CLOSE_UP.end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const whyDim = interpolate(frame, [F('So', 2), F('why'), F('Well') - 4, F('Well') + 6], [0, 0.45, 0.45, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

	// --- storm/fish scene positions (screen space) ---
	const shipVisible = frame >= F('ship') && frame < F('then', 1);
	const stormK = interpolate(frame, [STORM.start, STORM.start + 10, STORM.end - 10, STORM.end], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const thrown = F('do', 1);
	const jonahOnShip = frame < thrown;
	const throwT = interpolate(frame, [thrown, thrown + 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const swallowed = F('swallows', 1, 40);
	const spit = F('spits');
	const spitT = interpolate(frame, [spit, spit + 12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const fishIn = F('fish', 1, -150);
	const fishK = interpolate(frame, [fishIn, fishIn + 8, F('land') + 10, F('land') + 26], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const shore = toScreen(SHORE[0], SHORE[1], cam);
	const fishOpen = Math.max(
		interpolate(frame, [fishIn + 4, swallowed - 4, swallowed + 2], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
		interpolate(frame, [spit - 6, spit, spit + 8], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
	);

	// --- Nineveh scene ---
	const ninevehScene = frame >= F('walks') && frame < F('Jonah', 4) - 4;
	const repent = F('repents');
	const kneel = ramp(frame, repent, repent + 8);
	const spared = F('spares');
	const crowdMood = frame >= spared ? 'happy' : frame >= repent ? 'sad' : 'worried';
	// the cartoon "kneel" (tilt + squash) is only for the SVG chibis: the PNG cast's sad poses already kneel
	const kingKneel = castPick(['king'], crowdMood) ? 0 : kneel;
	const citizenKneel = (i: number) => (castPick(citizenKeys(i), crowdMood) ? 0 : kneel);

	return (
		<AbsoluteFill style={{backgroundColor: '#0b2741', overflow: 'hidden'}}>
			<AbsoluteFill style={{translate: `${shake.x}px ${shake.y}px`}}>
				<MapLayer cam={cam} dim={closeUp ? 0.35 * closeK : whyDim} blur={closeUp ? 14 * closeK : 0} parchment={parchmentAt(frame)} />

				{!closeUp ? (
					<>
						{/* HOOK: Nineveh + Assyria */}
						<SerifSlam text="Nineveh" frame={frame} start={F('Nineveh', 1, -150)} end={F('Assyria', 1, -100)} y={520} size={200} />
						<Region cam={cam} rings={ASSYRIA} rivers={geo.assyriaRivers as LL[][]} color="#d63a2c" frame={frame} start={F('Assyria', 1, 100)} end={F('And', 1, 400)} />
						<Pin cam={cam} at={NINEVEH} frame={frame} start={F('Nineveh', 1, 100)} end={F('Assyria', 1, -100)} />
						<Pin cam={cam} at={NINEVEH} label="NINEVEH" labelLift={64} frame={frame} start={F('Assyria', 1, -100)} end={F('And', 1, 300)} />
						{[0, 1, 2].map((i) => (
							<Sequence key={i} from={F('feared', 1, 80 + i * 90)} durationInFrames={F('And', 1, 300) - F('feared', 1, 80 + i * 90)} layout="none">
								<Place cam={cam} at={[NINEVEH[0] - 1.6 + i * 1.6, NINEVEH[1] - 1.1]}>
									<div style={{scale: String(pop(frame, F('feared', 1, 80 + i * 90), 7))}}>
										<Soldier width={120} flip={i === 2} />
									</div>
								</Place>
							</Sequence>
						))}

						{/* JONAH + ISRAEL */}
						<Region cam={cam} rings={ISRAEL} rivers={geo.israelRivers as LL[][]} color="#2f7de1" frame={frame} start={F('Israel', 1, 60)} end={F('So', 1, 200)} />
						{frame >= F('Jonah', 1, 60) && frame < F('Joppa', 1, 1200) ? (
							<Place
								cam={cam}
								at={[
									interpolate(frame, [F('goes', 1), F('Joppa')], [GATH_HEPHER[0], JOPPA[0] + 0.12], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
									interpolate(frame, [F('goes', 1), F('Joppa')], [GATH_HEPHER[1], JOPPA[1] + 0.05], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
								]}
							>
								<div style={{scale: String(pop(frame, F('Jonah', 1, 60), 8)), translate: `0 ${frame >= F('goes', 1) && frame < F('Joppa') ? Math.abs(Math.sin(frame / 2.2)) * -14 : 0}px`}}>
									<Jonah width={150} mood={frame >= F('ticket') ? 'happy' : 'neutral'} />
								</div>
							</Place>
						) : null}
						<LightRays frame={frame} start={F('God', 1)} end={F('So', 1, 200)} />
						<Route cam={cam} path={[GATH_HEPHER, NINEVEH]} frame={frame} start={F('go', 1)} drawEnd={F('go', 1, 700)} end={F('So', 1, 150)} color="#ffd35c" />
						<Pin cam={cam} at={JOPPA} label="JOPPA" frame={frame} start={F('Joppa', 1, 60)} end={F('opposite', 1, 1200)} />
						{frame >= F('ticket') && frame < F('probably') ? (
							<div style={{position: 'absolute', left: 540, top: 470, translate: '-50% -50%', scale: String(pop(frame, F('ticket'), 8)), rotate: `${-6 + wobble(frame, 0.15) * 3}deg`, filter: 'drop-shadow(0 14px 18px rgba(0,0,0,.5))'}}>
								<Ticket dest="TARSHISH" stamp={ramp(frame, F('Tarshish', 1), F('Tarshish', 1) + 5)} />
							</div>
						) : null}

						{/* DISTANCE COMPARISON */}
						<Pin cam={cam} at={TARSHISH} label="TARSHISH" sub="(Spain?)" frame={frame} start={F('Spain', 1, 50)} end={F('opposite', 1, 1200)} />
						<Pin cam={cam} at={NINEVEH} label="NINEVEH" frame={frame} start={F('Nineveh', 3, 60)} end={F('opposite', 1, 1200)} />
						<Route cam={cam} path={[JOPPA, NINEVEH]} frame={frame} start={F('about')} drawEnd={F('east')} end={F('opposite', 1, 1200)} color="#5fe08a" />
						<Counter x={Math.min(880, toScreen(39, 29, cam).x)} y={toScreen(39, 29, cam).y} to={900} suffix="km" frame={frame} start={F('900')} countEnd={F('east')} end={F('opposite', 1, 1200)} color="#5fe08a" />
						<Route
							cam={cam}
							path={SEA_WEST}
							frame={frame}
							start={F('Tarshish', 2)}
							drawEnd={F('west', 1, 300)}
							end={F('opposite', 1, 1200)}
							color="#ff5a4e"
							head={<Ship width={110} />}
						/>
						<Counter x={toScreen(14, 30.5, cam).x} y={toScreen(14, 30.5, cam).y} to={4000} suffix="km" frame={frame} start={F('4')} countEnd={F('west', 1, 300)} end={F('opposite', 1, 1200)} color="#ff5a4e" />
						<GlowSlam text="Opposite" sub="direction" frame={frame} start={F('opposite')} end={F('So', 2)} y={330} size={140} color="#ff5a4e" />

						{/* WHY? */}
						<SerifSlam text="Why?" frame={frame} start={F('why')} end={F('Well')} y={640} size={260} />
						{frame >= F('prophet', 2) && frame < F('Well') ? (
							<div style={{position: 'absolute', left: 540, top: 1260, translate: '-50% -100%', scale: String(pop(frame, F('prophet', 2), 8))}}>
								<Jonah width={300} mood="worried" />
							</div>
						) : null}

						{/* SHIP + STORM: open sea west of Joppa (coast on the right, Sinai below), so nothing covers land */}
						{shipVisible ? <Wake frame={frame} x={SHIP.x + 250} y={SHIP.y - 55} strength={0.5 + stormK} length={280} /> : null}
						{shipVisible ? (
							<div
								style={{
									position: 'absolute',
									left: SHIP.x,
									top: SHIP.y + wobble(frame, 0.12 + stormK * 0.2, 2) * (6 + stormK * 22),
									translate: '-50% -100%',
									rotate: `${wobble(frame, 0.1 + stormK * 0.18, 4) * (3 + stormK * 12)}deg`,
									scale: String(pop(frame, F('ship'), 8)),
									transformOrigin: '50% 90%',
								}}
							>
								<Ship width={520}>
									<Sailor width={110} mood={frame >= F('panic') ? 'shout' : 'neutral'} />
									{jonahOnShip ? <Jonah width={110} mood={frame >= F('Throw') ? 'sad' : 'worried'} /> : <div style={{width: 110}} />}
									<Sailor width={110} color="#e0a43a" second flip mood={frame >= F('panic') ? 'worried' : 'neutral'} />
								</Ship>
							</div>
						) : null}
						<Storm frame={frame} start={STORM.start} end={STORM.end} flashes={[F('hits'), F('panic', 1, -300), F('Throw', 1, 200)]} />
						<SpeechBubble text="Who are you?! What have you done?!" x={400} y={560} frame={frame} start={F('Who')} end={F('Jonah', 3)} width={600} />
						<SpeechBubble text="Throw me into the sea." x={600} y={560} frame={frame} start={F('Throw')} end={F('do', 1, 200)} tail="right" width={540} />
						{!jonahOnShip && frame < swallowed ? (
							<div
								style={{
									position: 'absolute',
									left: interpolate(throwT, [0, 1], [SHIP.x, SPLASH.x]),
									top: interpolate(throwT, [0, 0.4, 1], [SHIP.y - 195, SHIP.y - 360, SPLASH.y + 30]),
									translate: '-50% -100%',
									rotate: `${throwT * 300}deg`,
									opacity: interpolate(frame, [thrown + 9, thrown + 12], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
								}}
							>
								<Jonah width={110} mood="worried" />
							</div>
						) : null}
						<Ripples frame={frame} start={thrown + 10} x={SPLASH.x} y={SPLASH.y} />

						{/* GREAT FISH: surfaces in place (rings + fade/scale), sinks the same way */}
						<Ripples frame={frame} start={fishIn} x={FISH.x} y={FISH.y + 60} size={1.8} />
						{fishK > 0 ? (
							<div
								style={{
									position: 'absolute',
									left: FISH.x,
									top: FISH.y + (1 - fishK) * 70,
									translate: '-50% -50%',
									opacity: fishK,
									scale: String(0.55 + 0.45 * fishK),
									rotate: `${wobble(frame, 0.08) * 3}deg`,
								}}
							>
								<Fish width={600} open={fishOpen} style={{transform: 'scaleX(-1)'}} />
							</div>
						) : null}
						<GlowSlam text="3 days" sub="& 3 nights" frame={frame} start={F('three', 1)} end={F('Then', 2)} y={330} size={150} color="#3fa9ff" rotate={3} />
						{frame >= spit && frame < F('go', 2) ? (
							<div
								style={{
									position: 'absolute',
									left: interpolate(spitT, [0, 1], [MOUTH.x, shore.x]),
									top: interpolate(spitT, [0, 0.45, 1], [MOUTH.y, MOUTH.y - 300, shore.y]),
									translate: '-50% -100%',
									rotate: `${(1 - spitT) * 400}deg`,
								}}
							>
								<Jonah width={130} mood={spitT >= 1 ? 'worried' : 'shout'} />
							</div>
						) : null}

						{/* SECOND CALL: walk to Nineveh */}
						<LightRays frame={frame} start={F('God', 3)} end={F('goes', 2, 300)} />
						<Route cam={cam} path={ROAD_EAST} frame={frame} start={F('go', 2)} drawEnd={F('goes', 2, 450)} end={F('walks', 1, 400)} color="#ffd35c" head={<Jonah width={120} mood="neutral" />} />

						{/* NINEVEH: preaching, repentance, mercy */}
						{ninevehScene ? (
							<>
								<LightRays frame={frame} start={spared} end={F('Jonah', 4)} />
								<Place cam={cam} at={NINEVEH} dy={60}>
									<div style={{scale: String(pop(frame, F('walks', 1, 200), 9))}}>
										<City width={440} glow={ramp(frame, spared, spared + 10)} />
									</div>
								</Place>
								{frame >= F('King') ? (
									<div style={{position: 'absolute', left: 540, top: 1150, translate: '-50% -100%', scale: String(pop(frame, F('King'), 8)), rotate: `${kingKneel * -8}deg`}}>
										<King width={150} mood={crowdMood} />
									</div>
								) : null}
								{[4, 5, 0, 1, 2, 3].map((i) => {
									// back row (4, 5) first so the front row overlaps it
									const s = F('city', 2, 30 + i * 70);
									if (frame < s) return null;
									const x = [130, 290, 790, 950, 210, 870][i];
									const y = i < 4 ? 1260 : 1180;
									const k = citizenKneel(i);
									return (
										<div key={i} style={{position: 'absolute', left: x, top: y + k * 22, translate: '-50% -100%', scale: `${pop(frame, s, 7)} ${pop(frame, s, 7) * (1 - k * 0.08)}`, rotate: `${k * (i % 2 ? 9 : -9)}deg`}}>
											<Citizen i={i} width={140} mood={crowdMood} />
										</div>
									);
								})}
								{frame < F('city', 2) ? (
									<div style={{position: 'absolute', left: 250, top: 1240, translate: '-50% -100%', scale: String(pop(frame, F('walks', 1, 300), 8))}}>
										<Jonah width={210} mood={frame >= F('40') ? 'shout' : 'neutral'} />
									</div>
								) : null}
								<SpeechBubble text="40 DAYS... and Nineveh will be overthrown!" x={420} y={760} frame={frame} start={F('40')} end={F('city', 2)} shout width={600} />
								<GlowSlam text="Overthrown" frame={frame} start={F('overthrown')} end={F('city', 2, 300)} y={300} size={120} color="#ff3b30" />
								<GlowSlam text="Spared" frame={frame} start={spared} end={F('Jonah', 4) - 4} y={300} size={150} color="#ffc93c" rotate={-3} />
							</>
						) : null}

						{/* ENDING: back out to the world (same frame as the opening → loop) */}
						<Pin cam={cam} at={NINEVEH} label="NINEVEH" frame={frame} start={F('The', 8)} end={F('question', 1, 600)} />
						<SerifSlam text="?" frame={frame} start={F('question')} end={fr(DURATION_MS) + 5} y={430} size={460} />
					</>
				) : (
					// CLOSE-UP: Jonah is furious
					<div style={{position: 'absolute', inset: 0, opacity: closeK}}>
						<div style={{position: 'absolute', left: 540, top: 1290, translate: '-50% -100%', scale: String(pop(frame, F('Jonah', 4) - 4, 8)), rotate: `${wobble(frame, 0.5) * (frame >= F('furious') && frame < F('because') ? 3 : 0.6)}deg`}}>
							<Jonah width={480} mood={frame >= F('scared', 2) ? 'sad' : 'angry'} />
						</div>
						{/* steam only while "FURIOUS" lands: fades out right after the word, before the scared bubble */}
						<Steam frame={frame} start={F('furious')} end={F('because', 1, 300)} x={540} y={600} />
						<GlowSlam text="Furious" frame={frame} start={F('furious')} end={F('never', 1)} y={280} size={160} color="#ff3b30" />
						{frame >= F('scared', 1) && frame < F('He', 4) ? (
							<div style={{position: 'absolute', left: 760, top: 420, translate: '-50% -50%', scale: String(pop(frame, F('scared', 1), 8))}}>
								<div style={{width: 400, height: 400, borderRadius: '50%', background: 'white', border: '6px solid #2a1c12', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative'}}>
									<City width={260} />
									<svg width={300} height={300} viewBox="0 0 100 100" style={{position: 'absolute', opacity: frame >= F('never', 1) + 3 ? 1 : 0}}>
										<path d="M20 20 L80 80 M80 20 L20 80" stroke="#e63b2e" strokeWidth={10} strokeLinecap="round" />
									</svg>
								</div>
							</div>
						) : null}
						<GlowSlam text="Forgive" frame={frame} start={F('forgive')} end={F('The', 8)} y={300} size={160} color="#ffc93c" rotate={-3} />
					</div>
				)}

				{/* scripture references */}
				<VerseBadge text="Jonah 1:2–3" frame={frame} start={F('God', 1)} end={F('probably')} />
				<VerseBadge text="Jonah 1:4" frame={frame} start={F('storm')} end={F('Who')} />
				<VerseBadge text="Jonah 1:12–15" frame={frame} start={F('Throw')} end={F('then', 1)} />
				<VerseBadge text="Jonah 1:17" frame={frame} start={F('fish')} end={F('Then', 2)} />
				<VerseBadge text="Jonah 2:10" frame={frame} start={F('spits')} end={F('God', 3)} />
				<VerseBadge text="Jonah 3:4" frame={frame} start={F('40')} end={F('overthrown', 1, 600)} />
				<VerseBadge text="Jonah 3:10" frame={frame} start={F('spares')} end={F('Jonah', 4) - 4} />
				<VerseBadge text="Jonah 4:2" frame={frame} start={F('He', 4)} end={F('The', 8)} />
				<VerseBadge text="Jonah 4:11" frame={frame} start={F('asking')} end={fr(DURATION_MS)} />

				{WIPES.map((w) => (
					<CloudWipe key={w} frame={frame} at={w} />
				))}
				<Captions chunks={captions} frame={frame} scrim={Math.max(...WIPES.map((w) => wipeCover(frame, w)))} />
			</AbsoluteFill>
			<Watermark />

			{/* AUDIO: voice, music bed 18 dB under the voice, storm bed, SFX accents */}
			<Audio src={staticFile('jonah/vo.wav')} />
			<Audio src={staticFile('music/jonah-bed.wav')} volume={MUSIC_VOL} />
			{STORM_BED.map(([file, vol]) => (
				<Sequence key={file} from={STORM.start} durationInFrames={STORM.end - STORM.start} layout="none">
					<Audio
						src={staticFile(`sfx/${file}.wav`)}
						loop
						volume={(f) => {
							const g = f + STORM.start; // global frame
							const env = interpolate(g, [STORM.start, STORM.start + 10, STORM.end - 15, STORM.end], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
							return vol * env * (1 - (1 - STORM_DUCK) * (SPEAKING[g] ?? 0));
						}}
					/>
				</Sequence>
			))}
			{SFX.map(([name, t, vol], i) => {
				const start = fr(t - (PEAK_MS[name] ?? 0)); // negative = would start before the reel: trim its head
				return (
					<Sequence key={i} from={Math.max(0, start)} layout="none">
						<Audio src={staticFile(`sfx/${name}.wav`)} volume={vol} trimBefore={start < 0 ? -start : undefined} />
					</Sequence>
				);
			})}
		</AbsoluteFill>
	);
};
