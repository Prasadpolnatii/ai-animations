import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, getStaticFiles, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {MapLayer} from '../components/MapLayer';
import {Pin, Route} from '../components/MapOverlays';
import {Captions, GlowSlam, SpeechBubble, VerseBadge, Watermark} from '../components/Text';
import {Augustus, Herod, Joseph, Mary} from '../components/Characters';
import {Fortress, Magi, Manger, Pig, RomanRoad, Village, WalkCycle} from '../components/Nativity';
import {LightRays} from '../components/Effects';
import {cameraAt, Cam, Move, toScreen} from '../lib/camera';
import {pop, ramp, win} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans} from '../lib/fonts';
import {Area, Chip, Place} from '../bethlehem/BethlehemReel';
import wordsJson from './words.json';

// "The king who was terrified of a baby" (script: ./script.json, voice: Chatterbox + voice "B" EQ).
// Every graphic is keyed to a spoken word: F('word', nth, offsetMs). The last frame equals the first (loop).
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
const captions = buildCaptions(words);

export const DURATION_MS = words[words.length - 1].e + 650;

// ---------- geography ----------
type LL = [number, number];
export const HERODIUM: LL = [35.241, 31.666]; // ~5 km SE of Bethlehem (his fortress-palace and tomb)
export const BETHLEHEM: LL = [35.2, 31.705];
const JERUSALEM: LL = [35.23, 31.78];
const ROME: LL = [12.48, 41.89];
const MAGI_ROUTE: LL[] = [[44.4, 32.5], [41.5, 34.4], [38.6, 35.6], [36.7, 34.6], [35.9, 32.9], JERUSALEM]; // from Babylon, round the Fertile Crescent
const TO_EGYPT: LL[] = [BETHLEHEM, [34.9, 31.55], [34.45, 31.5], [33.6, 31.15], [32.57, 31.04], [31.6, 30.75]]; // Gaza, Pelusium, the Delta

// ---------- camera (3D: tilt/bank, lib/camera) ----------
const OPEN: Cam = {lon: 35.24, lat: 31.64, z: 520, tilt: 32, bank: -8}; // fortress and Bethlehem; first frame = last frame
const JUDEA: Cam = {lon: 35.1, lat: 31.8, z: 230, tilt: 18};
const MED: Cam = {lon: 24, lat: 37.2, z: 27, tilt: 32};
const ROME_CLOSE: Cam = {lon: 12.6, lat: 41.75, z: 150, tilt: 30};
const EAST: Cam = {lon: 39.5, lat: 33.6, z: 62, tilt: 30};
const JERU: Cam = {lon: 35.22, lat: 31.74, z: 520};
const EGYPT: Cam = {lon: 33.4, lat: 31.1, z: 150, tilt: 34, bank: 10};
const MOVES: Move[] = [
	{t0: at('Herod', 1) - 250, t1: at('Herod', 1) + 600, ...JUDEA},
	{t0: at("Rome's") - 150, t1: at("Rome's") + 600, ...MED},
	{t0: at('killed') - 200, t1: at('killed') + 500, ...JUDEA},
	{t0: at('Even') - 200, t1: at('Augustus') + 300, ...ROME_CLOSE},
	{t0: at('wise') - 300, t1: at('wise') + 700, ...EAST},
	{t0: at('scholars') - 200, t1: at('scholars') + 600, ...JERU},
	{t0: at('fortress') - 700, t1: at('fortress'), ...OPEN},
	{t0: at('But') - 200, t1: at('But') + 700, ...EGYPT},
	{t0: at('died', 2) - 300, t1: at('died', 2) + 500, ...OPEN},
	// "He built a mountain…": a slow orbit around the fortress (bank sweeps), then back to the opening frame
	{t0: at('mountain') - 300, t1: at('reason'), ...OPEN, bank: 20, tilt: 34, z: 560},
	{t0: at('baby', 2) - 200, t1: DURATION_MS - 60, ...OPEN},
];

// ---------- sound ([file, ms the sound should PEAK at, volume]) ----------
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
	['earshot/boom-1', at('sons', 1), 0.6],
	['earshot/boom-2', at('terrified'), 0.55],
	flight(at('Herod', 1), 0.5),
	['pop', at('Herod', 1) + 300, 0.45],
	flight(at("Rome's"), 0.45),
	['tick', at('wife'), 0.45],
	['tick', at('two', 1), 0.45],
	['tick', at('third'), 0.45],
	['earshot/boom-3', at('died', 1), 0.45],
	flight(at('Even'), 0.55),
	['pop', at('pig') + 50, 0.5],
	['pop', at('pork') + 300, 0.4],
	flight(at('wise'), 0.5),
	['pop', at('Jews') + 100, 0.4],
	flight(at('scholars'), 0.45),
	['earshot/bloom-minor', at('Bethlehem', 1) + 150, 0.5],
	flight(at('fortress') - 400, 0.45),
	['tick', at('fortress') + 100, 0.4],
	['earshot/boom-1', at('soldiers'), 0.55],
	flight(at('But') + 200, 0.45),
	['pop', at('Egypt') + 100, 0.4],
	['earshot/boom-3', at('died', 2), 0.45],
	flight(at('mountain'), 0.4),
	['earshot/bloom-major', at('baby', 2) + 150, 0.6],
	flight(at('away') + 200, 0.5),
	// accents (reference density ~45 hits/min)
	['pop', at('terrified') - 150, 0.45], // Herod pops in
	['pop', at("Rome's") + 200, 0.4], // ROME pin
	['tick', at('killed') - 100, 0.35], // victims cards
	['tick', at('reportedly') + 60, 0.35], // "reportedly" chip
	['pop', at('Augustus') - 50, 0.4],
	['pop', at('Jews') - 150, 0.4], // JERUSALEM pin
	['tick', at('scholars') + 250, 0.35], // Micah 5:2 chip
	['pop', at('Bethlehem', 1) - 80, 0.45], // the village
	['pop', at('kilometers', 1) + 100, 0.4], // 5 KM
	['pop', at('night') - 100, 0.4], // Egypt lifts
	['tick', at('died', 2) + 150, 0.35], // 4 BC
	['pop', at('baby', 2) - 250, 0.45], // the manger
];

// music bed: "Regal Tension to Hushed Chord" (Flow Music) cut by tools/music_cut.py, plan
// "0@start,24@Even-200,123@sends-300,136@Herod#3-300": cello ostinato (hook, executions) → dry oud groove (Augustus,
// the Magi, Bethlehem) → heavy drums (the order, the escape) → lone cello fading into warm strings on "Herod died…".
// −18.1 LUFS → ×0.1362 puts it 18 dB under the voice as mixed (VO_VOL 0.85).
const MUSIC_VOL = 0.1362;
const VO_VOL = 0.85;

/** The four executions as cards that grey out in turn (no violence: a name, a year, the colour drains). */
const Victims: React.FC<{frame: number; start: number; end: number; marks: number[]}> = ({frame, start, end, marks}) => {
	if (frame < start || frame > end) return null;
	const people = [
		['Mariamne', 'wife', '29 BC'],
		['Alexander', 'son', '7 BC'],
		['Aristobulus', 'son', '7 BC'],
		['Antipater', 'son', '4 BC'],
	];
	return (
		<div style={{position: 'absolute', left: 60, right: 60, top: 470, display: 'flex', justifyContent: 'space-between', opacity: win(frame, start, end, 5)}}>
			{people.map(([name, who, year], i) => {
				const g = ramp(frame, marks[i], marks[i] + 8);
				return (
					<div
						key={name}
						style={{
							width: 232,
							padding: '26px 8px',
							borderRadius: 20,
							background: 'rgba(18,12,8,.9)',
							boxShadow: '0 10px 24px rgba(0,0,0,.55)',
							border: `4px solid rgba(255,211,92,${1 - 0.7 * g})`,
							textAlign: 'center',
							fontFamily: sans,
							color: 'white',
							filter: `grayscale(${g})`,
							opacity: 1 - 0.3 * g,
							scale: String(pop(frame, start + i * 3, 8)),
						}}
					>
						<div style={{fontWeight: 900, fontSize: 36}}>{name}</div>
						<div style={{fontWeight: 700, fontSize: 26, opacity: 0.8}}>{who}</div>
						<div style={{fontWeight: 900, fontSize: 30, color: '#ff6b5e', marginTop: 6}}>{year}</div>
					</div>
				);
			})}
		</div>
	);
};

/** "5 KM": dashed line between the fortress and Bethlehem with a label. */
// The real 5 km is only ~30 px at this zoom, so the fortress is drawn as a callout: offset down-right of its true
// point (it lies south-east of Bethlehem), with a dashed "5 KM" line from the Bethlehem pin to the hill's foot.
const FORT_OFFSET = {x: 200, y: 470};
const fortAt = (cam: Cam) => {
	const p = toScreen(HERODIUM[0], HERODIUM[1], cam);
	return {x: p.x + FORT_OFFSET.x, y: p.y + FORT_OFFSET.y};
};

const FiveKm: React.FC<{cam: Cam; frame: number; start: number; end: number}> = ({cam, frame, start, end}) => {
	if (frame < start || frame > end) return null;
	const f = fortAt(cam);
	const a = {x: f.x - 130, y: f.y - 190}; // the hill's upper-left flank, so the line stays visible
	const b = toScreen(BETHLEHEM[0], BETHLEHEM[1], cam);
	const o = start <= 0 ? 1 : win(frame, start, end, 5);
	return (
		<>
			<svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: o}}>
				<path d={`M${a.x} ${a.y} L${b.x} ${b.y}`} stroke="#ffd35c" strokeWidth={8} strokeDasharray="20 14" strokeLinecap="round" style={{filter: 'drop-shadow(0 3px 6px rgba(0,0,0,.7))'}} />
			</svg>
			<div
				style={{
					position: 'absolute',
					left: (a.x + b.x) / 2 - 110,
					top: (a.y + b.y) / 2,
					translate: '-50% -50%',
					opacity: o,
					padding: '8px 22px',
					borderRadius: 999,
					border: '4px solid #ffd35c',
					background: 'rgba(20,14,6,.78)',
					fontFamily: sans,
					fontWeight: 900,
					fontSize: 46,
					color: '#ffd35c',
				}}
			>
				5 KM
			</div>
		</>
	);
};

export const HerodReel: React.FC = () => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const cam = cameraAt(ms, OPEN, MOVES);
	// the fortress/Bethlehem scene: the opening (from frame 0, no pop, so the loop is seamless), "five kilometers",
	// the order, "died", the orbit and the last frame
	const fortressShot = frame < F('Herod', 1, -100) || (frame >= F('fortress', 1, -500) && frame < F('But', 1, -150)) || frame >= F('died', 2, -250);
	const night = Math.max(
		interpolate(frame, [F('sends', 1, -200), F('sends', 1, 300), F('died', 2, -300), F('died', 2, 200)], [0, 0.5, 0.5, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
		interpolate(frame, [F('Today', 1, -100), F('Today', 1, 400), F('baby', 2, -100), F('baby', 2, 300)], [0, 0.35, 0.35, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
	);
	const dead = ramp(frame, F('died', 2), F('died', 2, 500)) * (1 - ramp(frame, F('baby', 2, 1200), F('away', 1, 300)));

	return (
		<AbsoluteFill style={{backgroundColor: '#0b2741', overflow: 'hidden'}}>
			<MapLayer cam={cam} dim={night} />

			{/* REGION: Judea (Herod's kingdom, with the regions of the Rome reel) */}
			{/* Judea (Herod's kingdom): under every Judea scene; settled from frame 0 so the loop frame matches */}
			<Area cam={cam} name="Judea" frame={frame} start={-30} end={F('Even', 1, -200)} label={frame >= F('Herod', 1, -100)} />
			<Area cam={cam} name="Judea" frame={frame} start={F('scholars', 1, -100)} end={F('But', 1, 150)} label={false} />
			<Area cam={cam} name="Judea" frame={frame} start={F('died', 2, -300)} end={DURATION_MS} label={false} />
			{/* Egypt: lifts as the family heads there by night */}
			<Area cam={cam} name="Egypt" frame={frame} start={F('night', 1, -200)} end={F('died', 2, -300)} label={false} />

			{/* OPENING / FIVE KM / THE ORDER / DIED / THE MOUNTAIN / LAST FRAME: the fortress and tiny Bethlehem */}
			{fortressShot ? (
				<>
					<FiveKm cam={cam} frame={frame} start={0} end={DURATION_MS} />
					<Pin cam={cam} at={BETHLEHEM} label="BETHLEHEM" color="#e0a42a" frame={frame} start={-30} end={1e9} />
					<div style={{position: 'absolute', left: fortAt(cam).x, top: fortAt(cam).y + 40, translate: '-50% -100%'}}>
						<Fortress width={400} dead={dead} />
					</div>
					<div style={{position: 'absolute', left: fortAt(cam).x, top: fortAt(cam).y + 46, translate: '-50% 0', fontFamily: sans, fontWeight: 900, fontSize: 40, letterSpacing: 3, color: 'white', textShadow: '0 3px 10px rgba(0,0,0,.9)', whiteSpace: 'nowrap'}}>
						HEROD&apos;S FORTRESS
					</div>
				</>
			) : null}

			{/* "And he was terrified of a baby." */}
			{frame >= F('terrified', 1, -200) && frame < F('Herod', 1, -100) ? (
				<div style={{position: 'absolute', left: 230, top: 1520, translate: '-50% -100%', scale: String(pop(frame, F('terrified', 1, -200), 8))}}>
					<Herod width={230} mood="worried" />
				</div>
			) : null}

			{/* "Herod the Great. Rome's king of Judea." */}
			{frame >= F('Herod', 1) && frame < F('Even', 1, -200) ? (
				<div style={{position: 'absolute', left: 800, top: 1600, translate: '-50% -100%', scale: String(pop(frame, F('Herod', 1), 8))}}>
					<Herod width={260} mood={frame >= F('killed') ? 'angry' : 'neutral'} />
				</div>
			) : null}
			<GlowSlam text="Herod the Great" frame={frame} start={F('Herod', 1, 100)} end={F("Rome's", 1, -50)} y={330} size={110} color="#ffc93c" rotate={-3} />
			<Pin cam={cam} at={ROME} label="ROME" color="#b8322a" frame={frame} start={F("Rome's", 1, 150)} end={F('killed', 1, 200)} />
			<Victims frame={frame} start={F('killed', 1, -150)} end={F('Even', 1, -200)} marks={[F('wife'), F('two', 1), F('two', 1, 300), F('third')]} />

			{/* ROME: Augustus's joke, the pig */}
			{frame >= F('Even', 1, 100) && frame < F('wise', 1, -200) ? (
				<>
					<div style={{position: 'absolute', left: 540, top: 1400, translate: '-50% -100%', opacity: ramp(frame, F('Even', 1, 100), F('Even', 1, 400))}}>
						<RomanRoad width={1060} />
					</div>
					<div style={{position: 'absolute', left: 360, top: 1300, translate: '-50% -100%', scale: String(pop(frame, F('Augustus', 1, -100), 8))}}>
						<Augustus width={250} mood="happy" flip />
					</div>
					{frame >= F('pig', 1, -150) ? (
						<div style={{position: 'absolute', left: 760, top: 1310, translate: '-50% -100%', scale: String(pop(frame, F('pig', 1, -150), 9))}}>
							<Pig width={frame >= F('pork') ? 225 : 195} />
						</div>
					) : null}
					<SpeechBubble text="I'd rather be Herod's pig than his son." x={540} y={820} frame={frame} start={F("I'd")} end={F('pork', 1, -100)} width={620} />
					<Chip text="reportedly · Macrobius" x={540} y={330} frame={frame} start={F('reportedly')} end={F('wise', 1, -250)} color="#e9dcc0" />
				</>
			) : null}

			{/* THE MAGI: from the east to Jerusalem */}
			<Route cam={cam} path={MAGI_ROUTE} frame={frame} start={F('wise', 1, 200)} drawEnd={F('Jews')} end={F('scholars', 1, 100)} color="#ffd35c" head={<Magi width={330} />} />
			<Pin cam={cam} at={JERUSALEM} label="JERUSALEM" color="#b8322a" frame={frame} start={F('Jews', 1, -200)} end={F('Bethlehem', 1, -200)} />
			<VerseBadge text="Matthew 2:2" frame={frame} start={F('wise')} end={F('scholars', 1, -100)} />

			{/* "His scholars point to one town. Bethlehem." (the Rome reel's prophecy) */}
			<Chip text="Micah 5:2" x={540} y={330} frame={frame} start={F('scholars', 1, 200)} end={F('fortress', 1, -600)} />
			<Pin cam={cam} at={BETHLEHEM} label="BETHLEHEM" color="#e0a42a" frame={frame} start={F('Bethlehem', 1, -150)} end={F('fortress', 1, -600)} />
			{frame >= F('Bethlehem', 1, -100) && frame < F('fortress', 1, -600) ? (
				<Place cam={cam} at={BETHLEHEM} dy={60}>
					<div style={{scale: String(pop(frame, F('Bethlehem', 1, -100), 8))}}>
						<Village width={300} glow={ramp(frame, F('Bethlehem', 1), F('Bethlehem', 1) + 10)} />
					</div>
				</Place>
			) : null}

			{/* THE ORDER: Bethlehem dims, a red ring; nothing else is shown */}
			{frame >= F('sends', 1, -100) && frame < F('But', 1, -150) ? (
				<>
					<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
						{(() => {
							const b = toScreen(BETHLEHEM[0], BETHLEHEM[1], cam);
							const r = 120 + 10 * Math.sin(frame / 4);
							return <circle cx={b.x} cy={b.y} r={r} fill="rgba(200,30,30,.12)" stroke="#e23b2e" strokeWidth={6} opacity={win(frame, F('sends', 1, -100), F('But', 1, -150), 6)} />;
						})()}
					</svg>
					<div style={{position: 'absolute', left: 230, top: 1560, translate: '-50% -100%', scale: String(pop(frame, F('sends', 1, -100), 8))}}>
						<Herod width={240} mood="angry" />
					</div>
					<VerseBadge text="Matthew 2:16" frame={frame} start={F('sends')} end={F('But', 1, -150)} />
				</>
			) : null}

			{/* THE ESCAPE: by night, to Egypt (walk strip mirrored: they head south-west) */}
			<Route
				cam={cam}
				path={TO_EGYPT}
				frame={frame}
				start={F('But', 1, 300)}
				drawEnd={F('Egypt', 1, 300)}
				end={F('died', 2, -300)}
				color="#bfe3ff"
				head={
					<WalkCycle
						frame={frame}
						width={110}
						prefix="walk_egypt"
						flip
						fallback={
							<div style={{display: 'flex', alignItems: 'flex-end', gap: 4, transform: 'scaleX(-1)'}}>
								<Joseph width={95} mood="worried" />
								<Mary width={88} mood="neutral" />
							</div>
						}
					/>
				}
			/>
			<Pin cam={cam} at={[31.6, 30.75]} label="EGYPT" color="#2f7de1" frame={frame} start={F('Egypt', 1, -100)} end={F('died', 2, -300)} />
			<VerseBadge text="Matthew 2:14" frame={frame} start={F('But')} end={F('died', 2, -300)} />

			{/* HEROD DIED: the fortress greys out */}
			<Chip text="4 BC" x={540} y={330} frame={frame} start={F('died', 2, 100)} end={F('mountain', 1, -200)} />
			<VerseBadge text="Matthew 2:19" frame={frame} start={F('died', 2)} end={F('mountain', 1, -200)} />

			{/* "…for one reason. A baby born five kilometers away." */}
			{frame >= F('baby', 2, -300) && frame < F('away', 1, 600) ? (
				<>
					<LightRays frame={frame} start={F('baby', 2, -300)} end={F('away', 1, 600)} />
					<Place cam={cam} at={BETHLEHEM} dx={-200} dy={60}>
						<div style={{scale: String(pop(frame, F('baby', 2, -300), 9)), opacity: 1 - ramp(frame, F('away', 1, 200), F('away', 1, 600))}}>
							<Manger width={240} glow={1} />
						</div>
					</Place>
				</>
			) : null}

			<Captions chunks={captions} frame={frame} />
			<Watermark />

			{/* AUDIO */}
			<Audio src={staticFile('herod/vo.wav')} volume={VO_VOL} />
			{getStaticFiles().some((f) => f.name === 'music/herod-bed.wav') ? <Audio src={staticFile('music/herod-bed.wav')} volume={MUSIC_VOL} /> : null}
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
