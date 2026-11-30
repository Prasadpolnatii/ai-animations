// Tiny synthesized sound effects using the Web Audio API (no audio files needed).
let ctx = null;
let muted = false;

export const setMuted = (m) => {
  muted = m;
};

function audio() {
  if (muted) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, { type = 'square', vol = 0.06, slideTo, delay = 0 } = {}) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

let noiseBuf = null;
/** Filtered white noise: whooshes, thwips, booms and crowd cheers. */
function noise(dur, { filter = 'bandpass', f0 = 300, f1 = 3000, q = 1.2, vol = 0.25, attack = 0.4, delay = 0, flutter = 0 } = {}) {
  const ac = audio();
  if (!ac) return;
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ac.currentTime + delay;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.max(0.005, dur * attack));
  if (flutter) {
    for (let k = 1; k < dur * flutter; k++) g.gain.setValueAtTime(vol * (0.55 + Math.random() * 0.45), t + k / flutter);
  }
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}

const HERO_SOUNDS = {
  // web shooter: sharp high "thwip"
  web: () => {
    noise(0.16, { filter: 'highpass', f0: 2500, f1: 6000, vol: 0.3, attack: 0.05 });
    tone(1400, 0.1, { type: 'triangle', slideTo: 500, vol: 0.04 });
  },
  // flying: rising whoosh + sparkle
  comet: () => {
    noise(0.5, { f0: 400, f1: 4000, vol: 0.28 });
    tone(880, 0.25, { type: 'triangle', slideTo: 1760, vol: 0.04, delay: 0.15 });
  },
  // armor: jet engine spool-up
  iron: () => {
    tone(90, 0.5, { type: 'sawtooth', slideTo: 400, vol: 0.05 });
    noise(0.55, { filter: 'lowpass', f0: 300, f1: 2500, vol: 0.25 });
  },
  // giant: deep boom
  smash: () => {
    tone(130, 0.45, { type: 'sine', slideTo: 38, vol: 0.22 });
    noise(0.35, { filter: 'lowpass', f0: 600, f1: 80, vol: 0.35, attack: 0.03 });
  },
};

export const sfx = {
  click: () => tone(720, 0.045, { type: 'triangle', slideTo: 480, vol: 0.07 }),
  key: () => tone(600 + Math.random() * 400, 0.035, { type: 'square', vol: 0.025 }),
  pop: () => tone(500, 0.12, { slideTo: 1000, vol: 0.05 }),
  coin: () => {
    tone(988, 0.08, { vol: 0.045 });
    tone(1319, 0.28, { vol: 0.045, delay: 0.07 });
  },
  remove: () => tone(500, 0.12, { slideTo: 220, vol: 0.05 }),
  swipe: () => noise(0.32, { f0: 500, f1: 2500, vol: 0.16, attack: 0.3 }),
  beep: () => tone(620, 0.16, { vol: 0.06 }),
  go: () => tone(990, 0.4, { vol: 0.07 }),
  whoosh: () => noise(0.6, {}),
  boost: () => tone(260, 0.3, { type: 'sawtooth', slideTo: 900, vol: 0.04 }),
  swing: () => noise(0.12, { filter: 'highpass', f0: 3000, f1: 5000, vol: 0.12, attack: 0.05 }),
  stomp: () => tone(110, 0.2, { type: 'sine', slideTo: 45, vol: 0.14 }),
  hero: (id) => HERO_SOUNDS[id]?.(),
  vs: () => {
    noise(0.4, { vol: 0.3 });
    tone(110, 0.5, { type: 'sawtooth', vol: 0.06, delay: 0.15 });
  },
  stamp: () => {
    tone(160, 0.25, { type: 'sine', slideTo: 50, vol: 0.2 });
    noise(0.15, { filter: 'lowpass', f0: 1200, f1: 200, vol: 0.3, attack: 0.02 });
  },
  cheer: () => noise(1.8, { f0: 900, f1: 1400, q: 0.6, vol: 0.14, attack: 0.15, flutter: 22 }),
  win: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { vol: 0.06, delay: i * 0.12 }));
    tone(1047, 0.6, { type: 'triangle', vol: 0.06, delay: 0.5 });
  },
};
