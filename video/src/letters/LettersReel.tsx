import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import {geoInterpolate} from 'd3-geo';
import {aim, GlobeBorders, GlobeCam, GlobeCountry3D, GlobeMove, GlobeRoute, GlobeSurface, globeAt, globePoint} from '../components/Globe';
import {KeyCaptions, RedSlam} from '../components/Explainer';
import {Watermark} from '../components/Text';
import {wobble} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans} from '../lib/fonts';
import wordsJson from './words.json';
import peaks from '../../public/sfx/elevenlabs/norm/peaks.json';
import {GeoCallout, Tag, Vignette} from '../thomas/fx';
import {Art, Counter, Delivery, GeoTrail, GOLD, Letter, SEAL, Shelf, shelfSlot, Ship, Stamp, Swap} from './parts';

// "Most of the New Testament is somebody else's mail": 21 of the 27 books are letters, 13 carry Paul's name, and
// friends (not Rome's state post) carried them. Script and sources: ./script.json. Every cue is keyed to a spoken word.
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
const captions = buildCaptions(words);
export const DURATION_MS = words[words.length - 1].e + 1700;

type LL = [number, number];
const P = {
	rome: [12.48, 41.9] as LL,
	corinth: [22.93, 37.94] as LL,
	cenchreae: [22.99, 37.88] as LL,
	galatia: [32.86, 39.93] as LL, // Ancyra, capital of the province
	ephesus: [27.34, 37.94] as LL,
	philippi: [24.29, 41.01] as LL,
	neapolis: [24.41, 40.94] as LL,
	colossae: [29.22, 37.78] as LL,
	laodicea: [29.11, 37.84] as LL,
	thessalonica: [22.94, 40.64] as LL,
};
const CITIES: LL[] = [
	[29.92, 31.2], [36.16, 36.2], [35.2, 31.78], [10.32, 36.85], [23.73, 37.98], [15.29, 37.07], [4.83, 45.76], [1.25, 41.12],
	[34.9, 32.5], [34.9, 36.92], [21.86, 32.82], [27.14, 38.42], [27.18, 39.12], [28.98, 41.0], [36.3, 33.51], [5.37, 43.3],
	[12.2, 44.42], [24.95, 35.06], [33.9, 35.18], [29.92, 40.77], [28.04, 38.49], [-5.99, 37.39], [-0.12, 51.5], [38.79, 37.16],
];
const WORLD: LL[] = [
	[-74, 40.7], [-46.6, -23.5], [3.4, 6.5], [36.8, -1.3], [72.8, 19.0], [80.3, 13.1], [121, 14.6], [127, 37.5], [151.2, -33.9],
	[-99.1, 19.4], [15.3, -4.3], [116.4, 39.9], [37.6, 55.75], [-0.12, 51.5], [18.4, -33.9], [-58.4, -34.6], [-118.2, 34.05], [106.8, -6.2],
];
const C3 = {italy: '#1d6a3c', greece: '#1f4f8f', turkey: '#7a1426'};

// ---------- camera ----------
const START = aim([21, 38.5], 1150, 10, 900);
const MOVES: GlobeMove[] = [
	{t0: 0, t1: at('Romans,') - 500, ...aim([21.5, 39], 1250, 11, 920)},
	{t0: at('Romans,') - 500, t1: at('Romans,') + 600, ...aim([22, 39.4], 1750, 14, 960)}, // Rome to Galatia
	{t0: at('Ephesus,') - 450, t1: at('Ephesus,') + 350, ...aim([26.2, 39.3], 3400, 18, 980)}, // the Aegean
	{t0: at('But') - 300, t1: at('But') + 900, ...aim([13.5, 41.6], 2500, 20, 960)}, // Rome: the state post
	{t0: at('So') - 200, t1: at('So') + 900, ...aim([21.5, 39.2], 1700, 14, 960)}, // friends: on foot, by ship
	{t0: at('Phoebe,') - 300, t1: at('Phoebe,') + 800, ...aim([18.4, 40.1], 1800, 12, 940)}, // Corinth to Rome
	{t0: at('Tychicus') - 300, t1: at('Tychicus') + 700, ...aim([27.9, 38.2], 3800, 16, 960)}, // Ephesus, Colossae
	{t0: at('Epaphroditus') - 300, t1: at('Epaphroditus') + 700, ...aim([24.3, 40.75], 4200, 16, 960)}, // Philippi
	{t0: at('told') - 500, t1: at('told') + 500, ...aim([29.2, 37.8], 3600, 16, 960)}, // Colossae: swap them
	{t0: at('Copied,') - 300, t1: at('empire.') + 300, ...aim([20, 37], 900, 8, 880)}, // across the empire
	{t0: at('Two') - 200, t1: at('you.') + 400, ...aim([45, 22], 520, 0, 900)}, // the whole world
];

// ---------- sound ----------
const PEAK_MS: Record<string, number> = {'earshot/bloom-major': 290};
const EL = (n: string): string => `elevenlabs/norm/${n}`;
Object.entries(peaks as Record<string, {peak_ms: number}>).forEach(([n, v]) => (PEAK_MS[EL(n)] = v.peak_ms));
const el = (n: string, ms: number, vol: number): [string, number, number] => [EL(n), ms, vol];
const riseAt = (n: string, startMs: number, vol: number): [string, number, number] => [EL(n), startMs + (PEAK_MS[EL(n)] ?? 0), vol];
// deliveries: [book, city label, shelf index, cue word, landing word, globe point, label side]
const DELIV: [string, string, number, string, string, LL, 1 | -1][] = [
	['Romans', 'Rome', 5, 'Romans,', 'Rome.', P.rome, 1],
	['Corinthians', 'Corinth', 6, 'Corinthians,', 'Corinth,', P.corinth, -1],
	['Galatians', 'Galatia', 8, 'Galatians', 'Galatia,', P.galatia, -1],
	['Ephesians', 'Ephesus', 9, 'Ephesus,', 'Ephesus,', P.ephesus, -1],
	['Philippians', 'Philippi', 10, 'Philippi,', 'Philippi,', P.philippi, 1],
	['Colossians', 'Colossae', 11, 'Colossae,', 'Colossae,', P.colossae, 1],
	['Thessalonians', 'Thessalonica', 12, 'Thessalonica.', 'Thessalonica.', P.thessalonica, -1],
];
type Sfx = [string, number, number] | [string, number, number, number];
const SFX: Sfx[] = [
	el('swoosh-flyby', 300, 0.35),
	el('ui-pop-click', 150, 0.25),
	el('ui-pop-click', 500, 0.25),
	el('impact-sub-boom', at('mail.') + 30, 0.55),
	el('scroll-flutter', at('mail.') + 120, 0.45),
	el('scroll-flutter', at('mail.') + 380, 0.35),
	['tick', at('Twenty-') + 60, 0.4],
	el('ring-pulse', at('thirteen') + 80, 0.35),
	el('impact-sub-boom', at('Paul.') + 30, 0.4),
	...DELIV.flatMap(([, , , cue, land]): [string, number, number][] => [el('scroll-flutter', at(cue) - 250, 0.4), el('wax-seal-stamp', at(land) + 120, 0.55)]),
	el('swoosh-flyby', at('But') - 100, 0.35),
	el('horse-gallop-pass', at('courier') + 600, 0.5),
	el('wax-seal-stamp', at('government') + 150, 0.6),
	el('wax-seal-stamp', at('not') + 60, 0.6),
	el('reverse-suck-drop', at('So') - 300, 0.35),
	['tick', at('Friends,') + 60, 0.4],
	[EL('ship-bed'), at('foot,') + 200, 0.45, at('Phoebe,') + 900 - (at('foot,') + 200)], // only while the ship is on screen
	el('swoosh-flyby', at('Phoebe,') - 100, 0.35),
	el('ring-pulse', at('kilometres.') + 50, 0.35),
	el('swoosh-flyby', at('Tychicus') - 100, 0.35),
	el('wax-seal-stamp', at('Colossae', 2) + 120, 0.45),
	el('swoosh-flyby', at('Epaphroditus') - 100, 0.35),
	el('wax-seal-stamp', at('Philippi', 2) + 120, 0.45),
	el('scroll-flutter', at('swap') + 50, 0.4),
	el('scroll-flutter', at('other.') + 50, 0.35),
	el('sparkle-reveal', at('Copied,') + 60, 0.35),
	riseAt('riser-tension', at('carried,', 3) - 200, 0.25),
	el('swoosh-flyby', at('Two') - 150, 0.4),
	el('choir-swell', at('later,') + 300, 0.25),
	el('impact-sub-boom', at('you.') + 40, 0.55),
	el('wax-seal-stamp', at('you.') + 60, 0.7),
	el('church-bell', at('you.') + 500, 0.3),
];
const MUSIC_VOL = 0.1;
const VO_VOL = 0.85;
// the ship sails across the Aegean for ~2.5 s; its sea sound plays exactly as long
const SHIP_IN = fr(at('foot,') + 200);
const SHIP_OUT = fr(at('Phoebe,') + 900);
const KEYWORDS = new Set('mail letters thirteen paul rome corinth galatia ephesus philippi colossae thessalonica government friends ship phoebe romans thousand tychicus epaphroditus aloud swap copied empire you'.split(' '));

export const LettersReel: React.FC = () => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = globeAt(ms, START, MOVES);
	const spin = interpolate(frame, [F('Two'), fr(DURATION_MS)], [0, 40], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const cam: GlobeCam = {...base, lon: base.lon + spin + 0.3 * wobble(frame, 0.02, 3), lat: base.lat + 0.15 * wobble(frame + 400, 0.017, 2)};
	const END = fr(DURATION_MS) + 10;
	const H3 = Math.max(8, Math.min(18, cam.r * 0.006));
	const shelfEnd = F('Romans,', 1, -100);
	// globe dimmed behind the shelf at the start
	const dim = interpolate(frame, [shelfEnd - 10, shelfEnd + 8], [0.55, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const routeMid = geoInterpolate(P.cenchreae, P.rome)(0.5) as LL;

	// the finale letter that flies at the camera
	const fly = interpolate(frame, [F('delivered', 2, -100), F('you.', 1, 0)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
	const toYou = spring({frame: frame - F('you.'), fps: 30, config: {damping: 9, stiffness: 200}});

	return (
		<AbsoluteFill style={{background: '#02040a', overflow: 'hidden'}}>
			<GlobeSurface cam={cam} stars />
			<GlobeBorders cam={cam} opacity={0.16} />
			<GlobeCountry3D cam={cam} names={['Italy']} color={C3.italy} frame={frame} start={F('Romans,')} end={END} height={H3} />
			<GlobeCountry3D cam={cam} names={['Greece']} color={C3.greece} frame={frame} start={F('Corinthians,')} end={END} height={H3} />
			<GlobeCountry3D cam={cam} names={['Turkey']} color={C3.turkey} frame={frame} start={F('Galatians')} end={END} height={H3} />
			<AbsoluteFill style={{background: `rgba(2,4,10,${dim})`}} />

			{/* HOOK: the 27 books; 21 flip into sealed letters on "mail"; Paul's 13 glow */}
			<div style={{position: 'absolute', left: 0, right: 0, top: 170, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 64, letterSpacing: 3, color: 'white', opacity: interpolate(frame, [0, 4, F('Twenty-', 1, -150), F('Twenty-')], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), textShadow: '0 4px 12px rgba(0,0,0,.9)'}}>
				THE NEW TESTAMENT
			</div>
			<RedSlam text="is mail." frame={frame} start={F('mail.')} end={F('Twenty-')} y={250} size={120} />
			<Shelf frame={frame} start={0} flipAt={F('mail.')} paulAt={F('thirteen')} end={shelfEnd} top={470} />
			<Counter frame={frame} start={F('Twenty-')} end={F('thirteen', 1, -100)} to={21} of={27} y={150} label="ARE LETTERS" />
			<Counter frame={frame} start={F('thirteen')} end={shelfEnd} to={13} of={21} y={150} color="#ff5a5a" label="CARRY ONE NAME" />
			<RedSlam text="Paul" frame={frame} start={F('Paul.')} end={shelfEnd} y={1130} size={130} />
			<Art name="pl_paul_writing" width={330} x={850} y={1240} frame={frame} start={F('Paul.', 1, -150)} end={shelfEnd + 6} />

			{/* THE DELIVERIES: each letter flies from its place on the shelf and is stamped down in its city */}
			{DELIV.map(([book, city, idx, cue, land, to, side], i) => {
				const next = DELIV[i + 1];
				const start = Math.min(F(cue, 1, -380), F(land, 1, -380));
				return (
					<Delivery
						key={book}
						cam={cam}
						frame={frame}
						start={start}
						dur={Math.max(10, F(land) - start + 2)}
						end={F('But', 1, -100)}
						labelEnd={next ? Math.min(F(next[3], 1, -380), F(next[4], 1, -380)) + 12 : F('But', 1, -100)}
						from={shelfSlot(idx, 470)}
						to={to}
						book={book}
						city={city}
						side={side}
					/>
				);
			})}

			{/* ROME'S STATE POST: for the government */}
			<GlobeRoute cam={cam} from={P.rome} to={[14.25, 41.08]} frame={frame} start={F('courier')} dur={14} end={F('So', 1, -100)} color="#ff5a5a" width={6} />
			<GlobeRoute cam={cam} from={[14.25, 41.08]} to={[17.94, 40.64]} frame={frame} start={F('courier', 1, 300)} dur={16} end={F('So', 1, -100)} color="#ff5a5a" width={6} />
			<GlobeRoute cam={cam} from={P.rome} to={[12.57, 44.06]} frame={frame} start={F('courier', 1, 150)} dur={16} end={F('So', 1, -100)} color="#ff5a5a" width={6} />
			<GlobeRoute cam={cam} from={P.rome} to={[10.4, 43.72]} frame={frame} start={F('service', 1, 0)} dur={16} end={F('So', 1, -100)} color="#ff5a5a" width={6} />
			<Tag text="IMPERIAL POST" y={420} color="#ff6b6b" frame={frame} start={F('courier', 1, -100)} end={F('So', 1, -100)} />
			<Stamp text="GOVERNMENT ONLY" x={540} y={600} frame={frame} start={F('government')} end={F('So', 1, -100)} />
			<Art name="pl_imperial_courier" width={600} x={interpolate(frame, [F('courier'), F('these.')], [-200, 1250], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} y={1240} frame={frame} start={F('courier')} end={F('these.')} />
			{frame >= F('not') && frame < F('So', 1, -100) ? (
				<div style={{position: 'absolute', left: 540, top: 880, translate: '-50% -50%'}}>
					<Letter size={260} rot={-12} glow={0.4} />
					<svg width={300} height={300} viewBox="0 0 300 300" style={{position: 'absolute', left: -20, top: -110, scale: String(1.6 - 0.6 * spring({frame: frame - F('not'), fps: 30, config: {damping: 10, stiffness: 240}}))}}>
						<path d="M40 40 L260 260 M260 40 L40 260" stroke="#e8242f" strokeWidth={34} strokeLinecap="round" />
					</svg>
				</div>
			) : null}

			{/* SO WHO DELIVERED THEM? FRIENDS. ON FOOT, AND BY SHIP. */}
			<RedSlam text="Who delivered them?" frame={frame} start={F('So')} end={F('Phoebe,', 1, -150)} y={230} size={80} />
			<GeoTrail cam={cam} pts={[P.corinth, [22.6, 38.6], [22.4, 39.6], P.thessalonica]} frame={frame} start={F('foot,', 1, -150)} dur={22} end={F('Phoebe,', 1, -150)} color="#ffe9a8" />
			{frame >= SHIP_IN && frame < SHIP_OUT
				? (() => {
						const t = interpolate(frame, [SHIP_IN, SHIP_OUT], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
						const fade = interpolate(frame, [SHIP_IN, SHIP_IN + 6, SHIP_OUT - 8, SHIP_OUT], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
						const q = globePoint(cam, [23.8 + 2.6 * t, 37.6 + 0.25 * t]);
						return q.visible ? (
							<div style={{position: 'absolute', left: q.x, top: q.y, translate: '-50% -85%', rotate: `${Math.sin(frame / 8) * 2.5}deg`, opacity: fade}}>
								<Ship width={190} />
							</div>
						) : null;
				  })()
				: null}

			{/* PHOEBE: Romans, Corinth to Rome */}
			<GeoTrail
				cam={cam}
				pts={[P.cenchreae, [22.89, 37.95], [21.73, 38.25], [20.2, 38.9], [19.0, 40.2], [17.94, 40.64], [16.2, 40.9], [14.78, 41.13], [14.25, 41.08], [13.2, 41.4], P.rome]}
				frame={frame}
				start={F('Phoebe,', 1, 100)}
				dur={F('kilometres.') - F('Phoebe,') + 6}
				end={F('Tychicus', 1, -150)}
			/>
			<GeoCallout cam={cam} at={routeMid} title="1,000+ km" sub="Corinth to Rome" frame={frame} start={F('thousand', 1, -80)} end={F('Tychicus', 1, -150)} dx={40} dy={-230} run={20} size={48} />
			<Tag text="ROMANS 16:1" y={420} frame={frame} start={F('Phoebe,', 1, 100)} end={F('Tychicus', 1, -150)} />
			<Art name="pl_phoebe" width={330} x={220} y={1240} frame={frame} start={F('Phoebe,')} end={F('Tychicus', 1, -150)} />

			{/* TYCHICUS: Ephesus and Colossae */}
			<GeoTrail cam={cam} pts={[[25.6, 37.6], [26.6, 37.85], P.ephesus, [27.85, 37.86], [28.6, 37.88], P.laodicea, P.colossae]} frame={frame} start={F('Tychicus', 1, 100)} dur={F('Colossae', 2) - F('Tychicus') + 4} end={F('Epaphroditus', 1, -150)} />
			<GeoCallout cam={cam} at={P.ephesus} title="Ephesus" frame={frame} start={F('Ephesus', 2, -100)} end={F('Epaphroditus', 1, -150)} dx={-40} dy={-200} run={20} size={38} />
			<GeoCallout cam={cam} at={P.colossae} title="Colossae" frame={frame} start={F('Colossae', 2, -100)} end={F('Epaphroditus', 1, -150)} dx={40} dy={-260} run={20} size={38} />
			<Tag text="COLOSSIANS 4:7" y={420} frame={frame} start={F('Tychicus', 1, 100)} end={F('Epaphroditus', 1, -150)} />
			<Art name="pl_tychicus" width={250} x={140} y={1250} frame={frame} start={F('Tychicus')} end={F('Epaphroditus', 1, -150)} />

			{/* EPAPHRODITUS: Philippi */}
			<GeoTrail cam={cam} pts={[[24.9, 40.3], [24.6, 40.7], P.neapolis, P.philippi]} frame={frame} start={F('Epaphroditus', 1, 100)} dur={F('Philippi', 2) - F('Epaphroditus') + 4} end={F('told', 1, -300)} />
			<GeoCallout cam={cam} at={P.philippi} title="Philippi" sub="home" frame={frame} start={F('home', 1, -100)} end={F('told', 1, -300)} dx={-40} dy={-230} run={20} size={42} />
			<Tag text="PHILIPPIANS 2:25" y={420} frame={frame} start={F('Epaphroditus', 1, 100)} end={F('told', 1, -300)} />
			<Art name="pl_epaphroditus" width={320} x={850} y={1240} frame={frame} start={F('Epaphroditus')} end={F('told', 1, -300)} />

			{/* READ THEM ALOUD, AND SWAP THEM */}
			<Swap cam={cam} at={P.colossae} frame={frame} start={F('swap', 1, -200)} end={F('Copied,', 1, -150)} left="COLOSSAE" right="LAODICEA" dy={-330} />
			<Tag text="COLOSSIANS 4:16" y={420} frame={frame} start={F('told')} end={F('Copied,', 1, -150)} />
			<Art name="pl_house_church" width={660} x={650} y={1240} frame={frame} start={F('read', 1, -100)} end={F('Copied,', 1, -150)} />
			<Art name="pl_paul_dictating" width={250} x={150} y={1250} frame={frame} start={F('told', 1, -200)} end={F('Copied,', 1, -150)} />

			{/* COPIED, CARRIED, AND COPIED AGAIN: across the empire */}
			{CITIES.map((c, i) => {
				const from = [P.rome, P.corinth, P.ephesus, P.thessalonica, P.philippi, P.colossae][i % 6];
				const s = F('Copied,', 1, 0) + Math.round(i * 2.4);
				return <GlobeRoute key={i} cam={cam} from={from} to={c} frame={frame} start={s} dur={14} end={F('Two', 1, 600)} color={GOLD} width={4} />;
			})}
			{WORLD.map((c, i) => (
				<GlobeRoute key={`w${i}`} cam={cam} from={i % 2 ? P.rome : P.ephesus} to={c} frame={frame} start={F('Two', 1, i * 70)} dur={22} end={END} color={GOLD} width={4} />
			))}
			<Art name="pl_scribe_copying" width={340} x={200} y={1240} frame={frame} start={F('Copied,')} end={F('Two', 1, -150)} />

			{/* ...TO YOU */}
			{fly > 0 && frame < F('you.', 1, 300) ? (
				<div style={{position: 'absolute', left: 540, top: 820 - fly * 120, translate: '-50% -50%', scale: String(0.25 + fly * 3.2), opacity: interpolate(fly, [0, 0.1, 0.92, 1], [0, 1, 1, 0])}}>
					<Letter size={260} rot={-12 + fly * 12} glow={1} />
				</div>
			) : null}
			{frame >= F('you.') ? (
				<>
					<AbsoluteFill style={{background: `radial-gradient(circle at 50% 46%, rgba(255,230,170,${0.55 * Math.max(0, 1 - (frame - F('you.')) / 12)}) 0%, rgba(2,4,10,0) 60%)`}} />
					<Art name="pl_bible_glow" width={540} x={540} y={1110} frame={frame} start={F('you.', 1, 150)} end={END} />
					<div style={{position: 'absolute', left: 540, top: 520, translate: '-50% -50%', scale: String(2.4 - 1.4 * toYou), opacity: Math.min(1, toYou * 2)}}>
						<div style={{width: 300, height: 300, borderRadius: '50%', background: `radial-gradient(circle at 35% 30%, #e0485a 0%, ${SEAL} 55%, #6e0b17 100%)`, border: '8px solid #ffd9a0', boxShadow: '0 0 60px rgba(255,80,80,.55), 0 14px 24px rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
							<div style={{fontFamily: sans, fontWeight: 900, fontSize: 40, letterSpacing: 6, color: '#ffe2c4'}}>TO</div>
							<div style={{fontFamily: sans, fontWeight: 900, fontSize: 96, color: 'white', lineHeight: 1}}>YOU</div>
						</div>
					</div>
				</>
			) : null}

			<Vignette />
			<KeyCaptions chunks={captions} frame={frame} keywords={KEYWORDS} />
			<Watermark placement="safe" />

			{/* AUDIO */}
			<Audio src={staticFile('letters/vo.wav')} volume={VO_VOL} />
			<Audio src={staticFile('music/letters-bed.wav')} volume={MUSIC_VOL} />
			{SFX.map(([name, t, vol, len], i) => {
				const start = fr(t - (PEAK_MS[name] ?? 0));
				const dur = len ? fr(len) : undefined;
				const volume = dur ? (f: number) => vol * interpolate(f, [0, 8, dur - 10, dur], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : vol;
				return (
					<Sequence key={i} from={Math.max(0, start)} durationInFrames={dur} layout="none">
						<Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} trimBefore={start < 0 ? -start : undefined} />
					</Sequence>
				);
			})}
		</AbsoluteFill>
	);
};
