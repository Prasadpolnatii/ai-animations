import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame} from 'remotion';
import {aim, GlobeBorders, GlobeCam, GlobeCountry3D, GlobeSurface, globePoint} from '../components/Globe';
import {KeyCaptions} from '../components/Explainer';
import {Watermark} from '../components/Text';
import {Arrow3D, ChapterBadge, GroundLabel, NumberBox, OneWord, quake, TiltShift, YearBadge} from '../components/RefFx';
import {wobble} from '../lib/anim';
import {buildCaptions, fr, makeAt, Word} from '../lib/timing';
import {sans, serif} from '../lib/fonts';
import wordsJson from './words.json';
import peaks from '../../public/sfx/elevenlabs/norm/peaks.json';
import manifest from '../cast-manifest.json';
import {Vignette} from '../thomas/fx';
import {Art} from '../letters/parts';
import {GOLD, KindTag} from '../apostles/parts';

// "Lost in the Bible, part 1: Where did the Ark of the Covenant go?" A curiosity ladder: a new hook every ~8 s
// (power → vanished → not on the list → 4 theories → strangest → comment your number → the Bible's last surprise →
// part 2 teaser). Script and sources: ./script.json. Every cue is keyed to a spoken word.
const words = wordsJson as Word[];
const at = makeAt(words);
const F = (word: string, nth = 1, offsetMs = 0) => fr(at(word, nth) + offsetMs);
export const DURATION_MS = words[words.length - 1].e + 1700;
const HOOK_END = at('The', 4) - 150; // "The Ark of the Covenant"
const captions = buildCaptions(words).filter((c) => c.s >= HOOK_END - 50);
const DIMS = manifest as Record<string, number[]>;
const K = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type LL = [number, number];
const P = {
	jerusalem: [35.23, 31.78] as LL,
	ashdod: [34.65, 31.8] as LL,
	babylon: [44.42, 32.54] as LL,
	nebo: [35.73, 31.77] as LL,
	aksum: [38.72, 14.13] as LL,
	patmos: [26.55, 37.32] as LL,
	eden: [47.4, 30.6] as LL,
};

// ---------- camera: one continuous move ----------
// Each shot is "this place, at this zoom and tilt, at this screen height" (what aim() takes). Moves blend those
// four numbers (place along the straight lon/lat line, zoom on a log scale) and rebuild the camera with aim() every
// frame, so the place being flown to stays on its screen height the whole way. Blending the raw camera instead
// (centre latitude and globe-centre height linearly, zoom logarithmically) lets them drift apart mid-move when a
// shot also zooms in a lot and tilts, which swung the view north over the Black Sea before landing.
type Shot = {at: LL; r: number; tilt: number; y: number};
type ShotMove = Shot & {t0: number; t1: number};
const shot = (ll: LL, r: number, tilt = 0, y = 900): Shot => ({at: ll, r, tilt, y});
const EASE = Easing.bezier(0.65, 0, 0.35, 1);
const camAt = (ms: number, start: Shot, moves: ShotMove[]): GlobeCam => {
	const toCam = (s: Shot) => aim(s.at, s.r, s.tilt, s.y);
	let cur = start;
	for (const m of moves) {
		if (ms <= m.t0) return toCam(cur);
		const e = EASE(Math.min(1, (ms - m.t0) / Math.max(1, m.t1 - m.t0)));
		const l = (a: number, b: number) => a + (b - a) * e;
		const next: Shot = {at: [l(cur.at[0], m.at[0]), l(cur.at[1], m.at[1])], r: Math.exp(l(Math.log(cur.r), Math.log(m.r))), tilt: l(cur.tilt, m.tilt), y: l(cur.y, m.y)};
		if (e < 1) return toCam(next);
		cur = m;
	}
	return toCam(cur);
};
const WIDE = shot([38.4, 24.5], 1250, 8, 900);
const FOUR = shot([39.0, 26.0], 2000, 0, 700); // top-down: all four places on screen, none under the captions
const START = shot(P.jerusalem, 2200, 18, 960);
const MOVES: ShotMove[] = [
	{t0: 0, t1: at('The', 4), ...shot(P.jerusalem, 3200, 22, 980)}, // hook: slow push, grey
	{t0: at('The', 4), t1: at('When'), ...shot(P.jerusalem, 5200, 24, 1000)},
	{t0: at('When') - 100, t1: at('idol'), ...shot(P.ashdod, 9500, 28, 600)}, // Ashdod: the idol falls
	{t0: at('One') - 200, t1: at('touched'), ...shot([35.0, 31.8], 9500, 28, 560)}, // the road to Jerusalem
	{t0: at('Then') - 100, t1: at('Babylon'), ...shot([40.2, 32.4], 1700, 14, 960)}, // Babylon → Jerusalem
	{t0: at('lists') - 200, t1: at('list.'), ...shot([40.2, 32.4], 1900, 14, 960)},
	{t0: at('So') - 200, t1: at('theories.'), ...FOUR}, // all four places
	{t0: at('One', 2) - 150, t1: at('anyway.'), ...shot([40.0, 32.6], 1800, 14, 960)}, // 1 Babylon
	{t0: at('Two') - 150, t1: at('hid'), ...shot(P.jerusalem, 13000, 32, 520)}, // 2 under the temple
	{t0: at('Three') - 150, t1: at('Jeremiah') + 300, ...shot([35.5, 31.78], 14000, 32, 540)}, // 3 Mount Nebo
	{t0: at('And', 4) - 100, t1: at('church') - 100, ...shot([37.3, 23.5], 1250, 10, 940)}, // 4 down to Ethiopia
	{t0: at('church') - 100, t1: at('Ethiopia') + 300, ...shot(P.aksum, 7000, 26, 520)},
	{t0: at('Which') - 200, t1: at('believe?'), ...WIDE},
	{t0: at('But') - 100, t1: at('surprise.') + 300, ...shot([33, 20], 330, 0, 1520)}, // up into the stars
	{t0: at('Next') - 200, t1: at('Eden.') + 200, ...shot([45.5, 31.3], 2200, 16, 980)}, // part 2: Eden
];

// ---------- sound ----------
const PEAK_MS: Record<string, number> = {};
const EL = (n: string): string => `elevenlabs/norm/${n}`;
Object.entries(peaks as Record<string, {peak_ms: number}>).forEach(([n, v]) => (PEAK_MS[EL(n)] = v.peak_ms));
type S = [string, number, number, number?];
const el = (n: string, ms: number, vol: number, cap?: number): S => [EL(n), ms, vol, cap];
const SFX: S[] = [
	// hook
	el('mystery-drone', 900, 0.5, at('The', 4) + 400),
	el('sparkle-reveal', at('powerful') + 80, 0.35),
	el('reverse-suck-drop', at('vanished,') - 250, 0.4),
	el('impact-sub-boom', at('vanished,') + 60, 0.45),
	el('bubble-pop', at('never') + 40, 0.3),
	// the Ark
	el('swoosh-flyby', at('The', 4) - 60, 0.3),
	el('medallion-chime', at('gold') + 40, 0.4),
	el('stone-tile-rise', at('tablets') + 60, 0.4),
	// power: the idol, Uzzah
	el('swoosh-flyby', at('When') - 80, 0.28),
	el('idol-topple', at('fell') + 150, 0.6),
	el('idol-topple', at('twice.') + 120, 0.65),
	el('number-stamp', at('twice.') + 80, 0.45),
	el('holy-flash', at('touched') + 120, 0.6),
	el('impact-sub-boom', at('died') + 60, 0.4),
	// Babylon burns the temple
	el('odometer-roll', at('586') + 150, 0.4),
	el('comet-streak', at('Babylon') - 100, 0.32),
	el('temple-fire', at('burned') + 300, 0.55, 2800),
	// the list (stop-down before "The Ark is not on the list")
	el('scroll-flutter', at('lists') + 50, 0.45),
	...[0, 1, 2, 3, 4].map((i): S => el('pin-drop-tick', at('treasure') + i * 170, 0.35)),
	el('number-stamp', at('not') + 60, 0.55),
	// four theories
	el('swoosh-flyby', at('So') - 80, 0.3),
	...[0, 1, 2, 3].map((i): S => el('pin-drop-tick', at('There') + 100 + i * 130, 0.42)),
	el('comet-streak', at('One', 2) + 50, 0.32),
	el('tunnel-steps', at('hid') + 200, 0.55),
	el('mystery-drone', at('today.') - 300, 0.3, 1600),
	el('comet-streak', at('Three') + 100, 0.28),
	el('boulder-seal', at('sealed') + 600, 0.55),
	// (stop-down before "And four")
	el('reverse-suck-drop', at('strangest.') - 300, 0.35),
	el('impact-sub-boom', at('strangest.') + 300, 0.4),
	el('comet-streak', at('church') - 300, 0.3),
	el('iron-gate-lock', at('only') + 300, 0.5),
	el('number-stamp', at('one', 3) + 40, 0.5),
	// comment bait
	...['One', 'two', 'three', 'four'].map((w, i): S => el('bubble-pop', at(w, [5, 2, 2, 3][i]) + 30, 0.4)),
	// (stop-down before "But") the last surprise
	el('swoosh-flyby', at('But') + 100, 0.35),
	el('heaven-doors', at('heaven') + 900, 0.6),
	el('choir-swell', at('sees') + 600, 0.25),
	// part 2 teaser
	el('comet-streak', at('Next') - 100, 0.3),
	el('sparkle-reveal', at('Eden.') + 100, 0.35),
	el('bubble-pop', at('Follow') + 40, 0.5),
	el('ui-pop-click', at('Follow') + 420, 0.5),
];
const MUSIC_VOL = 0.12;
const VO_VOL = 0.85;
const KEYWORDS = new Set('ark covenant gold tablets idol twice touched died babylon temple jerusalem treasure not list four babylon josiah today jeremiah nebo ethiopia now one alive believe surprise heaven john eden directions follow'.split(' '));

const geoXY = (cam: GlobeCam, ll: LL, dx = 0, dy = 0) => {
	const p = globePoint(cam, ll);
	return {x: p.x + dx, y: p.y + dy, visible: p.visible};
};

const Fade: React.FC<{frame: number; start: number; end: number; children: React.ReactNode; style?: React.CSSProperties}> = ({frame, start, end, children, style}) => {
	if (frame < start || frame > end) return null;
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	return <div style={{position: 'absolute', opacity: o, ...style}}>{children}</div>;
};

/** Third kind of source tag: a book only some Bibles carry. */
const BookTag: React.FC<{text: string}> = ({text}) => (
	<div style={{display: 'inline-flex', alignItems: 'center', gap: 10, padding: '4px 14px', border: '2px solid #c39bff', borderRadius: 6, background: 'rgba(4,8,18,.66)', fontFamily: sans, fontWeight: 800, fontSize: 22, letterSpacing: 3, color: '#c39bff', whiteSpace: 'nowrap'}}>
		2 MACCABEES 2 <span style={{color: 'white', letterSpacing: 1}}>· {text}</span>
	</div>
);

/**
 * Numbered map pin: a dot exactly on the place, a short leader line to a compact numbered head set off by (dx, dy)
 * so places close together (Jerusalem and Nebo are 50 km apart) never stack, and the label beside the head.
 */
const NumPin: React.FC<{cam: GlobeCam; at: LL; n: number; frame: number; start: number; end: number; label?: string; dx?: number; dy?: number; side?: 'left' | 'right'; hot?: boolean}> = ({cam, at: ll, n, frame, start, end, label, dx = 0, dy = -100, side = 'right', hot}) => {
	if (frame < start || frame > end) return null;
	const p = globePoint(cam, ll);
	if (!p.visible) return null;
	const o = Math.min(interpolate(frame, [start, start + 3], [0, 1], K), interpolate(frame, [end - 6, end], [1, 0], K));
	const grow = interpolate(frame, [start, start + 6], [0, 1], {...K, easing: Easing.out(Easing.cubic)});
	const s = spring({frame: frame - start - 3, fps: 30, config: {damping: 11, stiffness: 190}}) * (hot ? 1.2 : 1);
	const hx = p.x + dx * grow;
	const hy = p.y + dy * grow;
	const R0 = 30;
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				<line x1={p.x} y1={p.y} x2={hx} y2={hy} stroke="#1a1f2b" strokeWidth={7} strokeLinecap="round" />
				<line x1={p.x} y1={p.y} x2={hx} y2={hy} stroke="#ffd27a" strokeWidth={3} strokeLinecap="round" />
				<circle cx={p.x} cy={p.y} r={8} fill="#fff6d8" stroke="#1a1f2b" strokeWidth={3} />
			</svg>
			<div style={{position: 'absolute', left: hx, top: hy, translate: '-50% -50%', scale: String(s), width: R0 * 2, height: R0 * 2, borderRadius: R0, background: hot ? 'radial-gradient(circle at 35% 30%,#fff2c2,#ffcf4a 55%,#c08a12)' : 'radial-gradient(circle at 35% 30%,#ffe7a8,#e0a632 60%,#9c6a12)', border: '4px solid #1a1f2b', boxShadow: hot ? '0 0 30px rgba(255,210,90,.9)' : '0 5px 0 rgba(0,0,0,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 900, fontSize: 36, color: '#1d1305'}}>{n}</div>
			{label ? (
				<div style={{position: 'absolute', top: hy, ...(side === 'right' ? {left: hx + R0 + 12} : {left: hx - R0 - 12, translate: '-100% 0'}), marginTop: -18, opacity: interpolate(frame, [start + 5, start + 10], [0, 1], K), padding: '2px 12px', borderRadius: 8, background: 'rgba(8,12,22,.7)', fontFamily: sans, fontWeight: 900, fontSize: 28, letterSpacing: 2, color: 'white', whiteSpace: 'nowrap'}}>{label}</div>
			) : null}
		</div>
	);
};

/** The plunder list from 2 Kings 25:13-15 on a scroll, items ticked one by one; the Ark is missing. */
const TreasureList: React.FC<{frame: number; start: number; tickAt: number; missAt: number; end: number}> = ({frame, start, tickAt, missAt, end}) => {
	if (frame < start || frame > end) return null;
	const o = Math.min(interpolate(frame, [start, start + 8], [0, 1], K), interpolate(frame, [end - 8, end], [1, 0], K));
	const s = spring({frame: frame - start, fps: 30, config: {damping: 13, stiffness: 150}});
	const items = ['Bronze pillars', 'Bronze stands', 'The bronze Sea', 'Pots & shovels', 'Gold & silver bowls'];
	const d = DIMS.ak_scroll_list;
	const W0 = 560;
	const H0 = d ? (W0 * d[1]) / d[0] : 760;
	return (
		<div style={{position: 'absolute', left: 540, top: 300, width: W0, height: H0, translate: '-50% 0', opacity: o, scale: `1 ${Math.min(1, s)}`, transformOrigin: '50% 0%'}}>
			{d ? (
				<Img src={staticFile('cast/ak_scroll_list.png')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', filter: 'drop-shadow(0 16px 20px rgba(0,0,0,.6)) brightness(1.05)'}} />
			) : (
				<div style={{position: 'absolute', inset: 0, borderRadius: 18, background: 'linear-gradient(180deg,#f1dfb4,#e3c98f)', border: '6px solid #a07c3c', boxShadow: '0 16px 30px rgba(0,0,0,.6)'}} />
			)}
			<div style={{position: 'absolute', left: '13%', right: '13%', top: '15%', padding: '14px 18px', borderRadius: 14, background: 'rgba(240,222,178,.93)', boxShadow: '0 0 24px 14px rgba(240,222,178,.9)', fontFamily: serif, fontWeight: 900, color: '#3a2410'}}>
				<div style={{fontSize: 40, textAlign: 'center', marginBottom: 14}}>Taken to Babylon</div>
				{items.map((t, i) => {
					const f0 = tickAt + i * 5;
					const v = interpolate(frame, [f0, f0 + 4], [0, 1], K);
					return (
						<div key={t} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 34, margin: '8px 0', opacity: 0.3 + 0.7 * v}}>
							<span>{t}</span>
							<span style={{color: '#1f7a35', fontFamily: sans, opacity: v, scale: String(0.6 + 0.4 * v)}}>✓</span>
						</div>
					);
				})}
				{frame >= missAt - 10 ? (
					<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 38, marginTop: 18, paddingTop: 12, borderTop: '3px dashed #8a6a3a', color: '#8b1a1a', opacity: interpolate(frame, [missAt - 10, missAt - 4], [0, 1], K)}}>
						<span>The Ark?</span>
						<span style={{fontFamily: sans, fontSize: 48}}>✗</span>
					</div>
				) : null}
			</div>
		</div>
	);
};

/** Comment-bait board: the four theories as numbered cards, each lighting up as its number is spoken. */
const THEORIES: [string, string, string][] = [
	['ak_babylon_soldiers', 'Babylon', 'One'],
	['ak_josiah_tunnel', 'Under the temple', 'two'],
	['ak_jeremiah_cave', 'Mount Nebo', 'three'],
	['ak_aksum_chapel', 'Ethiopia', 'four'],
];
const TheoryBoard: React.FC<{frame: number; start: number; end: number; lit: number[]}> = ({frame, start, end, lit}) => {
	if (frame < start || frame > end) return null;
	const o = Math.min(interpolate(frame, [start, start + 6], [0, 1], K), interpolate(frame, [end - 8, end], [1, 0], K));
	return (
		<div style={{position: 'absolute', inset: 0, opacity: o}}>
			{THEORIES.map(([art, title], i) => {
				const cx = i % 2 === 0 ? 320 : 760;
				const cy = i < 2 ? 470 : 830;
				const s = spring({frame: frame - start - i * 3, fps: 30, config: {damping: 12, stiffness: 170}});
				const hot = frame >= lit[i] && frame < lit[i] + 14;
				const d = DIMS[art];
				return (
					<div key={art} style={{position: 'absolute', left: cx, top: cy, width: 390, height: 320, translate: '-50% -50%', scale: String(Math.min(1.12, s) * (hot ? 1.08 : 1)), borderRadius: 22, background: 'linear-gradient(180deg,#1b2233,#0b0f19)', border: `5px solid ${hot ? '#ffd23f' : '#e0a632'}`, boxShadow: hot ? '0 0 40px rgba(255,210,63,.8)' : '0 12px 0 rgba(0,0,0,.45)', overflow: 'hidden'}}>
						{d ? <Img src={staticFile(`cast/${art}.png`)} style={{position: 'absolute', left: 10, right: 10, top: 18, height: 220, width: 370, objectFit: 'contain'}} /> : null}
						<div style={{position: 'absolute', left: 14, top: 12, width: 64, height: 64, borderRadius: 32, background: 'radial-gradient(circle at 35% 30%,#ffe7a8,#e0a632 60%,#9c6a12)', border: '3px solid #1a1f2b', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: sans, fontWeight: 900, fontSize: 40, color: '#1d1305'}}>{i + 1}</div>
						<div style={{position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', fontFamily: sans, fontWeight: 900, fontSize: 34, color: 'white', textShadow: '0 2px 8px rgba(0,0,0,.9)'}}>{title}</div>
					</div>
				);
			})}
		</div>
	);
};

export const ArkReel: React.FC = () => {
	const frame = useCurrentFrame();
	const ms = (frame / 30) * 1000;
	const base = camAt(ms, START, MOVES);
	const cam: GlobeCam = {...base, lon: base.lon + 0.25 * wobble(frame, 0.02, 3), lat: base.lat + 0.12 * wobble(frame + 400, 0.017, 2)};
	const END = fr(DURATION_MS) + 10;

	const B = {
		ark: F('The', 4, -100),
		idol: F('When', 1, -100),
		uzzah: F('One', 1, -50),
		babylon: F('Then', 1, -100),
		list: F('lists', 1, -250),
		four: F('So', 1, -150),
		t1: F('One', 2, -100),
		t2: F('Two', 1, -100),
		t3: F('Three', 1, -100),
		t4: F('And', 4, -60),
		which: F('Which', 1, -150),
		heaven: F('But', 1, 0),
		next: F('Next', 1, -150),
	};
	const grey = interpolate(frame, [B.ark - 4, B.ark + 10], [1, 0.1], K);
	const stage = Math.max(
		Math.min(interpolate(frame, [B.list, B.list + 10], [0, 1], K), interpolate(frame, [B.four - 4, B.four + 6], [1, 0], K)),
		Math.min(interpolate(frame, [B.which - 6, B.which + 6], [0, 0.8], K), interpolate(frame, [B.heaven - 4, B.heaven + 6], [0.8, 0], K)),
	);
	const dim = interpolate(frame, [B.ark - 6, B.ark + 10], [0.3, 0.08], K) + stage * 0.7;
	const shake = quake(frame, F('burned', 1, 250), 30, 14);
	const flash = interpolate(frame, [F('touched', 1, 120), F('touched', 1, 120) + 2, F('touched', 1, 120) + 10], [0, 0.9, 0], K);
	const heavenGlow = Math.min(interpolate(frame, [F('heaven', 1, -200), F('heaven', 1, 600)], [0, 1], K), interpolate(frame, [B.next - 6, B.next + 8], [1, 0], K));
	const fire = Math.min(interpolate(frame, [F('burned'), F('burned', 1, 300)], [0, 1], K), interpolate(frame, [B.list, B.list + 10], [1, 0], K));
	const jer = geoXY(cam, P.jerusalem);
	const ash = geoXY(cam, P.ashdod);
	const aks = geoXY(cam, P.aksum);
	const neb = geoXY(cam, P.nebo);
	const bab = geoXY(cam, P.babylon);
	const eden = geoXY(cam, P.eden);
	const arkHook = frame < B.idol + 6;

	return (
		<AbsoluteFill style={{background: '#03050b'}}>
			<div style={{position: 'absolute', inset: 0, transform: shake}}>
				<div style={{position: 'absolute', inset: 0, filter: `grayscale(${grey}) contrast(${1 + grey * 0.15})`}}>
					<GlobeSurface cam={cam} dim={Math.min(0.9, dim)} stars />
					<GlobeBorders cam={cam} opacity={0.22 * (1 - stage)} />
				</div>
				{/* fire glow over the map when the temple burns */}
				<div style={{position: 'absolute', inset: 0, opacity: fire * 0.55, background: `radial-gradient(circle at ${jer.x}px ${jer.y}px, rgba(255,120,30,.75), transparent 38%)`, mixBlendMode: 'screen'}} />
				{/* heavenly light from above */}
				<div style={{position: 'absolute', inset: 0, opacity: heavenGlow, background: 'radial-gradient(ellipse at 50% 18%, rgba(255,236,180,.85), rgba(255,210,120,.25) 35%, transparent 65%)'}} />

				<GlobeCountry3D cam={cam} names={['Iraq']} color="#8a2a1c" frame={frame} start={F('Babylon', 1, -100)} end={B.list + 6} />
				<GlobeCountry3D cam={cam} names={['Ethiopia']} color="#2f6b3a" frame={frame} start={F('Ethiopia', 1, -100)} end={B.which} />

				{/* HOOK + THE ARK */}
				<Art name="ak_ark" width={arkHook ? 760 : 640} x={540} y={arkHook ? 1110 : 1130} frame={frame} start={0} end={B.idol + 6} />
				<Fade frame={frame} start={F('vanished', 1, 0)} end={B.ark} style={{left: 540, top: 330, translate: '-50% 0', fontFamily: serif, fontWeight: 900, fontSize: 300, color: GOLD, textShadow: '0 0 60px rgba(255,210,122,.6), 0 10px 0 rgba(0,0,0,.6)'}}>
					?
				</Fade>
				<Art name="ak_tablets" width={300} x={830} y={780} frame={frame} start={F('tablets', 1, -150)} end={B.idol + 4} />
				<Fade frame={frame} start={F('gold', 1, 0)} end={B.idol + 2} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="Exodus 25 · Hebrews 9:4" size={22} />
				</Fade>

				{/* POWER: the idol falls (Ashdod), Uzzah */}
				<GroundLabel cam={cam} at={[34.75, 32.2]} text="ASHDOD" frame={frame} start={B.idol + 4} end={B.uzzah + 6} size={72} color="#e8eef8" />
				{ash.visible ? (
					<div style={{position: 'absolute', inset: 0, transform: `translateY(${interpolate(frame, [F('twice') - 3, F('twice'), F('twice') + 3, F('twice') + 6], [0, -60, 8, 0], K)}px) rotate(${interpolate(frame, [F('twice') - 3, F('twice'), F('twice') + 6], [0, -2.5, 0], K)}deg)`, transformOrigin: '540px 1100px'}}>
						<Art name="ak_idol_fallen" width={720} x={540} y={1170} frame={frame} start={F('idol', 1, -100)} end={B.uzzah + 6} />
					</div>
				) : null}
				<NumberBox text="×2" sub="FELL ON ITS FACE" x={800} y={690} frame={frame} start={F('twice', 1, 0)} end={B.uzzah + 6} />
				<Fade frame={frame} start={F('idol', 1, 300)} end={B.uzzah} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="1 Samuel 5:3-4" size={22} />
				</Fade>
				<Art name="ak_ox_cart" width={860} x={540} y={1170} frame={frame} start={B.uzzah} end={B.babylon + 4} />
				<Fade frame={frame} start={F('died', 1, 0)} end={B.babylon} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="2 Samuel 6:6-7" size={22} />
				</Fade>

				{/* BABYLON BURNS THE TEMPLE */}
				<Arrow3D cam={cam} via={[P.babylon, P.jerusalem]} frame={frame} start={F('Babylon', 1, -60)} dur={16} end={B.list + 6} color="#ff5a3c" width={22} bow={0.15} />
				<GroundLabel cam={cam} at={[44.4, 33.4]} text="BABYLON" frame={frame} start={F('Babylon', 1, -100)} end={F('burned', 1, 0)} size={64} color="#ffd0c4" />
				<GroundLabel cam={cam} at={P.jerusalem} text="JERUSALEM" frame={frame} start={F('burned', 1, 100)} end={B.list + 4} size={56} color="#ffe2c4" dy={120} />
				{jer.visible ? <Art name="ak_temple_burning" width={460} x={jer.x - 90} y={jer.y + 60} frame={frame} start={F('burned', 1, -150)} end={B.list + 4} /> : null}
				<Fade frame={frame} start={F('Jerusalem', 1, 0)} end={B.list} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="2 Kings 25:8-9" size={22} />
				</Fade>

				{/* THE LIST: every treasure, no Ark */}
				<Art name="ak_babylon_soldiers" width={720} x={540} y={1180} frame={frame} start={F('carried', 1, -200)} end={B.four + 4} />
				<TreasureList frame={frame} start={B.list} tickAt={F('treasure')} missAt={F('Ark', 2)} end={B.four + 4} />
				{frame >= F('not', 1, -60) && frame < B.four + 4 ? (
					<div style={{position: 'absolute', left: 760, top: 1000, translate: '-50% -50%', rotate: '-12deg', scale: String(interpolate(frame, [F('not', 1, -60), F('not', 1, -60) + 5, F('not', 1, -60) + 9], [2.2, 0.92, 1], K)), padding: '10px 26px', border: '7px solid #e8242f', borderRadius: 12, color: '#e8242f', fontFamily: sans, fontWeight: 900, fontSize: 64, letterSpacing: 4, background: 'rgba(255,255,255,.08)'}}>NOT LISTED</div>
				) : null}
				<Fade frame={frame} start={F('list', 1, 0)} end={B.four} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<KindTag kind="SCRIPTURE" refText="2 Kings 25:13-17" size={22} />
				</Fade>

				{/* FOUR THEORIES: numbered pins */}
				<NumPin cam={cam} at={P.babylon} n={1} frame={frame} start={F('There', 1, 0)} end={F('One', 2, 300) + 4} dx={50} dy={-110} label="BABYLON" hot={frame >= B.t1} />
				<NumPin cam={cam} at={P.jerusalem} n={2} frame={frame} start={F('There', 1, 130)} end={B.t1} dx={-60} dy={-120} side="left" label="TEMPLE MOUNT" />
				<NumPin cam={cam} at={P.nebo} n={3} frame={frame} start={F('There', 1, 260)} end={B.t1} dx={30} dy={115} label="MOUNT NEBO" />
				<NumPin cam={cam} at={P.aksum} n={4} frame={frame} start={F('There', 1, 390)} end={B.t1} dx={0} dy={-110} label="ETHIOPIA" />

				{/* 1 BABYLON */}
				<ChapterBadge n={1} label="Babylon" frame={frame} start={B.t1} end={B.t2} y={330} />
				<Arrow3D cam={cam} via={[P.jerusalem, P.babylon]} frame={frame} start={F('One', 2, -100)} dur={12} end={B.t2 + 4} color={GOLD} width={20} dashed bow={0.15} />
				{bab.visible ? <Art name="ak_babylon_soldiers" width={460} x={bab.x - 20} y={bab.y + 70} frame={frame} start={F('One', 2, 300)} end={B.t2 + 4} /> : null}
				<Fade frame={frame} start={F('took', 1, 0)} end={B.t2} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<KindTag kind="TRADITION" refText="Talmud, Yoma 53b" size={22} />
				</Fade>

				{/* 2 UNDER THE TEMPLE */}
				<ChapterBadge n={2} label="Under the temple" frame={frame} start={B.t2} end={B.t3} y={330} />
				<GroundLabel cam={cam} at={[35.23, 31.86]} text="TEMPLE MOUNT" frame={frame} start={F('hid', 1, 50)} end={B.t3} size={66} color="#e8eef8" />
				<Art name="ak_josiah_tunnel" width={470} x={540} y={1190} frame={frame} start={F('Josiah', 1, -100)} end={B.t3 + 4} />
				<Fade frame={frame} start={F('deep', 1, 0)} end={B.t3} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<KindTag kind="TRADITION" refText="Talmud, Yoma 52b-53b" size={22} />
				</Fade>
				<NumberBox text="TODAY?" x={800} y={790} frame={frame} start={F('today', 1, -80)} end={B.t3} />

				{/* 3 MOUNT NEBO */}
				<ChapterBadge n={3} label="Mount Nebo" frame={frame} start={B.t3} end={B.t4} y={330} />
				<Arrow3D cam={cam} via={[P.jerusalem, P.nebo]} frame={frame} start={F('prophet', 1, -100)} dur={18} end={B.t4 + 4} color={GOLD} width={18} bow={0.3} />
				<GroundLabel cam={cam} at={[35.73, 31.83]} text="MOUNT NEBO" frame={frame} start={F('Mount', 1, -100)} end={B.t4} size={66} color="#e8eef8" />
				{neb.visible ? <Art name="ak_jeremiah_cave" width={760} x={540} y={1180} frame={frame} start={F('Jeremiah', 1, -100)} end={B.t4 + 4} /> : null}
				<Fade frame={frame} start={F('sealed', 1, 0)} end={B.t4} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<BookTag text="not in Protestant Bibles" />
				</Fade>

				{/* 4 ETHIOPIA */}
				<ChapterBadge n={4} label="Ethiopia" frame={frame} start={B.t4} end={B.which} y={330} />
				<Arrow3D cam={cam} via={[P.jerusalem, P.aksum]} frame={frame} start={F('strangest', 1, -100)} dur={22} end={B.which} color={GOLD} width={22} bow={0.08} />
				<GroundLabel cam={cam} at={[38.72, 14.5]} text="AKSUM" frame={frame} start={F('Ethiopia', 1, 300)} end={B.which} size={72} color="#e8eef8" />
				{aks.visible ? <Art name="ak_aksum_chapel" width={760} x={540} y={1150} frame={frame} start={F('church', 1, 0)} end={F('only', 1, -60)} /> : null}
				<Art name="ak_guardian_monk" width={420} x={540} y={1180} frame={frame} start={F('only', 1, -60)} end={B.which + 4} />
				<NumberBox text="1 MAN" sub="MAY SEE IT" x={845} y={730} size={64} frame={frame} start={F('one', 3, -60)} end={B.which} rot={4} />
				<Fade frame={frame} start={F('Ark', 3, 0)} end={B.which} style={{left: 540, top: 1200, translate: '-50% 0'}}>
					<KindTag kind="TRADITION" refText="Ethiopian Orthodox · never verified" size={22} />
				</Fade>

				{/* WHICH ONE DO YOU BELIEVE? */}
				<TheoryBoard frame={frame} start={B.which} end={B.heaven + 4} lit={[F('One', 5), F('two', 2), F('three', 2), F('four', 3)]} />
				<Fade frame={frame} start={F('believe', 1, 0)} end={B.heaven} style={{left: 540, top: 1040, translate: '-50% 0', padding: '12px 30px', borderRadius: 999, background: '#e8242f', fontFamily: sans, fontWeight: 900, fontSize: 40, color: 'white', whiteSpace: 'nowrap', boxShadow: '0 10px 0 rgba(0,0,0,.35)'}}>
					COMMENT YOUR NUMBER 👇
				</Fade>

				{/* THE LAST SURPRISE: the Ark in heaven */}
				<NumberBox text="REVELATION" sub="THE BIBLE'S LAST BOOK" x={540} y={520} frame={frame} start={F('final', 1, -80)} end={F('sees', 1, -100)} />
				<Art name="ak_heaven_temple" width={470} x={600} y={1190} frame={frame} start={F('heaven', 1, -100)} end={B.next + 4} />
				<Art name="ak_john_patmos" width={310} x={200} y={1190} frame={frame} start={F('final', 1, -100)} end={B.next + 4} />
				<Fade frame={frame} start={F('sees', 1, 0)} end={B.next} style={{left: 90, right: 90, top: 260, textAlign: 'center'}}>
					<div style={{fontFamily: serif, fontWeight: 900, fontSize: 52, lineHeight: 1.15, color: '#fff3cf', textShadow: '0 0 24px rgba(255,220,150,.6), 0 4px 14px rgba(0,0,0,.9)'}}>“The ark of his covenant was seen within his temple”</div>
					<div style={{marginTop: 14}}>
						<KindTag kind="SCRIPTURE" refText="Revelation 11:19" size={24} />
					</div>
				</Fade>

				{/* PART 2 TEASER: Eden */}
				{eden.visible ? <Art name="ak_eden_tree" width={340} x={eden.x} y={eden.y + 20} frame={frame} start={F('Eden', 1, -150)} end={END} /> : null}
				<GroundLabel cam={cam} at={[43.6, 33.9]} text="EDEN?" frame={frame} start={F('Garden', 1, 0)} dy={-170} end={END} size={90} color={GOLD} />
				<Fade frame={frame} start={B.next} end={END} style={{left: 540, top: 330, translate: '-50% 0', padding: '10px 30px', borderRadius: 14, border: `4px solid ${GOLD}`, background: 'rgba(8,12,22,.85)', fontFamily: sans, fontWeight: 900, fontSize: 44, letterSpacing: 3, color: GOLD, whiteSpace: 'nowrap'}}>
					NEXT · PART 2
				</Fade>
				{frame >= F('Follow', 1, -100)
					? (() => {
							const f0 = F('Follow', 1, -100);
							const s = spring({frame: frame - f0, fps: 30, config: {damping: 10, stiffness: 180}});
							const tap = frame >= F('Follow', 1, 400);
							return (
								<div style={{position: 'absolute', left: 540, top: 560, translate: '-50% -50%', scale: String(s * (tap && frame < F('Follow', 1, 400) + 4 ? 0.9 : 1))}}>
									<div style={{padding: '18px 54px', borderRadius: 999, background: tap ? '#2b2f3a' : '#e8242f', border: '4px solid white', fontFamily: sans, fontWeight: 900, fontSize: 56, color: 'white', boxShadow: '0 12px 0 rgba(0,0,0,.35)', whiteSpace: 'nowrap'}}>{tap ? '✓ FOLLOWING' : '+ FOLLOW'}</div>
									<div style={{position: 'absolute', right: -40, bottom: -70, fontSize: 90, translate: `0 ${tap ? 0 : interpolate(frame - f0, [0, 12], [60, 0], K)}px`}}>👆</div>
								</div>
							);
					  })()
					: null}
			</div>

			<div style={{position: 'absolute', inset: 0, background: 'white', opacity: flash}} />
			<Vignette />
			<TiltShift frame={frame} start={B.next + 6} strength={8} />

			{/* series label + date badge */}
			<Fade frame={frame} start={B.ark} end={B.next} style={{left: 50, top: 200, padding: '6px 16px', borderRadius: 8, background: 'rgba(8,12,22,.75)', border: '2px solid rgba(255,210,122,.6)', fontFamily: sans, fontWeight: 900, fontSize: 24, letterSpacing: 3, color: GOLD, whiteSpace: 'nowrap'}}>
				LOST IN THE BIBLE · 1
			</Fade>
			<YearBadge steps={[[F('586', 1, 0), 'c. 586 BC']]} frame={frame} end={B.four} y={176} right={50} />
			<OneWord words={words.filter((w) => w.s < HOOK_END).map((w) => [fr(w.s), w.w.replace(/[?,.]/g, '').toUpperCase()] as [number, string])} frame={frame} end={fr(HOOK_END) + 2} y={1330} hot={['powerful', 'vanished', 'never', 'where']} />
			<KeyCaptions chunks={captions} frame={frame} keywords={KEYWORDS} />
			<Watermark placement="safe" />

			{/* AUDIO */}
			<Audio src={staticFile('ark/vo.wav')} volume={VO_VOL} />
			<Audio src={staticFile('music/ark-bed.wav')} volume={MUSIC_VOL} />
			{SFX.map(([name, t, vol, cap], i) => {
				const start = fr(t - (PEAK_MS[name] ?? 0));
				const len = cap ? fr(cap) : undefined;
				return (
					<Sequence key={i} from={Math.max(0, start)} durationInFrames={len} layout="none">
						<Audio src={staticFile(`sfx/${name}.wav`)} volume={(f) => (len ? vol * interpolate(f, [len - 12, len], [1, 0], K) : vol)} trimBefore={start < 0 ? -start : undefined} />
					</Sequence>
				);
			})}
		</AbsoluteFill>
	);
};
