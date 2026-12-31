// Skin and ink: the parchment of the scroll, its text (assets/column.py), and a hand that holds a reed pen. One unit is a centimetre here.
#pragma once
#include "blaze.h"
#include "flight.h"
#include "jar.h"
#include "people.h"

/** Column 33 of the scroll. Places on it are given in millimetres from its upper left corner. */
struct Column { Tex t; float w = 176, h = 262, line7 = 67.25f, pitch = 7.75f; float spot[10] = {160.0f, 141.73f, 128.55f, 115.32f, 104.02f, 93.68f, 80.4f, 60.05f, 46.66f, 31.17f}; V3 dot_[4] = {{79.14f, 61.57f, 0}, {77.52f, 61.63f, 0}, {75.9f, 61.38f, 0}, {74.28f, 61.57f, 0}}; vector<V3> way1, way2;
  Column() { t = Tex::load("assets/letters/column.png", false, 3, false); auto b = bytes("assets/letters/pen.bin"); const uint8_t* q = b.data(); for (auto* w_ : {&way1, &way2}) { uint32_t n; memcpy(&n, q, 4); q += 4; w_->resize(n); memcpy(w_->data(), q, n * 12); q += n * 12; } }
  /** Read between the points with a smooth curve through sixteen of them: from very near, straight lines between four would show as steps. */
  void round_(float u, float v, float* c) const { const auto& L = t.m[0]; const float x = u * L.w - .5f, y = v * L.h - .5f; const int i = (int)floorf(x), j = (int)floorf(y); auto wt = [](float a, float* q) { const float b = 1 - a; q[0] = b * b * b / 6; q[1] = (3 * a * a * a - 6 * a * a + 4) / 6; q[2] = (3 * b * b * b - 6 * b * b + 4) / 6; q[3] = a * a * a / 6; }; float X[4], Y[4]; wt(x - i, X); wt(y - j, Y); c[0] = c[1] = c[2] = 0; for (int n = 0; n < 4; n++) { const int J = min(L.h - 1, max(0, j + n - 1)); for (int m = 0; m < 4; m++) { const uint8_t* p = &L.d[((size_t)J * L.w + min(L.w - 1, max(0, i + m - 1))) * 3]; const float k = X[m] * Y[n] * (1 / 255.f); for (int q = 0; q < 3; q++) c[q] += p[q] * k; } } }
  /** Ink of the first hand (x), of the second hand (y), and when the second hand writes this (z, 0..1). size: millimetres. */
  V3 ink(float u, float v, float size) const { if (u <= 0 || v <= 0 || u >= w || v >= h) return {}; float c[3]; if (size * 24 < .8f) round_(u / w, v / h, c); else t.read(u / w, v / h, t.lod(size * 24 * .8f), .5f, c); const float rough = .026f * gnoise({u * 2.7f, v * 2.7f, 1}) + .0085f * gnoise({u * 8.f, v * 8.f, 2}) + .003f * gnoise({u * 24.f, v * 24.f, 3}), e = max(.030f, size * .55f); auto on = [&](float x) { const float d = (x * 255 - 128) * (.55f / 127) + rough; return smooth(-e, e, d); }; return {on(c[0]), on(c[1]), c[2]}; }
  static V3 along(const vector<V3>& w_, float q) { const float x = clampf(q, 0, 1) * (w_.size() - 1.001f); const int i = x; return mix(w_[i], w_[i + 1], x - i); } };
inline const Column& column() { static Column C; return C; }

namespace leather {
  /** Sheepskin, scraped and rubbed. u, v and size in millimetres; age: 0 new, 1 two thousand years old. */
  inline void skin(Skin& s, float u, float v, float size, V3 n, float age, V3 at) { const float a = fbm({u * .035f, v * .035f, 3}, 5), b = fbm({u * .31f, v * .31f, 9}, 4), c = gnoise({u * .012f, v * .020f, 5}); s.col = mix(mix(hex(0xD9C096), hex(0xF1E2C0), sat(.5f + .8f * a + .25f * b)), mix(hex(0x7E5A33), hex(0xC79A60), sat(.52f + .9f * a + .30f * b)), age); s.col = mix(s.col, hex(age > .5f ? 0x4E3520 : 0xB89561), (.35f + .25f * age) * smooth(.12f, .60f, c + .5f * b)); const float near = 1 - smooth(.05f, .35f, size); if (near > 0) { const float p = gnoise({u * 3.1f, v * 3.1f, 4}); s.col = s.col * (1 - .16f * near * smooth(.35f, .65f, p)) * (1 + .05f * near * gnoise({u * 11, v * 11, 6})); s.n = stuff::rough({u * .9f, v * .9f, 2}, n, .12f, .10f * near, [](V3 q) { return fbm(q, 4) + .35f * gnoise(q * 3.7f); }); s.n = norm(n + (s.n - n) - n * dot(s.n - n, n)); } s.rough = .62f; s.spec = .8f; (void)at; }
  inline void inked(Skin& s, float k, float wet, float age = 0) { s.col = mix(s.col, mix(hex(0x0B0806), hex(0x1C130C), age), k * (1 - .12f * age)); s.coat = max(s.coat, wet * k); s.shine = .10f; s.rough = mix(s.rough, .55f, k); }
}

/** Thumb and forefinger round something thin (from the film "Fourteen Nights"). */
struct Pinch { Bends shut; Xf at; V3 elbow, shoulder; bool ready = false;
  static Bends rest() { Bends b; const float I[3] = {.78f, .50f, .16f}, M[3] = {.66f, .56f, .24f}, N[3] = {.78f, .62f, .30f}, L[3] = {.84f, .62f, .30f}; for (int j = 0; j < 3; j++) { b.j[1][j] = I[j]; b.j[2][j] = M[j]; b.j[3][j] = N[j]; b.j[4][j] = L[j]; } b.s[2] = -.04f; b.s[3] = -.08f; b.s[4] = -.12f; return b; }
  void make() { if (ready) return; ready = true; Arm& A = arm("m"); A.prepare("m", 3); shut = rest(); const Xf w0 = A.rest[Arm::WRIST]; Xf B[Arm::NB]; A.bones(shut, w0, nullptr, nullptr, B); const int T = Arm::F1 + 5; const V3 palm = B[T].vec(V3{0, 0, 1}) * A.curl[T], tip = B[T].pt({0, A.size[T] * .62f, 0}), c = tip + palm * .0112f, along = norm(B[T].Y); const V3 n = palm; auto ball_ = [=](V3 p) { return len(p - c) - .0044f; }; A.thumb(ball_, w0, shut, c + n * .0044f, .0006f);
    const V3 down = norm(V3{.42f, -.90f, 0}), z{0, 0, 1}; Xf from, to; from.X = along; from.Y = n; from.Z = cross(from.X, from.Y); from.T = c; to.X = down; to.Y = z * -1.f; to.Z = cross(to.X, to.Y); at = to * undo(from) * w0; elbow = at.T + V3{-.190f, .080f, -.110f}; shoulder = elbow + V3{-.10f, .26f, -.14f}; }
  Mesh hand() { make(); Arm& A = arm("m"); Mesh m = A.mesh(shut, at, elbow, shoulder, false, 3, .3f, M_HAND); for (size_t j = 0; j < m.p.size(); j++) { m.p[j] = at.pt(m.p[j]); m.n[j] = at.nrm(m.n[j]); } return m; }
  Mesh sleeve(float from, float thick) { make(); const V3 a = at.T + norm(elbow - at.T) * from, e = elbow, sh = shoulder; auto P = [=](float u) { return u < .5f ? mix(a, e, smooth(0, 1, u * 2)) : mix(e, sh, (u - .5f) * 2); }; return sheet(220, 96, [=](float u, float v) { const V3 c = P(u), d = norm(P(min(1.f, u + .02f)) - P(max(0.f, u - .02f))), X = norm(cross(d, V3{.2f, .1f, 1})), Y = cross(d, X); const float b = v * TAU, w = mix(.043f, .070f, smooth(0, .7f, u)) * thick + .0035f * smooth(.04f, 0, u) + .0050f * sinf(b * 3 + u * 9 + 2 * gnoise({u * 5, 1, 1})) * smooth(.05f, .3f, u) + .003f * sinf(u * 40 + 3 * sinf(b)) * smooth(.05f, .3f, u); return c + (X * cosf(b) + Y * sinf(b)) * w; }, [](V3, V3) { return M_CLOTH2; }); }
};
inline Pinch& pinch() { static Pinch g; g.make(); return g; }
