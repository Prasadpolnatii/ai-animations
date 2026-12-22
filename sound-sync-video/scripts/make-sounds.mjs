/**
 * Synthesizes every sound effect and music part in this video from scratch
 * (no samples, nothing to license) and writes them to public/sfx.
 *
 *   npm run sounds
 *
 * Everything is tuned to D major pentatonic, so any two sounds that overlap
 * still sound good together. That is why the ticks feel musical.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 48000;
const OUT = join(dirname(fileURLToPath(import.meta.url)), "../public/sfx");
mkdirSync(OUT, { recursive: true });

// ---------- helpers ----------

// Seeded noise, so running the script twice gives identical files.
let seed = 1;
const noise = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
};

const TAU = Math.PI * 2;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const attack = (t, s) => clamp01(t / s);
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

/** Render a stereo sound. `fn(t)` returns a mono sample or [left, right]. */
const render = (seconds, fn) => {
  const n = Math.round(seconds * SR);
  const l = new Float32Array(n);
  const r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = fn(i / SR);
    l[i] = Array.isArray(v) ? v[0] : v;
    r[i] = Array.isArray(v) ? v[1] : v;
  }
  return [l, r];
};

/** State-variable filter with a cutoff that can move over time. */
const makeFilter = () => {
  let low = 0;
  let band = 0;
  return (x, cutoff, q = 0.8) => {
    const f = 2 * Math.sin((Math.PI * Math.min(cutoff, SR / 6.5)) / SR);
    let high = 0;
    for (let k = 0; k < 2; k++) {
      low += (f / 2) * band;
      high = x - low - band / q;
      band += (f / 2) * high;
    }
    return { low, band, high };
  };
};

/** Small Freeverb-style reverb. */
const reverb = ([l, r], { mix = 0.25, size = 0.8, damp = 0.4, tail = 1 }) => {
  const n = l.length + Math.round(tail * SR);
  const run = (input, spread) => {
    const out = new Float32Array(n);
    for (const d of [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116]) {
      const buf = new Float32Array(d + spread);
      let p = 0;
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const y = buf[p];
        lp = y * (1 - damp) + lp * damp;
        buf[p] = (input[i] ?? 0) + lp * size;
        out[i] += y / 8;
        p = (p + 1) % buf.length;
      }
    }
    for (const d of [225, 556, 441, 341]) {
      const buf = new Float32Array(d + spread);
      let p = 0;
      for (let i = 0; i < n; i++) {
        const y = buf[p];
        const x = out[i];
        buf[p] = x + y * 0.5;
        out[i] = y - x * 0.5;
        p = (p + 1) % buf.length;
      }
    }
    return out;
  };
  const wl = run(l, 0);
  const wr = run(r, 23);
  const ol = new Float32Array(n);
  const or = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const fade = clamp01((n - i) / (0.15 * SR));
    ol[i] = ((l[i] ?? 0) * (1 - mix) + wl[i] * mix * 2) * fade;
    or[i] = ((r[i] ?? 0) * (1 - mix) + wr[i] * mix * 2) * fade;
  }
  return [ol, or];
};

/** Normalize to `peak` and write a 16-bit stereo WAV. */
const save = (name, [l, r], peak = 0.8) => {
  let max = 0;
  for (let i = 0; i < l.length; i++) {
    max = Math.max(max, Math.abs(l[i]), Math.abs(r[i]));
  }
  const g = peak / (max || 1);
  const buf = Buffer.alloc(44 + l.length * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + l.length * 4, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(l.length * 4, 40);
  for (let i = 0; i < l.length; i++) {
    buf.writeInt16LE(Math.round(l[i] * g * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(r[i] * g * 32767), 46 + i * 4);
  }
  writeFileSync(join(OUT, `${name}.wav`), buf);
  console.log(`${name}.wav  ${(l.length / SR).toFixed(2)}s`);
};

// ---------- text sounds ----------

// A short wooden pluck for each word. Six pitches, so a sentence is a melody.
[74, 76, 78, 81, 83, 86].forEach((note, i) => {
  const f = midi(note);
  const dry = render(0.45, (t) => {
    const body = Math.sin(TAU * f * t) * Math.exp(-t * 13);
    const bar = Math.sin(TAU * f * 3.93 * t) * Math.exp(-t * 38) * 0.35;
    const click = noise() * Math.exp(-t * 700) * 0.5;
    return (body + bar + click) * attack(t, 0.0008);
  });
  save(`pluck-${i + 1}`, reverb(dry, { mix: 0.18, size: 0.76, tail: 0.5 }));
});

// Soft keyboard: a low "thock" plus a papery click. Four variants.
[0, 1, 2, 3].forEach((i) => {
  const f = 210 + i * 24;
  const hp = makeFilter();
  save(
    `key-${i + 1}`,
    render(0.09, (t) => {
      const thock = Math.sin(TAU * f * t) * Math.exp(-t * 85);
      const click = hp(noise(), 3200 + i * 350).band * Math.exp(-t * 230);
      const up = t > 0.034 ? noise() * Math.exp(-(t - 0.034) * 520) * 0.12 : 0;
      return (thock * 0.75 + click * 1.1 + up) * attack(t, 0.0005);
    }),
  );
});

// ---------- interface sounds ----------

save(
  "pop",
  reverb(
    render(0.16, (t) => {
      const f = 330 + 620 * (1 - Math.exp(-t * 42));
      return Math.sin(TAU * f * t) * Math.exp(-t * 30) * attack(t, 0.002);
    }),
    { mix: 0.12, size: 0.7, tail: 0.25 },
  ),
);

save(
  "click",
  render(0.1, (t) => {
    const down = noise() * Math.exp(-t * 900);
    const body = Math.sin(TAU * 1450 * t) * Math.exp(-t * 190) * 0.6;
    const upT = t - 0.045;
    const up = upT > 0 ? noise() * Math.exp(-upT * 1100) * 0.45 : 0;
    return down + body + up;
  }),
);

// Two rising notes: "sent".
{
  const note = (t, n, at) =>
    t < at
      ? 0
      : Math.sin(TAU * midi(n) * (t - at)) *
        Math.exp(-(t - at) * 11) *
        attack(t - at, 0.002);
  save(
    "send",
    reverb(
      render(0.5, (t) => note(t, 81, 0) * 0.8 + note(t, 86, 0.075)),
      { mix: 0.25, size: 0.8, tail: 0.6 },
    ),
  );
}

// ---------- movement ----------

const whoosh = (name, seconds, from, peak, to, panFrom, panTo) => {
  const fl = makeFilter();
  const fr = makeFilter();
  save(
    name,
    render(seconds, (t) => {
      const p = t / seconds;
      const env = Math.sin(Math.PI * p ** 0.75) ** 2;
      const cut =
        p < 0.5
          ? from * (peak / from) ** (p * 2)
          : peak * (to / peak) ** (p * 2 - 1);
      const pan = panFrom + (panTo - panFrom) * p;
      return [
        fl(noise(), cut, 1.4).band * env * Math.cos(((pan + 1) * Math.PI) / 4),
        fr(noise(), cut, 1.4).band * env * Math.sin(((pan + 1) * Math.PI) / 4),
      ];
    }),
  );
};
whoosh("whoosh", 0.42, 350, 2600, 700, -0.7, 0.7);
whoosh("whoosh-soft", 0.6, 220, 1200, 300, 0.6, -0.6);

// Builds tension, then stops dead. The silence after it sells the next hit.
{
  const f = makeFilter();
  save(
    "riser",
    render(1, (t) => {
      const env = t ** 2.4;
      const air = f(noise(), 300 * 22 ** t, 1.6).band;
      const pitch = 146.8 * (t + t * t * 0.5);
      const tone =
        Math.sin(TAU * pitch * t) * 0.22 + Math.sin(TAU * pitch * 2 * t) * 0.1;
      return (air + tone) * env * clamp01((1 - t) / 0.012);
    }),
  );
}

// ---------- hits ----------

// Sub drop + transient + a wash of air.
{
  const f = makeFilter();
  let phase = 0;
  const dry = render(1.1, (t) => {
    phase += (TAU * (41 + 110 * Math.exp(-t * 19))) / SR;
    const sub = Math.tanh(Math.sin(phase) * 1.8) * Math.exp(-t * 3.6);
    const snap = noise() * Math.exp(-t * 130) * 0.5;
    const air = f(noise(), 5200 * Math.exp(-t * 3) + 300).band;
    return (sub + snap + air * Math.exp(-t * 5.5) * 0.35) * attack(t, 0.0012);
  });
  save("impact", reverb(dry, { mix: 0.2, size: 0.86, tail: 1 }), 0.95);
}

// Smaller, tighter hit for fast cuts.
{
  let phase = 0;
  const dry = render(0.35, (t) => {
    phase += (TAU * (58 + 150 * Math.exp(-t * 32))) / SR;
    return (
      (Math.sin(phase) * Math.exp(-t * 11) +
        noise() * Math.exp(-t * 170) * 0.55) *
      attack(t, 0.0008)
    );
  });
  save("cut-hit", reverb(dry, { mix: 0.14, size: 0.74, tail: 0.35 }), 0.9);
}

// ---------- music ----------

{
  let phase = 0;
  save(
    "kick",
    render(0.3, (t) => {
      phase += (TAU * (47 + 75 * Math.exp(-t * 38))) / SR;
      return Math.sin(phase) * Math.exp(-t * 13) * attack(t, 0.001);
    }),
  );
}
{
  const f = makeFilter();
  save(
    "hat",
    render(0.07, (t) => f(noise(), 7000, 0.9).high * Math.exp(-t * 85)),
  );
}

// Warm detuned chords with a slow filter opening. `bright` sets how far.
const chord = (name, notes, seconds, bright) => {
  const voices = notes.flatMap((n, k) =>
    [-0.06, 0.05].map((d, j) => ({
      f: midi(n + d),
      pan: (j ? 1 : -1) * (0.25 + 0.12 * k),
      ph: (k * 1.7 + j * 2.3) % TAU,
    })),
  );
  const dry = render(seconds, (t) => {
    let l = 0;
    let r = 0;
    const open = bright * (0.45 + 0.55 * clamp01(t / 0.9));
    for (const v of voices) {
      let s = 0;
      for (let h = 1; h <= 7; h++) {
        s +=
          (Math.sin(TAU * v.f * h * t + v.ph * h) / h) *
          Math.exp(-((h - 1) / (open * 3)));
      }
      l += s * (1 - v.pan) * 0.5;
      r += s * (1 + v.pan) * 0.5;
    }
    const env =
      attack(t, 0.03) * Math.exp(-t * 0.35) * clamp01((seconds - t) / 0.5);
    return [l * env, r * env];
  });
  save(name, reverb(dry, { mix: 0.32, size: 0.88, tail: 1.2 }), 0.7);
};
chord("chord-intro", [50, 57, 62, 66], 3.2, 0.35); //          D, hushed
chord("chord-reveal", [38, 50, 57, 62, 66, 73, 76], 3.4, 1); // Dmaj9, wide open
chord("chord-cuts", [43, 50, 59, 62, 66, 69], 3.2, 0.8); //    Gmaj9
chord("chord-dark", [47, 54, 57, 62], 4, 0.25); //             Bm7, muffled
chord("chord-final", [38, 50, 57, 64, 66, 69, 74], 3.6, 1); // D6/9, resolved

// Glassy sparkle for the logo.
{
  const notes = [86, 90, 93, 98, 102];
  const dry = render(1.1, (t) => {
    let l = 0;
    let r = 0;
    notes.forEach((n, i) => {
      const s = t - i * 0.055;
      if (s < 0) return;
      const v =
        Math.sin(TAU * midi(n) * s) * Math.exp(-s * 6) * attack(s, 0.002);
      const p = i / (notes.length - 1);
      l += v * (1 - p * 0.7);
      r += v * (0.3 + p * 0.7);
    });
    return [l, r];
  });
  save("sparkle", reverb(dry, { mix: 0.4, size: 0.88, tail: 1.4 }), 0.7);
}
