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

function whoosh(dur = 0.6, vol = 0.25) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(300, t);
  filter.frequency.exponentialRampToValueAtTime(3000, t + dur * 0.6);
  filter.frequency.exponentialRampToValueAtTime(600, t + dur);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  pop: () => tone(500, 0.12, { slideTo: 1000, vol: 0.05 }),
  tap: () => tone(380, 0.06, { type: 'triangle', vol: 0.07 }),
  remove: () => tone(500, 0.12, { slideTo: 220, vol: 0.05 }),
  beep: () => tone(620, 0.16, { vol: 0.06 }),
  go: () => tone(990, 0.4, { vol: 0.07 }),
  whoosh: () => whoosh(),
  boost: () => tone(260, 0.3, { type: 'sawtooth', slideTo: 900, vol: 0.04 }),
  vs: () => {
    whoosh(0.4, 0.3);
    tone(110, 0.5, { type: 'sawtooth', vol: 0.06, delay: 0.15 });
  },
  win: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { vol: 0.06, delay: i * 0.12 }));
    tone(1047, 0.6, { type: 'triangle', vol: 0.06, delay: 0.5 });
  },
};
