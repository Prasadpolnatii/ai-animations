// Sound cues of "One Day in Jerusalem", planned by the channel's mixing standard (src/lib/sfxMix.ts).
import meta from '../public/sfx/lufs20/meta.json';
import {Cue, cueSheet, planMix, SfxMeta} from '../src/lib/sfxMix';
import timeline from './timeline.json';

type Sc = {id: string; s: number; e: number; v: [number, number][]; words: [string, number][][]};
const T = timeline.scenes as unknown as Sc[];
const M = meta as Record<string, SfxMeta>;
const ms = (f: number) => (f / timeline.fps) * 1000;
const S = (id: string) => T.find((t) => t.id === id)!;
const at = (id: string, u: number) => ms(S(id).s) + u * (ms(S(id).e) - ms(S(id).s));
const word = (id: string, w: string) => ms(S(id).s) + S(id).words.flat().find(([x]) => x.toLowerCase().startsWith(w))![1] * 1000;
const cues: Cue[] = [];
/** A bed over a whole shot; short clips are laid end to end. */
const bed = (id: string, n: string, db: number, from = 0, to = 1) => {
	for (let a = at(id, from); a < at(id, to) - 700; a += M[n].dur_ms - 500) cues.push({n, at: a, anchor: 'start', role: 'bed', db, endAt: at(id, to)});
};
const BEDS: Record<string, [string, number, number?][]> = {
	'01_dawn': [['garden-dawn-birds', -17], ['desert-wind', -20]], '02_city': [['high-wind', -20], ['court-crowd-murmur', -20]], '03_gold': [['garden-dawn-birds', -19]], '04_fire': [['high-wind', -19]],
	'05_snow': [['desert-wind', -18]], '06_wept': [['desert-wind', -19], ['crowd-cheer-distant', -20]], '07_lane': [['street-market-crowd', -18]], '08_roofs': [['street-market-crowd', -20], ['high-wind', -20]],
	'09_pilgrims': [['street-market-crowd', -20]], '10_boy': [['court-crowd-murmur', -20], ['temple-doves-ambience', -20]], '11_market': [['street-market-crowd', -20, 0.03]], '12_goods': [['street-market-crowd', -18]],
	'13_stairs': [['court-crowd-murmur', -18]], '14_bath': [['pool-water-lapping', -17], ['court-crowd-murmur', -20]], '15_climb': [['court-crowd-murmur', -18]], '16_court': [['court-crowd-murmur', -19], ['temple-doves-ambience', -20]],
	'17_stoa': [['court-crowd-murmur', -18]], '18_tables': [['temple-doves-ambience', -19], ['court-crowd-murmur', -20]], '19_fence': [['court-crowd-murmur', -20]], '20_widow': [['court-crowd-murmur', -20]],
	'21_steps': [['court-crowd-murmur', -20]], '22_house': [['temple-fire', -19], ['high-wind', -20]], '23_curtain': [['high-wind', -20]], '24_stones': [['court-crowd-murmur', -19]], '25_pool': [['pool-water-lapping', -18]],
	'26_washed': [['pool-water-lapping', -16]], '27_lamps': [['night-crickets', -18]], '28_room': [['campfire-crackle', -20]], '29_kidron': [['night-crickets', -18], ['night-footsteps', -18]], '30_prayer': [['night-crickets', -18]],
	'31_gone': [['desert-wind', -17]], '32_words': [['desert-wind', -19]], '33_end': [['garden-dawn-birds', -19], ['court-crowd-murmur', -20]],
};
for (const [id, l] of Object.entries(BEDS)) for (const [n, db, from] of l) bed(id, n, db, from);
const wh = (n: string, t: number, db = -13, cap?: number) => cues.push({n, at: t, role: 'whoosh', db, ...(cap ? {cap} : {})});
wh('light-pillar-rise', at('03_gold', 0.45), -14); wh('whoosh-airy', at('08_roofs', 0.3), -14); wh('whoosh-airy', at('16_court', 0.55), -13); wh('light-trace', at('04_fire', 0.35), -14);
cues.push({n: 'table-coins-crash', at: word('18_tables', 'overturned') + 260, role: 'hit', db: -10, cap: 3600});
cues.push({n: 'bread-break', at: word('28_room', 'broke') + 80, role: 'hit', db: -10});
wh('shofar-blast', at('16_court', 0.09), -14);
wh('reverse-suck-drop', at('31_gone', 0.5), -14);
export const DURATION = ms(T[T.length - 1].e);
const cuts = T.slice(1).map((t) => ms(t.s));
export const CLIPS = planMix({cues, meta: M, cuts, drops: [], durationMs: DURATION});
export const AUDIO_CUES = {...cueSheet(CLIPS, cuts, [], DURATION), plan: CLIPS};
