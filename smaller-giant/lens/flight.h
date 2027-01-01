// How the camera flies.
#pragma once
#include "kit.h"

/** One station of a flight. The way between stations is one soft curve; before the first and after the last the camera keeps still. */
struct Key { float t; V3 p, q; float fov = 50, roll = 0, lens = 0, focus = 0; };
inline Cam along(float t, const vector<Key>& K, V3 up = {0, 1, 0}) {
  const int n = K.size(); int i = 0; while (i < n - 2 && t > K[i + 1].t) i++; const float h = K[i + 1].t - K[i].t, x = clampf((t - K[i].t) / h, 0, 1), x2 = x * x, x3 = x2 * x; const float a = 2 * x3 - 3 * x2 + 1, b = h * (x3 - 2 * x2 + x), c = 3 * x2 - 2 * x3, d = h * (x3 - x2);
  auto V = [&](auto get) { auto tan = [&](int j) { if (j == 0 || j == n - 1) return get(K[0]) * 0.f; const auto l = (get(K[j]) - get(K[j - 1])) * (1.f / (K[j].t - K[j - 1].t)), r = (get(K[j + 1]) - get(K[j])) * (1.f / (K[j + 1].t - K[j].t)); return (l + r) * .5f; }; return get(K[i]) * a + tan(i) * b + get(K[i + 1]) * c + tan(i + 1) * d; };
  Cam m; const V3 p = V([](const Key& k) { return k.p; }), q = V([](const Key& k) { return k.q; }); m.look(p, q, V([](const Key& k) { return k.fov; }), V([](const Key& k) { return k.roll; }), up); m.lens = max(0.f, V([](const Key& k) { return k.lens; })); const float f = V([](const Key& k) { return k.focus; }); m.focus = f > 0 ? f : len(q - p); return m; }

