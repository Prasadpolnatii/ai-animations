// Sound cues of the vertical Short, planned by the channel's mixing standard (src/lib/sfxMix.ts).
import meta from '../../public/sfx/lufs20/meta.json';
import {Cue, cueSheet, planMix, SfxMeta} from '../../src/lib/sfxMix';
import cut from './cut.json';

type Shot = {i: number; s: number; e: number; line: number};
const S = cut.shots as Shot[], ms = (f: number) => (f / cut.fps) * 1000;
const L = (n: number) => S.filter((q) => q.line === n), a = (n: number) => ms(L(n)[0].s), b = (n: number) => ms(L(n)[L(n).length - 1].e);
const W = cut.words as [string, number][][], word = (n: number, w: string) => W[n].find(([x]) => x.toLowerCase().startsWith(w))![1] * 1000;
const cues: Cue[] = [];
const bed = (n: string, at: number, db = -18, x: Partial<Cue> = {}) => cues.push({n, at: at + 20, anchor: 'start', db, role: 'bed', fadeOut: 500, ...x});
const whoosh = (n: string, at: number, db = -13, cap = 1200) => cues.push({n, at, role: 'whoosh', db, cap});
bed('high-wind', 0, -18); whoosh('dive-whoosh', 1000, -13); whoosh('light-trace', b(0) - 1300, -12, 1000);
bed('night-crickets', a(1), -18); whoosh('dive-whoosh', a(1) + 0.40 * (b(1) - a(1)), -13);
bed('storm-wind-sea-loop', a(2), -19); cues.push({n: 'thunder-crack', at: a(2) + 170, role: 'whoosh', db: -14, cap: 1300});
bed('garden-dawn-birds', a(3), -19); whoosh('whoosh-airy', a(3) + 0.45 * (b(3) - a(3)), -14, 1600);
bed('garden-dawn-birds', a(4), -19); whoosh('bank-swoosh', a(4) + 350, -14, 900);
bed('court-crowd-murmur', a(5), -20); cues.push({n: 'bread-break', at: word(5, 'broke') + 420, role: 'hit', db: -10});
bed('desert-wind', a(6), -18); cues.push({n: 'thunder-crack', at: (cut.voice[6][1] + 0.55) * 1000, role: 'whoosh', db: -13, cap: 1100});
cues.push({n: 'tomb-stone-roll', at: a(7) + 150, anchor: 'start', role: 'bed', db: -17, cap: 3200});
bed('high-wind', a(8), -19); whoosh('light-pillar-rise', ms(L(8)[1].s) + 1200, -13, 2600);
export const DURATION = ms(cut.total);
const cuts = S.map((q) => ms(q.s)).filter((x) => x > 0);
export const CLIPS = planMix({cues, meta: meta as Record<string, SfxMeta>, cuts, drops: [], durationMs: DURATION});
export const AUDIO_CUES = {...cueSheet(CLIPS, cuts, [], DURATION), plan: CLIPS};
