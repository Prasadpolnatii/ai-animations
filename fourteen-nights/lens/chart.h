// 1848: a sea chart, a pair of brass dividers, and the hand that walks them from Crete to Malta. The chart lies on y = 0, east is +x, north is -z. One unit is a metre.
#pragma once
#include "papyrus.h"

namespace dividers {
  /** One leg: its point is at the origin, its joint at (0, 1, 0); the other leg is its mirror image. */
  inline Mesh leg() { Mesh m = sheet(160, 40, [](float u, float v) { const float a = v * TAU, y = u; const float r = u < .30f ? .0016f + .0105f * powf(u / .30f, .8f) : u < .34f ? .0190f : u < .37f ? .0150f : u < .92f ? mix(.0165f, .0230f, (u - .37f) / .55f) : .0235f; const float flat = u < .30f ? 1 : u > .37f ? .62f : .9f; return V3{r * cosf(a), y * .985f, r * flat * sinf(a)}; }, [](V3 p, V3) { return p.y < .295f ? M_STEEL : M_GOLD; }); return m; }
  inline Mesh head() { Mesh m = sheet(60, 30, [](float u, float v) { const float a = u * TAU, b = v * PI, R = .050f; return V3{R * sinf(b) * cosf(a), R * sinf(b) * sinf(a), .030f * cosf(b)}; }, [](V3, V3) { return M_GOLD; }); for (size_t i = 0; i < m.p.size(); i++) if (dot(m.n[i], m.p[i]) < 0) m.n[i] = -m.n[i]; m.join(sheet(40, 24, [](float u, float v) { const float a = u * TAU, y = .045f + .16f * v, r = v < .35f ? mix(.018f, .013f, v / .35f) : v < .9f ? .021f + .0015f * sinf(v * 90) : .021f * sqrtf(max(0.f, 1 - powf((v - .9f) / .1f, 2))); return V3{r * cosf(a), y, r * sinf(a)}; }, [](V3, V3) { return M_GOLD; }), Xf{}); m.join(sheet(24, 12, [](float u, float v) { const float a = u * TAU, r = .021f * (v < .5f ? v * 2 : 1.f), z = v < .5f ? .036f : mix(.036f, .026f, v * 2 - 1); return V3{r * cosf(a), r * sinf(a), z}; }, [](V3, V3) { return M_STEEL; }), Xf{}); return m; }
  /** a, b: where the two points stand; L: how long a leg is; tilt: how far the whole leans about the line between the points. */
  inline void place(Set& S, V3 a, V3 b, V3 a0, V3 b0, float L, float tilt, float tilt0, V3 up, int skin) { auto make = [&](V3 p, V3 q, float lean, Xf& x, Xf& y, Xf& z) { const V3 m = (p + q) * .5f, d = q - p; const float half = len(d) * .5f, H = sqrtf(max(1e-6f, L * L - half * half)); const V3 e = norm(d), side = norm(cross(e, up)), n = norm(up * cosf(lean) + side * sinf(lean)), top = m + n * H, f = norm(cross(e, n)); auto one = [&](V3 foot, Xf& o) { o.Y = (top - foot); const V3 Y = norm(o.Y); o.X = norm(cross(Y, f)) * L; o.Z = f * L; o.Y = Y * L; o.T = foot; }; one(p, x); one(q, y); z.X = e * L; z.Y = n * L; z.Z = f * L; z.T = top; }; Xf x, y, z, x0, y0, z0; make(a, b, tilt, x, y, z); make(a0, b0, tilt0, x0, y0, z0); const Model& l = S.model("divider-leg", leg); S.move(l, x0, x, skin); S.move(l, y0, y, skin); S.move(S.model("divider-head", head), z0, z, skin); }
  inline void paint(const Hit& h, Skin& s) { const V3 o = h.po; const float g = fbm(o * 22.f, 4), fine = gnoise({o.x * 40, o.y * 900, o.z * 40}); if (h.mat == M_STEEL) { s.col = v3(.62f) * (1 + .1f * g); s.metal = 1; s.rough = .20f + .06f * g; } else { s.col = mix(hex(0xD6A24A), hex(0xF0C878), .5f + .5f * g); s.metal = 1; s.rough = .22f + .10f * smooth(.1f, .6f, g) + .03f * fine; s.col = mix(s.col, hex(0x6E5228), .45f * smooth(.25f, .7f, fbm(o * 7.f + v3(3), 4))); } s.coat = .25f; s.shine = .10f; }
}

struct Chart : Set {
  static constexpr float W0 = 10, E0 = 28, S0 = 30.4f, N0 = 41.2f, WIDE = 1.35f, HIGH = WIDE * 3329 / 4500; float now = 0, flame = 1; static const Tex& art() { static Tex t = Tex::load("assets/letters/chart.jpg", true, 3, false); return t; }
  static V3 at(float lo, float la) { return {((lo - W0) / (E0 - W0) - .5f) * WIDE, 0, ((N0 - la) / (N0 - S0) - .5f) * HIGH}; }
  static float wave(float x, float z) { return .0022f * sinf(x * 7 + 1) * sinf(z * 5 + .4f) + .0011f * sinf(x * 19 + z * 11) + .0004f * gnoise({x * 30, 1, z * 30}) + .0030f * expf(-powf((x - .02f) / .006f, 2)) * .25f + .020f * powf(max(0.f, fabsf(x) / (WIDE * .5f) - .86f) / .14f, 2) * (.4f + .6f * smooth(-.4f, .4f, z)); }
  void build() override { w.sky = [](V3 d, bool eye) { return eye ? V3{.004f, .004f, .006f} : mix(V3{.010f, .009f, .008f}, V3{.040f, .042f, .052f}, smooth(-.1f, 1.f, d.y)); }; w.paint = [this](const World&, const Hit& h, float size, Skin& s) { paint(h, size, s); }; }
  void paint(const Hit& h, float size, Skin& s) const { const V3 o = h.po, p = h.p; if (h.th->skin == 21) { dividers::paint(h, s); return; } switch (h.mat) {
      case M_PAPER: { const float u = p.x / WIDE + .5f, v = p.z / HIGH + .5f; float c[3]; const Tex& T = art(); T.read(u, v, T.lod(size / WIDE * T.m[0].w * 1.1f), .5f, c); s.col = V3{c[0], c[1], c[2]} * .96f; const float edge = min(min(u, 1 - u) * WIDE, min(v, 1 - v) * HIGH); s.col = s.col * mix(.72f, 1.f, smooth(.0f, .03f, edge + .008f * gnoise(p * 30.f))); s.rough = 1; s.spec = .3f; const float near = 1 - smooth(.0002f, .0015f, size); if (near > 0) s.n = stuff::rough({p.x * 900, 1, p.z * 900}, h.n, .1f, .16f * near, [](V3 q) { return fbm(q, 3); }); return; }
      case M_WOOD: { const V3 q{p.x * 1.2f, p.y * 9, p.z * 11}; const float g = fbm({q.x, q.y, q.z}, 5) + .3f * gnoise({p.x * 5, 1, p.z * 120}); s.col = mix(hex(0x2A170E), hex(0x6A3E22), .5f + .7f * g); s.rough = .45f; s.coat = .6f; s.shine = .16f; return; }
      case M_HAND: handSkin(h, size, V3{.80f, .60f, .47f}, s); return;
      case M_CLOTH2: { const V3 r = h.raw; const float t = sinf(r.x * 5200) * sinf(r.y * 5200); s.col = V3{.012f, .016f, .030f} * (1 + .25f * t * (1 - smooth(.0002f, .0008f, size))); s.rough = .95f; return; }
      case M_GLASS: { s.clear = 1; s.ior = 1.5f; s.col = v3(1); s.murk = {}; s.coat = 1; s.shine = .03f; return; }
      case M_BLACK: s.col = v3(.006f); s.coat = 1; s.shine = .04f; return;
      case M_GOLD: s.col = hex(0xC8963E) * (.85f + .25f * gnoise(o * 40.f)); s.metal = 1; s.rough = .28f; return;
      case M_LINEN: s.col = v3(.86f); s.rough = .95f; return;
      default: common(h, size, s); } }
  void show(float t, float shutter, Shot& s) override;
};
