// Reel audio mixing standard. The rules live in CLAUDE.md ("Audio mixing rules"); this file enforces them.
// It must stay pure (no Remotion or React imports) so tools/cuesheet.mjs can load it in Node.
//
//  1. Every SFX asset is pre-normalised to -20 LUFS (tools/sfx_prenorm.py -> public/sfx/lufs20/<name>.wav + meta.json),
//     and beds are band-limited there (120 Hz high-pass, 6 kHz low-pass).
//  2. Gain comes from the clip's role tier, relative to -16 LUFS narration: hit -8..-10 dB, whoosh -12..-14, bed -16..-20.
//  3. Every clip is clamped to its scene: it ends GUARD_MS before the next cut or silent drop, with a 0.3-0.6 s fade-out.
//  4. Ducking is not done here: the reel renders clean stems and tools/mix_stems.py sidechain-ducks music and beds
//     under the voice, then masters to -14.5 LUFS / -1 dBTP. tools/audio_audit.py gates the final MP4.

export type Role = 'hit' | 'whoosh' | 'bed';
/** What a render outputs: 'all' is the Studio preview; the others are the clean stems for tools/mix_stems.py. */
export type Stem = 'all' | 'voice' | 'music' | 'sfx' | 'sfxbed' | 'sfxhit';

export const VOICE_LUFS = -16; // narration (vo.wav post-processed with loudnorm I=-16, played at volume 1)
export const SFX_LUFS = -20; // every SFX asset after tools/sfx_prenorm.py
export const TIERS: Record<Role, [number, number]> = {hit: [-10, -8], whoosh: [-14, -12], bed: [-20, -16]}; // dB below voice
export const DEFAULT_DB: Record<Role, number> = {hit: -9, whoosh: -13, bed: -18};
export const GUARD_MS = 100; // fades complete this long before a cut or a silent drop
export const FADE_MS: [number, number] = [300, 600]; // fade-out range for any clip shortened by a cut, drop, cap or endAt

// whole hyphen-separated words, so "boulder-seal" is not a "sea" bed
const W = (words: string) => new RegExp(`(^|-)(${words})(-|$)`);
const BED_RE = W('river|spring|stream|water|flood|surge|sea|shore|waves?|rain|storm|wind|fire|flame|sword|torch|crowd|choir|drone|ambien\\w*|bed|hum|crackle|desert');
const HIT_RE = W('impact|boom|hit|stamp|pop|click|tick|chime|thud|slam|knock|clap|seal|crash|shutter');
const WHOOSH_RE = W('whoosh|swoosh|swish|comet|streak|flyby|riser|sweep|wings|flutter|transition|rise');
/** Default role from the asset's name and length; meta.json (or the cue) can override it. */
export const sfxRole = (name: string, durMs: number): Role =>
	BED_RE.test(name) ? 'bed' : HIT_RE.test(name) ? 'hit' : WHOOSH_RE.test(name) ? 'whoosh' : durMs < 800 ? 'hit' : 'whoosh';

export type SfxMeta = {peak_ms: number; dur_ms: number; role?: Role};
export type Cue = {
	n: string; // asset name in public/sfx/lufs20
	at: number; // ms on the reel clock: the asset's loudest moment lands here (or its start, with anchor 'start')
	anchor?: 'peak' | 'start';
	role?: Role; // override the asset's role
	db?: number; // level below the voice; must sit inside the role's tier
	cap?: number; // max length in ms
	endAt?: number; // ends (faded) by this ms, if earlier than the scene cut
	fadeOut?: number; // ms, clamped to FADE_MS
};
export type Clip = {n: string; role: Role; start: number; end: number; fadeOut: number; db: number; gain: number; sceneStart: number};
export type MixSpec = {cues: Cue[]; meta: Record<string, SfxMeta>; cuts: number[]; drops: [number, number][]; durationMs: number};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Turn cues into scene-clamped clips. Throws on anything that breaks the rules. */
export const planMix = ({cues, meta, cuts, drops, durationMs}: MixSpec): Clip[] => {
	const sorted = [...cuts].sort((a, b) => a - b);
	const clips: Clip[] = [];
	for (const c of cues) {
		const m = meta[c.n];
		if (!m) throw new Error(`SFX "${c.n}" is not pre-normalised: run tools/sfx_prenorm.py ${c.n}`);
		const role = c.role ?? m.role ?? sfxRole(c.n, m.dur_ms);
		const db = c.db ?? DEFAULT_DB[role];
		const [lo, hi] = TIERS[role];
		if (db < lo || db > hi) throw new Error(`SFX "${c.n}" at ${db} dB is outside the ${role} tier ${lo}..${hi} dB`);
		for (const [a, b] of drops) if (c.at >= a && c.at < b) throw new Error(`SFX "${c.n}" is cued inside the silent drop ${a}-${b} ms`);
		const start = c.anchor === 'start' ? c.at : c.at - m.peak_ms;
		// a scene starts at a cut or where a silent drop ends; nothing may sound before it
		const sceneStart = Math.max(0, ...sorted.filter((x) => x <= c.at), ...drops.map(([, b]) => b).filter((b) => b <= c.at));
		const sceneEnd = sorted.find((x) => x > c.at) ?? durationMs;
		const from = Math.max(start, sceneStart);
		const dropAfter = drops.filter(([a]) => a > from).map(([a]) => a);
		const hard = Math.min(sceneEnd, c.endAt ?? Infinity, ...dropAfter) - GUARD_MS;
		const natural = start + m.dur_ms;
		const end = Math.min(natural, c.cap !== undefined ? start + c.cap : Infinity, hard);
		if (end - from < 60) continue; // nothing audible would survive the clamp
		const shortened = end < natural - 1;
		const fadeOut = shortened ? Math.min(Math.max(c.fadeOut ?? 400, FADE_MS[0]), FADE_MS[1], (end - from) * 0.5) : Math.min(c.fadeOut ?? 0, (end - from) * 0.5);
		clips.push({n: c.n, role, start, end, fadeOut, db, gain: Math.pow(10, (VOICE_LUFS + db - SFX_LUFS) / 20), sceneStart});
	}
	return clips;
};

/** Linear gain of a clip at reel time t (ms): tier gain, fade-out to zero at `end`, 30 ms fade-in at the scene cut. */
export const clipGain = (c: Clip, t: number) => {
	let g = c.gain;
	if (c.fadeOut > 0) g *= clamp01((c.end - t) / c.fadeOut);
	else if (t >= c.end) g = 0;
	if (c.start < c.sceneStart) g *= clamp01((t - c.sceneStart) / 30);
	return g;
};

export const stemHas = (stem: Stem, role: Role) => stem === 'all' || stem === 'sfx' || (stem === 'sfxbed' ? role === 'bed' : stem === 'sfxhit' && role !== 'bed');

/** The cue sheet tools/audio_audit.py reads (seconds). */
export type CueSheet = {duration_s: number; cuts_s: number[]; drops_s: [number, number][]; clips: {name: string; role: Role; start_s: number; end_s: number; fade_out_s: number; db: number}[]};
export const cueSheet = (clips: {n: string; role: Role; start: number; end: number; fadeOut: number; db: number; sceneStart?: number}[], cuts: number[], drops: [number, number][], durationMs: number): CueSheet => ({
	duration_s: durationMs / 1000,
	cuts_s: cuts.map((x) => x / 1000),
	drops_s: drops.map(([a, b]) => [a / 1000, b / 1000]),
	clips: clips.map((c) => ({name: c.n, role: c.role, start_s: Math.max(c.start, c.sceneStart ?? -Infinity, 0) / 1000, end_s: c.end / 1000, fade_out_s: c.fadeOut / 1000, db: Math.round(c.db * 10) / 10})),
});
