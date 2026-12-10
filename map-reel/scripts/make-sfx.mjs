// Procedurally synthesizes every sound effect and the music bed used by the reel.
// Deterministic (seeded noise), no downloads, no licensing questions.
// Run: node scripts/make-sfx.mjs  -> writes WAV files to public/sfx/
import {mkdirSync, writeFileSync} from 'node:fs';

const SR = 44100;
const OUT = new URL('../public/sfx/', import.meta.url);
mkdirSync(OUT, {recursive: true});

let seed = 1337;
const rand = () => {
	seed = (seed * 1664525 + 1013904223) >>> 0;
	return seed / 4294967296;
};
const noise = () => rand() * 2 - 1;

const writeWav = (name, channels) => {
	const [L, R = L] = channels;
	const n = L.length;
	const buf = Buffer.alloc(44 + n * 4);
	buf.write('RIFF', 0);
	buf.writeUInt32LE(36 + n * 4, 4);
	buf.write('WAVE', 8);
	buf.write('fmt ', 12);
	buf.writeUInt32LE(16, 16);
	buf.writeUInt16LE(1, 20);
	buf.writeUInt16LE(2, 22);
	buf.writeUInt32LE(SR, 24);
	buf.writeUInt32LE(SR * 4, 28);
	buf.writeUInt16LE(4, 32);
	buf.writeUInt16LE(16, 34);
	buf.write('data', 36);
	buf.writeUInt32LE(n * 4, 40);
	for (let i = 0; i < n; i++) {
		const l = Math.max(-1, Math.min(1, L[i]));
		const r = Math.max(-1, Math.min(1, R[i]));
		buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
		buf.writeInt16LE(Math.round(r * 32767), 46 + i * 4);
	}
	writeFileSync(new URL(name, OUT), buf);
	console.log('wrote', name, (n / SR).toFixed(2) + 's');
};

const normalize = (arr, peak = 0.9) => {
	let m = 0;
	for (const v of arr) m = Math.max(m, Math.abs(v));
	return arr.map((v) => (v / (m || 1)) * peak);
};

// One-pole low-pass with a time-varying cutoff (Hz).
const lowpass = (input, cutoffAt) => {
	const out = new Float32Array(input.length);
	let y = 0;
	for (let i = 0; i < input.length; i++) {
		const fc = cutoffAt(i / SR);
		const a = 1 - Math.exp((-2 * Math.PI * fc) / SR);
		y += a * (input[i] - y);
		out[i] = y;
	}
	return out;
};

const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));

// --- WHOOSH: band-swept noise, stereo pan sweep --------------------------------
{
	const dur = 0.9;
	const n = Math.floor(dur * SR);
	const raw = new Float32Array(n).map(() => noise());
	const lp = lowpass(raw, (t) => 300 + 5000 * Math.sin(Math.PI * Math.min(1, t / dur)) ** 2);
	const hp = lowpass(lp, () => 250);
	const L = new Float32Array(n);
	const R = new Float32Array(n);
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		const e = Math.sin(Math.PI * Math.min(1, t / dur)) ** 1.6;
		const s = (lp[i] - hp[i]) * e;
		const pan = t / dur;
		L[i] = s * (1 - pan * 0.7);
		R[i] = s * (0.3 + pan * 0.7);
	}
	writeWav('whoosh.wav', [normalize(L, 0.8), normalize(R, 0.8)]);
}

// --- BOOM / IMPACT: sub drop + click + noise tail ----------------------------
{
	const dur = 2.2;
	const n = Math.floor(dur * SR);
	const s = new Float32Array(n);
	let ph = 0;
	const tail = lowpass(new Float32Array(n).map(() => noise()), (t) => 1800 * Math.exp(-t * 4) + 120);
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		const f = 38 + 110 * Math.exp(-t * 9);
		ph += (2 * Math.PI * f) / SR;
		const sub = Math.sin(ph) * env(t, 0.004, 0.55);
		const click = noise() * Math.exp(-t * 90) * 0.6;
		s[i] = Math.tanh((sub * 1.4 + click + tail[i] * 1.8 * env(t, 0.002, 0.35)) * 1.3);
	}
	writeWav('boom.wav', [normalize(s, 0.95)]);
}

// --- RISER: rising noise + rising saw, builds tension -------------------------
{
	const dur = 2.0;
	const n = Math.floor(dur * SR);
	const raw = new Float32Array(n).map(() => noise());
	const lp = lowpass(raw, (t) => 200 + 7000 * (t / dur) ** 2);
	const s = new Float32Array(n);
	let ph = 0;
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		const f = 110 * 2 ** ((t / dur) * 2.5);
		ph += (2 * Math.PI * f) / SR;
		const saw = ((ph / (2 * Math.PI)) % 1) * 2 - 1;
		const e = (t / dur) ** 2.2;
		s[i] = (lp[i] * 1.6 + saw * 0.25) * e;
	}
	writeWav('riser.wav', [normalize(s, 0.75)]);
}

// --- POP: short UI blip for text / markers ------------------------------------
{
	const dur = 0.18;
	const n = Math.floor(dur * SR);
	const s = new Float32Array(n);
	let ph = 0;
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		const f = 520 + 900 * Math.exp(-t * 40);
		ph += (2 * Math.PI * f) / SR;
		s[i] = Math.sin(ph) * env(t, 0.002, 0.04);
	}
	writeWav('pop.wav', [normalize(s, 0.7)]);
}

// --- TICK: dry click for year counter -----------------------------------------
{
	const dur = 0.05;
	const n = Math.floor(dur * SR);
	const s = new Float32Array(n);
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		s[i] = (Math.sin(2 * Math.PI * 2400 * t) * 0.6 + noise() * 0.4) * Math.exp(-t * 180);
	}
	writeWav('tick.wav', [normalize(s, 0.55)]);
}

// --- THUNDER: sharp crack, then a long rolling rumble ---------------------------
{
	const dur = 4.0;
	const n = Math.floor(dur * SR);
	const raw = new Float32Array(n).map(() => noise());
	const crack = lowpass(raw, (t) => 6000 * Math.exp(-t * 12) + 300);
	const rumble = lowpass(lowpass(raw, () => 160), () => 120);
	const L = new Float32Array(n);
	const R = new Float32Array(n);
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		const roll = 0.6 + 0.4 * Math.sin(2 * Math.PI * 1.3 * t + Math.sin(2 * Math.PI * 0.4 * t) * 3);
		const v = crack[i] * Math.exp(-t * 6) * 1.2 + rumble[i] * 9 * env(t, 0.08, 1.3) * roll;
		L[i] = Math.tanh(v * 1.4);
		R[i] = Math.tanh((v * 0.8 + rumble[(i + 900) % n] * 4 * env(t, 0.1, 1.2)) * 1.4);
	}
	writeWav('thunder.wav', [normalize(L, 0.95), normalize(R, 0.95)]);
}

// --- STORM: 30 s loop of rain hiss + wind gusts --------------------------------
{
	const dur = 30;
	const n = Math.floor(dur * SR);
	const raw = new Float32Array(n).map(() => noise());
	const raw2 = new Float32Array(n).map(() => noise());
	const hissLow = lowpass(raw, () => 2500);
	const wind = lowpass(raw2, (t) => 300 + 500 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.13 * t)));
	const L = new Float32Array(n);
	const R = new Float32Array(n);
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		const rain = (raw[i] - hissLow[i]) * 0.35;
		const gust = 0.4 + 0.6 * Math.sin(2 * Math.PI * 0.07 * t) ** 2;
		const drops = rand() < 0.0009 ? noise() * 2 : 0;
		const w = wind[i] * 3.5 * gust;
		const fade = Math.min(1, t / 1.5, (dur - t) / 1.5);
		L[i] = (rain + w + drops) * fade;
		R[i] = (rain * 0.9 + wind[(i + 5000) % n] * 3.5 * gust + drops * 0.5) * fade;
	}
	writeWav('storm.wav', [normalize(L, 0.7), normalize(R, 0.7)]);
}

// --- CREAK: wooden hull groan ---------------------------------------------------
{
	const dur = 1.4;
	const n = Math.floor(dur * SR);
	const s = new Float32Array(n);
	let ph = 0;
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		const f = 70 + 40 * Math.sin(Math.PI * t / dur) + 8 * Math.sin(2 * Math.PI * 9 * t);
		ph += (2 * Math.PI * f) / SR;
		// stick-slip friction: pulse train with jitter
		const saw = ((ph / (2 * Math.PI)) % 1) ** 6;
		s[i] = (saw * 2 - 0.1 + noise() * 0.15) * Math.sin(Math.PI * t / dur);
	}
	writeWav('creak.wav', [normalize(lowpass(s, () => 1800), 0.6)]);
}

// --- CHIME: resolution / "aha" bell chord --------------------------------------
{
	const dur = 2.5;
	const n = Math.floor(dur * SR);
	const s = new Float32Array(n);
	const notes = [659.25, 987.77, 1318.5, 1975.5];
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		let v = 0;
		notes.forEach((f, k) => {
			const st = k * 0.06;
			if (t > st) v += Math.sin(2 * Math.PI * f * (t - st)) * Math.exp(-(t - st) * (2.2 + k * 0.4)) / (k + 1);
		});
		s[i] = v;
	}
	writeWav('chime.wav', [normalize(s, 0.55)]);
}

// --- GLITCH: digital stutter for the hook ---------------------------------------
{
	const dur = 0.45;
	const n = Math.floor(dur * SR);
	const s = new Float32Array(n);
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		const seg = Math.floor(t / 0.03);
		const f = [180, 1200, 90, 2400, 400, 60, 1600, 300, 800, 120, 2000, 240, 500, 90, 1500][seg % 15];
		const sq = Math.sign(Math.sin(2 * Math.PI * f * t));
		const crush = Math.round(sq * 3) / 3;
		s[i] = (crush * 0.6 + noise() * 0.3) * (seg % 3 === 2 ? 0.2 : 1) * Math.min(1, (dur - t) / 0.05);
	}
	writeWav('glitch.wav', [normalize(s, 0.45)]);
}

// --- MUSIC BED: cinematic pulse, 50s, D minor ---------------------------------
{
	const dur = 50;
	const n = Math.floor(dur * SR);
	const L = new Float32Array(n);
	const R = new Float32Array(n);
	const bpm = 84;
	const beat = 60 / bpm;
	// i - VI - III - VII (Dm Bb F C), 2 bars each
	const chords = [
		[73.42, 87.31, 110],
		[58.27, 73.42, 87.31],
		[87.31, 110, 130.81],
		[65.41, 82.41, 98],
	];
	const barLen = beat * 4 * 2;
	const pad = lowpass(new Float32Array(n).map(() => noise()), () => 400);
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		const ci = Math.floor(t / barLen) % chords.length;
		const chord = chords[ci];
		let p = 0;
		chord.forEach((f, k) => {
			p += Math.sin(2 * Math.PI * f * t + k) * 0.5 + Math.sin(2 * Math.PI * f * 1.003 * t) * 0.5;
			p += Math.sin(2 * Math.PI * f * 2 * t) * 0.15;
		});
		p *= 0.12;
		// heartbeat kick on beats 1 and 3
		const bt = t % (beat * 2);
		const kick = Math.sin(2 * Math.PI * (45 + 60 * Math.exp(-bt * 25)) * bt) * Math.exp(-bt * 9) * 0.55;
		// soft offbeat hat
		const ht = (t + beat / 2) % beat;
		const hat = noise() * Math.exp(-ht * 60) * 0.06;
		// 16th arp an octave up, quiet
		const st = beat / 4;
		const step = Math.floor(t / st);
		const af = chord[step % 3] * 4;
		const at = t % st;
		const arp = Math.sin(2 * Math.PI * af * t) * Math.exp(-at * 18) * 0.07;
		const fadeIn = Math.min(1, t / 1.5);
		const fadeOut = Math.min(1, (dur - t) / 3);
		const v = (p + kick + hat + pad[i] * 0.05) * fadeIn * fadeOut;
		const swing = Math.sin(2 * Math.PI * 0.1 * t) * 0.3;
		L[i] = v + arp * (0.7 + swing);
		R[i] = v + arp * (0.7 - swing);
	}
	writeWav('music.wav', [normalize(L, 0.7), normalize(R, 0.7)]);
}
