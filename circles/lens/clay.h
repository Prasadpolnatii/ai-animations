// The clay cylinder of King Nabonidus, found at Ur in 1854. One long, its axis is x; the signs are pressed into it (assets/letters/clay.png).
#pragma once
#include "matter.h"

namespace clay {
  constexpr float R = .245f; constexpr int ROUND = 3;        // its radius in the middle; how often the text goes round it
  inline const Tex& signs() { static Tex t = Tex::load("assets/letters/clay.png", false, 3, true); return t; }
  inline float radius(float x) { const float k = fabsf(x) * 2; return k >= 1 ? 0 : R * (1 - .30f * powf(k, 3.2f)) * (k > .94f ? sqrtf(max(0.f, 1 - powf((k - .94f) / .06f, 2))) * .25f + .75f : 1.f) * (k > .985f ? sqrtf(max(0.f, 1 - powf((k - .985f) / .015f, 2))) : 1.f); }
  inline void at(V3 o, float& u, float& v) { u = clampf(o.x * 1.12f + .5f, .001f, .999f); v = -atan2f(o.z, o.y) / TAU * ROUND; }
  inline float deep(V3 o, float lv) { float u, v, c[3]; at(o, u, v); if (fabsf(o.x) > .445f) return 0; signs().read(u, v, lv, .5f, c); return c[0]; }
  inline Mesh barrel(int nx, int na) { Mesh m = sheet(nx, na, [&](float u, float v) { const float x = (u - .5f) * .9999f, a = -v * TAU; const V3 d{0, cosf(a), sinf(a)}; const float r = radius(x); V3 o{x, d.y * r, d.z * r}; const float n = .0028f * fbm(o * 7.f, 3) + .0012f * gnoise(o * 34.f); return o + d * (n * smooth(.5f, .46f, fabsf(x)) - .0075f * deep(o, 1.0f) * (r > .1f)); }, [](V3, V3) { return M_CARVED; }); for (size_t i = 0; i < m.p.size(); i++) { V3 out{m.p[i].x * .2f, m.p[i].y, m.p[i].z}; if (dot(m.n[i], out) < 0) m.n[i] = -m.n[i]; } return m; }
  /** How the cylinder has to be turned about its axis so that the king's name looks toward `eye` (a direction in y and z). */
  inline float towards(V3 eye) { static const float at_ = [] { float best = 9, r = 0; for (int i = 0; i < 6283; i++) { const float a = i * .001f; float u, v; at({0, cosf(a), sinf(a)}, u, v); const float d = fabsf(v - floorf(v) - .572f); if (d < best) { best = d; r = a; } } return r; }(); float best = -9, r = 0; const V3 n{0, cosf(at_), sinf(at_)}, e = norm(V3{0, eye.y, eye.z}); for (int i = 0; i < 6283; i++) { const float d = dot(Rx(i * .001f).vec(n), e); if (d > best) { best = d; r = i * .001f; } } return r; }
  /** gold: how much the king's son's name shines. */
  inline void skin(const Hit& h, float size, Skin& s, float gold = 0, float scale = 1) { const V3 o = h.po; float u, v, c[3]; at(o, u, v); const float px = size / scale, lv = signs().lod(px * 3072 * 1.12f); signs().read(u, v, lv, hf((uint32_t)(int)(o.x * 9999), (uint32_t)(int)(o.z * 9999)), c); if (fabsf(o.x) > .445f) c[0] = c[1] = c[2] = 0; const float n = fbm(o * 9.f, 4), g = gnoise(o * 70.f); s.col = mix(hex(0xB08D62), hex(0xD8BC8E), .5f + .65f * n) * (1 + .10f * g); s.col = s.col * (1 - .52f * c[0]) * (1 + .10f * c[1]); s.rough = .88f;
    const float near = 1 - smooth(.0006f, .006f, px); if (near > 0) { const float e = 1 / 3072.f; float a[3], b[3]; signs().read(u + e, v, lv, .5f, a); signs().read(u, v + e * 2.02f, lv, .5f, b); const V3 ax = h.th->b.vec({1, 0, 0}), rd = h.th->b.vec(norm(V3{0, o.y, o.z})), ar = norm(cross(rd, ax)); s.n = norm(s.n + (norm(ax) * (a[0] - c[0]) + ar * (b[0] - c[0]) * -1.f) * (1.5f * near)); s.n = stuff::rough(o * 60, s.n, .1f, .10f * near, [](V3 q) { return gnoise(q); }); }
    if (gold > 0 && v - floorf(v) > 0 && c[2] > .01f) { const float k = c[2] * c[0] * gold; s.glow = V3{1, .64f, .18f} * (2.6f * k); s.col = mix(s.col, hex(0xF0B94C), k); } }
}
