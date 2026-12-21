// Sound cues of "Where Jesus Walked", planned by the channel's mixing standard (src/lib/sfxMix.ts).
// Every scene has an air phase (map / city flight) and a ground phase (the staged set); both count as scenes for clamping.
import {readFileSync} from 'node:fs';
import meta from '../public/sfx/lufs20/meta.json';
import {Cue, cueSheet, planMix, SfxMeta} from '../src/lib/sfxMix';
import timeline from './timeline.json';

type Sc = {s: number; e: number; v: [number, number]; words: [string, number][]};
const T = timeline.scenes as unknown as Sc[];
const ms = (f: number) => (f / timeline.fps) * 1000;
const spec = readFileSync(`${process.cwd()}/walked/scenes.js`, 'utf8').split('\n').filter((l) => /^\{r:\d/.test(l)).map((l) => ({
	how: /how:'(\w+)'/.exec(l)![1], split: Number(/split:([\d.]+)/.exec(l)?.[1] ?? 0), move: /[mc]:\{k:'(\w+)'/.exec(l)?.[1] ?? '', region: Number(l[3]),
}));
/** [start, end] in ms of the air and the ground phase of scene i. */
const phase = (i: number) => {
	const {how, split} = spec[i - 1], a = ms(T[i].s), b = ms(T[i].e), m = a + (b - a) * split;
	return how === 'near' ? {air: null, ground: [a, b]} : how === 'rise' ? {air: [m, b], ground: [a, m]} : {air: [a, m], ground: [m, b]};
};
const word = (i: number, w: string) => ms(T[i].s) + T[i].words.find(([x]) => x.toLowerCase().startsWith(w))![1] * 1000;

const cues: Cue[] = [];
const bed = (n: string, at: number, db = -18, x: Partial<Cue> = {}) => cues.push({n, at: at + 20, anchor: 'start', db, role: 'bed', fadeOut: 600, ...x});
// what the ground phase sounds like: [asset, dB below the voice]
const GROUND: Record<number, [string, number?][]> = {
	1: [['night-crickets', -18], ['sheep-pasture', -19]], 2: [['court-crowd-murmur', -18]], 3: [['donkey-hooves', -17], ['desert-wind', -20]], 4: [['court-crowd-murmur', -19]],
	5: [['garden-river', -17]], 6: [['desert-wind', -17]], 7: [['garden-river', -18]], 8: [['jar-pour', -18], ['court-crowd-murmur', -20]], 9: [['sheep-pasture', -18]],
	10: [['garden-dawn-birds', -18]], 11: [['court-crowd-murmur', -20]], 12: [['court-crowd-murmur', -18]], 14: [['garden-dawn-birds', -18]], 15: [['court-crowd-murmur', -19]],
	16: [['desert-wind', -17]], 17: [['court-crowd-murmur', -18]], 18: [['sea-shore', -18]], 19: [['desert-wind', -18]], 20: [['sea-shore', -18]], 21: [['sea-shore', -18]],
	22: [['court-crowd-murmur', -18]], 23: [['ship-creak-waves', -17]], 24: [['mountain-spring', -17]], 25: [['high-wind', -18]], 26: [['desert-wind', -18]], 27: [['mountain-spring', -19]],
	28: [['court-crowd-murmur', -17]], 29: [['garden-dawn-birds', -20]], 30: [['night-crickets', -19]], 31: [['court-crowd-murmur', -18]], 32: [['donkey-hooves', -17]], 33: [['high-wind', -18]],
	35: [['night-footsteps', -17], ['night-crickets', -20]], 36: [['night-crickets', -18]], 37: [['campfire-crackle', -18]], 38: [['court-crowd-murmur', -20]], 39: [['plaza-angry-crowd', -17]],
	40: [['desert-wind', -17]], 42: [['garden-dawn-birds', -17]], 45: [['campfire-crackle', -17], ['sea-shore', -20]], 46: [['garden-dawn-birds', -19]], 47: [['high-wind', -19]],
};
for (let i = 1; i <= 47; i++) {
	const {air, ground} = phase(i), {move, how} = spec[i - 1];
	if (air) {
		bed('high-wind', air[0], -20);
		const q = {plunge: 'dive-whoosh', bank: 'bank-swoosh', leap: 'whoosh-airy', hop: 'bank-swoosh', chase2: 'whoosh-airy', arc: 'bank-swoosh'}[move];
		if (q) cues.push({n: q, at: air[0] + 260, role: 'whoosh', db: -14, cap: 1200});
		// the fall from the map into the set
		if (how === 'dive' && !q) cues.push({n: 'dive-whoosh', at: air[1] - 850, role: 'whoosh', db: -14, cap: 1000});
		// a new region lights up
		if (i > 1 && how === 'dive' && spec[i - 1].region !== spec[i - 2].region) cues.push({n: 'light-trace', at: air[0] + (air[1] - air[0]) * 0.32, role: 'whoosh', db: -13});
	}
	for (const [n, db] of GROUND[i] ?? []) bed(n, ground[0], db);
}
const len = (i: number, u: number) => ms(T[i].s) + u * (ms(T[i].e) - ms(T[i].s));
// opening and close
bed('high-wind', 0, -18); cues.push({n: 'light-trace', at: len(0, 0.62), role: 'whoosh', db: -12});
bed('high-wind', ms(T[48].s), -19);
// 11 the scroll opens; 13 storm, then calm; 25 radiance; 34 and 43 bread; 40 thunder after the last word; 41 the stone; 44 light at the locked doors; 47 ascension
cues.push({n: 'scroll-flutter', at: phase(11).ground[0] + 420, role: 'whoosh', db: -13});
bed('storm-wind-sea-loop', ms(T[13].s), -18, {endAt: len(13, 0.68)});
for (const u of [0.05, 0.2]) cues.push({n: 'thunder-crack', at: len(13, u) + 40, role: 'whoosh', db: -14, cap: 2400, endAt: ms(T[13].s) + 3050});
bed('sea-shore', len(13, 0.7), -18);
cues.push({n: 'light-pillar-rise', at: phase(25).ground[0] + 1100, role: 'whoosh', db: -14, cap: 2600});
for (const i of [34, 43]) cues.push({n: 'bread-break', at: word(i, 'broke') + 60, role: 'hit', db: -10});
cues.push({n: 'thunder-crack', at: ms(T[40].s) + T[40].v[1] * 1000 + 900, role: 'whoosh', db: -13, cap: 3200});
{
	const [a, b] = phase(41).ground;
	cues.push({n: 'tomb-stone-roll', at: a + 0.08 * (b - a), anchor: 'start', role: 'bed', db: -16, cap: 4000});
	bed('garden-dawn-birds', a + 0.62 * (b - a), -18);
}
{
	const [a, b] = phase(44).ground;
	cues.push({n: 'holy-flash', at: a + 0.62 * (b - a), role: 'whoosh', db: -14, cap: 1800});
	const g = phase(47).ground;
	cues.push({n: 'light-pillar-rise', at: g[0] + 0.45 * (g[1] - g[0]), role: 'whoosh', db: -13, cap: 2800});
}
export const DURATION = ms(T[48].e);
const cuts = [...new Set(T.flatMap((t, i) => [ms(t.s), ...(i > 0 && i < 48 && phase(i).air ? [phase(i).air![1] === ms(t.e) ? phase(i).air![0] : phase(i).air![1]] : [])]))].filter((x) => x > 0).sort((a, b) => a - b);
export const CLIPS = planMix({cues, meta: meta as Record<string, SfxMeta>, cuts, drops: [], durationMs: DURATION});
export const AUDIO_CUES = {...cueSheet(CLIPS, cuts, [], DURATION), plan: CLIPS};
