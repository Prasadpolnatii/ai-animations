// audio.cpp — procedural soundtrack, rendered natively to a 48 kHz stereo WAV.
//
//  * drone in D Hijaz (Phrygian dominant) that follows the story's chords
//  * oud: Karplus–Strong plucked strings with a body resonance
//  * frame drum (dum / tek) and a breathy ney flute
//  * desert wind, the stone's whoosh, the jar shattering in a cave,
//    a ceramic lid scraping, parchment rustling, a typewriter and its bell
//  * a formant choir swelling under Isaiah 40:8
// Every cue time comes from timeline.hpp, shared with the picture.
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <vector>

#include "noise.hpp"
#include "timeline.hpp"

static const int SR = 48000;
static const double TAU2 = 6.283185307179586;

struct Stereo {
  std::vector<float> L, R;
  explicit Stereo(size_t n) : L(n, 0.f), R(n, 0.f) {}
  void add(size_t i, float v, float pan) {
    if (i >= L.size()) return;
    float a = (pan + 1.f) * 0.25f * 3.14159265f;
    L[i] += v * std::cos(a);
    R[i] += v * std::sin(a);
  }
};
static float white(nz::Rng& r) { return r.next() * 2.f - 1.f; }
static double midi(double m) { return 440.0 * std::pow(2.0, (m - 69.0) / 12.0); }
static float sstep(float a, float b, float x) { return fm::smoothstep(a, b, x); }

// ------------------------------------------------------------------ drone ----
struct Chord { float t; int notes[4]; float bright, gain; };
// chord changes are pinned to the shots (and two reveal cues), so the music
// follows the edit wherever the narration moves it
using namespace tl;
static const Chord CHORDS[] = {
    {T_THROW_START, {38, 45, 50, 57}, 0.25f, 0.8f},    // D5 open: the desert
    {T_SHATTER_START, {26, 38, 45, 50}, 0.12f, 0.6f},  // low, dark: the crash
    {T_GLOBE_START, {38, 45, 51, 54}, 0.45f, 1.0f},    // D + Eb + F#: Hijaz colour
    {T_MAP_START, {43, 50, 55, 58}, 0.45f, 1.0f},      // G minor
    {T_CLIFFS_START, {38, 45, 54, 57}, 0.5f, 1.0f},    // D major
    {T_CAVE_START, {36, 43, 48, 51}, 0.25f, 0.9f},     // C minor: the dark cave
    {SCROLLS, {38, 45, 50, 54}, 0.75f, 1.0f},          // D major: scrolls!
    {T_SCROLL_START, {34, 41, 50, 53}, 0.55f, 1.0f},   // Bb
    {T_GAP_START, {38, 45, 50, 51}, 0.4f, 1.0f},       // D + Eb: tension
    {T_VERSE_START, {43, 50, 55, 59}, 0.55f, 1.0f},    // G major
    {VERSE_GLOW, {38, 45, 54, 57}, 0.85f, 1.1f},       // D major: the verse
    {T_AD_START, {41, 48, 53, 57}, 0.55f, 0.9f},       // F
    {T_OUTRO_START, {38, 45, 50, 54}, 0.75f, 1.0f},    // D: resolution
};
static const int NCH = sizeof(CHORDS) / sizeof(CHORDS[0]);

static void drone(Stereo& out, size_t n) {
  std::vector<double> ph(NCH * 4 * 3, 0.0);
  float lp[2] = {0, 0};
  for (size_t i = 0; i < n; i++) {
    float t = (float)i / SR;
    float sumL = 0, sumR = 0;
    for (int c = 0; c < NCH; c++) {
      float t0 = CHORDS[c].t, t1 = c + 1 < NCH ? CHORDS[c + 1].t : 1e9f;
      float g = sstep(t0 - 0.5f, t0 + 0.5f, t) * (1.f - sstep(t1 - 0.5f, t1 + 0.5f, t)) * CHORDS[c].gain;
      if (c == 1) g *= sstep(tl::SHATTER, tl::SHATTER + 0.9f, t);  // let the crash breathe
      if (g <= 0.f) continue;
      for (int k = 0; k < 4; k++) {
        double f = midi(CHORDS[c].notes[k]);
        for (int d = 0; d < 3; d++) {
          double& p = ph[(c * 4 + k) * 3 + d];
          p += f * std::pow(2.0, (d - 1) * 0.0012 * (k + 1)) / SR;
          p -= std::floor(p);
          float saw = (float)(p * 2.0 - 1.0);
          float v = saw * g * (k == 0 ? 0.5f : 0.3f);
          if (d == 0) sumL += v; else if (d == 2) sumR += v; else { sumL += v * 0.5f; sumR += v * 0.5f; }
        }
      }
    }
    int cc = 0;
    for (int c = 0; c < NCH; c++) if (t >= CHORDS[c].t) cc = c;
    float cutoff = 200.f + 950.f * CHORDS[cc].bright + 120.f * std::sin(t * 0.6f);
    float a = 1.f - std::exp(-TAU2 * cutoff / SR);
    lp[0] += a * (sumL - lp[0]);
    lp[1] += a * (sumR - lp[1]);
    float fade = sstep(0.f, 1.0f, t) * (1.f - sstep(tl::DURATION - 3.f, tl::DURATION, t));
    out.L[i] += lp[0] * 0.09f * fade;
    out.R[i] += lp[1] * 0.09f * fade;
  }
}

// -------------------------------------------------------------------- oud ----
static void oud(Stereo& out, float t0, double freq, float amp, float pan, uint32_t seed) {
  nz::Rng r(seed);
  int N = (int)std::lround(SR / freq);
  std::vector<float> buf(N);
  for (int i = 0; i < N; i++) buf[i] = white(r) * (0.6f + 0.4f * std::sin(3.14159f * i / N));  // pluck near the middle
  float prev = 0, body1 = 0, body2 = 0;
  size_t s0 = size_t(t0 * SR);
  int idx = 0;
  for (size_t k = 0; k < size_t(2.6 * SR); k++) {
    float x = buf[idx];
    float y = 0.497f * (x + prev);
    prev = x;
    buf[idx] = y;
    idx = (idx + 1) % N;
    // wooden body: a couple of resonant one-poles
    body1 += 0.12f * (x - body1);
    body2 += 0.03f * (body1 - body2);
    float v = x * 0.7f + (body1 - body2) * 0.9f;
    out.add(s0 + k, v * amp * std::min(1.f, (float)k / 30.f), pan);
  }
}
// Hijaz phrases: D Eb F# G A Bb C D
static const int HIJAZ[] = {62, 63, 66, 67, 69, 70, 72, 74};
static void oudLines(Stereo& out) {
  struct Phrase { float t0; int deg[10]; float gap, amp; };
  const Phrase P[] = {
      {T_GLOBE_START + 0.1f, {0, 1, 2, 3, 4, 3, 2, 1, 0, -1}, 0.42f, 0.2f},
      {T_MAP_START + 0.1f, {3, 4, 5, 4, 3, 2, 1, 2, 0, -1}, 0.42f, 0.18f},
      {T_CLIFFS_START + 0.2f, {4, 5, 7, 5, 4, 3, 2, 1, 2, 0}, 0.5f, 0.18f},
      {T_OUTRO_START + 0.2f, {0, 2, 4, 7, 4, 2, 4, 3, 1, 0}, 0.52f, 0.2f},
  };
  uint32_t seed = 11;
  for (const Phrase& ph : P)
    for (int k = 0; k < 10; k++) {
      if (ph.deg[k] < 0) continue;
      float t = ph.t0 + k * ph.gap + ((k & 1) ? 0.04f : 0.f);
      oud(out, t, midi(HIJAZ[ph.deg[k]] - 12), ph.amp, (k % 3 - 1) * 0.3f, seed++);
      if (k % 4 == 0) oud(out, t + 0.012f, midi(HIJAZ[ph.deg[k]] - 24), ph.amp * 0.5f, 0.f, seed++);  // octave doubling
    }
}

// ------------------------------------------------------------ frame drum ----
static void drum(Stereo& out, float t0, bool dum, float amp, uint32_t seed) {
  nz::Rng r(seed);
  size_t s0 = size_t(t0 * SR);
  double ph = 0;
  float hp = 0;
  for (size_t k = 0; k < size_t(0.5 * SR); k++) {
    float t = (float)k / SR;
    float v;
    if (dum) {
      ph += (78.0 + 40.0 * std::exp(-t * 30.0)) / SR;
      v = std::sin(TAU2 * ph) * std::exp(-t * 7.f) + white(r) * std::exp(-t * 60.f) * 0.2f;
    } else {
      float n = white(r);
      hp += 0.35f * (n - hp);
      ph += 420.0 / SR;
      v = (n - hp) * std::exp(-t * 55.f) * 0.9f + std::sin(TAU2 * ph) * std::exp(-t * 35.f) * 0.3f;
    }
    out.add(s0 + k, v * amp, dum ? 0.f : 0.2f);
  }
}
static void rhythm(Stereo& out, float t0, float t1, float bpm, float amp) {
  // maqsum-like: DUM tek - tek DUM - tek -
  const int pat[8] = {2, 1, 0, 1, 2, 0, 1, 0};
  float step = 60.f / bpm / 2.f;
  uint32_t seed = 300;
  int k = 0;
  for (float t = t0; t < t1; t += step, k++) {
    int p = pat[k % 8];
    if (!p) continue;
    float env = sstep(t0, t0 + 1.f, t) * (1.f - sstep(t1 - 1.f, t1, t));
    drum(out, t, p == 2, amp * env * (p == 2 ? 1.f : 0.55f), seed++);
  }
}

// -------------------------------------------------------------------- ney ----
static void ney(Stereo& out, float t0, float dur, double freq, float amp) {
  nz::Rng r(uint32_t(t0 * 100));
  size_t s0 = size_t(t0 * SR);
  double ph = 0;
  float lp = 0, bp = 0;
  for (size_t k = 0; k < size_t(dur * SR); k++) {
    float t = (float)k / SR;
    float env = sstep(0.f, 0.25f, t) * (1.f - sstep(dur - 0.4f, dur, t));
    float vib = 1.f + 0.006f * std::sin(t * 31.f) * sstep(0.3f, 0.8f, t);
    ph += freq * vib / SR;
    float tone = std::sin((float)(TAU2 * ph)) + 0.25f * std::sin((float)(TAU2 * ph * 2.0)) + 0.08f * std::sin((float)(TAU2 * ph * 3.0));
    float n = white(r);
    lp += 0.15f * (n - lp);
    bp += 0.15f * (lp - bp);
    float breath = (lp - bp) * 1.6f;
    out.add(s0 + k, (tone * 0.8f + breath * (0.35f + 0.3f * (1.f - env))) * env * amp, -0.15f);
  }
}

// ---------------------------------------------------------------- effects ----
static void boom(Stereo& out, float t0, float gain) {
  nz::Rng r(uint32_t(t0 * 1000));
  double ph = 0;
  float lp = 0;
  size_t s0 = size_t(t0 * SR);
  for (size_t k = 0; k < size_t(3.0 * SR); k++) {
    float t = (float)k / SR;
    ph += (34.0 + 40.0 * std::exp(-t * 5.0)) / SR;
    float body = std::sin(TAU2 * ph) * std::exp(-t * 1.4f);
    lp += 0.02f * (white(r) - lp);
    out.add(s0 + k, (body * 0.9f + lp * 3.f * std::exp(-t * 2.2f)) * gain, 0.f);
  }
}
static void whoosh(Stereo& out, float tCut, float gain, float dur = 1.1f, float pan0 = -0.8f, float pan1 = 0.8f) {
  nz::Rng r(uint32_t(tCut * 977));
  float lp = 0, lp2 = 0;
  size_t s0 = size_t(std::max(0.f, tCut - dur * 0.68f) * SR);
  for (size_t k = 0; k < size_t(dur * SR); k++) {
    float t = (float)k / SR;
    float env = std::pow(std::sin(3.14159f * t / dur), 2.f);
    float a = 1.f - std::exp(-6.2831f * (300.f + 2600.f * env) / SR);
    lp += a * (white(r) - lp);
    lp2 += a * (lp - lp2);
    out.add(s0 + k, (lp - lp2 * 0.5f) * env * gain, pan0 + (pan1 - pan0) * t / dur);
  }
}
static void riser(Stereo& out, float t0, float t1, float gain) {
  nz::Rng r(77);
  float lp = 0;
  double ph = 0;
  size_t s0 = size_t(t0 * SR), n = size_t((t1 - t0) * SR);
  for (size_t k = 0; k < n; k++) {
    float u = (float)k / n;
    lp += (0.02f + 0.3f * u * u) * (white(r) - lp);
    ph += (150.0 + 600.0 * u * u) / SR;
    out.add(s0 + k, (lp * 0.6f + std::sin(TAU2 * ph) * 0.12f) * u * u * gain, 0.f);
  }
}
static void bell(Stereo& out, float t0, float f0, float amp, float pan = 0.1f) {
  const float ratios[6] = {1.f, 2.01f, 2.76f, 4.07f, 5.43f, 6.8f};
  const float decay[6] = {1.2f, 1.6f, 2.2f, 3.f, 4.f, 5.f};
  size_t s0 = size_t(t0 * SR);
  for (size_t k = 0; k < size_t(4.5 * SR); k++) {
    float t = (float)k / SR, v = 0;
    for (int p = 0; p < 6; p++) v += std::sin((float)TAU2 * f0 * ratios[p] * t) * std::exp(-t * decay[p]) / (p + 1.f);
    out.add(s0 + k, v * amp * std::min(1.f, t * 400.f), pan);
  }
}
static void wind(Stereo& out, float t0, float t1, float amp) {
  nz::Rng r(55);
  float a1 = 0, a2 = 0, b1 = 0, b2 = 0;
  size_t s0 = size_t(t0 * SR), n = size_t((t1 - t0) * SR);
  for (size_t k = 0; k < n; k++) {
    float t = t0 + (float)k / SR;
    float env = sstep(t0, t0 + 0.6f, t) * (1.f - sstep(t1 - 0.8f, t1, t));
    float gust = 0.55f + 0.45f * (nz::noise2(t * 0.8f, 1.f, 9) * 0.5f + 0.5f);
    float c = 0.02f + 0.03f * gust;
    a1 += c * (white(r) - a1); a2 += c * (a1 - a2);
    b1 += c * (white(r) - b1); b2 += c * (b1 - b2);
    out.L[s0 + k] += (a1 - a2) * 6.f * env * gust * amp;
    out.R[s0 + k] += (b1 - b2) * 6.f * env * gust * amp;
  }
}
static void clack(Stereo& out, float t0, float f, float amp, float pan, uint32_t seed) {  // stone / typewriter key
  nz::Rng r(seed);
  size_t s0 = size_t(t0 * SR);
  float hp = 0;
  for (size_t k = 0; k < size_t(0.08 * SR); k++) {
    float t = (float)k / SR;
    float n = white(r);
    hp += 0.4f * (n - hp);
    float v = (n - hp) * std::exp(-t * 180.f) + std::sin((float)TAU2 * f * t) * std::exp(-t * 90.f) * 0.5f;
    out.add(s0 + k, v * amp, pan);
  }
}
// pottery shattering inside a cave, played in slow motion
static void shatter(Stereo& out, float t0) {
  nz::Rng r(2701);
  boom(out, t0, 0.9f);
  size_t s0 = size_t(t0 * SR);
  // the crack
  float hp = 0;
  for (size_t k = 0; k < size_t(0.25 * SR); k++) {
    float t = (float)k / SR, n = white(r);
    hp += 0.5f * (n - hp);
    out.add(s0 + k, (n - hp) * std::exp(-t * 35.f) * 0.9f, 0.f);
  }
  // ceramic body ringing (pitched down for slow motion)
  const float part[5] = {620.f, 1190.f, 1730.f, 2480.f, 3350.f};
  for (size_t k = 0; k < size_t(1.6 * SR); k++) {
    float t = (float)k / SR, v = 0;
    for (int p = 0; p < 5; p++) v += std::sin((float)TAU2 * part[p] * t) * std::exp(-t * (6.f + p * 3.f)) / (p + 1.2f);
    out.add(s0 + k, v * 0.25f, 0.05f);
  }
  // a shower of shards hitting the floor
  for (int g = 0; g < 160; g++) {
    float gt = 0.15f + std::pow(r.next(), 1.6f) * 2.6f;
    float f = r.range(900.f, 3800.f), amp = r.range(0.05f, 0.22f) * std::exp(-gt * 0.6f), pan = r.range(-0.9f, 0.9f);
    size_t gs = s0 + size_t(gt * SR);
    for (size_t k = 0; k < size_t(0.07 * SR); k++) {
      float t = (float)k / SR;
      out.add(gs + k, (std::sin((float)TAU2 * f * t) * 0.6f + white(r) * 0.4f) * std::exp(-t * 60.f) * amp, pan);
    }
  }
}
static void scrape(Stereo& out, float t0, float dur) {  // ceramic lid lifting
  nz::Rng r(41);
  size_t s0 = size_t(t0 * SR);
  float bp1 = 0, bp2 = 0;
  for (size_t k = 0; k < size_t(dur * SR); k++) {
    float t = (float)k / SR;
    float env = sstep(0.f, 0.05f, t) * (1.f - sstep(dur * 0.6f, dur, t));
    float n = white(r) * (0.6f + 0.4f * std::sin(t * 90.f + std::sin(t * 13.f) * 4.f));
    bp1 += 0.25f * (n - bp1);
    bp2 += 0.25f * (bp1 - bp2);
    out.add(s0 + k, (bp1 - bp2) * env * 0.9f, 0.1f);
  }
}
static void rustle(Stereo& out, float t0, float t1) {  // parchment
  nz::Rng r(19);
  for (float t = t0; t < t1; t += r.range(0.008f, 0.04f)) {
    float amp = r.range(0.02f, 0.09f) * (0.5f + 0.5f * std::sin((t - t0) * 3.f));
    size_t gs = size_t(t * SR);
    float hp = 0;
    for (size_t k = 0; k < size_t(0.03 * SR); k++) {
      float tt = (float)k / SR, n = white(r);
      hp += 0.6f * (n - hp);
      out.add(gs + k, (n - hp) * std::exp(-tt * 120.f) * amp, r.range(-0.4f, 0.4f));
    }
  }
}
static void choir(Stereo& out, float t0, float peak, float t1, const int* notes, int nn, float gain) {
  size_t s0 = size_t(t0 * SR), n = size_t((t1 - t0) * SR);
  std::vector<double> ph(nn * 2, 0.0);
  float bp1[2] = {0, 0}, bp2[2] = {0, 0}, bq1[2] = {0, 0}, bq2[2] = {0, 0};
  for (size_t k = 0; k < n; k++) {
    float t = t0 + (float)k / SR;
    float env = sstep(t0, peak, t) * (1.f - sstep(t1 - 1.5f, t1, t));
    float v[2] = {0, 0};
    for (int i = 0; i < nn; i++)
      for (int c = 0; c < 2; c++) {
        double f = midi(notes[i]) * (1.0 + (c ? 0.003 : -0.003)) * (1.0 + 0.002 * std::sin(t * 5.0 + i));
        double& p = ph[i * 2 + c];
        p += f / SR;
        p -= std::floor(p);
        v[c] += (float)(p * 2.0 - 1.0);
      }
    for (int c = 0; c < 2; c++) {  // two formant bands ("ah")
      bp1[c] += 0.09f * (v[c] - bp1[c]); bp2[c] += 0.09f * (bp1[c] - bp2[c]);
      bq1[c] += 0.22f * (v[c] - bq1[c]); bq2[c] += 0.22f * (bq1[c] - bq2[c]);
      float y = (bp1[c] - bp2[c]) * 2.2f + (bq1[c] - bq2[c]) * 0.8f;
      (c ? out.R : out.L)[s0 + k] += y * env * gain;
    }
  }
}

// ------------------------------------------------------------------ reverb ----
struct Comb {
  std::vector<float> buf; size_t i = 0; float fb, damp, store = 0;
  Comb(size_t n, float f, float d) : buf(n, 0.f), fb(f), damp(d) {}
  float run(float x) {
    float y = buf[i];
    store = y * (1 - damp) + store * damp;
    buf[i] = x + store * fb;
    if (++i >= buf.size()) i = 0;
    return y;
  }
};
struct Allpass {
  std::vector<float> buf; size_t i = 0;
  explicit Allpass(size_t n) : buf(n, 0.f) {}
  float run(float x) {
    float b = buf[i], y = -x + b;
    buf[i] = x + b * 0.5f;
    if (++i >= buf.size()) i = 0;
    return y;
  }
};
static void reverb(std::vector<float>& ch, int spread, float wet, float fb = 0.86f) {
  const size_t cl[4] = {1557, 1617, 1491, 1422}, al[2] = {556, 441};
  std::vector<Comb> combs;
  for (size_t c : cl) combs.emplace_back(size_t((c + spread) * SR / 44100.0), fb, 0.3f);
  Allpass a1(size_t((al[0] + spread) * SR / 44100.0)), a2(size_t((al[1] + spread) * SR / 44100.0));
  for (float& s : ch) {
    float in = s * 0.2f, acc = 0;
    for (auto& c : combs) acc += c.run(in);
    acc = a2.run(a1.run(acc));
    s = s + acc * wet;
  }
}

// 16-bit PCM WAV reader (mono or stereo, 48 kHz) for the narration track
static std::vector<float> readWav(const char* path) {
  std::vector<float> out;
  FILE* f = std::fopen(path, "rb");
  if (!f) { std::printf("no narration at %s — rendering music only\n", path); return out; }
  char id[4];
  uint32_t sz;
  uint16_t ch = 1, bits = 16;
  std::fread(id, 1, 4, f); std::fread(&sz, 4, 1, f); std::fread(id, 1, 4, f);  // RIFF....WAVE
  while (std::fread(id, 1, 4, f) == 4 && std::fread(&sz, 4, 1, f) == 1) {
    if (!std::memcmp(id, "fmt ", 4)) {
      std::vector<char> b(sz);
      std::fread(b.data(), 1, sz, f);
      std::memcpy(&ch, b.data() + 2, 2);
      std::memcpy(&bits, b.data() + 14, 2);
    } else if (!std::memcmp(id, "data", 4)) {
      std::vector<int16_t> d(sz / 2);
      std::fread(d.data(), 2, d.size(), f);
      for (size_t i = 0; i + ch - 1 < d.size(); i += ch) {
        float v = 0;
        for (int c = 0; c < ch; c++) v += d[i + c] / 32768.f;
        out.push_back(v / ch);
      }
      break;
    } else {
      std::fseek(f, sz + (sz & 1), SEEK_CUR);
    }
  }
  std::fclose(f);
  return out;
}

static void writeWav(const char* path, const Stereo& s) {
  FILE* f = std::fopen(path, "wb");
  if (!f) { std::perror(path); return; }
  uint32_t n = (uint32_t)s.L.size(), data = n * 4, riff = 36 + data, sr = SR, br = SR * 4, fmt = 16;
  uint16_t pcm = 1, ch = 2, ba = 4, bits = 16;
  std::fwrite("RIFF", 1, 4, f); std::fwrite(&riff, 4, 1, f); std::fwrite("WAVEfmt ", 1, 8, f);
  std::fwrite(&fmt, 4, 1, f); std::fwrite(&pcm, 2, 1, f); std::fwrite(&ch, 2, 1, f); std::fwrite(&sr, 4, 1, f);
  std::fwrite(&br, 4, 1, f); std::fwrite(&ba, 2, 1, f); std::fwrite(&bits, 2, 1, f);
  std::fwrite("data", 1, 4, f); std::fwrite(&data, 4, 1, f);
  for (uint32_t i = 0; i < n; i++) {
    int16_t l = (int16_t)std::lrint(std::max(-1.f, std::min(1.f, s.L[i])) * 32767.f);
    int16_t r = (int16_t)std::lrint(std::max(-1.f, std::min(1.f, s.R[i])) * 32767.f);
    std::fwrite(&l, 2, 1, f); std::fwrite(&r, 2, 1, f);
  }
  std::fclose(f);
}

int main(int argc, char** argv) {
  const char* path = argc > 1 ? argv[1] : "soundtrack.wav";
  size_t n = size_t(tl::DURATION * SR);
  Stereo music(n), fx(n), cave(n);

  drone(music, n);
  oudLines(music);
  rhythm(music, T_MAP_START + 0.1f, T_CLIFFS_END, 96.f, 0.22f);
  rhythm(music, T_AD_START, T_AD_END, 120.f, 0.16f);
  ney(music, T_CLIFFS_START + 0.4f, 2.2f, midi(69), 0.05f);
  ney(music, T_CLIFFS_START + 2.8f, 1.6f, midi(70), 0.045f);
  ney(music, T_CLIFFS_START + 4.5f, 1.6f, midi(69), 0.045f);
  ney(music, T_OUTRO_START + 1.0f, 4.5f, midi(74), 0.045f);

  // cuts (no whoosh into the hard cut: the crash is the transition)
  for (int i = 1; i < tl::SHOT_COUNT; i++)
    if (!tl::SHOTS[i].cutIn) whoosh(fx, tl::SHOTS[i].start, 0.18f);
  wind(fx, 0.f, tl::SHATTER, 0.35f);
  wind(fx, T_CLIFFS_START - 0.2f, T_CLIFFS_END + 0.2f, 0.22f);
  whoosh(fx, tl::STONE_RELEASE + 0.6f, 0.35f, 1.4f, -0.2f, 0.4f);  // the stone flies away
  clack(cave, tl::SHATTER - 0.22f, 900.f, 0.25f, 0.2f, 3);          // it skips on rock
  clack(cave, tl::SHATTER - 0.1f, 1100.f, 0.2f, -0.1f, 4);
  shatter(cave, tl::SHATTER);
  scrape(cave, tl::LID_OPEN, 0.7f);
  boom(music, tl::SHOTS[tl::SHOT_GLOBE].start, 0.45f);
  boom(music, tl::SCROLLS, 0.6f);
  bell(fx, tl::SCROLLS, 587.33f, 0.16f);
  rustle(fx, tl::UNROLL_START, tl::UNROLL_END);
  riser(fx, tl::CRAZY - 1.5f, tl::CRAZY, 0.6f);
  boom(music, tl::CRAZY, 0.6f);
  const int verse[5] = {50, 57, 62, 66, 69};
  choir(music, tl::SHOTS[tl::SHOT_VERSE].start + 0.8f, tl::VERSE_GLOW, tl::SHOTS[tl::SHOT_VERSE].end + 0.6f, verse, 5, 0.06f);
  bell(fx, tl::VERSE_GLOW, 440.f, 0.14f, -0.1f);
  for (int k = 0; k < 14; k++) clack(fx, tl::SHOTS[tl::SHOT_AD].start + 0.2f + k * 0.13f + (k % 3) * 0.02f, 2400.f, 0.18f, 0.3f, 100 + k);
  bell(fx, tl::AD_CIRCLE - 0.6f, 1975.5f, 0.06f, 0.4f);  // typewriter bell
  boom(music, tl::SHOTS[tl::SHOT_OUTRO].start, 0.5f);

  reverb(cave.L, 0, 1.1f, 0.9f);  // a big stone room
  reverb(cave.R, 23, 1.1f, 0.9f);
  reverb(fx.L, 0, 0.4f);
  reverb(fx.R, 23, 0.4f);
  reverb(music.L, 0, 0.35f);
  reverb(music.R, 23, 0.35f);

  // music bed first, normalised on its own
  float peak = 0;
  for (size_t i = 0; i < n; i++) {
    music.L[i] = std::tanh((music.L[i] + fx.L[i] + cave.L[i]) * 1.1f);
    music.R[i] = std::tanh((music.R[i] + fx.R[i] + cave.R[i]) * 1.1f);
    peak = std::max(peak, std::max(std::fabs(music.L[i]), std::fabs(music.R[i])));
  }
  float g = peak > 0 ? 0.89f / peak : 1.f;
  // the voice leads: duck the bed under the narration (envelope follower),
  // keep a little of it for the impacts, and sit the voice on top
  std::vector<float> voice = readWav(argc > 2 ? argv[2] : "public/narration.wav");
  float env = 0;
  const float att = 1.f - std::exp(-1.f / (0.012f * SR)), rel = 1.f - std::exp(-1.f / (0.35f * SR));
  float peak2 = 0;
  for (size_t i = 0; i < n; i++) {
    float v = i < voice.size() ? voice[i] : 0.f;
    float a = std::fabs(v);
    env += (a > env ? att : rel) * (a - env);
    float duck = 1.f - 0.62f * fm::smoothstep(0.004f, 0.05f, env);
    float bed = g * 0.62f * duck;
    music.L[i] = music.L[i] * bed + v * 0.95f;
    music.R[i] = music.R[i] * bed + v * 0.95f;
    peak2 = std::max(peak2, std::max(std::fabs(music.L[i]), std::fabs(music.R[i])));
  }
  float g2 = peak2 > 0.95f ? 0.95f / peak2 : 1.f;
  for (size_t i = 0; i < n; i++) { music.L[i] *= g2; music.R[i] *= g2; }
  writeWav(path, music);
  std::printf("wrote %s (%.1f s, peak %.3f)\n", path, tl::DURATION, peak);
  return 0;
}
