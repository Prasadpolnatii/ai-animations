// Solid golden words, cut from the lettering pictures.
#pragma once
#include "light.h"
#include "sculpt.h"

/** Signed distance (in picture widths, negative inside) from a white-on-black word. */
struct WordShape { int w, h; vector<float> d;
  explicit WordShape(const Tex& t, int width = 900) {
    w = width; h = max(8, width * t.m[0].h / t.m[0].w); vector<float> in((size_t)w * h), out(in); for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { float m[3]; t.read((x + .5f) / w, (y + .5f) / h, max(0.f, log2f((float)t.m[0].w / w)), 0, m); float a = m[0]; size_t k = (size_t)y * w + x; float e = .5f - a; in[k] = a <= 0 ? 0 : a >= 1 ? 1e9f : powf(max(0.f, -e), 2); out[k] = a >= 1 ? 0 : a <= 0 ? 1e9f : powf(max(0.f, e), 2); }
    auto sweep = [&](vector<float>& g) { auto line = [](vector<float>& f, int n) { vector<int> v(n); vector<float> z(n + 1), r(n); int k = 0; v[0] = 0; z[0] = -1e20f; z[1] = 1e20f; for (int q = 1; q < n; q++) { float s; do { int p = v[k]; s = ((f[q] + (float)q * q) - (f[p] + (float)p * p)) / (2.f * q - 2.f * p); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20f; } k = 0; for (int q = 0; q < n; q++) { while (z[k + 1] < q) k++; r[q] = (float)(q - v[k]) * (q - v[k]) + f[v[k]]; } f = r; };
      parfor(w, [&](int x) { vector<float> f(h); for (int y = 0; y < h; y++) f[y] = min(g[(size_t)y * w + x], 1e8f); line(f, h); for (int y = 0; y < h; y++) g[(size_t)y * w + x] = f[y]; }); parfor(h, [&](int y) { vector<float> f(w); for (int x = 0; x < w; x++) f[x] = g[(size_t)y * w + x]; line(f, w); for (int x = 0; x < w; x++) g[(size_t)y * w + x] = f[x]; }); };
    sweep(in); sweep(out); d.resize(in.size()); for (size_t i = 0; i < d.size(); i++) d[i] = (sqrtf(out[i]) - sqrtf(in[i])) / w; }
  float at(float u, float v) const { float x = clampf(u * w - .5f, 0, w - 1.001f), y = clampf(v * h - .5f, 0, h - 1.001f); int i = x, j = y; float a = x - i, b = y - j; const float* p = &d[(size_t)j * w + i]; float over = max(0.f, max(fabsf(u - .5f) - .5f, (fabsf(v - .5f) - .5f) * h / w)); return mix(mix(p[0], p[1], a), mix(p[w], p[w + 1], a), b) + over; } };
/** A word `wide` metres across and `deep` thick, centred on the origin, facing +z, with chiselled edges. */
inline Mesh wordMesh(const Tex& t, float wide, float deep, float cell) {
  auto s = std::make_shared<WordShape>(t); float tall = wide * s->h / s->w; Sculpt k; Box b{{-wide / 2 - .1f, -tall / 2 - .1f, -deep}, {wide / 2 + .1f, tall / 2 + .1f, deep}};
  k.add(b, [=](V3 p) { float d2 = s->at(p.x / wide + .5f, .5f - p.y / tall) * wide, slope = max(0.f, p.z + deep * .10f) * .62f; return max(d2 + slope, fabsf(p.z) - deep * .5f) * .82f; });
  k.skin = [](V3 p) { return .012f * gnoise(p * 3.1f) + .006f * gnoise(p * 9.f); }; k.skinReach = .02f; k.look = [](V3, V3) { return std::pair<uint8_t, uint8_t>{M_GOLD, 128}; }; return k.mesh(b.grown(cell), cell); }
