import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {GlobeBorders, GlobeCam, GlobeSurface, globePoint} from '../components/Globe';
import {KeyCaptions} from '../components/Explainer';
import {Watermark} from '../components/Text';
import {ChapterBadge, GroundLabel, NumberBox, OneWord, TiltShift} from '../components/RefFx';
import {CountUp} from '../components/DocFx';
import {camAt, EndDot, Fade, FollowButton, LL, NumPin, shot, ShotMove, Stamp, TheoryBoard, TheoryTag} from '../components/LostSeries';
import {wobble} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans, serif} from '../lib/fonts';
import {Cue, cueSheet, planMix, SfxMeta, Stem} from '../lib/sfxMix';
import {MixAudio} from '../components/MixAudio';
import wordsJson from './words.json';
import sfxMeta from '../../public/sfx/lufs20/meta.json';
import {Vignette} from '../thomas/fx';
import {Art} from '../letters/parts';
import {GOLD, KindTag} from '../apostles/parts';

// "Lost in the Bible, part 4: Where is the real Mount Sinai?" — our usual flow: hook ladder (God came down in fire →
// nobody knows which mountain → the Ten Commandments → the only clue, 11 days from Kadesh → 4 theories → strangest →
// comment your number → Hebrews 12: not the mountain of fire, Mount Zion → part 5 teaser). Sources: ./script.json.
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
export const DURATION_MS = words[words.length - 1].e + 1700;
const HOOK_END = at('The') - 150;
const captions = buildCaptions(words).filter((c) => c.s >= HOOK_END - 50);
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const P = {
	musa: [33.975, 28.539] as LL, // Jebel Musa, southern Sinai
	lawz: [35.3, 28.65] as LL, // Jabal al-Lawz, NW Saudi Arabia (Midian)
	karkom: [34.75, 30.29] as LL, // Har Karkom, Negev
	badr: [37.24, 27.25] as LL, // Hala-'l Badr volcano (Humphreys)
	kadesh: [34.42, 30.65] as LL, // Kadesh-barnea (Ein el-Qudeirat)
	sodom: [35.45, 31.3] as LL, // Dead Sea plain
};
/** a ring of `km` around a point, as globe coordinates (for "11 days' walk") */
const ringAround = (c: LL, km: number, n = 72): LL[] =>
	Array.from({length: n + 1}, (_, i) => {
		const a = (i / n) * Math.PI * 2;
		return [c[0] + (km / (111.3 * Math.cos((c[1] * Math.PI) / 180))) * Math.cos(a), c[1] + (km / 111.3) * Math.sin(a)] as LL;
	});
const WALK_RING = ringAround(P.kadesh, 240); // ~11 days at ~20-22 km a day (schematic)

// ---------- camera ----------
const START = shot([34.6, 29.2], 1700, 8, 900);
const PENINSULA = shot([34.6, 29.3], 5200, 22, 700);
const FOUR = shot([35.4, 28.9], 4600, 20, 700);
const MOVES: ShotMove[] = [
	{t0: at('The') - 200, t1: at('smoked') + 200, ...PENINSULA}, // the mountain of fire
	{t0: at('And', 3) - 200, t1: at('clue?') + 200, ...shot([34.42, 30.1], 4400, 20, 760)}, // the clue: 11 days from Kadesh
	{t0: at('So') - 150, t1: at('theories.'), ...FOUR}, // four places
	{t0: at('One') - 150, t1: at('Musa') + 200, ...shot(P.musa, 14000, 32, 640)}, // 1 Jebel Musa
	{t0: at('Two') - 150, t1: at('Midian,') + 200, ...shot(P.lawz, 12000, 30, 640)}, // 2 Midian
	{t0: at('Three') - 150, t1: at('Karkom') + 200, ...shot(P.karkom, 14000, 32, 640)}, // 3 Har Karkom
	{t0: at('And', 5) - 60, t1: at('volcano.') + 200, ...shot(P.badr, 12000, 30, 640)}, // 4 the volcano
	{t0: at('Which', 2) - 200, t1: at('believe?'), ...FOUR},
	{t0: at('But', 2) - 60, t1: at('surprise.'), ...PENINSULA},
	{t0: at('We', 2) - 100, t1: at('Zion,') + 300, ...shot([40, 20], 330, 0, 1520)}, // up into the stars: Mount Zion
	{t0: at('Next') - 200, t1: at('Sodom') + 200, ...shot(P.sodom, 9000, 26, 640)}, // part 5: Sodom
];

// ---------- scene cuts (audio scenes) and the music's silent drops ----------
const CUTS = [
	HOOK_END,
	at('There') - 100,
	at('And', 3) - 100,
	at('So') - 100,
	at('One') - 100,
	at('Two') - 100,
	at('Three') - 100,
	at('And', 5) - 60,
	at('Which', 2) - 100,
	at('But', 2) - 60,
	at('We', 2) - 100,
	at('Next') - 100,
	DURATION_MS - 300,
];
const DROPS: [number, number][] = [[9300, 9720], [40080, 40500], [48530, 48980]]; // music_cut stop-downs

// ---------- sound (mixing standard). Hits sit in measured silences of the voice (20 ms slices < -45 dBFS). ----------
const CUES: Cue[] = [
	// hook: the mountain of fire
	{n: 'temple-fire', at: 0, anchor: 'start', db: -18},
	{n: 'earthquake-prison', at: 0, anchor: 'start', db: -20},
	// Exodus 19: the trumpet, the smoke, the shaking
	{n: 'shofar-blast', at: HOOK_END + 20, anchor: 'start', db: -14, cap: 2400, fadeOut: 600}, // the trumpet (Exodus 19:16) opens the scene
	{n: 'earthquake-prison', at: at('whole') - 300, anchor: 'start', db: -18},
	// the Ten Commandments
	{n: 'number-stamp', at: 12300, anchor: 'start', db: -10, cap: 300}, // silence 12.30-12.82
	// the clue: 11 days from Kadesh
	{n: 'pin-drop-tick', at: 14140, anchor: 'start', db: -9}, // silence 14.12-14.32
	{n: 'radar-sweep', at: at('eleven') + 40, db: -14, cap: 1000},
	// four theories
	{n: 'swoosh-flyby', at: at('So') - 100},
	...[0, 1, 2, 3].map((i): Cue => ({n: 'pin-drop-tick', at: at('There', 2) + 100 + i * 130, db: -10})),
	// 1 Jebel Musa
	{n: 'comet-streak', at: at('One') + 50, cap: 900, fadeOut: 300},
	{n: 'desert-wind', at: at('One') - 50, anchor: 'start', db: -19},
	{n: 'number-stamp', at: 20160, anchor: 'start', db: -10, cap: 380}, // silence 20.16-20.56
	// 2 Saudi Arabia / Midian
	{n: 'comet-streak', at: at('Two') + 50, cap: 900, fadeOut: 300},
	{n: 'scroll-flutter', at: 29320, anchor: 'start', db: -13, cap: 300}, // silence 29.30-29.64: Paul's letter
	{n: 'boulder-seal', at: 33420, anchor: 'start', db: -10, cap: 280}, // silence 33.42-33.88: black on top
	// 3 Har Karkom
	{n: 'comet-streak', at: at('Three') + 50, cap: 900, fadeOut: 300},
	{n: 'pin-drop-tick', at: 38330, anchor: 'start', db: -9}, // silence 38.32-38.52
	// 4 the volcano
	{n: 'earthquake-prison', at: at('And', 5) - 50, anchor: 'start', db: -18},
	{n: 'temple-fire', at: at('volcano.') - 200, anchor: 'start', db: -19},
	{n: 'impact-sub-boom', at: 45480, anchor: 'start', db: -10, cap: 270}, // silence 45.48-45.96
	// comment bait
	...([['One', 4], ['two', 2], ['three', 2], ['four', 3]] as [string, number][]).map(([w, n]): Cue => ({n: 'bubble-pop', at: at(w, n) + 30, db: -10, cap: 260})), // short pops: the numbers come fast
	// Hebrews 12: not the mountain of fire, but Mount Zion
	{n: 'earthquake-prison', at: at('But', 2) + 20, anchor: 'start', db: -20},
	{n: 'choir-swell', at: at('We', 2) - 50, anchor: 'start', db: -20},
	{n: 'heaven-doors', at: at('Zion,') + 300, db: -14},
	{n: 'sparkle-reveal', at: at('city') + 100, db: -14, cap: 1500},
	// part 5 teaser
	{n: 'comet-streak', at: at('Next') - 100, db: -14},
	{n: 'stone-tile-rise', at: at('Sodom') + 60},
	{n: 'bubble-pop', at: at('Follow,') - 90, db: -10},
	{n: 'ui-pop-click', at: at('Follow,') + 420, db: -10},
];
export const CLIPS = planMix({cues: CUES, meta: sfxMeta as Record<string, SfxMeta>, cuts: CUTS, drops: DROPS, durationMs: DURATION_MS});
/** Cue sheet for tools/audio_audit.py (written by tools/cuesheet.mjs). */
export const AUDIO_CUES = cueSheet(CLIPS, CUTS, DROPS, DURATION_MS);
const KEYWORDS = new Set('god mountain fire israel nobody smoked furnace shook moses ten commandments clue eleven kadesh four theories jebel musa egypt pilgrims 1600 saudi arabia midian 40 paul sinai black top har karkom carvings old strangest volcano cambridge eruption believe testament surprise darkness zion city living sodom gomorrah follow'.split(' '));

/** A dashed ring drawn on the globe (the 11-days'-walk radius). */
const GeoRing: React.FC<{cam: GlobeCam; pts: LL[]; frame: number; start: number; end: number}> = ({cam, pts, frame, start, end}) => {
	if (frame < start || frame > end) return null;
	const ps = pts.map((ll) => globePoint(cam, ll));
	if (ps.some((p) => !p.visible)) return null;
	const d = `M${ps.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}`;
	const draw = interpolate(frame, [start, start + 26], [0, 1], K);
	const o = interpolate(frame, [end - 8, end], [1, 0], K);
	return (
		<svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: o}}>
			<path d={d} fill="rgba(255,210,122,.10)" opacity={draw} />
			<path d={d} fill="none" stroke="#1a1f2b" strokeWidth={9} pathLength={1} strokeDasharray={`${draw} 1`} />
			<path d={d} fill="none" stroke={GOLD} strokeWidth={4} pathLength={1} strokeDasharray={`${draw} 1`} style={{filter: 'drop-shadow(0 0 8px rgba(255,210,122,.8))'}} />
		</svg>
	);
};

export const SinaiReel: React.FC<{stems?: Stem}> = ({stems = 'all'}) => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = camAt(ms, START, MOVES);
	const quake = Math.max(interpolate(frame, [F('shook.', 1, -100), F('shook.', 1, 300), F('shook.', 1, 900)], [0, 1, 0], K), interpolate(frame, [F('eruption.', 1, -200), F('eruption.', 1, 200), F('eruption.', 1, 700)], [0, 0.7, 0], K));
	const cam: GlobeCam = {...base, lon: base.lon + 0.15 * wobble(frame, 0.02, 3), lat: base.lat + 0.08 * wobble(frame + 400, 0.017, 2)};
	const shake = quake * 9 * Math.sin(frame * 2.3);
	const END = fr(DURATION_MS) + 10;

	const B = {
		ex19: F('The', 1, -150),
		law: F('There', 1, -100),
		clue: F('And', 3, -100),
		four: F('So', 1, -100),
		t1: F('One', 1, -100),
		t2: F('Two', 1, -100),
		t3: F('Three', 1, -100),
		t4: F('And', 5, -60),
		which: F('Which', 2, -100),
		heb: F('But', 2, -60),
		zion: F('We', 2, -100),
		next: F('Next', 1, -100),
	};
	const grey = interpolate(frame, [B.ex19 - 4, B.ex19 + 10], [1, 0.1], K);
	const stage = Math.max(
		interpolate(frame, [B.ex19 - 6, B.ex19 + 6], [0.7, 0], K),
		Math.min(interpolate(frame, [B.law - 6, B.law + 6], [0, 0.75], K), interpolate(frame, [B.clue - 4, B.clue + 6], [0.75, 0], K)),
		Math.min(interpolate(frame, [B.which - 6, B.which + 6], [0, 0.8], K), interpolate(frame, [B.heb - 4, B.heb + 6], [0.8, 0.55], K), interpolate(frame, [B.zion - 4, B.zion + 6], [1, 0], K)),
	);
	const fireGlow = Math.max(
		Math.min(interpolate(frame, [0, 10], [0, 1], K), interpolate(frame, [B.law - 6, B.law + 4], [1, 0], K)),
		Math.min(interpolate(frame, [B.t4, B.t4 + 10], [0, 0.8], K), interpolate(frame, [B.which - 6, B.which + 4], [0.8, 0], K)),
	);
	const heavenGlow = Math.min(interpolate(frame, [F('Zion,', 1, -300), F('Zion,', 1, 500)], [0, 1], K), interpolate(frame, [B.next - 6, B.next + 8], [1, 0], K));

	return (
		<AbsoluteFill style={{background: '#03050b'}}>
			<div style={{position: 'absolute', inset: 0, translate: `${shake}px ${shake * 0.6}px`}}>
				<div style={{position: 'absolute', inset: 0, filter: `grayscale(${grey}) contrast(${1 + grey * 0.15})`}}>
					<GlobeSurface cam={cam} dim={Math.min(0.9, 0.08 + stage * 0.85)} stars />
					<GlobeBorders cam={cam} opacity={0.2 * (1 - stage)} />
				</div>
				<div style={{position: 'absolute', inset: 0, opacity: fireGlow * 0.55, background: 'radial-gradient(ellipse at 50% 55%, rgba(255,110,30,.55), transparent 60%)', mixBlendMode: 'screen'}} />
				<div style={{position: 'absolute', inset: 0, opacity: heavenGlow, background: 'radial-gradient(ellipse at 50% 18%, rgba(255,236,180,.85), rgba(255,210,120,.25) 35%, transparent 65%)'}} />

				{/* HOOK + EXODUS 19:18: the mountain of fire */}
				<Art name="ms_sinai_fire" width={960} x={540} y={1190} frame={frame} start={0} end={B.law + 4} />
				<Fade frame={frame} start={F('which', 1, -100)} end={B.ex19} style={{left: 540, top: 300, translate: '-50% 0', fontFamily: serif, fontWeight: 900, fontSize: 300, color: GOLD, textShadow: '0 0 60px rgba(255,210,122,.6), 0 10px 0 rgba(0,0,0,.6)'}}>
					?
				</Fade>
				<Fade frame={frame} start={F('smoked', 1, -150)} end={B.law} style={{left: 70, right: 70, top: 270, textAlign: 'center'}}>
					<div style={{fontFamily: serif, fontWeight: 900, fontSize: 60, lineHeight: 1.12, color: GOLD, textShadow: '0 4px 14px rgba(0,0,0,.95)'}}>“the smoke went up like the smoke of a kiln, and the whole mountain trembled”</div>
					<div style={{marginTop: 12}}>
						<KindTag kind="SCRIPTURE" refText="Exodus 19:18" size={22} />
					</div>
				</Fade>

				{/* THE TEN COMMANDMENTS */}
				<Art name="ms_moses_tablets" width={420} x={540} y={1240} frame={frame} start={B.law + 2} end={B.clue + 4} />
				<NumberBox text="THE TEN COMMANDMENTS" sub="GIVEN ON THIS MOUNTAIN" x={540} y={520} frame={frame} start={F('Ten', 1, -100)} end={B.clue} rot={-2} size={66} />
				<Fade frame={frame} start={F('Commandments.', 1, 0)} end={B.clue} style={{left: 540, top: 640, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="Exodus 20" size={22} />
				</Fade>

				{/* THE CLUE: eleven days' walk from Kadesh */}
				<GeoRing cam={cam} pts={WALK_RING} frame={frame} start={F('eleven', 1, -100)} end={B.four + 4} />
				<EndDot cam={cam} at={P.kadesh} label="KADESH" frame={frame} start={F('Kadesh.', 1, -200)} end={B.four + 4} />
				<NumberBox text="THE ONLY CLUE" sub="DEUTERONOMY 1:2" x={540} y={410} frame={frame} start={F('clue?', 1, -100)} end={F('eleven', 1, -100)} rot={3} size={76} />
				<NumberBox text="11 DAYS' WALK" sub="FROM KADESH" x={540} y={410} frame={frame} start={F('eleven', 1, -60)} end={B.four} rot={-3} size={80} />
				<Art name="ms_kadesh_oasis" width={480} x={540} y={1260} frame={frame} start={F('Kadesh.', 1, -150)} end={B.four + 4} />

				{/* FOUR THEORIES */}
				<NumPin cam={cam} at={P.musa} n={1} frame={frame} start={F('There', 2, 0)} end={B.t1} dx={60} dy={130} label="JEBEL MUSA" />
				<NumPin cam={cam} at={P.lawz} n={2} frame={frame} start={F('There', 2, 130)} end={B.t1} dx={70} dy={-110} label="MIDIAN" />
				<NumPin cam={cam} at={P.karkom} n={3} frame={frame} start={F('There', 2, 260)} end={B.t1} dx={-80} dy={-110} side="left" label="HAR KARKOM" />
				<NumPin cam={cam} at={P.badr} n={4} frame={frame} start={F('There', 2, 390)} end={B.t1} dx={70} dy={110} label="VOLCANO" />

				{/* 1 · Jebel Musa */}
				<ChapterBadge n={1} label="Jebel Musa, Egypt" frame={frame} start={B.t1} end={B.t2} y={330} />
				<Art name="ms_jebel_musa" width={780} x={540} y={1230} frame={frame} start={F('Jebel', 1, -100)} end={B.t2 + 4} />
				<Fade frame={frame} start={F('Egypt,', 1, 0)} end={B.t2} style={{left: 60, top: 440}}>
					<KindTag kind="TRADITION" refText="pilgrims since the 300s · monastery 548–565" size={22} />
				</Fade>
				<NumberBox text="“MOUNTAIN OF MOSES”" sub="WHAT JEBEL MUSA MEANS" x={540} y={600} frame={frame} start={F('Mountain', 4, -100)} end={F('Pilgrims', 1, -60)} rot={-3} size={64} />
				<CountUp to={1600} suffix=" YEARS" sub="OF PILGRIMS" frame={frame} start={F('climbed', 1, 0)} dur={24} end={B.t2} x={540} y={600} />

				{/* 2 · Saudi Arabia, the land of Midian */}
				<ChapterBadge n={2} label="Saudi Arabia (Midian)" frame={frame} start={B.t2} end={B.t3} y={330} />
				<GroundLabel cam={cam} at={[35.6, 28.2]} text="MIDIAN" frame={frame} start={F('Midian,', 1, -100)} end={F('Paul', 1, -100)} size={70} color={GOLD} />
				<Art name="ms_midian_black_peak" width={760} x={540} y={1230} frame={frame} start={F('Saudi', 1, -100)} end={F('Paul', 1, -100)} />
				<NumberBox text="40 YEARS" sub="MOSES LIVED IN MIDIAN" x={540} y={600} frame={frame} start={F('40', 1, -60)} end={F('Paul', 1, -100)} rot={3} size={80} />
				<Fade frame={frame} start={F('lived', 1, 0)} end={F('Paul', 1, -100)} style={{left: 60, top: 440}}>
					<KindTag kind="SCRIPTURE" refText="Acts 7:29-30" size={22} />
				</Fade>
				<Art name="ms_paul_letter" width={420} x={290} y={1240} frame={frame} start={F('Paul', 1, -100)} end={F('and', 4, 0)} slideFrom={-300} />
				<Fade frame={frame} start={F('wrote', 1, 0)} end={F('and', 4, 0)} style={{left: 80, right: 80, top: 470, textAlign: 'center'}}>
					<div style={{fontFamily: serif, fontWeight: 900, fontSize: 70, lineHeight: 1.1, color: GOLD, textShadow: '0 4px 14px rgba(0,0,0,.95)'}}>“Mount Sinai in Arabia”</div>
					<div style={{marginTop: 12}}>
						<KindTag kind="SCRIPTURE" refText="Galatians 4:25" size={22} />
					</div>
				</Fade>
				<Art name="ms_midian_black_peak" width={760} x={540} y={1230} frame={frame} start={F('and', 4, -60)} end={B.t3 + 4} />
				<Stamp text="BLACK ON TOP" frame={frame} start={F('black', 1, -60)} end={B.t3} x={540} y={560} rot={-6} />
				<Fade frame={frame} start={F('top.', 1, 200)} end={B.t3} style={{left: 60, top: 440}}>
					<TheoryTag text="geologists: natural dark rock, not fire" />
				</Fade>

				{/* 3 · Har Karkom */}
				<ChapterBadge n={3} label="Har Karkom, Israel" frame={frame} start={B.t3} end={B.t4} y={330} />
				<Art name="ms_har_karkom" width={820} x={540} y={1230} frame={frame} start={F('Har', 1, -100)} end={F('thousands', 1, -100)} />
				<Art name="ms_rock_carving" width={560} x={540} y={1240} frame={frame} start={F('thousands', 1, -100)} end={B.t4 + 4} />
				<NumberBox text="THOUSANDS" sub="OF ANCIENT ROCK CARVINGS" x={540} y={600} frame={frame} start={F('thousands', 1, -60)} end={F('but', 1, -60)} rot={2} size={80} />
				<Stamp text="TOO OLD?" frame={frame} start={F('old', 1, -60)} end={B.t4} x={540} y={600} rot={-6} color="#ff9f43" />
				<Fade frame={frame} start={F('Karkom', 1, 200)} end={B.t4} style={{left: 60, top: 440}}>
					<TheoryTag text="archaeologist Emmanuel Anati" />
				</Fade>

				{/* 4 · a volcano */}
				<ChapterBadge n={4} label="A volcano" frame={frame} start={B.t4} end={B.which} y={330} />
				<Art name="ms_volcano" width={820} x={540} y={1230} frame={frame} start={F('volcano.', 1, -150)} end={B.which + 4} />
				<Fade frame={frame} start={F('Cambridge', 1, -100)} end={B.which} style={{left: 60, top: 440}}>
					<TheoryTag text="Colin Humphreys, Cambridge" />
				</Fade>
				<NumberBox text="AN ERUPTION?" sub="SMOKE · FIRE · A TREMBLING MOUNTAIN" x={540} y={600} frame={frame} start={F('eruption.', 1, -100)} end={B.which} rot={-3} size={78} />

				{/* WHICH ONE DO YOU BELIEVE? */}
				<TheoryBoard
					theories={[
						['ms_jebel_musa', 'Jebel Musa'],
						['ms_midian_black_peak', 'Saudi Arabia'],
						['ms_har_karkom', 'Har Karkom'],
						['ms_volcano', 'A volcano'],
					]}
					frame={frame}
					start={B.which}
					end={B.heb + 4}
					lit={[F('One', 4), F('two', 2), F('three', 2), F('four', 3)]}
				/>
				<Fade frame={frame} start={F('believe?', 1, 0)} end={B.heb} style={{left: 540, top: 1040, translate: '-50% 0', padding: '12px 30px', borderRadius: 999, background: '#e8242f', fontFamily: sans, fontWeight: 900, fontSize: 40, color: 'white', whiteSpace: 'nowrap', boxShadow: '0 10px 0 rgba(0,0,0,.35)'}}>
					COMMENT YOUR NUMBER 👇
				</Fade>

				{/* HEBREWS 12: not the mountain of fire… */}
				<NumberBox text="HEBREWS 12" sub="THE NEW TESTAMENT" x={540} y={520} frame={frame} start={B.heb + 2} end={F('It', 5, -60)} rot={-2} size={76} />
				{frame >= F('It', 5, -100) && frame < B.zion + 4
					? (() => {
							const t0 = F('It', 5, -100);
							const x = interpolate(frame, [F('not', 1, 0), F('not', 1, 0) + 8], [0, 1], K);
							const o = Math.min(interpolate(frame, [t0, t0 + 6], [0, 1], K), interpolate(frame, [B.zion - 4, B.zion + 4], [1, 0], K));
							return (
								<div style={{position: 'absolute', inset: 0, opacity: o}}>
									<div style={{position: 'absolute', left: 540, top: 1230, translate: '-50% -100%'}}>
										<Img src={staticFile('cast/ms_sinai_fire.png')} style={{width: 820, display: 'block', opacity: 1 - 0.35 * x, filter: `grayscale(${0.75 * x})`}} />
									</div>
									<svg width={1080} height={1920} style={{position: 'absolute', inset: 0, display: x > 0.01 ? 'block' : 'none'}}>
										<line x1={250} y1={720} x2={250 + 580 * x} y2={720 + 480 * x} stroke="#ff3b30" strokeWidth={22} strokeLinecap="round" />
										<line x1={830} y1={720} x2={830 - 580 * x} y2={720 + 480 * x} stroke="#ff3b30" strokeWidth={22} strokeLinecap="round" />
									</svg>
									<div style={{position: 'absolute', left: 80, right: 80, top: 290, textAlign: 'center', fontFamily: serif, fontWeight: 900, fontSize: 60, lineHeight: 1.12, color: 'white', textShadow: '0 4px 14px rgba(0,0,0,.95)'}}>“you have not come to… a blazing fire and darkness”</div>
								</div>
							);
					  })()
					: null}

				{/* …but to Mount Zion, the city of the living God */}
				<Art name="ms_mount_zion" width={600} x={540} y={1250} frame={frame} start={B.zion + 2} end={B.next + 4} />
				<Fade frame={frame} start={F('Zion,', 1, -100)} end={B.next} style={{left: 80, right: 80, top: 250, textAlign: 'center'}}>
					<div style={{fontFamily: serif, fontWeight: 900, fontSize: 62, lineHeight: 1.12, color: '#fff3cf', textShadow: '0 0 24px rgba(255,220,150,.6), 0 4px 14px rgba(0,0,0,.9)'}}>“you have come to Mount Zion… the city of the living God”</div>
					<div style={{marginTop: 14}}>
						<KindTag kind="SCRIPTURE" refText="Hebrews 12:22" size={24} />
					</div>
				</Fade>

				{/* PART 5 TEASER: Sodom and Gomorrah */}
				<Art name="ms_sodom_teaser" width={780} x={540} y={1200} frame={frame} start={F('Sodom', 1, -150)} end={END} />
				<Fade frame={frame} start={B.next} end={END} style={{left: 540, top: 330, translate: '-50% 0', padding: '10px 30px', borderRadius: 14, border: `4px solid ${GOLD}`, background: 'rgba(8,12,22,.85)', fontFamily: sans, fontWeight: 900, fontSize: 44, letterSpacing: 3, color: GOLD, whiteSpace: 'nowrap'}}>
					NEXT · PART 5
				</Fade>
				<Fade frame={frame} start={F('Sodom', 1, 0)} end={END} style={{left: 0, right: 0, top: 405, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 72, letterSpacing: 3, color: GOLD, textShadow: '0 6px 0 rgba(0,0,0,.55), 0 0 30px rgba(0,0,0,.6)', whiteSpace: 'nowrap'}}>
					SODOM &amp; GOMORRAH?
				</Fade>
				<FollowButton frame={frame} start={F('Follow,', 1, -100)} tap={F('Follow,', 1, 400)} />
			</div>

			<Vignette />
			<TiltShift frame={frame} start={B.next + 6} strength={8} />
			<Fade frame={frame} start={B.ex19} end={B.next} style={{left: 50, top: 200, padding: '6px 16px', borderRadius: 8, background: 'rgba(8,12,22,.75)', border: '2px solid rgba(255,210,122,.6)', fontFamily: sans, fontWeight: 900, fontSize: 24, letterSpacing: 3, color: GOLD, whiteSpace: 'nowrap'}}>
				LOST IN THE BIBLE · 4
			</Fade>
			<OneWord words={words.filter((w) => w.s < HOOK_END).map((w) => [fr(w.s), w.w.replace(/[?,.]/g, '').toUpperCase()] as [number, string])} frame={frame} end={fr(HOOK_END) + 2} y={1330} hot={['fire', 'nobody', 'mountain']} />
			<KeyCaptions chunks={captions} frame={frame} keywords={KEYWORDS} />
			<Watermark placement="safe" />

			{/* AUDIO */}
			<MixAudio clips={CLIPS} stem={stems} voice="sinai/vo.wav" music="music/sinai-bed.wav" />
		</AbsoluteFill>
	);
};
