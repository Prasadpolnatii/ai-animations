// Small building blocks shared by the sets: plain boxes, olive trees, palms.
#pragma once
#include "light.h"
#include "sculpt.h"

/** A shape given by its distance, made into a fine mesh; `mat` says what each spot is made of. */
inline Mesh shape(Field f, Box b, float h, std::function<uint8_t(V3)> mat) { Sculpt s; s.add(b, std::move(f)); s.look = [mat](V3 p, V3) { return std::pair<uint8_t, uint8_t>{mat(p), (uint8_t)clampf(128 + 90 * gnoise(p * 3.f), 0, 255)}; }; return s.mesh(b.grown(h * 2), h); }

/** A box with flat faces. `faces` leaves some out: bits for +x -x +y -y +z -z. */
inline void boxInto(Mesh& m, const Xf& x, V3 h, uint8_t mat, uint8_t tone, int faces = 63) {
  static const V3 N[6] = {{1, 0, 0}, {-1, 0, 0}, {0, 1, 0}, {0, -1, 0}, {0, 0, 1}, {0, 0, -1}};
  for (int f = 0; f < 6; f++) { if (!(faces >> f & 1)) continue; V3 n = N[f], a = fabsf(n.y) > .5f ? V3{1, 0, 0} : V3{0, 1, 0}, b = cross(n, a), w = x.nrm(n); uint32_t i[4]; for (int k = 0; k < 4; k++) i[k] = m.add(x.pt((n + a * (k & 1 ? 1.f : -1.f) + b * (k & 2 ? 1.f : -1.f)) * h), w, mat, tone); m.tri(i[0], i[1], i[2]); m.tri(i[1], i[3], i[2]); } }
/** A round post standing on the ground: `r0` below, `r1` above. */
inline void postInto(Mesh& m, const Xf& x, float r0, float r1, float h, uint8_t mat, uint8_t tone, int sides = 10) { uint32_t f = m.p.size(); for (int i = 0; i <= sides; i++) { float a = i * TAU / sides; V3 d{cosf(a), 0, sinf(a)}; m.add(x.pt(d * r0), x.nrm(d), mat, tone); m.add(x.pt(d * r1 + V3{0, h, 0}), x.nrm(d), mat, tone); } for (int i = 0; i < sides; i++) { uint32_t a = f + i * 2; m.tri(a, a + 1, a + 2); m.tri(a + 1, a + 3, a + 2); } }

/** An olive tree: a twisted trunk, a crown of loose clumps. */
inline Mesh olive(int seed, float h) {
  vector<V3> c; vector<float> r; for (int i = 0; i < 9; i++) { V3 q = hv(i, 700 + seed); float a = q.x * TAU, d = .4f + 1.5f * sqrtf(q.y); c.push_back({cosf(a) * d, 2.5f + 1.5f * q.z, sinf(a) * d}); r.push_back(.65f + .55f * hf(i, 710 + seed)); }
  return shape([=](V3 p) { float t = sdRod(p, {0, -.4f, 0}, {.15f, 1.0f, .08f}, .28f, .20f); for (int i = 0; i < 4; i++) t = smin(t, sdRod(p, {.15f, 1.0f, .08f}, c[i] * .9f, .15f, .05f), .1f); float l = 1e9f; for (size_t i = 0; i < c.size(); i++) l = smin(l, sdEgg(p, c[i], {r[i], r[i] * .72f, r[i]}), .25f); l += .20f * gnoise(p * 2.6f) + .13f * gnoise(p * 6.5f) + .07f * gnoise(p * 15.f); return min(t, l) * .75f; }, {{-3.4f, -.4f, -3.4f}, {3.4f, 5.4f, 3.4f}}, h, [](V3 p) { return p.y < 1.55f && hypotf(p.x, p.z) < .75f ? M_WOOD : M_TREE; }); }

/** A date palm. */
inline Mesh palm(uint32_t seed) { Mesh m; float tall = 6.5f + 3 * hf(seed), lean = .5f * (hf(seed, 2) - .5f); auto spine = [&](float u) { return V3{lean * u * u * tall * .3f, tall * u, 0}; }; const int N = 12, R = 9; for (int j = 0; j <= N; j++) for (int i = 0; i <= R; i++) { float u = (float)j / N, a = i * TAU / R, r = mix(.26f, .17f, u) * (1 + .10f * (j & 1)); V3 n{cosf(a), 0, sinf(a)}; m.add(spine(u) + n * r, n, M_WOOD, 90); } for (int j = 0; j < N; j++) for (int i = 0; i < R; i++) { uint32_t a = j * (R + 1) + i; m.tri(a, a + 1, a + R + 1); m.tri(a + 1, a + R + 2, a + R + 1); }
  for (int f = 0; f < 34; f++) { float az = f * 2.39996f, up = 1.05f - 1.75f * f / 34.f, L = 2.5f + .7f * hf(seed, f + 40); V3 o = spine(1), d{cosf(az), 0, sinf(az)}, side{-d.z, 0, d.x}; auto rib = [&](float u) { return o + d * (L * u * cosf(up * .6f)) + V3{0, L * (sinf(up) * u - .95f * u * u), 0}; };
    auto blade = [&](V3 a, V3 t, V3 flat, float l, float w, uint8_t tone) { V3 c = norm(cross(t, flat)), n = norm(cross(c, t)); if (n.y < 0) n = -n; uint32_t b = m.p.size(); m.add(a - c * (w * .5f), n, M_TREE, tone); m.add(a + c * (w * .5f), n, M_TREE, tone); m.add(a + t * (l * .55f) - c * (w * .42f) - V3{0, l * .05f, 0}, n, M_TREE, tone); m.add(a + t * (l * .55f) + c * (w * .42f) - V3{0, l * .05f, 0}, n, M_TREE, tone); m.add(a + t * l - V3{0, l * .22f, 0}, n, M_TREE, tone); m.tri(b, b + 1, b + 2); m.tri(b + 1, b + 3, b + 2); m.tri(b + 2, b + 3, b + 4); };
    const int K = 10; for (int k = 0; k < K; k++) { V3 a = rib((float)k / K), b = rib((k + 1.f) / K); blade(a, norm(b - a), V3{0, 1, 0}, len(b - a) * 1.05f, .055f * (1 - .07f * k), 120); }                     // the rib
    const int N2 = 30; for (int k = 0; k < N2; k++) for (int e : {-1, 1}) { float u = .10f + .90f * (k + .5f * hf(seed, f, k)) / N2; V3 a = rib(u), t = norm(rib(min(1.02f, u + .02f)) - rib(u - .02f)); float l = (.10f + .46f * sinf(PI * min(1.f, .16f + .80f * u))) * (.85f + .3f * hf(seed + 7, f, k)), lean = mix(.55f, 1.15f, u); V3 q = norm(side * (float)e * cosf(lean) + t * sinf(lean) + V3{0, .28f - .75f * hf(seed + 9, f * 2 + (e > 0), k) * .5f - .35f * u, 0}); blade(a, q, norm(cross(t, side) * (cross(t, side).y < 0 ? -1.f : 1.f)), l, .046f, (uint8_t)(75 + 120 * hf(seed, f, k + 90))); } } return m; }
