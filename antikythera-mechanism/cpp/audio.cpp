// audio.cpp — procedural soundtrack, rendered natively to a 48 kHz stereo WAV.
//
//  * a modal drone (D Phrygian-dominant, the "ancient" colour) that follows the story
//  * a plucked lyre (Karplus–Strong string synthesis) playing arpeggios
//  * clockwork: one tick each time 4 teeth of the great wheel pass — computed
//    from tl::drive_angle(), the same function that turns the gears on screen
//  * the sea: muffled underwater bed, bubbles, everything low-passed while diving
//  * CT scanner hum + sweep, a bell when the gears are revealed
//  * a choir-like swell into the eclipse's totality
#include <cmath>
#include <cstdint>
#include <cstdio>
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
struct Chord { float t; int notes[4]; float bright; };
static const Chord CHORDS[] = {
    {0.0f, {38, 45, 50, 51}, 0.25f},   // D + Eb: mystery
    {5.5f, {38, 45, 54, 57}, 0.5f},    // D major colour (Phrygian dominant)
    {10.5f, {39, 46, 51, 55}, 0.45f},  // Eb
    {15.0f, {33, 40, 45, 48}, 0.15f},  // deep A minor — under water
    {21.5f, {38, 45, 50, 51}, 0.3f},   // back to the mystery
    {26.2f, {38, 45, 54, 57}, 0.6f},   // revealed
    {28.5f, {43, 50, 55, 58}, 0.55f},  // G minor — the machine
    {35.0f, {39, 46, 51, 55}, 0.5f},   // Eb
    {39.5f, {34, 41, 50, 53}, 0.35f},  // Bb — the eclipse approaches
    {42.3f, {38, 45, 54, 57}, 0.8f},   // totality: D major
    {44.5f, {38, 45, 50, 54}, 0.7f},   // resolution
};
static const int NCH = sizeof(CHORDS) / sizeof(CHORDS[0]);

static float underwater(float t) {  // 0..1, how "submerged" the mix is
  return sstep(14.6f, 15.3f, t) * (1.f - sstep(21.2f, 21.8f, t));
}

static void drone(Stereo& out, size_t n) {
  std::vector<double> ph(NCH * 4 * 3, 0.0);
  float lp[2] = {0, 0};
  for (size_t i = 0; i < n; i++) {
    float t = (float)i / SR;
    float sumL = 0, sumR = 0;
    for (int c = 0; c < NCH; c++) {
      float t0 = CHORDS[c].t, t1 = c + 1 < NCH ? CHORDS[c + 1].t : 1e9f;
      float g = sstep(t0 - 0.6f, t0 + 0.6f, t) * (1.f - sstep(t1 - 0.6f, t1 + 0.6f, t));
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
    float cutoff = (200.f + 950.f * CHORDS[cc].bright + 120.f * std::sin(t * 0.6f)) * (1.f - 0.6f * underwater(t));
    float a = 1.f - std::exp(-TAU2 * cutoff / SR);
    lp[0] += a * (sumL - lp[0]);
    lp[1] += a * (sumR - lp[1]);
    float fade = sstep(0.f, 1.5f, t) * (1.f - sstep(tl::DURATION - 3.f, tl::DURATION, t));
    out.L[i] += lp[0] * 0.095f * fade;
    out.R[i] += lp[1] * 0.095f * fade;
  }
}

// --------------------------------------------------- Karplus–Strong lyre ----
static void pluck(Stereo& out, float t0, double freq, float amp, float pan, uint32_t seed) {
  nz::Rng r(seed);
  int N = (int)std::lround(SR / freq);
  std::vector<float> buf(N);
  for (auto& b : buf) b = white(r);
  float prev = 0;
  size_t s0 = size_t(t0 * SR);
  int idx = 0;
  for (size_t k = 0; k < size_t(3.5 * SR); k++) {
    float x = buf[idx];
    float y = 0.4985f * (x + prev);  // averaging low-pass = string damping
    prev = x;
    buf[idx] = y;
    idx = (idx + 1) % N;
    float env = std::min(1.f, (float)k / 40.f);
    out.add(s0 + k, x * amp * env, pan);
  }
}
static void lyre(Stereo& out) {
  // (start, end, scale notes) — arpeggios in the current mode
  struct Run { float t0, t1; int notes[6]; float gap, amp; };
  const Run runs[] = {
      {5.6f, 10.3f, {62, 66, 69, 74, 69, 66}, 0.29f, 0.16f},
      {10.6f, 14.8f, {63, 67, 70, 75, 70, 67}, 0.29f, 0.15f},
      {28.6f, 34.8f, {67, 70, 74, 79, 74, 70}, 0.24f, 0.13f},
      {44.6f, 49.0f, {62, 66, 69, 74, 78, 74}, 0.34f, 0.17f},
  };
  uint32_t seed = 1;
  for (const Run& rn : runs) {
    int k = 0;
    for (float t = rn.t0; t < rn.t1; t += rn.gap, k++) {
      float swing = (k & 1) ? 0.03f : 0.f;
      pluck(out, t + swing, midi(rn.notes[k % 6]), rn.amp * (k % 6 == 0 ? 1.f : 0.75f), (k % 3 - 1) * 0.4f, seed++);
    }
  }
}

// -------------------------------------------------------------- clockwork ----
static void clockwork(Stereo& out, size_t n) {
  nz::Rng r(5);
  long last = 0;
  for (size_t i = 0; i < n; i += 16) {  // 3 kHz control rate is plenty
    float t = (float)i / SR;
    float D = tl::drive_angle(t);
    long tooth = (long)std::floor(D * tl::MAIN_WHEEL_TEETH / TAU2 / tl::TICK_DIVISOR);
    if (tooth != last) {
      last = tooth;
      bool tock = tooth & 1;
      float f = tock ? 3400.f : 4300.f, amp = 0.32f;
      float pan = tock ? 0.25f : -0.25f;
      size_t s0 = i;
      float hp = 0;
      for (size_t k = 0; k < size_t(0.05 * SR); k++) {
        float tt = (float)k / SR;
        float nn = white(r);
        hp += 0.4f * (nn - hp);
        float click = (nn - hp) * std::exp(-tt * 400.f);
        float ring = std::sin((float)TAU2 * f * tt) * std::exp(-tt * 120.f) * 0.5f;
        float body = std::sin((float)TAU2 * 900.f * tt) * std::exp(-tt * 90.f) * 0.4f;
        out.add(s0 + k, (click + ring + body) * amp, pan);
      }
    }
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
static void whoosh(Stereo& out, float tCut, float gain) {
  nz::Rng r(uint32_t(tCut * 977));
  float lp = 0, lp2 = 0, dur = 1.1f;
  size_t s0 = size_t(std::max(0.f, tCut - 0.75f) * SR);
  for (size_t k = 0; k < size_t(dur * SR); k++) {
    float t = (float)k / SR;
    float env = std::pow(std::sin(3.14159f * t / dur), 2.f);
    float a = 1.f - std::exp(-6.2831f * (300.f + 2600.f * env) / SR);
    lp += a * (white(r) - lp);
    lp2 += a * (lp - lp2);
    out.add(s0 + k, (lp - lp2 * 0.5f) * env * gain, -0.8f + 1.6f * t / dur);
  }
}
static void bell(Stereo& out, float t0, float amp) {
  const float ratios[6] = {1.f, 2.01f, 2.76f, 4.07f, 5.43f, 6.8f};
  const float decay[6] = {1.2f, 1.6f, 2.2f, 3.f, 4.f, 5.f};
  size_t s0 = size_t(t0 * SR);
  for (size_t k = 0; k < size_t(4.5 * SR); k++) {
    float t = (float)k / SR, v = 0;
    for (int p = 0; p < 6; p++) v += std::sin((float)TAU2 * 587.33f * ratios[p] * t) * std::exp(-t * decay[p]) / (p + 1.f);
    out.add(s0 + k, v * amp * std::min(1.f, t * 400.f), 0.1f);
  }
}
static void sea(Stereo& out) {
  nz::Rng r(909);
  float l1 = 0, r1 = 0;
  size_t s0 = size_t(14.5f * SR), n = size_t(7.4f * SR);
  for (size_t k = 0; k < n; k++) {
    float t = 14.5f + (float)k / SR;
    float env = underwater(t);
    float swell = 0.65f + 0.35f * std::sin(t * 0.9f) * std::sin(t * 0.37f + 1.f);
    l1 += 0.008f * (white(r) - l1);
    r1 += 0.008f * (white(r) - r1);
    out.L[s0 + k] += l1 * 1.4f * env * swell;
    out.R[s0 + k] += r1 * 1.4f * env * swell;
  }
  // rising bubbles
  for (int b = 0; b < 55; b++) {
    float bt = r.range(15.f, 21.f), f0 = r.range(350.f, 1100.f), amp = r.range(0.02f, 0.06f), pan = r.range(-0.8f, 0.8f);
    double ph = 0;
    size_t bs = size_t(bt * SR);
    for (size_t k = 0; k < size_t(0.09 * SR); k++) {
      float t = (float)k / SR;
      ph += f0 * (1.f + 5.f * t) / SR;
      out.add(bs + k, std::sin(TAU2 * ph) * std::exp(-t * 40.f) * amp, pan);
    }
  }
}
static void scanner(Stereo& out) {
  nz::Rng r(31);
  size_t s0 = size_t((tl::SCAN_START - 0.3f) * SR), n = size_t((tl::SCAN_END - tl::SCAN_START + 0.6f) * SR);
  double ph = 0, ph2 = 0;
  for (size_t k = 0; k < n; k++) {
    float t = (float)k / SR, u = t / (n / (float)SR);
    float env = sstep(0.f, 0.1f, u) * (1.f - sstep(0.85f, 1.f, u));
    ph += (180.0 + 520.0 * u) / SR;
    ph2 += 60.0 / SR;
    float hum = (float)(std::sin(TAU2 * ph) * 0.5 + std::sin(TAU2 * ph * 2.01) * 0.2 + std::sin(TAU2 * ph2) * 0.6);
    float beep = (std::fmod(t, 0.25f) < 0.03f) ? std::sin((float)TAU2 * 1760.f * t) * 0.25f : 0.f;
    out.add(s0 + k, (hum * 0.12f + beep * 0.5f + white(r) * 0.015f) * env, 0.f);
  }
  bell(out, tl::SCAN_END, 0.22f);
}
static void choir(Stereo& out) {
  // formant-filtered saw cluster swelling into totality
  const int notes[5] = {50, 57, 62, 66, 69};
  size_t s0 = size_t(39.6f * SR), n = size_t(6.f * SR);
  double ph[5][2] = {};
  float bp1[2] = {0, 0}, bp2[2] = {0, 0};
  for (size_t k = 0; k < n; k++) {
    float t = 39.6f + (float)k / SR;
    float env = sstep(39.6f, tl::TOTALITY, t) * (1.f - sstep(tl::TOTALITY + 1.2f, 45.6f, t));
    float v[2] = {0, 0};
    for (int i = 0; i < 5; i++)
      for (int c = 0; c < 2; c++) {
        double f = midi(notes[i]) * (1.0 + (c ? 0.003 : -0.003)) * (1.0 + 0.002 * std::sin(t * 5.0 + i));
        ph[i][c] += f / SR;
        ph[i][c] -= std::floor(ph[i][c]);
        v[c] += (float)(ph[i][c] * 2.0 - 1.0);
      }
    for (int c = 0; c < 2; c++) {  // crude "ah" formant: two one-pole stages
      bp1[c] += 0.08f * (v[c] - bp1[c]);
      bp2[c] += 0.08f * (bp1[c] - bp2[c]);
      float y = (bp1[c] - bp2[c]) * 2.5f;
      (c ? out.R : out.L)[s0 + k] += y * env * 0.07f;
    }
  }
  boom(out, tl::TOTALITY, 0.6f);
  // shimmer
  for (size_t k = 0; k < size_t(4.f * SR); k++) {
    float t = (float)k / SR;
    float env = sstep(0.f, 0.3f, t) * std::exp(-t * 0.8f);
    float v = 0;
    const int sh[4] = {81, 86, 90, 93};
    for (int p = 0; p < 4; p++) v += std::sin((float)TAU2 * (float)midi(sh[p]) * t + p) * (0.6f + 0.4f * std::sin(t * (4.f + p)));
    out.add(size_t(tl::TOTALITY * SR) + k, v * env * 0.03f, std::sin(t * 1.7f) * 0.6f);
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
static void reverb(std::vector<float>& ch, int spread, float wet) {
  const size_t cl[4] = {1557, 1617, 1491, 1422}, al[2] = {556, 441};
  std::vector<Comb> combs;
  for (size_t c : cl) combs.emplace_back(size_t((c + spread) * SR / 44100.0), 0.86f, 0.3f);
  Allpass a1(size_t((al[0] + spread) * SR / 44100.0)), a2(size_t((al[1] + spread) * SR / 44100.0));
  for (float& s : ch) {
    float in = s * 0.2f, acc = 0;
    for (auto& c : combs) acc += c.run(in);
    acc = a2.run(a1.run(acc));
    s = s + acc * wet;
  }
}
static void underwaterFilter(Stereo& s) {
  float l = 0, r = 0;
  for (size_t i = 0; i < s.L.size(); i++) {
    float t = (float)i / SR, u = underwater(t);
    if (u <= 0.f) { l = s.L[i]; r = s.R[i]; continue; }
    float a = 1.f - std::exp(-6.2831f * (18000.f * (1.f - u) + 420.f * u) / SR);
    l += a * (s.L[i] - l);
    r += a * (s.R[i] - r);
    s.L[i] = l; s.R[i] = r;
  }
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
  Stereo music(n), fx(n);

  drone(music, n);
  lyre(music);
  for (int i = 1; i < tl::SHOT_COUNT; i++) whoosh(fx, tl::SHOTS[i].start, 0.2f);
  boom(music, tl::SHOTS[tl::SHOT_GLOBE].start, 0.5f);
  boom(music, tl::SHOTS[tl::SHOT_WRECK].start, 0.55f);
  boom(music, tl::SHOTS[tl::SHOT_MECH].start, 0.5f);
  boom(music, tl::SHOTS[tl::SHOT_OUTRO].start, 0.55f);
  clockwork(fx, n);
  sea(fx);
  scanner(fx);
  choir(music);

  underwaterFilter(music);
  reverb(fx.L, 0, 0.45f);
  reverb(fx.R, 23, 0.45f);
  reverb(music.L, 0, 0.35f);
  reverb(music.R, 23, 0.35f);

  float peak = 0;
  for (size_t i = 0; i < n; i++) {
    music.L[i] = std::tanh((music.L[i] + fx.L[i]) * 1.1f);
    music.R[i] = std::tanh((music.R[i] + fx.R[i]) * 1.1f);
    peak = std::max(peak, std::max(std::fabs(music.L[i]), std::fabs(music.R[i])));
  }
  float g = peak > 0 ? 0.89f / peak : 1.f;
  for (size_t i = 0; i < n; i++) { music.L[i] *= g; music.R[i] *= g; }
  writeWav(path, music);
  std::printf("wrote %s (%.1f s, peak %.3f)\n", path, tl::DURATION, peak);
  return 0;
}
