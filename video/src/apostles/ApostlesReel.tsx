import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import {aim, GlobeBorders, GlobeCam, GlobeCountry3D, GlobeMove, GlobeSurface, globeAt, globePoint} from '../components/Globe';
import {KeyCaptions, RedSlam} from '../components/Explainer';
import {Watermark} from '../components/Text';
import {wobble} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans, serif} from '../lib/fonts';
import wordsJson from './words.json';
import peaks from '../../public/sfx/elevenlabs/norm/peaks.json';
import {Vignette} from '../thomas/fx';
import {Art} from '../letters/parts';
import {GOLD, Journey, KindTag, Medallion, Ring} from './parts';

// "Where did the 12 apostles go? Tradition says only one died of old age." Every stop is tagged SCRIPTURE or
// TRADITION on screen. Script and sources: ./script.json. Every cue is keyed to a spoken word.
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
const captions = buildCaptions(words);
export const DURATION_MS = words[words.length - 1].e + 1700;

type LL = [number, number];
const P = {
	jerusalem: [35.23, 31.78] as LL,
	rome: [12.45, 41.9] as LL,
	patras: [21.73, 38.25] as LL,
	chennai: [80.27, 13.03] as LL,
	hierapolis: [29.12, 37.93] as LL,
	armenia: [44.5, 40.18] as LL,
	persia: [52.5, 32.4] as LL,
	parthia: [58.5, 35.3] as LL,
	ethiopia: [39.5, 9.0] as LL,
	trier: [6.64, 49.75] as LL,
	patmos: [26.55, 37.32] as LL,
	ephesus: [27.34, 37.94] as LL,
};
const TWELVE = [
	{id: 'peter', name: 'Peter'},
	{id: 'andrew', name: 'Andrew'},
	{id: 'james', name: 'James'},
	{id: 'john', name: 'John'},
	{id: 'philip', name: 'Philip'},
	{id: 'bartholomew', name: 'Bartholomew'},
	{id: 'thomas', name: 'Thomas'},
	{id: 'matthew', name: 'Matthew'},
	{id: 'james_alphaeus', name: 'James Alphaeus'},
	{id: 'jude', name: 'Jude'},
	{id: 'simon', name: 'Simon'},
	{id: 'judas', name: 'Judas'},
];
// dark country tiles (each its own colour)
const TILE: [string[], string, string, number][] = []; // filled in the component (needs frames)

// ---------- camera ----------
const START = aim(P.jerusalem, 1300, 12, 900);
const MOVES: GlobeMove[] = [
	{t0: 0, t1: at('Judas') - 300, ...aim(P.jerusalem, 1500, 14, 900)},
	{t0: at('Judas') - 300, t1: at('Judas') + 500, ...aim(P.jerusalem, 3000, 26, 1000)}, // Jerusalem close
	{t0: at('rest') - 200, t1: at('continents.'), ...aim([42, 30], 560, 6, 880)}, // the whole Old World
	{t0: at('Peter') - 300, t1: at('Peter') + 500, ...aim([24, 37], 1300, 10, 920)}, // Rome, Greece
	{t0: at('Thomas') - 400, t1: at('Thomas') + 300, ...aim([57, 24], 720, 8, 900)}, // India
	{t0: at('Philip') - 300, t1: at('Philip') + 400, ...aim([32, 35], 1700, 12, 940)}, // Turkey
	{t0: at('Bartholomew') - 300, t1: at('Bartholomew') + 400, ...aim([44, 35], 1250, 10, 920)}, // Armenia, Persia
	{t0: at('Matthew,') - 300, t1: at('Matthew,') + 400, ...aim([46, 24], 880, 8, 900)}, // Ethiopia or Persia
	{t0: at('James', 2) - 300, t1: at('James', 2) + 400, ...aim(P.jerusalem, 2400, 20, 980)}, // no trace
	{t0: at('Matthias', 2) - 300, t1: at('Matthias', 2) + 500, ...aim([20, 42], 1050, 10, 900)}, // Germany
	{t0: at('And', 2) - 200, t1: at('And', 2) + 700, ...aim([28, 36.5], 2600, 14, 960)}, // Patmos, Ephesus
	{t0: at('Twelve', 2) - 200, t1: at('followed.') + 400, ...aim([40, 26], 520, 0, 900)}, // the whole world
];

// ---------- sound ----------
const PEAK_MS: Record<string, number> = {};
const EL = (n: string): string => `elevenlabs/norm/${n}`;
Object.entries(peaks as Record<string, {peak_ms: number}>).forEach(([n, v]) => (PEAK_MS[EL(n)] = v.peak_ms));
const el = (n: string, ms: number, vol: number): [string, number, number] => [EL(n), ms, vol];
// journeys: [id, name, place, destination, kind, ref, start word (nth), landing word (nth), label side]
type J = [string, string, string, LL, 'SCRIPTURE' | 'TRADITION', string | undefined, [string, number], [string, number], 1 | -1];
const JOURNEYS: J[] = [
	['peter', 'Peter', 'Rome', P.rome, 'TRADITION', undefined, ['Peter', 1], ['Rome.', 1], -1],
	['andrew', 'Andrew', 'Patras, Greece', P.patras, 'TRADITION', undefined, ['Andrew', 1], ['Greece.', 1], -1],
	['thomas', 'Thomas', 'India', P.chennai, 'TRADITION', undefined, ['Thomas', 1], ['India.', 1], -1],
	['philip', 'Philip', 'Hierapolis, Turkey', P.hierapolis, 'TRADITION', undefined, ['Philip', 1], ['Hierapolis', 1], -1],
	['bartholomew', 'Bartholomew', 'Armenia', P.armenia, 'TRADITION', undefined, ['Bartholomew', 1], ['Armenia,', 1], -1],
	['simon', 'Simon & Jude', 'Persia', P.persia, 'TRADITION', undefined, ['Simon', 1], ['Persia.', 1], -1],
	['matthew', 'Matthew', 'Ethiopia?', P.ethiopia, 'TRADITION', undefined, ['Matthew,', 1], ['Ethiopia', 1], -1],
	['matthias', 'Matthias', 'Trier, Germany', P.trier, 'TRADITION', undefined, ['Matthias', 2], ['Germany,', 1], 1],
];
const SFX: [string, number, number][] = [
	// hook: the group appears, the twelve portraits chime into a ring, eleven go grey, the "?" glows
	el('swoosh-flyby', 200, 0.25),
	...[0, 3, 6, 9].map((k, i): [string, number, number] => el('medallion-chime', at('Tradition') - 150 + k * 40, 0.16 + i * 0.03)),
	el('reverse-suck-drop', at('only') - 200, 0.3),
	el('sparkle-reveal', at('only') + 250, 0.3),
	el('impact-sub-boom', at('old') + 40, 0.5),
	// Jerusalem: Judas, Matthias, James (scripture)
	el('ring-pulse', at('Judas') + 60, 0.35),
	el('medallion-chime', at('Matthias') + 30, 0.4),
	el('medallion-chime', at('James') + 30, 0.4),
	el('impact-sub-boom', at('killed') + 40, 0.45),
	el('wax-seal-stamp', at('Bible.') + 60, 0.5),
	// the rest scatter: each line streaks out, the portrait chimes as it lands, the country tile thuds up
	el('swoosh-flyby', at('rest') + 100, 0.4),
	...JOURNEYS.flatMap(([, , , , , , s, l]): [string, number, number][] => [
		el('comet-streak', at(s[0], s[1]) - 100, 0.32),
		el('medallion-chime', at(l[0], l[1]) + 20, 0.38),
		el('stone-tile-rise', at(l[0], l[1]) + 60, 0.42),
	]),
	el('comet-streak', at('or') - 100, 0.28),
	el('medallion-chime', at('Persia.', 2) + 20, 0.3),
	el('ring-pulse', at('disagree.') + 60, 0.3),
	el('medallion-chime', at('James', 2) + 30, 0.35),
	el('reverse-suck-drop', at('trace') - 150, 0.35),
	// the one who lived: John
	el('swoosh-flyby', at('And', 2) - 100, 0.35),
	el('ring-pulse', at('lived,') + 60, 0.3),
	el('sparkle-reveal', at('John.') + 40, 0.45),
	el('medallion-chime', at('John.') + 60, 0.45),
	el('comet-streak', at('Exiled') - 100, 0.28),
	el('medallion-chime', at('Patmos,') + 20, 0.35),
	el('choir-swell', at('Exiled') + 200, 0.22),
	el('comet-streak', at('he') - 50, 0.25),
	el('medallion-chime', at('Ephesus.') + 20, 0.38),
	// finale: all the lines burst out again; two billion
	el('swoosh-flyby', at('Twelve', 2) - 100, 0.35),
	el('comet-streak', at('Twelve', 2) + 50, 0.3),
	el('comet-streak', at('Twelve', 2) + 250, 0.25),
	el('comet-streak', at('ordinary') + 100, 0.22),
	el('impact-sub-boom', at('billion') + 40, 0.45),
	el('church-bell', at('followed.') + 500, 0.32),
];
/** label positions that keep each name clear of the neighbouring medallions (checked on stills) */
const LABEL_POS: Record<string, {side?: 1 | -1; dx?: number; dy?: number}> = {
	philip: {side: 1, dx: 40, dy: -290}, // up and right, over the Black Sea, clear of Andrew in Greece
	simon: {side: -1, dx: -30, dy: 130}, // below-left of the Iran slab (clear of the right-edge buttons)
};
const MUSIC_VOL = 0.1;
const VO_VOL = 0.85;
const KEYWORDS = new Set('twelve only old judas matthias james herod bible three continents peter rome andrew greece thomas india philip turkey bartholomew armenia simon jude persia matthew ethiopia alphaeus trace germany alps john patmos ephesus billion'.split(' '));
void TILE;

/** A medallion pinned to a point of the globe with a name, a line and a SCRIPTURE / TRADITION tag (no route). */
const Spot: React.FC<{cam: GlobeCam; at: LL; frame: number; start: number; end: number; id: string; name: string; line: string; kind: 'SCRIPTURE' | 'TRADITION'; refText?: string; dim?: number; side?: 1 | -1; ring?: string}> = ({
	cam,
	at: ll,
	frame,
	start,
	end,
	id,
	name,
	line,
	kind,
	refText,
	dim = 0,
	side = 1,
	ring,
}) => {
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, ll);
	if (!p.visible) return null;
	const s = spring({frame: frame - start, fps: 30, config: {damping: 11, stiffness: 170}});
	const o = Math.min(interpolate(frame, [start, start + 4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), interpolate(frame, [end - 8, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			<div style={{position: 'absolute', left: p.x, top: p.y, translate: '-50% -50%', width: 18, height: 18, borderRadius: '50%', background: '#fff6d8', border: '4px solid #e8242f'}} />
			<div style={{position: 'absolute', left: p.x, top: p.y - 150, translate: '-50% -50%', scale: String(s)}}>
				<Medallion id={id} name={name} size={190} dim={dim} ring={ring} />
			</div>
			<div style={{position: 'absolute', left: p.x + side * 120, top: p.y - 380, translate: side > 0 ? '0 0' : '-100% 0', textAlign: side > 0 ? 'left' : 'right', whiteSpace: 'nowrap', opacity: interpolate(frame - start, [4, 12], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
				<div style={{fontFamily: serif, fontWeight: 900, fontSize: 58, color: GOLD, textShadow: '0 3px 10px rgba(0,0,0,.95), 0 0 2px #000'}}>{name}</div>
				<div style={{fontFamily: sans, fontWeight: 900, fontSize: 32, letterSpacing: 2, color: 'white', textShadow: '0 2px 8px rgba(0,0,0,.95)', margin: '2px 0 8px'}}>{line.toUpperCase()}</div>
				<KindTag kind={kind} refText={refText} size={22} />
			</div>
		</div>
	);
};

export const ApostlesReel: React.FC = () => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = globeAt(ms, START, MOVES);
	const spin = interpolate(frame, [F('Twelve', 2), fr(DURATION_MS)], [0, 30], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const cam: GlobeCam = {...base, lon: base.lon + spin + 0.3 * wobble(frame, 0.02, 3), lat: base.lat + 0.15 * wobble(frame + 400, 0.017, 2)};
	const END = fr(DURATION_MS) + 10;
	const H3 = Math.max(8, Math.min(18, cam.r * 0.006));
	const hookEnd = F('Judas', 1, -150);
	const dim = interpolate(frame, [hookEnd - 10, hookEnd + 6], [0.6, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const land = (w: [string, number]) => F(w[0], w[1]);
	const finale = F('Twelve', 2);

	// countries raised as dark tiles when each apostle lands (and kept)
	const tiles: [string[], string, number][] = [
		[['Israel', 'Palestine'], '#4a2a78', F('Judas', 1, -200)],
		[['Italy'], '#1d6a3c', F('Rome.')],
		[['Greece'], '#1f4f8f', F('Greece.')],
		[['India'], '#9a4708', F('India.')],
		[['Turkey'], '#7a1426', F('Hierapolis')],
		[['Armenia'], '#0e5c5c', F('Armenia,')],
		[['Iran'], '#6b5214', F('Persia.')],
		[['Ethiopia'], '#2f5a1a', F('Ethiopia')],
		[['Germany'], '#2a3550', F('Germany,')],
	];

	return (
		<AbsoluteFill style={{background: '#02040a', overflow: 'hidden'}}>
			<GlobeSurface cam={cam} stars />
			<GlobeBorders cam={cam} opacity={0.16} />
			{tiles.map(([names, color, start]) => (
				<GlobeCountry3D key={names[0]} cam={cam} names={names} color={color} frame={frame} start={start} end={END} height={H3} />
			))}
			<AbsoluteFill style={{background: `rgba(2,4,10,${dim})`}} />

			{/* HOOK: twelve chosen; only one died of old age (who? revealed at the end) */}
			<div style={{position: 'absolute', left: 0, right: 0, top: 175, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 62, letterSpacing: 2, color: 'white', opacity: interpolate(frame, [0, 4, hookEnd - 6, hookEnd], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}), textShadow: '0 4px 12px rgba(0,0,0,.9)'}}>
				JESUS CHOSE <span style={{color: GOLD, fontSize: 84}}>12</span> MEN
			</div>
			<RedSlam text="Only 1 died of old age" frame={frame} start={F('only')} end={hookEnd} y={270} size={84} />
			<Art name="ap_twelve_group" width={980} x={540} y={1180} frame={frame} start={0} end={F('Tradition', 1, 100)} />
			<Ring frame={frame} start={F('Tradition', 1, -150)} dimAt={F('only', 1, 100)} end={hookEnd} people={TWELVE} mysteryIndex={3} cy={780} radius={330} />

			{/* JUDAS, MATTHIAS, JAMES: Jerusalem, all in scripture */}
			<Spot cam={cam} at={P.jerusalem} frame={frame} start={F('Judas')} end={F('Matthias', 1, -100)} id="judas" name="Judas" line="Died in Jerusalem" kind="SCRIPTURE" refText="Acts 1:18" dim={0.8} ring="#666" side={-1} />
			<Spot cam={cam} at={P.jerusalem} frame={frame} start={F('Matthias')} end={F('James', 1, -100)} id="matthias" name="Matthias" line="Replaced Judas" kind="SCRIPTURE" refText="Acts 1:26" side={-1} />
			<Spot cam={cam} at={P.jerusalem} frame={frame} start={F('James')} end={F('rest', 1, -100)} id="james" name="James" line={frame >= F('Herod') ? 'Killed by Herod' : 'Son of Zebedee'} kind="SCRIPTURE" refText="Acts 12:2" side={-1} />
			<Art name="ap_matthias" width={430} x={250} y={1235} frame={frame} start={F('Matthias')} end={F('James', 1, -100)} />
			<Art name="ap_james" width={430} x={250} y={1235} frame={frame} start={F('James')} end={F('rest', 1, -100)} />
			<Art name="ap_james_alphaeus" width={430} x={250} y={1235} frame={frame} start={F('James', 2)} end={F('trace', 1, 200)} />
			{frame >= F('Bible.') && frame < F('rest', 1, -100) ? (
				<div style={{position: 'absolute', left: 540, top: 1080, translate: '-50% -50%', rotate: '-6deg', scale: String(2 - spring({frame: frame - F('Bible.'), fps: 30, config: {damping: 10, stiffness: 240}})), padding: '8px 26px', border: '6px solid #7fdcff', borderRadius: 12, background: 'rgba(4,12,24,.6)', fontFamily: sans, fontWeight: 900, fontSize: 56, letterSpacing: 4, color: '#7fdcff', whiteSpace: 'nowrap'}}>IN THE BIBLE</div>
			) : null}

			{/* THE REST SCATTERED ACROSS THREE CONTINENTS */}
			<RedSlam text="3 continents" frame={frame} start={F('three')} end={F('Peter', 1, -100)} y={230} size={84} />

			{/* THE JOURNEYS */}
			{(['body', 'label'] as const).map((layer) =>
				JOURNEYS.map(([id, name, place, to, kind, refText, s, l, side], i) => {
					const start = F(s[0], s[1], -150);
					const next = JOURNEYS[i + 1];
					const pos = LABEL_POS[id] ?? {};
					return (
						<Journey
							key={`${layer}${id}`}
							layer={layer}
							cam={cam}
							frame={frame}
							start={start}
							dur={Math.max(12, land(l) - start)}
							end={finale - 4}
							from={P.jerusalem}
							to={to}
							id={id}
							name={name}
							place={place}
							kind={kind}
							refText={refText}
							side={pos.side ?? side}
							dy={pos.dy}
							labelDx={pos.dx}
							labelEnd={id === 'matthew' ? F('James', 2, -100) : next ? F(next[6][0], next[6][1], -150) + 10 : F('And', 2, -100)}
						/>
					);
				}),
			)}
			{/* Jude rides with Simon; Matthew's second tradition (Persia / Parthia) */}
			<Journey cam={cam} frame={frame} start={F('Simon', 1, 0)} dur={Math.max(12, F('Persia.') - F('Simon'))} end={finale - 4} from={P.jerusalem} to={[P.persia[0] + 1.6, P.persia[1] - 1.2]} id="jude" name="" place="" kind="TRADITION" labelEnd={0} />
			<Journey cam={cam} frame={frame} start={F('or', 1, -150)} dur={Math.max(12, F('Persia.', 2) - F('or', 1, -150))} end={F('James', 2, -100)} from={P.jerusalem} to={P.parthia} id="matthew" name="Matthew" place="Persia?" kind="TRADITION" side={1} labelEnd={F('James', 2, -100)} color="#ffb35c" />
			{frame >= F('disagree.') && frame < F('James', 2, -100) ? (
				<div style={{position: 'absolute', left: 540, top: 330, translate: '-50% -50%', fontFamily: sans, fontWeight: 900, fontSize: 54, letterSpacing: 3, color: '#ffb35c', textShadow: '0 4px 12px rgba(0,0,0,.9)', whiteSpace: 'nowrap', opacity: interpolate(frame - F('disagree.'), [0, 6], [0, 1], {extrapolateRight: 'clamp'})}}>
					TRADITIONS DISAGREE
				</div>
			) : null}

			{/* JAMES, SON OF ALPHAEUS: no trace */}
			{frame >= F('James', 2) && frame < F('Matthias', 2, -150)
				? (() => {
						const t = frame - F('James', 2);
						const fade = interpolate(frame, [F('trace'), F('all.', 1, 300)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
						const p = globePoint(cam, P.jerusalem);
						return (
							<div style={{position: 'absolute', inset: 0, opacity: interpolate(t, [0, 5], [0, 1], {extrapolateRight: 'clamp'})}}>
								<div style={{position: 'absolute', left: p.x, top: p.y - 150 - fade * 60, translate: '-50% -50%', opacity: 1 - fade * 0.85, filter: `blur(${fade * 10}px)`}}>
									<Medallion id="james_alphaeus" name="James Alphaeus" size={190} />
								</div>
								<div style={{position: 'absolute', left: p.x - 120, top: p.y - 380, translate: '-100% 0', textAlign: 'right', whiteSpace: 'nowrap'}}>
									<div style={{fontFamily: serif, fontWeight: 900, fontSize: 52, color: GOLD, textShadow: '0 3px 10px rgba(0,0,0,.95)'}}>James</div>
									<div style={{fontFamily: sans, fontWeight: 900, fontSize: 30, letterSpacing: 2, color: 'white', textShadow: '0 2px 8px rgba(0,0,0,.95)', margin: '2px 0 8px'}}>SON OF ALPHAEUS</div>
									{frame >= F('no') ? <KindTag kind="TRADITION" refText="no trace" size={22} /> : null}
								</div>
							</div>
						);
				  })()
				: null}

			{/* MATTHIAS: north of the Alps */}
			{frame >= F('Alps.', 1, -200) && frame < F('And', 2, -100)
				? (() => {
						const a = globePoint(cam, [10.5, 46.5]);
						return a.visible ? (
							<div style={{position: 'absolute', left: a.x, top: a.y + 30, translate: '-50% 0', fontFamily: sans, fontWeight: 900, fontSize: 34, letterSpacing: 6, color: 'white', textShadow: '0 3px 10px rgba(0,0,0,.95)', whiteSpace: 'nowrap', opacity: interpolate(frame - F('Alps.', 1, -200), [0, 8], [0, 1], {extrapolateRight: 'clamp'})}}>
								▲ THE ALPS ▲
							</div>
						) : null;
				  })()
				: null}

			{/* THE ONE WHO LIVED: JOHN (Patmos: scripture; Ephesus: tradition) */}
			{frame >= F('And', 2, -100) && frame < finale
				? (() => {
						const reveal = spring({frame: frame - F('John.'), fps: 30, config: {damping: 12, stiffness: 160}});
						const flip = frame < F('John.') ? 1 : Math.abs(Math.cos(Math.min(1, reveal) * Math.PI));
						const mystery = frame < F('John.') || reveal < 0.5;
						return (
							<div style={{position: 'absolute', left: 300, top: 470, translate: '-50% -50%', scale: `${flip} 1`}}>
								<Medallion id="john" name="John" size={240} glow={0.9} mystery={mystery} />
							</div>
						);
				  })()
				: null}
			{frame >= F('John.') && frame < finale ? (
				<div style={{position: 'absolute', left: 300, top: 610, translate: '-50% 0', textAlign: 'center', fontFamily: serif, fontWeight: 900, fontSize: 80, color: GOLD, textShadow: '0 4px 14px rgba(0,0,0,.95)', opacity: interpolate(frame - F('John.'), [6, 14], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
					John
				</div>
			) : null}
			<Journey cam={cam} frame={frame} start={F('Exiled', 1, -100)} dur={Math.max(12, F('Patmos,') - F('Exiled', 1, -100))} end={finale - 4} from={P.jerusalem} to={P.patmos} id="john" name="Patmos" place="exiled here" kind="SCRIPTURE" refText="Rev 1:9" side={-1} dy={40} labelEnd={F('he', 1, 400)} />
			<Journey cam={cam} frame={frame} start={F('he', 1, 0)} dur={Math.max(12, F('Ephesus.') - F('he'))} end={finale - 4} from={P.patmos} to={P.ephesus} id="john" name="Ephesus" place="died an old man" kind="TRADITION" side={1} dy={-190} labelDx={40} color="#ffe9a8" />
			<Art name="ap_john_old" width={330} x={210} y={1245} frame={frame} start={F('died', 4, -200)} end={finale} />

			{/* FINALE: twelve ordinary men; more than two billion people */}
			{frame >= finale
				? [P.rome, P.patras, P.chennai, P.hierapolis, P.armenia, P.persia, P.ethiopia, P.trier, P.ephesus, P.parthia, [-8.54, 42.88] as LL].map((to, i) => (
						<Journey key={i} cam={cam} frame={frame} start={finale + i * 2} dur={18} end={END} from={P.jerusalem} to={to} id={TWELVE[i % 12].id} name="" place="" kind="TRADITION" labelEnd={0} />
				  ))
				: null}
			{frame >= F('billion', 1, -300)
				? (() => {
						const n = interpolate(frame, [F('two', 1, -100), F('people')], [0, 2], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
						return (
							<div style={{position: 'absolute', left: 0, right: 0, top: 210, textAlign: 'center', opacity: interpolate(frame - F('billion', 1, -300), [0, 6], [0, 1], {extrapolateRight: 'clamp'})}}>
								<div style={{fontFamily: sans, fontWeight: 900, fontSize: 130, color: GOLD, textShadow: '0 0 30px rgba(255,210,122,.5), 0 6px 0 rgba(0,0,0,.6)'}}>{n.toFixed(1)} BILLION+</div>
								<div style={{fontFamily: sans, fontWeight: 900, fontSize: 40, letterSpacing: 5, color: 'white', textShadow: '0 3px 10px rgba(0,0,0,.9)'}}>FOLLOW HIM TODAY</div>
							</div>
						);
				  })()
				: null}
			<Art name="ap_world_believers" width={980} x={540} y={1250} frame={frame} start={F('today,', 1, -100)} end={END} fadeBottom={82} />

			<Vignette />
			<KeyCaptions chunks={captions} frame={frame} keywords={KEYWORDS} />
			<Watermark placement="safe" />

			{/* AUDIO */}
			<Audio src={staticFile('apostles/vo.wav')} volume={VO_VOL} />
			<Audio src={staticFile('music/apostles-bed.wav')} volume={MUSIC_VOL} />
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
