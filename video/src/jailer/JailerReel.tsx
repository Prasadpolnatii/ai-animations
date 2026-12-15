import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {geoDistance, geoInterpolate} from 'd3-geo';
import {aim, GlobeBorders, GlobeCam, GlobeCountry3D, GlobeMove, GlobeSurface, globeAt, globePoint} from '../components/Globe';
import {KeyCaptions} from '../components/Explainer';
import {SpeechBubble, Watermark} from '../components/Text';
import {Arrow3D, ChapterBadge, GroundLabel, NumberBox, OneWord, PinRain, QuakeDust, quake, TiltShift, YearBadge} from '../components/RefFx';
import {wobble} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans, serif} from '../lib/fonts';
import wordsJson from './words.json';
import peaks from '../../public/sfx/elevenlabs/norm/peaks.json';
import {Vignette} from '../thomas/fx';
import {Art} from '../letters/parts';
import {GOLD, KindTag} from '../apostles/parts';

// "Why would a Roman jailer beg two of his own prisoners to save him?" (Acts 16). Built on the reference-reel
// techniques (REFERENCE_STYLE_GUIDE.md): grey-to-colour hook with one-word captions, a continuous camera, a rolling
// year badge, chapter badges, 3D arrows and ground labels, music stop-downs before each twist, dense small sounds.
// Shot plan: ./PLAN.md. Script and sources: ./script.json. Every cue is keyed to a spoken word.
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
export const DURATION_MS = words[words.length - 1].e + 1700;
const HOOK_END = at('Around') - 120;
const captions = buildCaptions(words).filter((c) => c.s >= HOOK_END - 50);

type LL = [number, number];
const P = {
	philippi: [24.286, 41.013] as LL,
	neapolis: [24.41, 40.94] as LL,
	samothrace: [25.53, 40.48] as LL,
	troas: [26.16, 39.75] as LL,
	thyatira: [27.84, 38.92] as LL,
	rome: [12.48, 41.9] as LL,
	macedonia: [22.3, 41.25] as LL,
};
const VOYAGE: LL[] = [P.troas, P.samothrace, P.neapolis, P.philippi];

// ---------- camera: one continuous move, no cuts ----------
const START = aim(P.philippi, 2300, 18, 980);
const MOVES: GlobeMove[] = [
	{t0: 0, t1: HOOK_END, ...aim(P.philippi, 3000, 22, 1000)}, // hook: slow push on Philippi (grey)
	{t0: at('Around') - 100, t1: at('Macedonia'), ...aim([24.2, 40.6], 1500, 14, 940)}, // the Aegean, Macedonia lights up
	{t0: at('sails') - 200, t1: at('Troas,') + 200, ...aim([25.6, 40.2], 8000, 18, 1000)}, // extreme zoom to Troas
	{t0: at('across') - 100, t1: at('Philippi,') + 200, ...aim([24.6, 40.8], 8000, 18, 1000)}, // follow the ship
	{t0: at('proud') - 100, t1: at('Europe.') + 600, ...aim([24.4, 40.9], 4600, 16, 980)}, // EUROPE on the ground
	{t0: at('There,') - 100, t1: at('Lydia') + 400, ...aim([25.9, 40.0], 4800, 16, 1000)}, // Thyatira → Philippi
	{t0: at('But') - 100, t1: at('income.') + 200, ...aim(P.philippi, 9000, 26, 1040)}, // close on the city
	{t0: at('Paul', 3) - 200, t1: at('stocks.'), ...aim(P.philippi, 14000, 32, 1080)}, // into the prison
	{t0: at('stocks.'), t1: at('Years') - 300, ...aim(P.philippi, 16000, 34, 1080)}, // slow drift on the dark stage
	{t0: at('Years') - 300, t1: at('prison.', 2) + 200, ...aim([18.6, 41.2], 2300, 12, 900)}, // Rome → Philippi
	{t0: at('joy.') - 100, t1: DURATION_MS, ...aim([18.6, 41.2], 1900, 10, 920)},
];

// ---------- sound ----------
const PEAK_MS: Record<string, number> = {};
const EL = (n: string): string => `elevenlabs/norm/${n}`;
Object.entries(peaks as Record<string, {peak_ms: number}>).forEach(([n, v]) => (PEAK_MS[EL(n)] = v.peak_ms));
/** [file, peak time (ms), volume, optional max length (ms) with a fade-out] */
type S = [string, number, number, number?];
const el = (n: string, ms: number, vol: number, cap?: number): S => [EL(n), ms, vol, cap];
const SFX: S[] = [
	// hook
	el('heartbeat-tension', 120, 0.45),
	el('torch-whoosh', at('jailer') + 30, 0.4),
	el('bubble-pop', at('beg') + 20, 0.35),
	el('pin-drop-tick', at('prisoners') + 30, 0.4),
	el('impact-sub-boom', at('save') + 40, 0.35),
	// vision
	el('odometer-roll', at('Around') + 300, 0.4),
	el('stone-tile-rise', at('Macedonia') + 60, 0.4),
	el('sparkle-reveal', at('Macedonia') + 200, 0.3),
	el('bubble-pop', at('Come') - 40, 0.45),
	// voyage
	el('swoosh-flyby', at('sails') - 80, 0.3),
	el('sail-pass', at('sails') + 300, 0.42, 2600),
	el('pin-drop-tick', at('Troas,') + 20, 0.4),
	el('pin-drop-tick', at('Philippi,') + 20, 0.45),
	el('medallion-chime', at('colony') + 40, 0.3),
	el('number-stamp', at('Europe.') + 60, 0.5),
	// Lydia
	el('comet-streak', at('Lydia') - 120, 0.28),
	el('pin-drop-tick', at('believes,') + 20, 0.45),
	el('number-stamp', at('first') + 40, 0.45),
	el('sparkle-reveal', at('convert') + 100, 0.25),
	// (stop-down before "But": silence)
	el('bubble-pop', at('frees') + 40, 0.4),
	el('coin-spill', at('lose') + 60, 0.5),
	// arrest
	el('swoosh-flyby', at('Paul', 3) - 150, 0.3),
	el('number-stamp', at('rods') + 40, 0.45),
	el('stone-slam-crash', at('prison,') + 60, 0.32),
	el('number-stamp', at('stocks.') + 40, 0.4),
	el('dungeon-night-bed', at('prison,') + 800, 0.32, at('Then') - at('prison,') - 600),
	// midnight: the bed is silent, they sing
	el('odometer-roll', at('midnight,') + 250, 0.3),
	el('hymn-hum-cell', at('singing') + 600, 0.5, at('Then') - at('midnight,') + 100),
	// earthquake
	el('earthquake-prison', at('earthquake.') + 100, 0.7),
	el('stone-slam-crash', at('door') + 120, 0.4),
	el('chains-fall', at('chain') + 250, 0.55),
	// the sword
	el('torch-whoosh', at('wakes,') + 20, 0.4),
	el('sword-draw', at('sword.') - 80, 0.6),
	el('heartbeat-tension', at('Losing') + 100, 0.5),
	// (stop-down before "But Paul shouts")
	el('bubble-pop', at('shouts') + 120, 0.5),
	// the question
	el('torch-whoosh', at('Trembling') + 50, 0.3),
	el('bubble-pop', at('Sirs') - 40, 0.45),
	el('sparkle-reveal', at('saved?') + 80, 0.3),
	// the answer, the family
	el('choir-swell', at('Believe') + 1200, 0.18),
	el('medallion-chime', at('Jesus,') + 40, 0.35),
	el('water-basin', at('washed') + 100, 0.55),
	el('church-bell', at('baptized.') + 300, 0.22, 2600),
	// twist
	el('swoosh-flyby', at('Years') - 100, 0.35),
	el('odometer-roll', at('later,') + 150, 0.35),
	el('comet-streak', at('letter') + 50, 0.32),
	// (stop-down before "from another prison")
	el('impact-sub-boom', at('joy.') + 40, 0.55),
	el('sparkle-reveal', at('joy.') + 160, 0.4),
	el('choir-end', at('joy.') + 500, 0.25),
];
const MUSIC_VOL = 0.12;
const VO_VOL = 0.85;
const KEYWORDS = new Set('macedonia help troas philippi europe lydia convert income rods prison stocks midnight hymns earthquake door chain sword life harm here saved believe jesus household wounds family baptized prison joy'.split(' '));

/** Position of a cut-out standing on a geo point (bottom centre), with a screen offset. */
const geoXY = (cam: GlobeCam, ll: LL, dx = 0, dy = 0) => {
	const p = globePoint(cam, ll);
	return {x: p.x + dx, y: p.y + dy, visible: p.visible};
};

/** Point a fraction t of the way along a multi-leg great-circle path. */
const along = (via: LL[], t: number): LL => {
	const legs = via.slice(1).map((b, i) => geoDistance(via[i], b));
	const total = legs.reduce((a, b) => a + b, 0);
	let d = Math.max(0, Math.min(1, t)) * total;
	for (let i = 0; i < legs.length; i++) {
		if (d <= legs[i] || i === legs.length - 1) return geoInterpolate(via[i], via[i + 1])(Math.min(1, d / legs[i])) as LL;
		d -= legs[i];
	}
	return via[via.length - 1];
};

/** CONTEXT tag (history that explains a verse, not the verse itself). */
const ContextTag: React.FC<{text: string}> = ({text}) => (
	<div style={{display: 'inline-flex', alignItems: 'center', gap: 10, padding: '4px 14px', border: '2px solid #ff9f43', borderRadius: 6, background: 'rgba(4,8,18,.66)', fontFamily: sans, fontWeight: 800, fontSize: 24, letterSpacing: 3, color: '#ff9f43', whiteSpace: 'nowrap'}}>
		CONTEXT <span style={{color: 'white', letterSpacing: 1}}>· {text}</span>
	</div>
);

const Fade: React.FC<{frame: number; start: number; end: number; children: React.ReactNode; style?: React.CSSProperties}> = ({frame, start, end, children, style}) => {
	if (frame < start || frame > end) return null;
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), interpolate(frame, [end - 6, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
	return <div style={{position: 'absolute', opacity: o, ...style}}>{children}</div>;
};

export const JailerReel: React.FC = () => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = globeAt(ms, START, MOVES);
	const cam: GlobeCam = {...base, lon: base.lon + 0.25 * wobble(frame, 0.02, 3), lat: base.lat + 0.12 * wobble(frame + 400, 0.017, 2)};
	const END = fr(DURATION_MS) + 10;
	const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

	// beats (frames)
	const B = {
		vision: F('Around', 1, -120),
		voyage: F('So', 1, -100),
		lydia: F('There,', 1, -100),
		income: F('But', 1, 0),
		arrest: F('Paul', 3, -150),
		thrown: F('thrown', 1, -100),
		midnight: F('At', 1, -100),
		quake: F('Then', 1, 0),
		sword: F('jailer', 2, -200),
		shout: F('But', 2, 0),
		question: F('Trembling', 1, -100),
		answer: F('Believe', 1, -100),
		family: F('That', 1, -100),
		twist: F('Years', 1, -150),
		joy: F('joy.', 1, -60),
	};

	// grey hook → colour when Macedonia lights up; dark "stage" from the arrest to the twist
	const grey = interpolate(frame, [F('Macedonia', 1, -100), F('Macedonia', 1, 300)], [1, 0.15], K);
	const stage = Math.min(interpolate(frame, [B.thrown, B.thrown + 12], [0, 1], K), interpolate(frame, [B.twist, B.twist + 14], [1, 0], K));
	const dim = interpolate(frame, [B.vision - 6, B.vision + 10], [0.3, 0.1], K) + stage * 0.65;
	const shake = quake(frame, B.quake + fr(700), 44, 36);
	const flash = interpolate(frame, [B.quake + fr(700), B.quake + fr(700) + 2, B.quake + fr(700) + 10], [0, 0.85, 0], K);
	const warm = Math.min(interpolate(frame, [B.answer, B.answer + 20], [0, 1], K), interpolate(frame, [B.twist, B.twist + 10], [1, 0], K));
	const red = Math.min(interpolate(frame, [B.sword, B.sword + 10], [0, 1], K), interpolate(frame, [B.shout - 4, B.shout + 4], [1, 0], K));

	// the ship's position on the voyage
	const vT = interpolate(frame, [F('sails'), F('Philippi,')], [0, 1], K);
	const ship = geoXY(cam, along(VOYAGE, vT), 0, 40);
	const mac = geoXY(cam, P.macedonia, 0, 60);
	const phil = geoXY(cam, P.philippi);
	const lT = interpolate(frame, [F('letter'), F('prison.', 2, 200)], [0, 1], K);
	const letter = geoXY(cam, along([P.rome, P.philippi], lT), 0, -Math.sin(lT * Math.PI) * 140 + 30);

	return (
		<AbsoluteFill style={{background: '#04060c'}}>
			<div style={{position: 'absolute', inset: 0, transform: shake}}>
				<div style={{position: 'absolute', inset: 0, filter: `grayscale(${grey}) contrast(${1 + grey * 0.15})`}}>
					<GlobeSurface cam={cam} dim={Math.min(0.85, dim)} stars />
					<GlobeBorders cam={cam} opacity={0.22 * (1 - stage)} />
				</div>
				{stage > 0 ? (
					<div style={{position: 'absolute', inset: -60, opacity: stage, backgroundImage: `url(${staticFile('cast/pj_cover.png')})`, backgroundSize: '230% auto', backgroundPosition: '25% 0%', filter: `blur(16px) brightness(${0.3 + warm * 0.12}) saturate(0.8)`, transform: `scale(${1.08 + frame * 0.0004})`}} />
				) : null}
				<GlobeCountry3D cam={cam} names={['Ancient Macedonia']} color="#d79a1e" frame={frame} start={F('Macedonia', 1, -100)} end={F('sails', 1, 300)} />

				{/* HOOK: the jailer, grey world, one word at a time */}
				<Art name="pj_jailer_kneel" width={820} x={540} y={1170} frame={frame} start={0} end={B.vision + 6} />

				{/* VISION */}
				<Art name="pj_macedonian_vision" width={330} x={mac.x - 230} y={mac.y + 40} frame={frame} start={F('man', 1, -150)} end={B.voyage + 8} />
				<SpeechBubble text="Come over and help us!" x={Math.min(760, mac.x + 230)} y={mac.y - 470} frame={frame} start={F('Come', 1, -60)} end={B.voyage + 4} tail="left" width={460} />
				<Fade frame={frame} start={F('Come', 1, 150)} end={B.voyage + 4} style={{left: Math.min(760, mac.x + 230), top: mac.y - 450, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="Acts 16:9" size={22} />
				</Fade>

				{/* VOYAGE: Troas → Samothrace → Neapolis → Philippi */}
				<Arrow3D cam={cam} via={VOYAGE} frame={frame} start={F('sails', 1, -60)} dur={Math.max(20, F('Philippi,') - F('sails'))} end={B.lydia + 10} dashed width={20} bow={0.05} />
				<GroundLabel cam={cam} at={[26.9, 39.3]} text="ASIA" frame={frame} start={F('from', 1, -100)} end={F('Philippi,', 1, 200)} size={70} color="#cfd8e6" />
				<GroundLabel cam={cam} at={[23.7, 42.75]} text="EUROPE" frame={frame} start={F('Europe.', 1, -150)} end={B.lydia + 6} size={110} color={GOLD} />
				{ship.visible ? <Art name="pj_ship" width={230} x={ship.x} y={ship.y + wobble(frame, 0.25, 1) * 4} frame={frame} start={F('sails', 1, -150)} end={F('Philippi,', 1, 350)} /> : null}
				<PinRain cam={cam} pts={[P.troas]} frame={frame} start={F('Troas,', 1, -80)} end={B.lydia} size={52} />
				<PinRain cam={cam} pts={[P.philippi]} frame={frame} start={F('Philippi,', 1, -80)} end={B.thrown} size={60} color="#ffd23f" />
				<Fade frame={frame} start={F('Philippi,', 1, 0)} end={B.lydia} style={{left: phil.x - 40, top: phil.y + 10, translate: '-100% 0', textAlign: 'right'}}>
					<div style={{fontFamily: serif, fontWeight: 900, fontSize: 64, color: 'white', textShadow: '0 4px 12px rgba(0,0,0,.95)'}}>Philippi</div>
					<div style={{fontFamily: sans, fontWeight: 900, fontSize: 28, letterSpacing: 4, color: GOLD, textShadow: '0 2px 8px rgba(0,0,0,.95)'}}>ROMAN COLONY</div>
				</Fade>
				<ChapterBadge n={1} label="Europe" frame={frame} start={F('Europe.', 1, -100)} end={B.income} y={330} />

				{/* LYDIA, from Thyatira */}
				<Arrow3D cam={cam} via={[P.thyatira, P.philippi]} frame={frame} start={F('Lydia', 1, -200)} dur={18} end={B.income} color="#b36bff" width={16} dashed bow={0.18} />
				<Art name="pj_lydia" width={380} x={220} y={1175} frame={frame} start={F('Lydia', 1, -100)} end={B.income + 4} />
				<Art name="pj_purple_cloth" width={250} x={800} y={1185} frame={frame} start={F('believes,', 1, -100)} end={B.income + 4} />
				<NumberBox text="1st" sub="RECORDED CONVERT IN EUROPE" x={640} y={560} frame={frame} start={F('first', 1, -60)} end={B.income + 2} />
				<Fade frame={frame} start={F('first', 1, 300)} end={B.income + 2} style={{left: 640, top: 660, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="Acts 16:14" size={22} />
				</Fade>

				{/* INCOME: the owners */}
				<Art name="pj_owners" width={640} x={420} y={1175} frame={frame} start={F('owners', 1, -250)} end={B.arrest + 4} />
				<Art name="pj_coins" width={300} x={790} y={1100} frame={frame} start={F('lose', 1, -100)} end={B.arrest + 4} />
				<SpeechBubble text="These men are disturbing our city!" x={470} y={600} frame={frame} start={F('frees', 1, 0)} end={B.arrest + 2} tail="left" width={540} shout />
				<Fade frame={frame} start={F('frees', 1, 300)} end={B.arrest + 2} style={{left: 470, top: 620, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="Acts 16:20" size={22} />
				</Fade>

				{/* ARREST: magistrates, rods, the inner prison */}
				{frame >= B.arrest - 6 && frame < B.thrown + 10 ? (
					<div style={{position: 'absolute', inset: 0, opacity: Math.min(interpolate(frame, [B.arrest - 6, B.arrest + 4], [0, 1], K), interpolate(frame, [B.thrown, B.thrown + 10], [1, 0], K))}}>
						<div style={{position: 'absolute', left: phil.x, top: phil.y + 140, translate: '-50% 0', scale: String(interpolate(frame, [B.arrest, B.thrown + 10], [0.85, 1.6], K))}}>
							<Art name="pj_city_philippi" width={760} x={0} y={0} frame={frame} start={B.arrest - 6} end={B.thrown + 10} />
						</div>
					</div>
				) : null}
				<Art name="pj_magistrates" width={680} x={540} y={1175} frame={frame} start={F('beaten', 1, -200)} end={B.thrown + 8} />
				<Art name="pj_rods" width={170} x={880} y={760} frame={frame} start={F('rods', 1, -80)} end={B.thrown + 8} />
				<Art name="pj_stocks" width={560} x={540} y={1150} frame={frame} start={B.thrown + 6} end={B.midnight + 8} />
				<ChapterBadge n={2} label="The inner prison" frame={frame} start={F('inner', 1, -100)} end={B.quake} y={330} />
				<Fade frame={frame} start={F('inner', 1, 200)} end={B.midnight + 2} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="Acts 16:22-24" size={22} />
				</Fade>

				{/* MIDNIGHT: singing in the stocks */}
				<Art name="pj_moon" width={240} x={800} y={560} frame={frame} start={B.midnight} end={B.sword} />
				<Art name="pj_paul_silas_stocks" width={940} x={540} y={1175} frame={frame} start={B.midnight + 4} end={F('Every', 1, 100)} />
				<Fade frame={frame} start={F('singing', 1, 0)} end={B.quake} style={{left: 540, top: 560, translate: '-50% 0', textAlign: 'center'}}>
					{['♪', '♫', '♪'].map((n, i) => (
						<span key={i} style={{display: 'inline-block', margin: '0 26px', fontSize: 80, color: GOLD, textShadow: '0 0 20px rgba(255,210,122,.8)', transform: `translateY(${Math.sin((frame + i * 9) / 7) * 18 - (frame - F('singing')) * 1.2}px)`}}>{n}</span>
					))}
				</Fade>

				{/* EARTHQUAKE: doors open, chains fall */}
				<Art name="pj_prison_door" width={560} x={540} y={1175} frame={frame} start={F('door', 1, -100)} end={B.sword + 6} />
				{frame >= F('chain', 1, -50) && frame < B.sword + 6 ? (
					<div style={{position: 'absolute', left: 0, top: 0, translate: `0 ${interpolate(frame, [F('chain'), F('chain') + 18], [-60, 140], K)}px`, rotate: `${interpolate(frame, [F('chain'), F('chain') + 18], [-20, 25], K)}deg`}}>
						<Art name="pj_chains" width={300} x={820} y={900} frame={frame} start={F('chain', 1, -50)} end={B.sword + 6} />
					</div>
				) : null}
				<QuakeDust frame={frame} start={B.quake + fr(700)} dur={60} />
				<Fade frame={frame} start={F('door', 1, 200)} end={B.sword} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="Acts 16:26" size={22} />
				</Fade>

				{/* THE SWORD */}
				<Art name="pj_jailer_sword" width={480} x={720} y={1175} frame={frame} start={F('jailer', 2, -150)} end={B.question + 2} />
				<Fade frame={frame} start={F('Losing', 1, 0)} end={B.shout} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<ContextTag text="guards paid with their lives · Acts 12:19" />
				</Fade>

				{/* PAUL SHOUTS */}
				<SpeechBubble text="Don't harm yourself! We are all here!" x={300} y={540} frame={frame} start={F('shouts', 1, 80)} end={B.question} tail="right" width={500} shout />
				<Fade frame={frame} start={F('shouts', 1, 300)} end={B.question} style={{left: 330, top: 580, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="Acts 16:28" size={22} />
				</Fade>

				{/* THE QUESTION */}
				<Art name="pj_jailer_kneel" width={840} x={540} y={1175} frame={frame} start={B.question} end={B.family + 4} />
				<SpeechBubble text="Sirs, what must I do to be saved?" x={540} y={460} frame={frame} start={F('Sirs', 1, -60)} end={B.answer} tail="left" width={600} />
				<Fade frame={frame} start={F('Sirs', 1, 250)} end={B.answer} style={{left: 540, top: 480, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="Acts 16:30" size={22} />
				</Fade>

				{/* THE ANSWER */}
				<Fade frame={frame} start={B.answer} end={B.family + 2} style={{left: 90, right: 90, top: 330, textAlign: 'center'}}>
					<div style={{fontFamily: serif, fontWeight: 900, fontSize: 70, lineHeight: 1.12, color: GOLD, textShadow: '0 0 30px rgba(255,200,110,.45), 0 4px 14px rgba(0,0,0,.95)'}}>
						“Believe in the Lord Jesus, and you will be saved”
					</div>
					<div style={{marginTop: 18}}>
						<KindTag kind="SCRIPTURE" refText="Acts 16:31" size={24} />
					</div>
				</Fade>

				{/* THE FAMILY */}
				<Art name="pj_family_baptism" width={980} x={540} y={1175} frame={frame} start={B.family} end={B.twist + 8} />
				<Fade frame={frame} start={F('baptized.', 1, -150)} end={B.twist + 2} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="Acts 16:33-34" size={22} />
				</Fade>

				{/* TWIST: a letter from another prison */}
				<GroundLabel cam={cam} at={[12.6, 42.9]} text="ROME" frame={frame} start={F('Paul', 5, -100)} end={END} size={72} color="#e8eef8" />
				<Art name="pj_paul_writing" width={360} x={230} y={1180} frame={frame} start={F('Paul', 5, -100)} end={END} />
				<Arrow3D cam={cam} via={[P.rome, P.philippi]} frame={frame} start={F('letter', 1, -50)} dur={Math.max(14, F('prison.', 2) - F('letter'))} end={END} width={18} bow={0.22} />
				{frame >= F('letter', 1, -50) && letter.visible ? <Art name="pj_scroll_letter" width={150} x={letter.x} y={letter.y} frame={frame} start={F('letter', 1, -50)} end={END} /> : null}
				<Fade frame={frame} start={F('another', 1, 0)} end={B.joy} style={{left: 230, top: 520, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="Phil 1:13 · in chains" size={22} />
				</Fade>
			</div>

			{/* grading layers */}
			<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 55%, transparent 40%, rgba(120,0,0,.55) 100%)', opacity: red}} />
			<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 60%, rgba(255,170,70,.28), transparent 65%)', opacity: warm, mixBlendMode: 'screen'}} />
			<div style={{position: 'absolute', inset: 0, background: 'white', opacity: flash}} />
			<Vignette />
			<TiltShift frame={frame} start={B.joy} />

			{/* JOY */}
			{frame >= B.joy
				? (() => {
						const s = interpolate(frame, [B.joy, B.joy + 4, B.joy + 9], [2.4, 0.92, 1], K);
						return (
							<div style={{position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', scale: String(s)}}>
								<div style={{fontFamily: serif, fontWeight: 900, fontSize: 260, lineHeight: 1, color: GOLD, letterSpacing: 10, textShadow: '0 0 60px rgba(255,210,122,.6), 0 10px 0 rgba(0,0,0,.55)'}}>JOY</div>
								<div style={{marginTop: 22, fontFamily: sans, fontWeight: 800, fontSize: 40, color: 'white', textShadow: '0 3px 10px rgba(0,0,0,.95)'}}>“Rejoice in the Lord always”</div>
								<div style={{marginTop: 14}}>
									<KindTag kind="SCRIPTURE" refText="Philippians 4:4" size={24} />
								</div>
							</div>
						);
				  })()
				: null}

			<YearBadge steps={[[F('Around', 1, 200), 'c. AD 50'], [F('midnight,', 1, 100), 'MIDNIGHT'], [F('later,', 1, 50), 'c. AD 61']]} frame={frame} end={B.joy - 2} y={190} />
			<OneWord words={words.filter((w) => w.s < HOOK_END).map((w) => [fr(w.s), w.w.replace(/[?,.]/g, '').toUpperCase()] as [number, string])} frame={frame} end={fr(HOOK_END) + 2} y={1330} hot={['jailer', 'beg', 'prisoners', 'save']} />
			<KeyCaptions chunks={captions} frame={frame} keywords={KEYWORDS} />
			<Watermark placement="safe" />

			{/* AUDIO */}
			<Audio src={staticFile('jailer/vo.wav')} volume={VO_VOL} />
			<Audio src={staticFile('music/jailer-bed.wav')} volume={MUSIC_VOL} />
			{SFX.map(([name, t, vol, cap], i) => {
				const start = fr(t - (PEAK_MS[name] ?? 0));
				const len = cap ? fr(cap) : undefined;
				return (
					<Sequence key={i} from={Math.max(0, start)} durationInFrames={len} layout="none">
						<Audio
							src={staticFile(`sfx/${name}.wav`)}
							volume={(f) => (len ? vol * interpolate(f, [len - 12, len], [1, 0], K) : vol)}
							trimBefore={start < 0 ? -start : undefined}
						/>
					</Sequence>
				);
			})}
		</AbsoluteFill>
	);
};
