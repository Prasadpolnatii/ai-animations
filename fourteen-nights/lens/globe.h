// The real Earth round the Mediterranean, from satellite data (map/build_map.py): land, heights, sea, and the storm of 28 September 2018 as NOAA-20 saw it. One unit is ten kilometres.
#pragma once
#include "matter.h"

struct Grid16 { int w = 0, h = 0; vector<uint16_t> d; float W = 0, E = 0, S = 0, N = 0;                                                          // metres = value / 4 - 6100
  void load(const string& f, float w_, float e_, float s_, float n_) { if (w) return; int c; uint16_t* p = stbi_load_16(f.c_str(), &w, &h, &c, 1); if (!p) die("cannot read " + f); d.assign(p, p + (size_t)w * h); stbi_image_free(p); W = w_; E = e_; S = s_; N = n_; }
  bool in(float lo, float la, float m = 0) const { return w && lo > W + m && lo < E - m && la > S + m && la < N - m; }
  float at(float lo, float la) const { const float x = clampf((lo - W) / (E - W) * w - .5f, 0, w - 1.001f), y = clampf((N - la) / (N - S) * h - .5f, 0, h - 1.001f); const int i = (int)x, j = (int)y; const float u = x - i, v = y - j; auto g = [&](int a, int b) { return d[(size_t)b * w + a] * .25f - 6100; }; return mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v); }
  float step() const { return (E - W) / w; } };
struct Photo { Tex t; float W = 0, E = 0, S = 0, N = 0; bool on = false;
  void load(const string& f, float w_, float e_, float s_, float n_, bool colour = true) { if (on) return; t = Tex::load(f, colour, 3, false); W = w_; E = e_; S = s_; N = n_; on = true; }
  float edge(float lo, float la, float soft) const { if (!on) return 0; const float m = min(min(lo - W, E - lo), min(la - S, N - la)); return smooth(0, soft, m); }
  V3 at(float lo, float la, float deg, float dice = .5f) const { float c[3]; t.read((lo - W) / (E - W), (N - la) / (N - S), t.lod(deg / (E - W) * t.m[0].w), dice, c); return {c[0], c[1], c[2]}; } };

struct Earth {
  static constexpr float R = 637.1f, KM = .1f, DEG = 11.12f;             // units: a radius, a kilometre, a degree of latitude
  float lo0 = 18.04f, la0 = 35.10f; V3 E0, N0, U0; static inline Grid16 hw, hr, hf_; static inline Photo cw, cr, cg, dg, kw, kr; Grid16 hn; Photo cn; string nearby; float tall = 3;        // tall: heights are drawn this many times higher
  static V3 ev(float lo, float la) { const float a = rad(la), b = rad(lo); return {cosf(a) * cosf(b), cosf(a) * sinf(b), sinf(a)}; }
  void centre(float lo, float la) { lo0 = lo; la0 = la; U0 = ev(lo, la); E0 = norm(V3{-sinf(rad(lo)), cosf(rad(lo)), 0}); N0 = cross(U0, E0); }
  Earth() { centre(lo0, la0); }
  struct Box { const char* n; float W, E, S, N, soft; };
  static const Box* box(const string& n) { static const Box B[] = {{"crete", 22.8f, 26.6f, 34.3f, 35.9f, .10f}, {"malta", 14.0f, 14.75f, 35.72f, 36.15f, .03f}, {"tunisia", 8.6f, 11.6f, 35.8f, 37.4f, .10f}, {"dougga", 9.10f, 9.34f, 36.33f, 36.51f, .01f}}; for (auto& b : B) if (n == b.n) return &b; return nullptr; }
  void load(const string& maps, const string& near_ = "", bool clouds = true) { const string d = maps + "/"; hw.load(d + "wide-hgt.png", -14, 50, 18, 54); hr.load(d + "region-hgt.png", 8, 30, 29, 42); cw.load(d + "wide-col.jpg", -14, 50, 18, 54); cr.load(d + "region-col.jpg", 8, 30, 29, 42); cg.load(d + "globe-col.jpg", -180, 180, -90, 90); dg.load(d + "globe-day.jpg", -180, 180, -90, 90); if (clouds) { kw.load(d + "wide-cloud.jpg", -14, 50, 18, 54, false); kr.load(d + "region-cloud.jpg", 8, 30, 29, 42, false); } if (auto b = box(near_)) { nearby = near_; hn.load(d + near_ + "-hgt.png", b->W, b->E, b->S, b->N); cn.load(d + near_ + "-col.jpg", b->W, b->E, b->S, b->N); if (near_ == "malta") hf_.load(d + "floor-hgt.png", 14.0f, 14.75f, 35.72f, 36.15f); } }
  /** A place on the globe: degrees east, degrees north, units above the sea. The middle of the map is the origin, y is up there. */
  V3 at(float lo, float la, float h = 0) const { const V3 d = ev(lo, la), q = d - U0; const float drop = -.5f * dot(q, q); return {dot(d, E0) * (R + h), R * drop + h * (1 + drop), -dot(d, N0) * (R + h)}; }
  V3 up(float lo, float la) const { const V3 d = ev(lo, la); return {dot(d, E0), dot(d, U0), -dot(d, N0)}; }
  V3 east(float lo, float) const { const V3 d{-sinf(rad(lo)), cosf(rad(lo)), 0}; return {dot(d, E0), dot(d, U0), -dot(d, N0)}; }
  V3 north(float lo, float la) const { return cross(up(lo, la), east(lo, la)); }
  Xf stand(float lo, float la, float h = 0) const { Xf x; x.X = east(lo, la); x.Y = up(lo, la); x.Z = cross(x.X, x.Y); x.T = at(lo, la, h); return x; }
  void where(V3 p, float& lo, float& la, float& h) const { const V3 q{p.x, p.y + R, p.z}; const float r = len(q); h = r - R; const V3 d = (E0 * q.x + U0 * q.y - N0 * q.z) / r; la = asinf(clampf(d.z, -1, 1)) * 180 / PI; lo = atan2f(d.y, d.x) * 180 / PI; }

  float metres(float lo, float la) const { float m = hw.at(clampf(lo, -13.99f, 49.99f), clampf(la, 18.01f, 53.99f)); if (!hw.in(lo, la)) return 60; if (hr.in(lo, la)) { const float k = smooth(0, .5f, min(min(lo - hr.W, hr.E - lo), min(la - hr.S, hr.N - la))); m = mix(m, hr.at(lo, la), k); } if (hn.in(lo, la)) { const float soft = box(nearby)->soft, k = smooth(0, soft, min(min(lo - hn.W, hn.E - lo), min(la - hn.S, hn.N - la))); const float n_ = hn.at(lo, la); if (!(n_ <= 1.5f && m < -15)) m = mix(m, n_, k); if (hf_.w && nearby == "malta" && m <= 1.5f && hf_.in(lo, la, .01f)) m = min(m, hf_.at(lo, la)); } return m; }
  /** The satellite's colour of the ground. deg: how wide the spot is, in degrees. */
  V3 ground(float lo, float la, float deg, float dice = .5f) const { const float w_ = cw.edge(lo, la, 2.5f); V3 c{}; if (w_ < 1) c = cg.at(lo, la, deg, dice) * .9f; if (w_ > 0) c = mix(c, cw.at(lo, la, deg, dice), w_); const float r = cr.edge(lo, la, .5f); if (r > 0) c = mix(c, cr.at(lo, la, deg, dice), r); if (cn.on) { const float n = cn.edge(lo, la, box(nearby)->soft); if (n > 0) { const V3 q = cn.at(lo, la, deg, dice); c = mix(c, q * V3{.92f, 1.0f, 1.08f}, n); } } return c; }
  /** How much of a spot is water: dark, blue, low. */
  float wet(V3 c, float m) const { return max(smooth(.035f, .016f, c.x) * smooth(.90f, .62f, c.x / max(c.z, 1e-4f)) * smooth(140, 30, m), smooth(-12, -45, m)); }
  /** The storm. a: how much light it stops, h: its height in kilometres, b: how bright the satellite saw it. */
  void cloud(float lo, float la, float deg, float& a, float& h, float& b, float dice = .5f) const { a = h = b = 0; const float w_ = kw.edge(lo, la, 3.f); if (w_ <= 0) return; const float r = kr.edge(lo, la, .6f); V3 c{}; if (r < 1) c = kw.at(lo, la, deg, dice); if (r > 0) c = mix(c, kr.at(lo, la, deg, dice), r); a = c.x * w_; h = c.y * 13; b = c.z; }
};

/** The air round the globe: far things turn blue, the edge of the Earth glows. */
struct Shell { float thick = .040f, high = 1.25f, strength = 1; V3 sun{0, 1, 0}, blue{.20f, .44f, 1.f}, light = v3(1.7f), low{1.0f, .62f, .34f};        // low: the colour of the light where the sun stands on the horizon
  void operator()(Film& F, const Cam& c) const { const float R = Earth::R, top = R + high * 6; parfor(F.H, [&](int y) { for (int x = 0; x < F.W; x++) { const size_t i = (size_t)y * F.W + x; const V3 d = c.dir((x + .5f) / F.W * 2 - 1, 1 - (y + .5f) / F.H * 2), q{c.p.x, c.p.y + R, c.p.z}; const float m = dot(q, d), e = dot(q, q) - top * top, D = m * m - e; if (D <= 0) continue; const float s = sqrtf(D), a = max(0.f, -m - s), b = min(F.z[i], -m + s); if (b <= a) continue;
      constexpr int K = 20; const float dt = (b - a) / K; float T = 1; V3 L{}; for (int j = 0; j < K; j++) { const V3 p = q + d * (a + dt * (j + .5f)); const float r = len(p), h = max(0.f, r - R), n = thick * strength * expf(-h / high) * dt, el = dot(p, sun) / r, day = smooth(-.16f, .22f, el); L += blue * mix(low, light, smooth(-.02f, .30f, el)) * (T * (1 - expf(-n)) * (.012f + .988f * day)); T *= expf(-n); }
      const float mu = dot(d, sun); F.hdr[i] = F.hdr[i] * V3{powf(T, .45f), powf(T, .75f), powf(T, 1.25f)} + L * (.75f + .75f * mu * mu); } }, 8); }
};
