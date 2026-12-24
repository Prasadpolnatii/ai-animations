// The burial chamber under the Treasury's forecourt: twelve skeletons, as reported in 2024. Laid out for the camera; the real room is smaller.
#pragma once
#include "figures.h"

constexpr float ROW = 1.62f;                                          // between one pair and the next
struct Laid { V3 p; float turn; int pose; float seed; };
inline vector<Laid> twelve() { vector<Laid> v; for (int i = 0; i < 6; i++) for (int s : {-1, 1}) { int k = i * 2 + (s > 0); v.push_back({{s * (1.50f + .10f * sinf(k * 2.1f)), .012f - .012f * hf(k, 3), (i - 2.5f) * ROW + .10f * sinf(k * 1.3f)}, (s > 0 ? 0 : PI) + .10f * sinf(k * 3.7f), k == 7 ? 2 : (k * 5) % 3 == 0 ? 1 : 0, 1.f + k}); } return v; }

inline Sculpt tombRoom() {
  Sculpt s; s.add({}, [](V3 p) { return p.y - 3.1f - .12f * gnoise(p * .7f); });
  s.cut({{-4, -.5f, -5.8f}, {4, 4, 5.8f}}, [](V3 p) { float w = .05f * gnoise(p * 1.7f) + .02f * gnoise({p.x * 9 + p.y * 4, p.y * 9, p.z * 9 + p.y * 4}); return sdBox(p, {0, 3, 0}, {3.35f + w, 3.0f, 5.15f + w}, .15f); }, .05f);
  for (int i = 0; i < 3; i++) for (int k : {-1, 1}) s.cut({{k > 0 ? 3.0f : -4.9f, .5f, i * 3.1f - 4.2f}, {k > 0 ? 4.9f : -3.0f, 2.6f, i * 3.1f - 2.0f}}, [=](V3 p) { V3 q = p - V3{k * 3.9f, 1.3f, i * 3.1f - 3.1f}; float arch = q.y > .35f ? hypotf(q.z, q.y - .35f) - .75f : fabsf(q.z) - .75f; return max(max(arch, -.6f - q.y), fabsf(q.x) - .8f); }, .05f);
  s.skin = [](V3 p) { float d = -.035f * fbm(p * 1.6f, 3) - .010f * gnoise(p * 9.f); if (p.y < .4f) { float heap = 0; for (auto& b : twelve()) { V3 q = p - b.p; float c = cosf(b.turn), sn = sinf(b.turn); float u = q.x * c + q.z * -sn, v = q.x * sn + q.z * c; heap += .030f * expf(-powf(u / .9f, 4) - powf((fabsf(v) - .34f) / .12f, 2)) * (.6f + .8f * vnoise(p * 3.f)); } d -= (heap + .020f * gnoise(p * 2.2f) + .006f * gnoise(p * 11.f)) * smooth(.4f, .1f, p.y); } return d; }; s.skinReach = .16f;
  s.look = [](V3 p, V3 n) { return std::pair<uint8_t, uint8_t>{n.y > .6f && p.y < .5f ? M_DUST : M_TOMB, (uint8_t)clampf(128 + 80 * gnoise(p * .9f), 0, 255)}; }; return s;
}
inline Mesh tombBones(float h = .006f) {
  Mesh all; vector<Mesh> kinds(4); parfor(4, [&](int k) { kinds[k] = shape([=](V3 p) { return bones(p, k == 3 ? 2 : k % 2, 1.7f * k + 1); }, {{-1.0f, -.08f, -.33f}, {.96f, .22f, .33f}}, h, [](V3) { return M_BONE; }); });
  for (auto& b : twelve()) { const Mesh& m = kinds[b.pose == 2 ? 3 : (int)(b.seed) % 2 == 0 ? 2 * (b.pose == 0) + (b.pose == 1) : b.pose]; Xf x = Tr(b.p) * Ry(b.turn) * Rx(.10f * sinf(b.seed)) * Sc(1, 1, (int)(b.seed * 3) % 2 ? 1.f : -1.f); size_t f = all.idx.size(); all.join(m, x); if (dot(cross(x.X, x.Y), x.Z) < 0) for (size_t t = f; t < all.idx.size(); t += 3) std::swap(all.idx[t + 1], all.idx[t + 2]); }
  // sherds lying about
  for (int i = 0; i < 90; i++) { V3 r = hv(i, 77); V3 c{(r.x - .5f) * 6.0f, .012f, (r.y - .5f) * 9.6f}; float R = .015f + .045f * r.z * r.z; Xf x = Tr(c) * Ry(r.x * 40) * Rx(.5f * (r.y - .5f)) * Sc(R, R * .16f, R * .7f); uint32_t o = all.p.size(); int n = 5 + i % 4; for (int k = 0; k < n; k++) for (int t : {1, -1}) { float a = k * TAU / n + .5f * hf(i, k); float q = .7f + .5f * hf(i, k, 9); all.add(x.pt({cosf(a) * q, (float)t, sinf(a) * q}), x.nrm({0, (float)t, 0}), M_CLAY); } for (int k = 1; k + 1 < n; k++) { all.tri(o, o + (k + 1) * 2, o + k * 2); all.tri(o + 1, o + k * 2 + 1, o + (k + 1) * 2 + 1); } for (int k = 0; k < n; k++) { uint32_t a = o + k * 2, b2 = o + (k + 1) % n * 2; all.tri(a, b2, a + 1); all.tri(b2, b2 + 1, a + 1); } }
  return all;
}
