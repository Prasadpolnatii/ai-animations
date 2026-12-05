// Word-synced timing helpers. Every graphic is keyed to the moment a word is spoken.
export type Word = {w: string; s: number; e: number};

const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9']/g, '');

/** ms when the nth (1-based) occurrence of `word` starts being spoken. */
export const makeAt = (words: Word[]) => (word: string, nth = 1): number => {
	const target = norm(word);
	let count = 0;
	for (const w of words) {
		if (norm(w.w) === target) {
			count++;
			if (count === nth) return w.s;
		}
	}
	throw new Error(`Word "${word}" #${nth} not found in transcript`);
};

/** ms -> frame */
export const fr = (ms: number, fps = 30) => Math.round((ms / 1000) * fps);

export type CaptionChunk = {text: string; s: number; e: number};

/** Group words into 1–3 word captions, splitting on punctuation and pauses (reference style). */
export const buildCaptions = (raw: Word[]): CaptionChunk[] => {
	// merge tokens Whisper splits, e.g. "4" + ",000"
	const words: Word[] = [];
	for (const w of raw) {
		if (/^[,.]\d/.test(w.w) && words.length) {
			const prev = words[words.length - 1];
			words[words.length - 1] = {...prev, w: prev.w + w.w, e: w.e};
		} else words.push({...w});
	}
	const chunks: {words: Word[]}[] = [];
	let cur: Word[] = [];
	words.forEach((w, i) => {
		const prev = words[i - 1];
		const breakBefore =
			cur.length >= 3 || (prev && /[.,?!:]$/.test(prev.w)) || (prev && w.s - prev.e > 250);
		if (breakBefore && cur.length) {
			chunks.push({words: cur});
			cur = [];
		}
		cur.push(w);
	});
	if (cur.length) chunks.push({words: cur});
	return chunks.map((c, i) => {
		const next = chunks[i + 1];
		const last = c.words[c.words.length - 1];
		return {
			text: c.words.map((w) => w.w.replace(/[.,:]$/, '')).join(' '),
			s: c.words[0].s,
			e: next ? Math.min(next.words[0].s, last.e + 700) : last.e + 900,
		};
	});
};
