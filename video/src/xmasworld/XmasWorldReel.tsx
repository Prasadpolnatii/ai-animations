import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {GlobeBorders, GlobeCam, GlobeCountries, GlobeSurface, globePoint} from '../components/Globe';
import {KeyCaptions} from '../components/Explainer';
import {Watermark} from '../components/Text';
import {NumberBox, OneWord, YearBadge} from '../components/RefFx';
import {CountUp} from '../components/DocFx';
import {camAt, EndDot, Fade, FollowButton, LL, shot, ShotMove} from '../components/LostSeries';
import {Burst, ChristmasWave, DateLine, Fireworks, Place, reachHour, ReachedPlaces, TzStripes} from '../components/XmasFx';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans, serif} from '../lib/fonts';
import {Cue, cueSheet, planMix, SfxMeta, Stem} from '../lib/sfxMix';
import {MixAudio} from '../components/MixAudio';
import wordsJson from './words.json';
import sfxMeta from '../../public/sfx/lufs20/meta.json';
import {Vignette} from '../thomas/fx';
import {Art} from '../letters/parts';
import {GOLD, KindTag} from '../apostles/parts';

// "Where does Christmas start, and where does it end?" — inspired by the owner's reference (first/last country to
// celebrate Christmas), in our globe style: real time-zone polygons, the real date line, a gold wave that fills
// the land as local midnight arrives, fireworks, art cut-outs, a Bethlehem beat and Luke 2:10. Sources: ./script.json.
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
export const DURATION_MS = words[words.length - 1].e + 1700;
const HOOK_END = at('Every') - 150;
const captions = buildCaptions(words).filter((c) => c.s >= HOOK_END - 50);
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const endOf = (word: string, nth = 1) => {
	const s = at(word, nth);
	return words.find((w) => w.s === s)!.e;
};

const P = {
	kiritimati: [-157.4, 1.87] as LL,
	bethlehem: [35.2, 31.7] as LL,
	amSamoa: [-170.7, -14.3] as LL,
	samoa: [-171.75, -13.85] as LL,
	upoluEast: [-171.4, -14.03] as LL, // closest coasts (≈70 km)
	tutuilaWest: [-170.84, -14.33] as LL,
};

// ---------- countries (3D names) and cities (markers) that light up as Christmas reaches them ----------
const PLACES: (Place & {h: number})[] = (
	[
		['NEW ZEALAND', 'New Zealand', [172.5, -41.8]],
		['AUSTRALIA', 'Australia', [134, -25]],
		['JAPAN', 'Japan', [138.5, 36.8]],
		['CHINA', 'China', [103, 34]],
		['PHILIPPINES', 'Philippines', [122.5, 12]],
		['INDONESIA', 'Indonesia', [114, -1.5]],
		['INDIA', 'India', [78.5, 22]],
		['RUSSIA', 'Russia', [96, 62]],
		['SAUDI ARABIA', 'Saudi Arabia', [49, 21]],
		['TURKEY', 'Turkey', [35, 39]],
		['EGYPT', 'Egypt', [28.3, 26.4]],
		['KENYA', 'Kenya', [37.9, 0.3]],
		['SOUTH AFRICA', 'South Africa', [24, -30]],
		['GERMANY', 'Germany', [10.4, 51]],
		['ITALY', 'Italy', [12.6, 42.8]],
		['FRANCE', 'France', [2.4, 46.6]],
		['SPAIN', 'Spain', [-3.7, 40.2]],
		['NIGERIA', 'Nigeria', [8, 9.6]],
		['UK', 'United Kingdom', [-2, 53.3]],
		['BRAZIL', 'Brazil', [-51, -10]],
		['ARGENTINA', 'Argentina', [-64.5, -34]],
		['USA', 'United States of America', [-98.5, 39.5]],
		['CANADA', 'Canada', [-104, 57]],
		['MEXICO', 'Mexico', [-102, 23.5]],
	] as [string, string, LL][]
)
	.map(([name, country, ll]): Place => ({name, country, at: ll, kind: 'country'}))
	.concat(
		(
			[
				['Sydney', [151.2, -33.87]],
				['Tokyo', [139.7, 35.68]],
				['Beijing', [116.4, 39.9]],
				['Manila', [120.98, 14.6]],
				['Delhi', [77.2, 28.6]],
				['Rome', [12.5, 41.9]],
				['London', [-0.13, 51.5]],
				['Rio', [-43.2, -22.9]],
				['New York', [-74, 40.7]],
				['Los Angeles', [-118.24, 34.05]],
			] as [string, LL][]
		).map(([name, ll]): Place => ({name, at: ll, kind: 'city'})),
	)
	.map((pl) => ({...pl, h: reachHour(pl.at)}));

// ---------- the Christmas clock: hours after the first midnight (Kiritimati, UTC+14) ----------
const HOURS: [number, number][] = [
	[0, -1],
	[at('midnight', 2), -1],
	[at('midnight', 2) + 300, 0], // Kiritimati, UTC+14
	[at('Then'), 0.4],
	[at('New', 2), 1], // New Zealand (NZDT, UTC+13)
	[at('Australia,'), 3], // Sydney (AEDT, UTC+11)
	[at('Asia,'), 6], // China, UTC+8
	[at('Bethlehem'), 12], // UTC+2
	[at('Europe,'), 13], // UTC+1
	[at('Atlantic,'), 15],
	[at('Americas.'), 19], // UTC-5
	[at('Americas.') + 900, 22], // UTC-8
	[at('Samoa.'), 25], // American Samoa, UTC-11
];
const hoursAt = (ms: number) => {
	for (let i = 1; i < HOURS.length; i++) if (ms <= HOURS[i][0]) return interpolate(ms, [HOURS[i - 1][0], HOURS[i][0]], [HOURS[i - 1][1], HOURS[i][1]], K);
	return 25;
};

// ---------- camera ----------
const GLOBE = (lon: number, lat = 8, r = 520): ReturnType<typeof shot> => shot([lon, lat], r, 0, 900);
const START = GLOBE(175, 5, 470);
const MOVES: ShotMove[] = [
	{t0: at('Every') - 200, t1: at('Line') + 300, ...GLOBE(180, 0, 620)}, // the date line
	{t0: at('But') - 100, t1: at('zigzags') + 200, ...shot([-163, -4], 2600, 10, 900)}, // the zigzag around Kiribati
	{t0: at('And', 3) - 60, t1: at('here,') + 200, ...shot(P.kiritimati, 9000, 20, 800)}, // first midnight
	{t0: at('Then') - 300, t1: at('Then') + 900, ...GLOBE(165, -25, 640)}, // NZ, Australia
	{t0: at('Zealand,'), t1: at('Asia,') + 300, ...GLOBE(115, 5, 560)}, // Asia
	{t0: at('12') - 100, t1: at('Bethlehem') + 300, ...shot(P.bethlehem, 2600, 18, 820)}, // Bethlehem
	{t0: at('Then', 2) - 100, t1: at('Atlantic,') + 200, ...GLOBE(0, 30, 560)}, // Europe, the Atlantic
	{t0: at('Atlantic,') + 200, t1: at('Americas.') + 500, ...GLOBE(-85, 20, 560)}, // the Americas
	{t0: at('And', 7) - 60, t1: at('And', 7) + 1300, ...shot(P.amSamoa, 9000, 22, 560)}, // the last place
	{t0: at('But', 2) - 60, t1: at('away,') + 200, ...shot([-171.3, -14.1], 18000, 26, 640)}, // the two Samoas
	{t0: at('From') - 380, t1: at('From') + 900, ...GLOBE(20, 10, 520)}, // 49 hours: the whole world
	{t0: at('Just', 2) - 100, t1: at('people.'), ...shot([20, 10], 330, 0, 1520)}, // up into the stars
	{t0: at('Where', 2) - 150, t1: at('Where', 2) + 900, ...GLOBE(10, 15, 500)},
];

// ---------- scene cuts and the music's silent drops ----------
const CUTS = [
	HOOK_END,
	at('But') - 100,
	at('And', 3) - 60,
	at('Its') - 20, // after the pause 21.00-21.40 (fireworks)
	at('and', 4) - 100,
	30060, // the pause 30.06-30.58 opens the race west
	at('12') - 100,
	at('Then', 2) - 100,
	at('And', 7) - 60,
	at('But', 2) - 60,
	53680, // measured pause before "From first to last"
	at('Just', 2) - 100,
	61940, // measured pause after "people."
	DURATION_MS - 300,
];
const DROPS: [number, number][] = [[15620, 16040], [41800, 42220], [45270, 45720]];

// ---------- sound (mixing standard). Hits sit in measured silences of the voice (20 ms slices < -45 dBFS). ----------
const CUES: Cue[] = [
	// hook: fireworks over the night globe
	{n: 'crowd-cheer-distant', at: 0, anchor: 'start', db: -20},
	{n: 'fireworks-burst', at: 4240, anchor: 'start', db: -14, cap: 360}, // silence 4.24-4.60
	// the date line
	{n: 'swoosh-flyby', at: at('Every') - 120},
	{n: 'sleigh-shimmer', at: 8700, anchor: 'start', db: -14, cap: 200}, // silence 8.70-8.90
	{n: 'radar-sweep', at: 13400, anchor: 'start', db: -14, cap: 300}, // silence 13.40-13.70, before "it zigzags"
	// the first Christmas midnight: Kiritimati
	{n: 'clock-countdown-chime', at: 19100, db: -10}, // chime peaks in the silence 19.02-19.34
	{n: 'sea-shore', at: at('And', 3) - 20, anchor: 'start', db: -20},
	{n: 'fireworks-burst', at: 21000, anchor: 'start', db: -14, cap: 400}, // silence 21.00-21.40
	{n: 'pin-drop-tick', at: 23690, anchor: 'start', db: -9}, // silence 23.68-24.02: 1777
	...(['London,', 'Banana,', 'Poland.'] as string[]).map((w): Cue => ({n: 'bubble-pop', at: at(w) + 30, db: -10, cap: 260})),
	// the race west
	{n: 'sleigh-shimmer', at: 30080, anchor: 'start', db: -14, cap: 440}, // silence 30.06-30.58
	{n: 'crowd-cheer-distant', at: at('New', 2) - 50, anchor: 'start', db: -20},
	// Bethlehem
	{n: 'church-bell', at: at('Bethlehem') + 600, db: -14, cap: 1500},
	{n: 'choir-swell', at: at('12') - 50, anchor: 'start', db: -20},
	// Europe, the Atlantic, the Americas
	{n: 'sleigh-shimmer', at: at('Then', 2) - 80},
	{n: 'church-bell', at: at('Americas.') + 400, db: -14, cap: 1000},
	// the last place: American Samoa
	{n: 'sea-shore', at: at('And', 7) - 20, anchor: 'start', db: -20},
	// (the burst after "American Samoa." lands in the silent drop: picture only)
	// the twist: Samoa skipped a day
	{n: 'pin-drop-tick', at: 46780, anchor: 'start', db: -9}, // silence 46.76-47.12
	{n: 'number-stamp', at: 50470, anchor: 'start', db: -10, cap: 240}, // silence 50.46-50.72: 2011
	// 49 hours, the whole world gold
	{n: 'sleigh-shimmer', at: 53700, anchor: 'start', db: -13, cap: 450},
	// the angel
	{n: 'choir-swell', at: at('Just', 2) - 50, anchor: 'start', db: -20},
	{n: 'holy-flash', at: 57780, anchor: 'start', db: -14, cap: 380}, // silence 57.76-58.18
	// comment your country
	{n: 'fireworks-burst', at: 61960, anchor: 'start', db: -14, cap: 460}, // silence 61.94-62.44
	{n: 'bubble-pop', at: at('Comment') - 90, db: -10, cap: 260},
	{n: 'ui-pop-click', at: at('follow') + 420, db: -10},
];
export const CLIPS = planMix({cues: CUES, meta: sfxMeta as Record<string, SfxMeta>, cuts: CUTS, drops: DROPS, durationMs: DURATION_MS});
export const AUDIO_CUES = cueSheet(CLIPS, CUTS, DROPS, DURATION_MS);
const KEYWORDS = new Set("christmas first last international date line midnight west zone straight zigzags islands kiritimati kiribati island captain cook eve 1777 london banana poland new zealand australia asia 12 hours bethlehem began europe atlantic americas american samoa twist 70 kilometers day earlier 2011 skipped 49 planet angel good news joy people country follow".split(' '));

/** Big neon word (hook). */
const Neon: React.FC<{text: string; frame: number; start: number; end: number; color: string; y: number; rot?: number}> = ({text, frame, start, end, color, y, rot = -4}) => {
	if (frame < start || frame > end) return null;
	const s = interpolate(frame, [start, start + 4, start + 8], [2.2, 0.92, 1], K);
	const o = Math.min(interpolate(frame, [start, start + 3], [0, 1], K), interpolate(frame, [end - 5, end], [1, 0], K));
	const flick = frame - start < 10 && (frame - start) % 3 === 1 ? 0.6 : 1;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', opacity: o * flick, rotate: `${rot}deg`, scale: String(s), fontFamily: sans, fontWeight: 900, fontSize: 150, letterSpacing: 6, color: 'white', WebkitTextStroke: `4px ${color}`, textShadow: `0 0 18px ${color}, 0 0 50px ${color}, 0 0 90px ${color}`}}>
			{text}
		</div>
	);
};

/** "HOUR +n" counter during the race west. */
const HourCounter: React.FC<{frame: number; start: number; end: number; hours: number}> = ({frame, start, end, hours}) => {
	if (frame < start || frame > end) return null;
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	return (
		<div style={{position: 'absolute', right: 50, top: 190, opacity: o, padding: '10px 22px', borderRadius: 14, background: 'rgba(8,12,22,.82)', border: `3px solid ${GOLD}`, fontFamily: sans, fontWeight: 900, fontSize: 40, color: 'white', whiteSpace: 'nowrap', boxShadow: '0 0 30px rgba(255,201,60,.35)'}}>
			⏱ <span style={{color: GOLD}}>+{Math.max(0, Math.floor(hours))}</span> HOURS
		</div>
	);
};

/** December 2011 in Samoa: the 30th never happened. */
const SkippedDay: React.FC<{frame: number; start: number; end: number}> = ({frame, start, end}) => {
	if (frame < start || frame > end) return null;
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	const x = interpolate(frame, [start + 10, start + 18], [0, 1], K);
	const cell = (d: string, cross?: boolean) => (
		<div style={{position: 'relative', width: 150, height: 150, borderRadius: 14, background: cross ? '#fff4f4' : 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 900, fontSize: 80, color: cross ? '#b9b9b9' : '#1d1d1d', boxShadow: '0 8px 0 rgba(0,0,0,.25)'}}>
			{d}
			{cross ? (
				<svg width={150} height={150} style={{position: 'absolute', inset: 0}}>
					<line x1={20} y1={20} x2={20 + 110 * x} y2={20 + 110 * x} stroke="#e8242f" strokeWidth={14} strokeLinecap="round" />
					<line x1={130} y1={20} x2={130 - 110 * x} y2={20 + 110 * x} stroke="#e8242f" strokeWidth={14} strokeLinecap="round" />
				</svg>
			) : null}
		</div>
	);
	return (
		<div style={{position: 'absolute', left: 540, top: 250, translate: '-50% 0', opacity: o, padding: '18px 22px 24px', borderRadius: 22, background: 'rgba(8,12,22,.88)', border: `4px solid ${GOLD}`}}>
			<div style={{textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 40, letterSpacing: 4, color: GOLD, marginBottom: 14}}>SAMOA · DECEMBER 2011</div>
			<div style={{display: 'flex', gap: 16}}>
				{cell('29')}
				{cell('30', true)}
				{cell('31')}
			</div>
		</div>
	);
};

export const XmasWorldReel: React.FC<{stems?: Stem}> = ({stems = 'all'}) => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = camAt(ms, START, MOVES);
	// the hook turns the globe slowly; the spin eases back to zero on the way to the date line so later shots hit their targets
	const spin = interpolate(ms, [0, HOOK_END, at('Line') + 300], [0, -16, 0], K) + interpolate(ms, [at('Where', 2) + 900, DURATION_MS], [0, -10], K);
	const cam: GlobeCam = {...base, lon: base.lon + spin};
	const hours = hoursAt(ms);
	const END = fr(DURATION_MS) + 10;

	const B = {
		line: F('Every', 1, -150),
		zig: F('But', 1, -100),
		first: F('And', 3, -60),
		name: F('Its', 1, -100),
		vill: F('and', 4, -100),
		race: F('Then', 1, -100),
		beth: F('12', 1, -100),
		west: F('Then', 2, -100),
		last: F('And', 7, -60),
		twist: F('But', 2, -60),
		h49: fr(53680),
		angel: F('Just', 2, -100),
		outro: fr(61940),
	};
	const night = Math.max(interpolate(frame, [0, B.line], [0.55, 0.3], K), Math.min(interpolate(frame, [B.angel - 6, B.angel + 6], [0.3, 0.85], K), interpolate(frame, [B.outro - 6, B.outro + 6], [0.85, 0.3], K)));
	const heavenGlow = Math.min(interpolate(frame, [B.angel, B.angel + 18], [0, 1], K), interpolate(frame, [B.outro - 6, B.outro + 8], [1, 0], K));
	const at2 = (ll: LL) => globePoint(cam, ll);

	// fireworks: hook, each arrival, outro
	const bursts: Burst[] = [
		{f: 8, x: 260, y: 520}, {f: 20, x: 820, y: 430}, {f: 36, x: 540, y: 300, size: 190}, {f: 60, x: 300, y: 760}, {f: 84, x: 800, y: 700},
		{f: fr(4240) + 6, x: 540, y: 380, size: 200},
		{f: F('here,', 1, 100), x: 420, y: 560}, {f: F('Kiritimati', 1, 200), x: 700, y: 480, size: 180}, {f: fr(21000) + 6, x: 540, y: 420, size: 210},
		{f: F('New', 2, 0), x: at2([174.8, -41.3]).x, y: at2([174.8, -41.3]).y - 60, size: 120},
		{f: F('Australia,', 1, 0), x: at2([151.2, -33.9]).x, y: at2([151.2, -33.9]).y - 60, size: 130},
		{f: F('Asia,', 1, 0), x: at2([116.4, 39.9]).x, y: at2([116.4, 39.9]).y - 60, size: 130},
		{f: F('Bethlehem', 1, 200), x: 540, y: 420, size: 200},
		{f: F('Europe,', 1, 0), x: at2([2.35, 48.85]).x, y: at2([2.35, 48.85]).y - 60, size: 130},
		{f: F('Americas.', 1, 0), x: at2([-74, 40.7]).x, y: at2([-74, 40.7]).y - 60, size: 130},
		{f: fr(endOf('Samoa.')) + 6, x: 540, y: 420, size: 220},
		{f: B.h49 + 6, x: 300, y: 420}, {f: B.h49 + 14, x: 780, y: 360}, {f: B.h49 + 24, x: 540, y: 520},
		{f: B.outro + 4, x: 300, y: 460}, {f: B.outro + 12, x: 780, y: 400, size: 190}, {f: B.outro + 24, x: 540, y: 300}, {f: B.outro + 40, x: 260, y: 360},
	];

	return (
		<AbsoluteFill style={{background: '#02040a'}}>
			<GlobeSurface cam={cam} dim={night} stars />
			<GlobeBorders cam={cam} opacity={0.16} />
			<div style={{position: 'absolute', inset: 0, opacity: heavenGlow, background: 'radial-gradient(ellipse at 50% 18%, rgba(255,236,180,.85), rgba(255,210,120,.25) 35%, transparent 65%)'}} />

			{/* TIME ZONES and the DATE LINE */}
			<TzStripes cam={cam} frame={frame} start={F('time', 1, -200)} end={B.zig + 10} />
			<DateLine cam={cam} frame={frame} start={F('International', 1, -100)} dur={36} end={B.race + 10} />
			<NumberBox text="24 TIME ZONES" sub="MIDNIGHT MOVES WEST" x={540} y={430} frame={frame} start={F('zone', 1, -100)} end={B.zig} rot={-3} size={78} />
			<NumberBox text="NOT STRAIGHT" sub="IT ZIGZAGS AROUND ISLANDS" x={540} y={430} frame={frame} start={F('straight,', 1, -100)} end={B.first} rot={3} size={78} />

			{/* THE CHRISTMAS WAVE */}
			<ChristmasWave cam={cam} hours={hours} colorful />
			<ReachedPlaces
				cam={cam}
				hours={hours}
				places={PLACES}
				frame={frame}
				opacity={
					interpolate(cam.r, [900, 1400], [1, 0], K) *
					Math.max(
						Math.min(interpolate(frame, [B.race, B.race + 8], [0, 1], K), interpolate(frame, [B.last - 6, B.last + 4], [1, 0], K)),
						Math.min(interpolate(frame, [B.h49, B.h49 + 10], [0, 1], K), interpolate(frame, [B.angel - 6, B.angel + 4], [1, 0], K)),
						interpolate(frame, [B.outro, B.outro + 12], [0, 1], K),
					)
				}
			/>
			<HourCounter frame={frame} start={B.race} end={B.twist} hours={hours} />

			{/* HOOK */}
			<Art name="cw_nativity_star" width={760} x={540} y={1230} frame={frame} start={0} end={B.line + 4} />
			<Neon text="FIRST?" frame={frame} start={F('first,', 1, -60)} end={F('which', 2, -60)} color="#3ddc84" y={380} />
			<Neon text="LAST?" frame={frame} start={F('last?', 1, -60)} end={B.line} color="#ff3b3b" y={380} rot={4} />

			{/* FIRST: Kiritimati */}
			<GlobeCountries cam={cam} names={['Kiribati']} color="#ffc93c" frame={frame} start={F('here,', 1, -200)} end={B.race + 10} opacity={0.95} />
			<Art name="cw_clock_midnight" width={430} x={540} y={1240} frame={frame} start={F('midnight', 2, -200)} end={B.name + 4} />
			<NumberBox text="FIRST CHRISTMAS" sub="ON EARTH" x={540} y={430} frame={frame} start={F('Kiritimati', 1, -60)} end={B.name} rot={-3} size={78} />
			<NumberBox text="“CHRISTMAS ISLAND”" sub="WHAT KIRITIMATI MEANS" x={540} y={430} frame={frame} start={F('means', 1, -60)} end={F('Captain', 1, -60)} rot={2} size={66} />
			<Art name="cw_kiritimati_atoll" width={820} x={540} y={1230} frame={frame} start={B.name + 2} end={F('Captain', 1, -100)} />
			<Art name="cw_cook_ship" width={760} x={540} y={1230} frame={frame} start={F('Captain', 1, -100)} end={B.vill + 4} slideFrom={600} />
			<YearBadge steps={[[F('Eve', 1, -60), '24 DEC 1777']]} frame={frame} end={B.vill} y={430} />
			<Art name="cw_village_signs" width={520} x={540} y={1240} frame={frame} start={B.vill + 2} end={B.race + 4} />
			{(['LONDON', 'BANANA', 'POLAND'] as const).map((v, i) => {
				const t0 = F(['London,', 'Banana,', 'Poland.'][i], 1, -60);
				if (frame < t0 || frame > B.race) return null;
				const s = interpolate(frame, [t0, t0 + 4, t0 + 8], [1.8, 0.94, 1], K);
				return (
					<div key={v} style={{position: 'absolute', left: [240, 540, 840][i], top: 470 + (i % 2) * 90, translate: '-50% 0', scale: String(s), rotate: `${[-5, 3, -2][i]}deg`, padding: '10px 26px', borderRadius: 12, background: '#7a4a1f', border: '4px solid #f1d39a', fontFamily: sans, fontWeight: 900, fontSize: 44, letterSpacing: 2, color: '#fff3d6', boxShadow: '0 8px 0 rgba(0,0,0,.35)', whiteSpace: 'nowrap'}}>
						{v}
					</div>
				);
			})}
			<Fade frame={frame} start={F('villages', 1, 0)} end={B.race} style={{left: 60, top: 640}}>
				<KindTag kind="TRADITION" refText="Kiribati: about 96% Christian (2020 census)" size={21} />
			</Fade>

			{/* the island's label sits above its art */}
			<EndDot cam={cam} at={P.kiritimati} label="KIRITIMATI · UTC+14" frame={frame} start={F('here,', 1, -100)} end={B.race} />

			{/* THE RACE WEST */}
			{(['NEW ZEALAND', 'AUSTRALIA', 'ASIA'] as const).map((v, i) => {
				const t0 = F(['New', 'Australia,', 'Asia,'][i], i === 0 ? 2 : 1, -60);
				const t1 = i < 2 ? F(['Australia,', 'Asia,'][i], 1, -60) : B.beth;
				return <NumberBox key={v} text={v} x={540} y={430} frame={frame} start={t0} end={t1} rot={[-3, 2, -2][i]} size={80} />;
			})}

			{/* BETHLEHEM: twelve hours later */}
			<CountUp to={12} suffix=" HOURS" sub="AFTER KIRITIMATI" frame={frame} start={B.beth} dur={14} end={F('Bethlehem', 1, -60)} x={540} y={430} />
			<EndDot cam={cam} at={P.bethlehem} label="BETHLEHEM" frame={frame} start={F('Bethlehem', 1, -100)} end={B.west} />
			<Art name="cw_bethlehem_church" width={820} x={540} y={1230} frame={frame} start={F('Bethlehem', 1, -150)} end={B.west + 4} />
			<Fade frame={frame} start={F('where', 1, -100)} end={B.west} style={{left: 80, right: 80, top: 400, textAlign: 'center'}}>
				<div style={{fontFamily: serif, fontWeight: 900, fontSize: 64, lineHeight: 1.1, color: 'white', textShadow: '0 0 6px rgba(0,0,0,1), 0 4px 18px rgba(0,0,0,.95)'}}>“she gave birth to her firstborn son”</div>
				<div style={{marginTop: 12}}>
					<KindTag kind="SCRIPTURE" refText="Luke 2:4-7" size={22} />
				</div>
			</Fade>

			{/* EUROPE · ATLANTIC · AMERICAS */}
			{(['EUROPE', 'THE ATLANTIC', 'THE AMERICAS'] as const).map((v, i) => {
				const t0 = F(['Europe,', 'Atlantic,', 'Americas.'][i], 1, -60);
				const t1 = i < 2 ? F(['Atlantic,', 'Americas.'][i], 1, -60) : B.last;
				return <NumberBox key={v} text={v} x={540} y={430} frame={frame} start={t0} end={t1} rot={[2, -3, 3][i]} size={80} />;
			})}
			<Art name="cw_snow_cathedral" width={620} x={540} y={1250} frame={frame} start={F('Europe,', 1, -100)} end={F('Americas.', 1, -100)} />
			<Art name="cw_americas_church" width={620} x={540} y={1250} frame={frame} start={F('Americas.', 1, -100)} end={B.last + 4} />

			{/* LAST: American Samoa */}
			<GlobeCountries cam={cam} names={['American Samoa']} color="#ffc93c" frame={frame} start={F('American', 1, -200)} end={B.h49} opacity={0.95} />
			<GlobeCountries cam={cam} names={['Samoa']} color="#5be3a1" frame={frame} start={F('Samoa', 2, -200)} end={B.h49} opacity={0.9} />
			<NumberBox text="THE LAST CHRISTMAS" sub="TIED WITH NIUE · UTC−11" x={540} y={430} frame={frame} start={F('last', 2, -60)} end={B.twist} rot={-3} size={72} />
			<Art name="cw_american_samoa" width={640} x={540} y={1270} frame={frame} start={F('American', 1, -150)} end={B.twist + 4} />

			<EndDot cam={cam} at={P.amSamoa} label="AMERICAN SAMOA · UTC−11" frame={frame} start={F('American', 1, -100)} end={B.twist} below />

			{/* THE TWIST: Samoa, a day earlier */}
			<EndDot cam={cam} at={P.samoa} label="SAMOA · 1 DAY AHEAD" frame={frame} start={F('Samoa', 2, -100)} end={B.h49} />
			<EndDot cam={cam} at={P.amSamoa} label="AMERICAN SAMOA" frame={frame} start={B.twist + 4} end={B.h49} below />
			<DateLine cam={cam} frame={frame} start={B.twist} dur={20} end={B.h49 + 6} width={7} />
			{(() => {
				const a = at2(P.upoluEast);
				const b = at2(P.tutuilaWest);
				const t0 = F('70', 1, -100);
				if (frame < t0 || frame > F('In', 2, 0) || !a.visible) return null;
				const d = interpolate(frame, [t0, t0 + 12], [0, 1], K);
				return (
					<div style={{position: 'absolute', inset: 0}}>
						<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
							<line x1={a.x} y1={a.y} x2={a.x + (b.x - a.x) * d} y2={a.y + (b.y - a.y) * d} stroke="#ff3b3b" strokeWidth={8} strokeLinecap="round" style={{filter: 'drop-shadow(0 0 8px #ff3b3b)'}} />
						</svg>
						<div style={{position: 'absolute', left: (a.x + b.x) / 2, top: (a.y + b.y) / 2 - 70, translate: '-50% 0', padding: '6px 18px', borderRadius: 10, background: '#e8242f', fontFamily: sans, fontWeight: 900, fontSize: 42, color: 'white', whiteSpace: 'nowrap', opacity: d}}>≈ 70 KM</div>
					</div>
				);
			})()}
			<Art name="cw_samoa_island" width={540} x={540} y={1290} frame={frame} start={F('Samoa', 2, -150)} end={F('In', 2, -100)} />
			<SkippedDay frame={frame} start={F('In', 2, -100)} end={B.h49} />

			{/* 49 HOURS */}
			<CountUp to={49} suffix=" HOURS" sub="OF CHRISTMAS DAY ON EARTH" frame={frame} start={F('lasts', 1, -100)} dur={20} end={B.angel} x={540} y={430} />

			{/* THE ANGEL: good news for all the people */}
			<Art name="cw_angel_shepherds" width={600} x={540} y={1250} frame={frame} start={B.angel + 2} end={B.outro + 4} />
			<Fade frame={frame} start={F('good', 1, -150)} end={B.outro} style={{left: 80, right: 80, top: 260, textAlign: 'center'}}>
				<div style={{fontFamily: serif, fontWeight: 900, fontSize: 64, lineHeight: 1.12, color: '#fff3cf', textShadow: '0 0 24px rgba(255,220,150,.6), 0 4px 14px rgba(0,0,0,.9)'}}>“good news of great joy that will be for all the people”</div>
				<div style={{marginTop: 14}}>
					<KindTag kind="SCRIPTURE" refText="Luke 2:10" size={24} />
				</div>
			</Fade>

			{/* OUTRO: comment your country */}
			<Fade frame={frame} start={F('Comment', 1, -100)} end={END} style={{left: 540, top: 360, translate: '-50% 0', padding: '14px 34px', borderRadius: 999, background: '#e8242f', fontFamily: sans, fontWeight: 900, fontSize: 46, color: 'white', whiteSpace: 'nowrap', boxShadow: '0 10px 0 rgba(0,0,0,.35)'}}>
				COMMENT YOUR COUNTRY 👇
			</Fade>
			<FollowButton frame={frame} start={F('follow', 1, -100)} tap={F('follow', 1, 400)} y={1180} />

			<Fireworks frame={frame} bursts={bursts} />
			<Vignette />
			<OneWord words={words.filter((w) => w.s < HOOK_END).map((w) => [fr(w.s), w.w.replace(/[?,.]/g, '').toUpperCase()] as [number, string])} frame={frame} end={fr(HOOK_END) + 2} y={1330} hot={['christmas', 'first', 'last']} />
			<KeyCaptions chunks={captions} frame={frame} keywords={KEYWORDS} />
			<Watermark placement="safe" />

			{/* AUDIO */}
			<MixAudio clips={CLIPS} stem={stems} voice="xmasworld/vo.wav" music="music/xmasworld-bed.wav" />
		</AbsoluteFill>
	);
};
