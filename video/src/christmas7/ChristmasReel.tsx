import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {GlobeBorders, GlobeCam, GlobeCircle, GlobeCountries, GlobeMove, GlobePin, GlobeSurface, globeAt, globePoint} from '../components/Globe';
import {CalendarPage, KeyCaptions, Pill, RedSlam, TitleBuild, YearCard} from '../components/Explainer';
import {Watermark} from '../components/Text';
import {pop, win, wobble} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans} from '../lib/fonts';
import manifest from '../cast-manifest.json';
import wordsJson from './words.json';

// "Why 250 million Christians celebrate Christmas on January 7" — told on a 3D globe in the style of the reference
// "only 5 countries" reel. Script and sources: ./script.json. Every graphic is keyed to a spoken word.
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
const captions = buildCaptions(words);
export const DURATION_MS = words[words.length - 1].e + 900;

type LL = [number, number];
const RED = '#e0322b'; // keeps the old (Julian) Christmas: January 7
const BLUE = '#2f7de1'; // switched to the Gregorian calendar
const JULIAN = ['Russia', 'Belarus', 'Serbia', 'Montenegro', 'Macedonia', 'Georgia', 'Kazakhstan', 'Egypt', 'Ethiopia', 'Eritrea'];
const P = {
	moscow: [37.62, 55.75] as LL,
	belgrade: [20.46, 44.82] as LL,
	tbilisi: [44.8, 41.72] as LL,
	addis: [38.75, 9.0] as LL,
	cairo: [31.24, 30.04] as LL,
	bethlehem: [35.2, 31.7] as LL,
	rome: [12.5, 41.9] as LL,
	madrid: [-3.7, 40.4] as LL,
	lisbon: [-10.6, 39.4] as LL, // pin sits just off Lisbon's coast so it clears Spain's
	london: [-0.13, 51.5] as LL,
	kyiv: [30.52, 50.45] as LL,
};

// ---------- globe camera (keyed to the narration) ----------
const START: GlobeCam = {lon: 18, lat: 46, r: 1500};
const WHOLE: GlobeCam = {lon: 38, lat: 36, r: 560};
const MOVES: GlobeMove[] = [
	{t0: 0, t1: 1300, ...WHOLE}, // hook: Europe close-up swings out to the whole Orthodox world
	{t0: at('Why') - 100, t1: at('Bible') + 200, lon: 35.2, lat: 31.0, r: 2600}, // Bethlehem
	{t0: at('But', 1) - 100, t1: at('Rome') + 100, lon: 12.5, lat: 41.2, r: 2600}, // Rome
	{t0: at('Back') - 100, t1: at('calendar,') + 200, lon: 18, lat: 38, r: 1250}, // the Roman world
	{t0: at('There') - 100, t1: at('problem.') + 300, lon: 18, lat: 30, r: 600}, // the whole Earth: a year is one orbit
	{t0: at('By', 2) - 100, t1: at('1582,') + 200, lon: 12.5, lat: 41.4, r: 1900}, // Rome, 1582
	{t0: at('Italy,') - 600, t1: at('Italy,') + 300, lon: 2, lat: 44, r: 1500}, // western Europe
	{t0: at('Britain') - 300, t1: at('Britain') + 400, lon: 2, lat: 48, r: 1400},
	{t0: at('Russia', 1) - 400, t1: at('Russia', 1) + 500, lon: 58, lat: 56, r: 860},
	{t0: at('But', 2), t1: at('Church.', 2) - 100, lon: 40, lat: 55, r: 1100}, // slow push while the question hangs
	{t0: at('Russian') - 150, t1: at('Church.', 2) + 300, lon: 37.6, lat: 54.4, r: 2200}, // Moscow
	{t0: at('Serbia') - 400, t1: at('Serbia') + 300, lon: 33, lat: 36, r: 650}, // the Orthodox world
	{t0: at('Ukraine') - 1200, t1: at('Ukraine') + 200, lon: 31, lat: 48.5, r: 1500},
	{t0: at('twist?') - 300, t1: at('growing.') + 300, ...WHOLE, r: 600},
	{t0: at('From'), t1: DURATION_MS, ...WHOLE, lon: 42, r: 620},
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
let boomN = 0;
const boom = (ms: number, vol: number): [string, number, number] => [`earshot/boom-${(boomN++ % 3) + 1}`, ms, Math.min(1, (vol / 0.6) * 1.41)];
const bloom = (kind: 'major' | 'minor', ms: number, vol: number): [string, number, number] => [`earshot/bloom-${kind}`, ms + 150, Math.min(1, (0.65 * vol) / 0.4)];
const SFX: [string, number, number][] = [
	flight(700, 0.55),
	['pop', at('million') + 50, 0.4],
	['pop', at('celebrate') + 100, 0.45],
	boom(at('January', 1), 0.6),
	bloom('minor', at('Why'), 0.4),
	flight(at('Why') + 300, 0.45),
	['pop', at('Bible') + 50, 0.45],
	flight(at('Rome') - 200, 0.45),
	['pop', at('Rome') + 100, 0.4],
	['tick', at('December', 1) + 60, 0.45],
	flight(at('Back') + 300, 0.4),
	boom(at('Julius'), 0.45),
	['tick', at('11') + 60, 0.45],
	flight(at('Every') + 300, 0.5),
	['tick', at('128') + 60, 0.45],
	flight(at('By', 2) + 200, 0.45),
	boom(at('1582,'), 0.55),
	['tick', at('deleted') + 50, 0.45],
	['tick', at('Thursday,') + 60, 0.4],
	['pop', at('Friday,') + 100, 0.5],
	flight(at('Italy,') - 300, 0.45),
	['pop', at('Italy,') + 60, 0.4],
	['pop', at('Spain,') + 60, 0.4],
	['pop', at('Portugal') + 60, 0.4],
	['pop', at('Britain') + 100, 0.45],
	flight(at('Russia', 1) - 100, 0.5),
	boom(at('1918'), 0.5),
	bloom('minor', at('never', 2) + 100, 0.45),
	boom(at('Russian'), 0.7),
	['pop', at('Church.', 2) + 50, 0.45],
	flight(at('It', 4) + 50, 0.35), // earshot: the church → calendars change at 0:45.17 had no sound
	['pop', at("Caesar's", 3) - 150, 0.4],
	['tick', at('December', 2) + 60, 0.4],
	['pop', at('January', 2) + 60, 0.5],
	flight(at('Serbia') - 100, 0.45), // earshot: the pull-out cut at 0:51.07 had no hit
	['pop', at('Serbia') + 60, 0.4],
	['pop', at('Georgia') + 60, 0.4],
	['pop', at('Ethiopia') + 60, 0.4],
	['pop', at("Egypt's") + 60, 0.4],
	flight(at('Ukraine') - 600, 0.45),
	boom(at('2023,'), 0.45),
	['tick', at('December', 3) + 60, 0.45],
	bloom('minor', at('twist?'), 0.45),
	flight(at('twist?') + 400, 0.45),
	boom(at('2100,'), 0.55),
	['tick', at('leap') + 60, 0.45],
	['tick', at('8th.') + 60, 0.5],
	bloom('major', at('8th.') + 100, 0.5),
];
const MUSIC_VOL = 0.104; // "Imperial Tension to Peace", −15.7 LUFS → 18 dB under the voice (VO_VOL 0.85)
const VO_VOL = 0.85;

const KEYWORDS = new Set(
	'250 christmas january 7th bible rome december 25th caesar\'s julius 11 128 1582 10 gregory deleted thursday friday october 4th 15th italy spain portugal britain 1752 russia 1918 never orthodox serbia georgia ethiopia coptic ukraine 2023 twist growing 2100 leap 8th'.split(' '),
);

const DIMS = manifest as Record<string, number[]>;

/** A prop standing on a globe point (hidden on the far side). */
const OnGlobe: React.FC<{cam: GlobeCam; at: LL; children: React.ReactNode; dy?: number}> = ({cam, at: ll, children, dy = 0}) => {
	const p = globePoint(cam, ll);
	if (!p.visible) return null;
	return <div style={{position: 'absolute', left: p.x, top: p.y + dy, translate: '-50% -100%'}}>{children}</div>;
};

/** One of the owner's PNGs (public/cast/<name>.png) sized by width, standing on (x, y) = its bottom centre, scale-pop in. */
const Cast: React.FC<{name: string; width: number; x: number; y: number; frame: number; start: number; end: number; flip?: boolean; bob?: number}> = ({name, width, x, y, frame, start, end, flip, bob = 0}) => {
	if (frame < start || frame > end) return null;
	const d = DIMS[name] ?? [1, 1];
	return (
		<div style={{position: 'absolute', left: x, top: y + Math.sin(frame / 10) * bob, translate: '-50% -100%', scale: String(pop(frame, start, 8)), opacity: win(frame, start, end, 5), transformOrigin: '50% 100%'}}>
			<Img src={staticFile(`cast/${name}.png`)} style={{display: 'block', width, height: (width * d[1]) / d[0], transform: flip ? 'scaleX(-1)' : undefined, filter: 'drop-shadow(0 12px 16px rgba(0,0,0,.55))'}} />
		</div>
	);
};

/** Blank calendar pages blown across the frame (time slipping / days deleted). */
const FlyingPages: React.FC<{frame: number; start: number; dur: number; fromX?: number; fromY?: number}> = ({frame, start, dur, fromX = -300, fromY = 900}) => {
	if (frame < start || frame > start + dur) return null;
	const t = (frame - start) / dur;
	const d = DIMS.calendar_pages ?? [1400, 760];
	const w = 900;
	return (
		<div style={{position: 'absolute', left: fromX + t * 1500, top: fromY - t * 260, translate: '-50% -50%', rotate: `${-8 + t * 16}deg`, opacity: Math.min(1, t * 6, (1 - t) * 4)}}>
			<Img src={staticFile('cast/calendar_pages.png')} style={{width: w, height: (w * d[1]) / d[0], filter: 'drop-shadow(0 10px 14px rgba(0,0,0,.5))'}} />
		</div>
	);
};

export const ChristmasReel: React.FC = () => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = globeAt(ms, START, MOVES);
	// the Earth spins once while "every 128 years, it slipped a whole day" (time passing), and always drifts a little
	const spin = interpolate(frame, [F('Every'), F('day.', 1, 300)], [0, 360], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (t) => t * t * (3 - 2 * t)});
	const cam: GlobeCam = {...base, lon: base.lon + spin + 0.6 * wobble(frame, 0.02, 3)};
	const dim = Math.max(
		interpolate(frame, [F('But', 2, -200), F('But', 2, 200), F('Russian', 1, -150), F('Russian', 1, 100)], [0, 0.45, 0.45, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
		interpolate(frame, [F('It', 4, -100), F('It', 4, 300), F('Serbia', 1, -300), F('Serbia', 1, 100)], [0, 0.35, 0.35, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
	);

	return (
		<AbsoluteFill style={{background: '#02040a', overflow: 'hidden'}}>
			<GlobeSurface cam={cam} dim={dim} />
			<GlobeBorders cam={cam} opacity={0.22 * (1 - dim)} />

			{/* HOOK: the January-7 world lights up */}
			<GlobeCountries cam={cam} names={JULIAN} color={RED} frame={frame} start={F('celebrate')} end={F('Why', 1, 100)} />
			<GlobePin cam={cam} at={P.moscow} flag="russia" frame={frame} start={F('Christmas', 1)} end={F('Why', 1, 100)} />
			<GlobePin cam={cam} at={P.belgrade} flag="serbia" frame={frame} start={F('Christmas', 1, 120)} end={F('Why', 1, 100)} size={48} />
			<GlobePin cam={cam} at={P.tbilisi} flag="georgia" frame={frame} start={F('Christmas', 1, 240)} end={F('Why', 1, 100)} size={48} />
			<GlobePin cam={cam} at={P.addis} flag="ethiopia" frame={frame} start={F('Christmas', 1, 360)} end={F('Why', 1, 100)} />
			<TitleBuild
				words={[
					{w: '250', at: F('250'), hi: true},
					{w: 'million', at: F('million')},
					{w: 'Christians', at: F('Christians')},
				]}
				frame={frame}
				end={F('Why', 1, -100)}
				y={190}
			/>
			<RedSlam text="Christmas on January 7" frame={frame} start={F('January', 1)} end={F('Why', 1, -100)} y={280} size={96} />

			{/* WHY? No date in the Bible; Rome chose December 25 */}
			<GlobePin cam={cam} at={P.bethlehem} label="Bethlehem" frame={frame} start={F('Bible', 1, -100)} end={F('But', 1, -100)} labelBelow />
			{frame >= F('Bible', 1, -100) && frame < F('But', 1, -100) ? (
				<div style={{position: 'absolute', left: 540, top: 700, translate: '-50% -50%', scale: String(pop(frame, F('Bible', 1, -100), 8)), opacity: win(frame, F('Bible', 1, -100), F('But', 1, -100), 5)}}>
					<Img src={staticFile('cast/bible.png')} style={{width: 460, height: (460 * DIMS.bible[1]) / DIMS.bible[0], filter: 'drop-shadow(0 16px 20px rgba(0,0,0,.6))'}} />
				</div>
			) : null}
			<Pill text="LUKE 2 · MATTHEW 1–2: NO DATE" y={430} frame={frame} start={F('never', 1, -100)} end={F('But', 1, -100)} />
			<GlobePin cam={cam} at={P.rome} label="Rome" frame={frame} start={F('Rome', 1, -100)} end={F('Back', 1, -100)} labelBelow />
			<YearCard year="AD 300s" sub="Rome" frame={frame} start={F('300s,', 1, -100)} end={F('Back', 1, -100)} y={140} />
			<CalendarPage month="DEC" day="25" x={790} y={650} frame={frame} start={F('December', 1, -100)} end={F('Back', 1, -100)} />

			{/* CAESAR'S CALENDAR, 11 MINUTES TOO LONG */}
			<YearCard year="45 BC" sub="Julius Caesar's calendar" frame={frame} start={F('Julius', 1, -100)} end={F('There', 1, -100)} y={140} />
			<Pill text="1 YEAR = 365¼ DAYS" y={430} frame={frame} start={F('calendar,', 1, -100)} end={F('There', 1, -100)} />
			<Cast name="caesar_julius_proud" width={250} x={250} y={1225} frame={frame} start={F('Julius', 1, -150)} end={F('problem.', 1, 100)} />
			<Cast name="caesar_julius_neutral" width={250} x={250} y={1225} frame={frame} start={F('problem.', 1, 100)} end={F('Every', 1, 200)} />
			<Cast name="hourglass" width={200} x={830} y={1215} frame={frame} start={F('11', 1, -100)} end={F('Every', 1, 200)} bob={3} />
			<FlyingPages frame={frame} start={F('slipped', 1, -100)} dur={45} />
			<Pill text="+11 MINUTES A YEAR" y={300} size={56} color="#ff6b5e" frame={frame} start={F('11', 1, -100)} end={F('Every', 1, -100)} />
			<Pill text="1 DAY EVERY 128 YEARS" y={300} size={56} color="#ff6b5e" frame={frame} start={F('128', 1, -100)} end={F('By', 2, -100)} />

			{/* 1582: TEN DAYS DELETED */}
			<YearCard year="1582" sub="Pope Gregory XIII" frame={frame} start={F('1582,', 1, -100)} end={F('Italy,', 1, -400)} y={140} />
			<GlobePin cam={cam} at={P.rome} label="Rome" frame={frame} start={F('1582,', 1)} end={F('Italy,', 1, -400)} labelBelow />
			<Cast name="gregory_neutral" width={260} x={230} y={1225} frame={frame} start={F('Pope', 1, -150)} end={F('deleted', 1, -50)} />
			<Cast name="gregory_tear" width={300} x={230} y={1225} frame={frame} start={F('deleted', 1, -50)} end={F('Italy,', 1, -400)} />
			<FlyingPages frame={frame} start={F('deleted', 1)} dur={40} fromX={200} fromY={1000} />
			<Pill text="10 DAYS OFF" y={430} color="#ff6b5e" frame={frame} start={F('10', 1, -100)} end={F('Thursday,', 1, -100)} />
			<CalendarPage
				month="OCT"
				day="4"
				sub="Thursday → Friday"
				to={{month: 'OCT', day: '15', at: F('Friday,'), color: BLUE}}
				x={680}
				y={660}
				width={300}
				frame={frame}
				start={F('Thursday,', 1, -150)}
				end={F('Italy,', 1, -400)}
			/>

			{/* WHO SWITCHED, AND WHEN */}
			<GlobeCountries cam={cam} names={['Italy']} color={BLUE} frame={frame} start={F('Italy,')} end={F('Russia', 1, -300)} />
			<GlobeCountries cam={cam} names={['Spain']} color={BLUE} frame={frame} start={F('Spain,')} end={F('Russia', 1, -300)} />
			<GlobeCountries cam={cam} names={['Portugal']} color={BLUE} frame={frame} start={F('Portugal')} end={F('Russia', 1, -300)} />
			<GlobePin cam={cam} at={P.rome} flag="italy" frame={frame} start={F('Italy,', 1, 100)} end={F('Russia', 1, -300)} size={50} />
			<GlobePin cam={cam} at={P.madrid} flag="spain" frame={frame} start={F('Spain,', 1, 100)} end={F('Russia', 1, -300)} size={50} />
			<GlobePin cam={cam} at={P.lisbon} flag="portugal" frame={frame} start={F('Portugal', 1, 100)} end={F('Russia', 1, -300)} size={50} />
			<YearCard year="1582" sub="the same day" frame={frame} start={F('Italy,', 1)} end={F('Britain', 1, -150)} y={140} />
			<GlobeCountries cam={cam} names={['United Kingdom']} color={BLUE} frame={frame} start={F('Britain')} end={F('Russia', 1, -300)} />
			<GlobePin cam={cam} at={P.london} flag="uk" frame={frame} start={F('Britain', 1, 150)} end={F('Russia', 1, -300)} size={50} />
			<YearCard year="1752" sub="Britain" frame={frame} start={F('1752.', 1, -100)} end={F('Russia', 1, -300)} y={140} />
			<GlobeCountries cam={cam} names={['Russia']} color={BLUE} frame={frame} start={F('Russia', 1, 100)} end={F('Russian', 1, -100)} />
			<GlobePin cam={cam} at={P.moscow} flag="russia" frame={frame} start={F('Russia', 1, 300)} end={F('Russian', 1, -100)} />
			<YearCard year="1918" sub="after the revolution" frame={frame} start={F('1918', 1, -100)} end={F('But', 2, -100)} y={140} />

			{/* THE OPEN LOOP → THE RUSSIAN ORTHODOX CHURCH */}
			<GlobeCountries cam={cam} names={['Russia']} color={RED} frame={frame} start={F('Russian', 1, -100)} end={F('It', 4, 200)} />
			{frame >= F('Russian', 1, -50) && frame < F('It', 4, 200) ? (
				<OnGlobe cam={cam} at={P.moscow}>
					<div style={{scale: String(pop(frame, F('Russian', 1, -50), 9)), opacity: win(frame, F('Russian', 1, -50), F('It', 4, 200), 5)}}>
						<Img src={staticFile('cast/orthodox_church.png')} style={{display: 'block', width: 320, height: (320 * DIMS.orthodox_church[1]) / DIMS.orthodox_church[0], filter: 'drop-shadow(0 14px 18px rgba(0,0,0,.6))'}} />
					</div>
				</OnGlobe>
			) : null}
			<GlobeCircle cam={cam} at={[P.moscow[0], P.moscow[1] + 0.9]} radius={230} frame={frame} start={F('Church.', 2, -100)} end={F('It', 4, 200)} />
			<Cast name="orthodox_priest" width={190} x={190} y={1225} frame={frame} start={F('Church.', 2, -50)} end={F('It', 4, 200)} />
			<Cast name="caesar_julius_proud" width={210} x={880} y={1225} frame={frame} start={F("Caesar's", 3, -150)} end={F('Serbia', 1, -300)} flip />
			<Pill text="RUSSIAN ORTHODOX CHURCH" y={300} size={46} frame={frame} start={F('Russian', 1)} end={F('It', 4, 200)} />

			{/* ITS DECEMBER 25 = OUR JANUARY 7 */}
			<CalendarPage month="DEC" day="25" sub="old calendar" band="#7a5a2e" x={300} y={660} frame={frame} start={F('December', 2, -150)} end={F('Serbia', 1, -300)} rotate={-6} />
			<CalendarPage month="JAN" day="7" sub="our calendar" x={780} y={660} frame={frame} start={F('January', 2, -150)} end={F('Serbia', 1, -300)} rotate={5} />
			{frame >= F('January', 2, -150) && frame < F('Serbia', 1, -300) ? (
				<div style={{position: 'absolute', left: 540, top: 640, translate: '-50% -50%', fontFamily: sans, fontWeight: 900, fontSize: 90, color: '#ffd23f', textShadow: '0 4px 12px rgba(0,0,0,.9)', scale: String(pop(frame, F('January', 2, -150), 8))}}>→</div>
			) : null}
			<Pill text="+13 DAYS" y={930} size={56} color="#ffd23f" frame={frame} start={F('7th.', 2, -100)} end={F('Serbia', 1, -300)} />

			{/* THE OTHERS */}
			<GlobeCountries cam={cam} names={['Russia', 'Belarus', 'Kazakhstan']} color={RED} frame={frame} start={F('Serbia', 1, -300)} end={F('8th.', 1, 2000)} />
			<GlobeCountries cam={cam} names={['Serbia', 'Montenegro', 'Macedonia']} color={RED} frame={frame} start={F('Serbia')} end={F('8th.', 1, 2000)} />
			<GlobeCountries cam={cam} names={['Georgia']} color={RED} frame={frame} start={F('Georgia')} end={F('8th.', 1, 2000)} />
			<GlobeCountries cam={cam} names={['Ethiopia', 'Eritrea']} color={RED} frame={frame} start={F('Ethiopia')} end={F('8th.', 1, 2000)} />
			<GlobeCountries cam={cam} names={['Egypt']} color={RED} frame={frame} start={F("Egypt's")} end={F('8th.', 1, 2000)} />
			<GlobePin cam={cam} at={P.belgrade} flag="serbia" label="Serbia" frame={frame} start={F('Serbia', 1, 100)} end={F('In', 3, -100)} size={50} />
			<GlobePin cam={cam} at={P.tbilisi} flag="georgia" label="Georgia" frame={frame} start={F('Georgia', 1, 100)} end={F('In', 3, -100)} size={50} />
			<GlobePin cam={cam} at={P.addis} flag="ethiopia" label="Ethiopia" frame={frame} start={F('Ethiopia', 1, 100)} end={F('In', 3, -100)} labelBelow />
			<Cast name="ethiopian_priest" width={250} x={880} y={1225} frame={frame} start={F('Ethiopia', 1, -50)} end={F('In', 3, -100)} />
			<GlobePin cam={cam} at={P.cairo} label="Egypt (Copts)" frame={frame} start={F("Egypt's", 1, 100)} end={F('In', 3, -100)} size={40} labelBelow />

			{/* UKRAINE SWITCHES, 2023 */}
			<YearCard year="2023" sub="Ukraine" frame={frame} start={F('2023,', 1, -100)} end={F('twist?', 1, -800)} y={140} />
			<GlobeCountries cam={cam} names={['Ukraine']} color={BLUE} frame={frame} start={F('Ukraine', 1, 50)} end={F('8th.', 1, 2000)} />
			<GlobePin cam={cam} at={P.kyiv} flag="ukraine" label="Ukraine" frame={frame} start={F('Ukraine', 1, 150)} end={F('twist?', 1, -800)} />
			<CalendarPage month="JAN" day="7" to={{month: 'DEC', day: '25', at: F('December', 3), color: BLUE}} x={820} y={980} width={270} frame={frame} start={F('moved', 1, -100)} end={F('twist?', 1, -800)} rotate={6} />

			{/* THE TWIST: 2100 */}
			<RedSlam text="The twist" frame={frame} start={F('twist?', 1, -100)} end={F('In', 4, -100)} y={150} size={110} />
			<Pill text="+13 DAYS → +14 DAYS" y={330} size={52} color="#ffd23f" frame={frame} start={F('growing.', 1, -150)} end={F('In', 4, -100)} />
			<YearCard year="2100" sub="the old calendar's leap day" frame={frame} start={F('2100,', 1, -100)} end={F('From', 1, -100)} y={140} />
			<Cast name="leap_scroll" width={560} x={540} y={980} frame={frame} start={F('adds', 1, -100)} end={F('From', 1, -100)} />
			<Pill text="FEB 29: OLD CALENDAR ONLY" y={1060} size={42} color="#ffd23f" frame={frame} start={F('leap', 1, -50)} end={F('From', 1, -100)} />
			<CalendarPage month="JAN" day="7" to={{month: 'JAN', day: '8', at: F('8th.', 1, -100), color: RED}} sub="from 2101" subPill="#ffd23f" x={540} y={560} width={300} frame={frame} start={F('Christmas', 3, -150)} end={fr(DURATION_MS) + 10} />

			<KeyCaptions chunks={captions} frame={frame} keywords={KEYWORDS} />
			<Watermark placement="safe" />

			{/* AUDIO */}
			<Audio src={staticFile('christmas7/vo.wav')} volume={VO_VOL} />
			<Audio src={staticFile('music/christmas7-bed.wav')} volume={MUSIC_VOL} />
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
