// Stand-in score, synthesised to match the edit points in core.hpp. Usage: sound out.wav
#include "core.hpp"

constexpr int SR = 48000;
constexpr float DUR = cue::end;
const int N = int(SR * DUR);
std::vector<float> dryL(N), dryR(N), wetL(N), wetR(N);

static void put(int i, float v, float pan, float send) {
  if (i < 0 || i >= N) return;
  float l = v * std::min(1.f, 1 - pan), r = v * std::min(1.f, 1 + pan);
  dryL[i] += l; dryR[i] += r; wetL[i] += l * send; wetR[i] += r * send;
}
static float saw(float ph) { return 2 * fract(ph) - 1; }
static float env(float t, float a, float b, float in, float out) { return clamp((t - a) / in) * clamp((b - t) / out); }

/// White noise through a swept state-variable band-pass.
template <class F, class G> static void sweep(float a, float b, F freq, G gain, float q, float send, int seed) {
  float lo = 0, bp = 0;
  for (int i = int(a * SR); i < int(b * SR) && i < N; i++) {
    float t = float(i) / SR, f = 2 * std::sin(PI * std::min(freq(t), 7500.f) / SR), n = h1(i, seed) * 2 - 1;
    lo += f * bp; float hi = n - lo - q * bp; bp += f * hi;
    put(i, bp * gain(t), .6f * std::sin(t * 2.3f + seed), send);
  }
}
static void boom(float at, float f0, float f1, float decay, float g) {
  double ph = 0;
  for (int i = 0; i < int(decay * 6 * SR); i++) {
    float t = float(i) / SR; ph += (f1 + (f0 - f1) * std::exp(-t * 14)) / SR;
    put(int(at * SR) + i, g * std::tanh(2.2f * std::sin(2 * PI * float(ph - std::floor(ph)))) * std::exp(-t / decay) * std::min(1.f, t * 400), 0, .25f);
  }
}
static void bell(float at, float f, float decay, float g, float pan) {
  for (int i = 0; i < int(decay * 6 * SR); i++) {
    float t = float(i) / SR, s = 0;
    const float r[] = {1, 2.01f, 2.99f, 5.43f}, a[] = {1, .45f, .25f, .14f};
    for (int k = 0; k < 4; k++) s += a[k] * std::sin(2 * PI * fract(f * r[k] * t)) * std::exp(-t * (1 + k * 1.3f) / decay);
    put(int(at * SR) + i, s * g * std::min(1.f, t * 900), pan, .7f);
  }
}

int main(int argc, char** argv) {
  if (argc < 2) return 1;
  // 1. City: racing sixteenth-note arpeggio with an opening filter, data ticks
  const float arp[] = {146.8f, 220, 293.7f, 349.2f, 440, 349.2f, 293.7f, 220};
  float step = 60 / 132.f / 4, lp = 0;
  for (int i = 0; i < int(5.3f * SR); i++) {
    float t = float(i) / SR; int n = int(t / step); float u = t - n * step, f = arp[(n + n / 16) % 8] * (n % 7 == 3 ? 2 : 1);
    float s = saw(f * t) + saw(f * 1.007f * t); float cut = .03f + .22f * t / 5 * std::exp(-u * 9);
    lp += cut * (s - lp); put(i, lp * .17f * std::exp(-u * 7) * env(t, 0, 5.3f, .3f, .15f), .5f * std::sin(n * 1.7f), .35f);
    float th = float(n) * step; if (h1(n, 5) > .35f) put(i, (h1(i, 8) - .5f) * .12f * std::exp(-(t - th) * 220), h1(n, 6) * 1.6f - .8f, .2f);
  }
  sweep(3.8f, 6.0f, [](float t) { return t < 5.2f ? 300 * std::pow(18.f, (t - 3.8f) / 1.4f) : 5400 * std::exp(-(t - 5.2f) * 4); }, [](float t) { return .5f * (t < 5.2f ? std::pow((t - 3.8f) / 1.4f, 2.f) : std::exp(-(t - 5.2f) * 5)); }, .5f, .5f, 1);
  boom(5.2f, 90, 36, .7f, .45f);
  // 2-3. Space and the drill: sub drone, voices, a rising mechanical growl
  for (int i = int(5.0f * SR); i < int(12 * SR); i++) {
    float t = float(i) / SR, e = env(t, 5, 11.95f, .8f, .1f), s = std::sin(2 * PI * fract(36.7f * t)) + .6f * std::sin(2 * PI * fract(55.f * t));
    float v = 0; for (float f : {146.8f, 220.f, 261.6f, 349.2f}) v += std::sin(2 * PI * fract(f * t) + 3 * std::sin(t * 4 + f)) * (.6f + .4f * std::sin(t * 1.3f + f));
    put(i, .17f * s * e, 0, .1f); put(i, .028f * v * e, .4f * std::sin(t), .8f);
  }
  double ph = 0; float g1 = 0;
  for (int i = int(5.6f * SR); i < int(11.95f * SR); i++) {
    float t = float(i) / SR, sp = t < 7.2f ? 38 + 60 * std::pow((t - 5.6f) / 1.6f, 2.f) : 70 + 10 * std::sin(t * 9) + (t > 9 ? 40 * (t - 9) : 0);
    ph += sp / SR; float p = float(ph - std::floor(ph)), s = std::tanh(3 * (saw(p) + saw(fract(p * 2.01f)) * .6f + (h1(i, 3) - .5f)));
    float load = t < 7.2f ? .13f * std::pow((t - 5.6f) / 1.6f, 1.5f) : t < 9 ? .19f : .11f;
    g1 += (t < 7.2f ? .10f : .05f) * (s - g1); put(i, g1 * load * (.7f + .3f * std::sin(2 * PI * fract(ph / 3))), 0, .2f);
  }
  boom(cue::impact, 170, 38, .6f, .75f);
  sweep(cue::impact, 9.6f, [](float t) { return 2600 * std::exp(-(t - 7.2f) * 1.1f) + 350; }, [](float t) { return .75f * std::exp(-(t - 7.2f) * 1.6f) * clamp((t - 7.2f) * 40); }, .9f, .5f, 2);
  sweep(8.9f, 11.5f, [](float t) { return 260 + 1900 * std::pow((t - 8.9f) / 2.6f, 2.f) + 200 * std::sin(t * 11); }, [](float t) { return .10f + .42f * (t - 8.9f) / 2.6f * clamp((11.5f - t) * 20); }, .35f, .4f, 4);
  // 4. The planet cracks, inhales, and goes
  boom(cue::crack, 120, 50, .25f, .5f);
  for (int i = 0; i < 9; i++) bell(cue::crack + i * .055f, 700 + 260 * h1(i, 2) * i, .05f, .12f, h1(i, 3) * 1.4f - .7f);
  sweep(cue::crack, 12, [](float t) { return 500 * std::pow(12.f, (t - 11.4f) / .6f); }, [](float t) { return .6f * std::pow((t - 11.4f) / .6f, 2.f); }, .5f, .2f, 5);
  boom(cue::burst, 210, 32, .95f, .95f);
  sweep(cue::burst, 15.5f, [](float t) { return 5200 * std::exp(-(t - 12) * 1.5f) + 180; }, [](float t) { return .8f * std::exp(-(t - 12) * 1.7f); }, 1.1f, .5f, 6);
  // 5. Droplets gather, the logo resolves in D major, the star lands
  const float sc[] = {587.3f, 740, 880, 1108.7f, 1174.7f, 1480, 1760};
  for (int i = 0; i < 26; i++) bell(12.7f + 1.9f * h1(i, 1) + i * .015f, sc[int(h1(i, 2) * 7)] * (h1(i, 4) > .6f ? 2 : 1), .10f, .055f, h1(i, 3) * 1.6f - .8f);
  for (int i = int(12.6f * SR); i < N; i++) {
    float t = float(i) / SR, sw = t < 15 ? .45f * std::pow((t - 12.6f) / 2.4f, 2.f) : 1, e = sw * clamp((18 - t) / 1.4f), v = 0;
    for (float f : {73.4f, 146.8f, 220.f, 293.7f, 370.f, 440.f, 554.4f}) for (float d : {.997f, 1.f, 1.0035f}) v += std::sin(2 * PI * fract(f * d * t) + f) * std::pow(150 / f, .35f);
    put(i, .026f * v * e, .3f * std::sin(t * 1.1f), .6f);
  }
  boom(cue::land, 130, 73.4f, .45f, .6f);
  const float ch[] = {587.3f, 880, 1174.7f, 1480, 1760, 2349};
  for (int i = 0; i < 6; i++) bell(cue::land + i * .035f, ch[i], 1.0f, .13f, (i - 2.5f) * .28f);
  for (int i = 0; i < 6; i++) bell(16.0f + i * .09f, ch[i] * 2, .4f, .02f, .7f - i * .25f);

  // Schroeder reverb
  auto verb = [](std::vector<float>& x, int off) {
    std::vector<float> o(N);
    for (int d : {1687, 1931, 2053, 2251, 2399, 2777}) { std::vector<float> b(d + off); int k = 0; float l = 0; for (int i = 0; i < N; i++) { float y = b[k]; l += .45f * (y - l); b[k] = x[i] + l * .88f; o[i] += y * .17f; k = (k + 1) % int(b.size()); } }
    for (int d : {241, 556}) { std::vector<float> b(d + off); int k = 0; for (int i = 0; i < N; i++) { float y = b[k], v = o[i] + .6f * y; o[i] = y - .6f * v; b[k] = v; k = (k + 1) % int(b.size()); } }
    x = o;
  };
  verb(wetL, 0); verb(wetR, 37);
  std::vector<int16_t> pcm(N * 2); float peak = 0;
  for (int i = 0; i < N; i++) { dryL[i] = std::tanh((dryL[i] + wetL[i] * .55f) * 1.15f); dryR[i] = std::tanh((dryR[i] + wetR[i] * .55f) * 1.15f); peak = std::max({peak, std::fabs(dryL[i]), std::fabs(dryR[i])}); }
  for (int i = 0; i < N; i++) { float f = clamp((N - i) / (.4f * SR)) * .89f / peak * 32767; pcm[2 * i] = int16_t(dryL[i] * f); pcm[2 * i + 1] = int16_t(dryR[i] * f); }
  FILE* f = std::fopen(argv[1], "wb"); if (!f) return 1;
  uint32_t bytes = pcm.size() * 2, u; uint16_t s;
  auto w4 = [&](uint32_t v) { u = v; std::fwrite(&u, 4, 1, f); }; auto w2 = [&](uint16_t v) { s = v; std::fwrite(&s, 2, 1, f); };
  std::fwrite("RIFF", 1, 4, f); w4(36 + bytes); std::fwrite("WAVEfmt ", 1, 8, f); w4(16); w2(1); w2(2); w4(SR); w4(SR * 4); w2(4); w2(16);
  std::fwrite("data", 1, 4, f); w4(bytes); std::fwrite(pcm.data(), 2, pcm.size(), f); std::fclose(f);
}
