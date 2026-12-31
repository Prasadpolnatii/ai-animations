// The map: Egypt to Israel as a pharaoh's jewel. Real coasts, heights and rivers (map/jewel.py); every contour line is a gold wire, between the wires lie stones.
// One unit is 100 km: x east, z south, y up. Heights are ten times too high, as a goldsmith would have made them.
#pragma once
#include "gems.h"

namespace jewel {
  constexpr float LON0 = 32.9f, LAT0 = 29.4f, KX = .969893f, KY = 1.109f, TALL = 1.0e-4f;                  // units in a degree; TALL: units for one metre of height
  inline V3 at(float lon, float lat) { return {(lon - LON0) * KX, 0, (LAT0 - lat) * KY}; }
  struct Layer { float x0, z0, x1, z1; int nx = 0, nz = 0, W = 0, H = 0; vector<float> h; Tex wire; float km = .25f;
    void load(const string& name, float a, float b, float c, float d) { x0 = a; z0 = b; x1 = c; z1 = d; const string f = "assets/jewel/" + name; int ch; uint16_t* q = stbi_load_16((f + "-h.png").c_str(), &nx, &nz, &ch, 1); if (!q) die("cannot read " + f + "-h.png"); h.resize((size_t)nx * nz); parfor(nz, [&](int j) { for (int i = 0; i < nx; i++) h[(size_t)j * nx + i] = q[(size_t)j * nx + i] / 65535.f * 3500 - 500; }, 64); stbi_image_free(q); wire = Tex::load(f + ".png", false, 3, false); W = wire.m[0].w; H = wire.m[0].h; km = (x1 - x0) * 100 / W; }
    float px(int i, int j) const { return h[(size_t)min(nz - 1, max(0, j)) * nx + min(nx - 1, max(0, i))]; }
    float metres(float x, float z) const { const float u = (x - x0) / (x1 - x0) * nx - .5f, v = (z - z0) / (z1 - z0) * nz - .5f; const int i = floorf(u), j = floorf(v); const float a = u - i, b = v - j; auto c = [](float t, float* k) { k[0] = t * (-.5f + t * (1 - .5f * t)); k[1] = 1 + t * t * (-2.5f + 1.5f * t); k[2] = t * (.5f + t * (2 - 1.5f * t)); k[3] = t * t * (-.5f + .5f * t); }; float p[4], q[4], s = 0; c(a, p); c(b, q); for (int m = 0; m < 4; m++) for (int n = 0; n < 4; n++) s += px(i - 1 + n, j - 1 + m) * p[n] * q[m]; return s; }
    float in(float x, float z, float soft) const { const float e = min(min(x - x0, x1 - x), min(z - z0, z1 - z)); return smooth(0, soft, e); }
    /** Kilometres to the next wire. */
    float near_(float x, float z, float lv = 0) const { float o[3]; wire.read((x - x0) / (x1 - x0), (z - z0) / (z1 - z0), lv, .5f, o); return o[0] * 4; }
    void stone(float x, float z, int& kind, int& cell) const { const int i = min(W - 1, max(0, (int)((x - x0) / (x1 - x0) * W))), j = min(H - 1, max(0, (int)((z - z0) / (z1 - z0) * H))); const uint8_t* q = &wire.m[0].d[((size_t)j * W + i) * 3]; kind = (q[1] + 16) / 32; cell = q[2]; } };
  struct All { Layer wide, close_; All() { std::thread a([&] { wide.load("wide", -4.461242f, -4.9905f, 4.558226f, 5.3232f); }); close_.load("near", 1.066819f, -4.26965f, 3.054981f, -1.6635f); a.join(); } };
  inline const All& all() { static All A; return A; }
  inline V3 JERUSALEM() { return at(35.234f, 31.778f); }
  constexpr float SOCKET = .040f;                                                                         // the empty setting: how wide
  inline float ground(float x, float z) { const All& A = all(); const float n = A.close_.in(x, z, .06f); float m = 0; if (n < 1) m = A.wide.metres(x, z); if (n > 0) m = mix(m, A.close_.metres(x, z), n); return m * TALL; }
  /** With the hole where Jerusalem should be. */
  inline float top(float x, float z) { float y = ground(x, z); const V3 J = JERUSALEM(); const float r = hypotf(x - J.x, z - J.z); if (r < SOCKET * 1.6f) { const float rim = ground(J.x, J.z); y = mix(rim, y, smooth(SOCKET * 1.05f, SOCKET * 1.6f, r)); y -= .11f * smooth(SOCKET * 1.0f, SOCKET * .90f, r); } return y; }
  inline Mesh sheet_(float x0, float z0, float x1, float z1, float step, bool cut) { const int nx = (x1 - x0) / step, nz = (z1 - z0) / step; const Layer& C = all().close_; Mesh m = sheet(nx, nz, [&](float u, float v) { const float x = mix(x0, x1, u), z = mix(z0, z1, v); return V3{x, top(x, z), z}; }, [](V3, V3) { return M_EARTH; }); if (cut) { const float e = .02f; m.drop({{C.x0 + e, -9, C.z0 + e}, {C.x1 - e, 9, C.z1 - e}}); } for (auto& n : m.n) if (n.y < 0) n = -n; return m; }
  /** How wide a wire is drawn, km from its middle. */
  inline float half(float size) { return mix(.33f, .46f, smooth(.05f, .5f, size * 100)); }

  /** One spot of the map. size: how much of it one point of the picture covers. */
  inline void paint(const Hit& h, float size, Skin& s) {
    const All& A = all(); const float x = h.p.x, z = h.p.z; const bool c = A.close_.in(x, z, .001f) > 0; const Layer& L = c ? A.close_ : A.wide; const float km = size * 100, lv = L.wire.lod(km / L.km * .7f), d = L.near_(x, z, lv), w = half(size), aa = max(.05f, km * .55f), k = smooth(w + aa, w - aa, d) * mix(1.f, .55f, smooth(.8f, 3.f, km)); int kind, cell; L.stone(x, z, kind, cell);
    const V3 q{x * 100 / 3.2f, h.p.y * 20, z * 100 / 3.2f}; const float shade = .84f + .32f * hf(cell, 3); Skin g = s, t = s;
    // the stone: every one is set at its own small tilt, so each mirrors something else
    const V3 tilt = (hv(cell, 9) - v3(.5f)) * (.055f * (1 - smooth(.6f, 4.f, km))); t.n = norm(h.n + V3{tilt.x, 0, tilt.z}); const float qs = km / 3.2f; switch (kind) { case 0: gem::lapis(t, q, qs, shade); break; case 1: gem::turquoise(t, q, qs, .8f); t.col = V3{.012f, .16f, .36f}; t.shine = .04f; break; case 2: gem::turquoise(t, q, qs, shade); break; case 3: gem::green(t, q, qs, shade); break; case 4: gem::calcite(t, q, qs, shade); break; case 5: gem::honey(t, q, qs, shade); break; default: gem::metal(t, gem::GOLD(), q * .8f, h.n, qs, .30f, .10f); }
    t.col = t.col * mix(.50f, 1.f, smooth(w, w + .85f, d));                                              // dark cement in the joint
    // the wire: round, and it stands a little proud
    if (k > 0) { V3 n = h.n; if (km < 1.0f) { const float e = max(.07f, km * .6f) / 100, a = L.near_(x + e, z) - L.near_(x - e, z), b = L.near_(x, z + e) - L.near_(x, z - e), r = d / w; const V3 out{a / (2 * e * 100), 0, b / (2 * e * 100)}; n = norm(h.n + out * (1.15f * r * (1 - smooth(.3f, 1.f, km)))); } g.n = n; gem::metal(g, gem::GOLD(), q * 1.7f, n, qs, .19f, 0); }
    if (k <= .001f) { s = t; return; } if (k >= .999f) { s = g; return; } s = t; s.col = mix(t.col, g.col, k); s.metal = mix(t.metal, 1.f, k); s.coat = t.coat * (1 - k); s.rough = mix(t.rough, g.rough, k); s.n = norm(mix(t.n, g.n, k)); }
}

struct Jewel : Set { float now = 0; V3 key{1, .93f, .80f};
  void build() override { jewel::all(); together({{"map-near", [this] { const auto& C = jewel::all().close_; return jewel::sheet_(C.x0, C.z0, C.x1, C.z1, detail < .8f ? .0045f : .0030f, false); }}, {"map-wide", [this] { const auto& W = jewel::all().wide; return jewel::sheet_(W.x0, W.z0, W.x1, W.z1, detail < .8f ? .0125f : .0090f, true); }}}); w.sky = [this](V3 d, bool eye) { return sky_(d, eye); }; w.paint = [this](const World& W, const Hit& h, float size, Skin& s) { paint(W, h, size, s); }; }
  /** A dark workshop: a warm window low on one side, cool light from above. */
  V3 sky_(V3 d, bool eye) const { const float a = atan2f(d.x, -d.z), low = expf(-powf((d.y - .10f) / .16f, 2)); V3 c = mix(V3{.012f, .016f, .028f}, V3{.090f, .125f, .20f}, smooth(.0f, .9f, d.y)); c += V3{1.00f, .72f, .36f} * (.85f * low * (.35f + .65f * powf(.5f + .5f * cosf(a + 1.9f), 3))); c += V3{.45f, .62f, .95f} * (.28f * expf(-powf((d.y - .55f) / .20f, 2)) * powf(.5f + .5f * cosf(a - .6f), 2)); if (eye) { V3 e = mix(V3{.0045f, .0065f, .016f}, V3{.0015f, .0025f, .008f}, smooth(0, .7f, d.y)); e += V3{.30f, .19f, .085f} * (.40f * expf(-powf((d.y + .02f) / .075f, 2)) * (.35f + .65f * powf(.5f + .5f * cosf(a + 1.9f), 2))); struct Dot { V3 d, c; float r; }; static const vector<Dot> D = [] { vector<Dot> v; for (int i = 0; i < 64; i++) { const V3 r = hv(i, 611), q = hv(i, 612); const float az = r.x * TAU, el = -.02f + .42f * r.y * r.y; v.push_back({norm(V3{sinf(az) * cosf(el), sinf(el), -cosf(az) * cosf(el)}), mix(V3{1.f, .70f, .32f}, q.y > .72f ? V3{.40f, .62f, 1.f} : V3{1.f, .86f, .60f}, q.x) * (.030f + .10f * q.z), .016f + .036f * r.z}); } return v; }(); for (auto& q : D) { const float g = acosf(clampf(dot(d, q.d), -1, 1)) / q.r; if (g < 1.05f) e += q.c * (smooth(1.05f, .93f, g) * (.62f + .55f * smooth(.6f, .98f, g))); } return e; } return c * 1.15f; }
  void paint(const World&, const Hit& h, float size, Skin& s) const { if (h.mat == M_EARTH) { jewel::paint(h, size, s); return; } s.col = v3(.5f); }
  virtual void show(float t, float, Shot& s) override { now = t; put(*kept["map-near"], Xf{}); put(*kept["map-wide"], Xf{}); s.cam.look({1.2f, 2.0f, .6f}, {1.6f, 0, -2.4f}, 50); s.was = s.cam; s.cam.focus = s.was.focus = 3; w.suns.push_back({aim(230, 34), V3{4.6f, 3.9f, 2.9f}, .030f, 0}); s.haze.thick = .02f; s.haze.fall = .8f; s.haze.col = {.10f, .085f, .060f}; s.g.contrast = 1.32f; s.g.colour = 1.10f; s.g.bloom = .09f; } };
