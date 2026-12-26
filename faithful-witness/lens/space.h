// Space: the real Earth with the lights of its cities, and the real Moon. One unit is a thousand kilometres.
#pragma once
#include "kit.h"

constexpr float ER = 6.371f, MR = 1.7374f;
inline double mercX(double lon) { return (lon + 180) / 360; }
inline double mercY(double lat) { double s = sin(lat * M_PI / 180); return .5 - log((1 + s) / (1 - s)) / (4 * M_PI); }
/** Direction from the middle of the Earth (or the Moon) to a place: z toward longitude 0, x toward 90 east, y toward the north pole. */
inline V3 place(float lat, float lon) { float a = rad(lat), o = rad(lon); return {cosf(a) * sinf(o), sinf(a), cosf(a) * cosf(o)}; }
inline V3 cityJerusalem() { return place(31.78f, 35.23f); }

struct Planet {                                              // what the ground of the Earth looks like, read from the maps
  Tex day, rel, wat, cloud, lamps, nearCol, nearRel, nearWat, nearLamps; double x0, x1, y0, y1; int hw = 0, hh = 0; vector<float> h; bool on = false;
  void load(const string& d) { if (on) return; on = true; day = Tex::load(d + "/earth-8k.jpg", true); rel = Tex::load(d + "/globe-rel.jpg", false); wat = Tex::load(d + "/globe-wat.png", false, 1); cloud = Tex::load(d + "/clouds.jpg", false, 1); lamps = Tex::load(d + "/lights.jpg", false, 1); nearCol = Tex::load(d + "/near-col.jpg", true, 3, false); nearRel = Tex::load(d + "/near-rel.jpg", false, 3, false); nearWat = Tex::load(d + "/near-wat.png", false, 1, false); nearLamps = Tex::load(d + "/lights-near.jpg", false, 1, false);
    auto b = bytes(d + "/near.json"); string s(b.begin(), b.end()); auto num = [&](const char* k) { size_t p = s.find(string("\"") + k + "\""); return strtod(s.c_str() + s.find(':', p) + 1, nullptr); }; x0 = num("x0"); x1 = num("x1"); y0 = num("y0"); y1 = num("y1"); hw = num("hw"); hh = num("hh"); auto q = bytes(d + "/near.hgt"); h.resize(q.size() / 4); memcpy(h.data(), q.data(), q.size()); }
  /** Metres above the sea, on the near map. */
  float height(double u, double v) const { float x = clampf(u * hw - .5f, 0, hw - 1.001f), y = clampf(v * hh - .5f, 0, hh - 1.001f); int i = x, j = y; x -= i; y -= j; auto g = [&](int a, int b) { return h[(size_t)b * hw + a]; }; return mix(mix(g(i, j), g(i + 1, j), x), mix(g(i, j + 1), g(i + 1, j + 1), x), y); }
  struct Spot { V3 col; float match = 1, east, north, open, wet, light, cloud; };
  Spot read(V3 d, float size) const { Spot s{}; const float lat = asinf(clampf(d.y, -1, 1)) * 180 / PI, lon = atan2f(d.x, d.z) * 180 / PI, u = lon / 360 + .5f, v = .5f - lat / 180, eq = size * 1000 / 4.891f; float c[3], r[3], t[1]; day.read(u, v, day.lod(eq), .5f, c); rel.read(u, v, rel.lod(eq * rel.m[0].w / 8192.f), .5f, r); wat.read(u, v, wat.lod(eq), .5f, t); s.wet = t[0]; cloud.read(u, v, cloud.lod(size * 1000 / 40030.f * cloud.m[0].w), .5f, t); s.cloud = t[0];
    lamps.read(u, v, lamps.lod(size * 1000 / 3.909f), .5f, t); s.light = t[0] * t[0]; const double x = (mercX(lon) - x0) / (x1 - x0), y = (mercY(lat) - y0) / (y1 - y0);
    if (x > 0 && y > 0 && x < 1 && y < 1) { const float k = smooth(0, .035f, min(min(x, 1 - x), min(y, 1 - y))), px = size * 1000 / .165f; float m[3], n[3], w[1]; nearCol.read(x, y, nearCol.lod(px), .5f, m); nearRel.read(x, y, nearRel.lod(px), .5f, n); nearWat.read(x, y, nearWat.lod(px * .7f), .5f, w); float far[3], fine[3]; day.read(u, v, 3.6f, .5f, far); nearCol.read(x, y, 8.2f, .5f, fine); const float same = clampf((far[0] + far[1] + far[2] + .02f) / (fine[0] + fine[1] + fine[2] + .02f), .2f, 1.6f); for (int i = 0; i < 3; i++) { c[i] = mix(c[i], m[i] * same, k); r[i] = mix(r[i], n[i], k); } s.wet = mix(s.wet, w[0], k); if (lon < 33 && lat < 27.9f) s.wet *= smooth(26.75f, 27.9f, lat); nearLamps.read(x, y, nearLamps.lod(size * 1000 / .43f), .5f, w); s.light = mix(s.light, w[0] * w[0], k); }
    s.col = {c[0], c[1], c[2]}; auto un = [](float t) { t = t * 2 - 1.0039f; return t / sqrtf(max(.02f, 1 - t * t)); }; s.east = un(r[0]); s.north = un(r[1]); s.open = r[2]; return s; }
};
inline Planet& planet() { static Planet p; return p; }

struct Selene {                                              // the Moon's own ground
  Tex col; vector<float> h; static constexpr int W = 5760, H = 2880; bool on = false;
  static float half(uint16_t a) { uint32_t s = (a >> 15) << 31, e = (a >> 10) & 31, m = a & 1023; if (!e) return (a & 0x8000 ? -1.f : 1.f) * m * 5.9604645e-8f; uint32_t v = s | ((e + 112) << 23) | (m << 13); float f; memcpy(&f, &v, 4); return f; }
  void load(const string& d) { if (on) return; on = true; col = Tex::load(d + "/moon-col.jpg", true); auto b = bytes(d + "/moon.hgt"); h.resize(b.size() / 2); const uint16_t* q = (const uint16_t*)b.data(); parfor(H, [&](int y) { for (int x = 0; x < W; x++) h[(size_t)y * W + x] = half(q[(size_t)y * W + x]); }, 32); }
  float height(V3 d) const { float x = (atan2f(d.x, d.z) / TAU + .5f) * W - .5f, y = clampf((.5f - asinf(clampf(d.y, -1, 1)) / PI) * H - .5f, 0, H - 1.001f); int i = (int)floorf(x), j = y; x -= i; y -= j; auto g = [&](int a, int b) { return h[(size_t)b * W + (a + W) % W]; }; return mix(mix(g(i, j), g(i + 1, j), x), mix(g(i, j + 1), g(i + 1, j + 1), x), y); }
};
inline Selene& selene() { static Selene s; return s; }

/** The thin air round the Earth, laid over the finished picture point by point. `sun`: where daylight comes from. */
inline void airOver(Film& F, const Cam& c, V3 middle, V3 sun, float day, float night) { parfor(F.H, [&](int y) { for (int x = 0; x < F.W; x++) { V3 d = c.dir((x + .5f) / F.W * 2 - 1, 1 - (y + .5f) / F.H * 2), o = c.p - middle; const float b = dot(o, d), r2 = dot(o, o); if (b > 0 && r2 > 44) continue; const float TOP = ER + .16f, q = b * b - (r2 - TOP * TOP); if (q < 0) continue; const float e = sqrtf(q), t0 = max(0.f, -b - e); float t1 = -b + e; const float g = b * b - (r2 - ER * ER); if (g > 0 && -b - sqrtf(g) > 0) t1 = -b - sqrtf(g); if (F.front[(size_t)y * F.W + x] < t0) continue; V3 s{}; float tau = 0; const int N = 7; for (int i = 0; i < N; i++) { V3 p = o + d * mix(t0, t1, (i + .5f) / N); const float l = len(p), rho = expf(-max(0.f, l - ER) / .022f) * (t1 - t0) / N * 6.5f, mu = dot(p / l, sun), lit = smooth(-.16f, .22f, mu), low = expf(-powf((mu - .02f) / .11f, 2)); tau += rho * .16f; s += (V3{.075f, .22f, .60f} * lit + V3{.62f, .30f, .12f} * (low * .10f)) * (rho * day * expf(-tau)) + V3{.020f, .060f, .135f} * (rho * night * expf(-tau)); } V3& h = F.hdr[(size_t)y * F.W + x]; h = h * expf(-tau * (day + night) * .5f) + s; } }, 8); }

/** How the Earth looks at night. lit: how far from Egypt the lamps still burn, in radians; relight: how far from Jerusalem they burn again. */
struct EarthLook { float lit = 9, relight = -1, lampPower = 1, cloudy = 1, glint = 0, night = 0; V3 eye, moon; };       // glint: moonlight on every water; night: how far all colours sink into blue
/** `size`: how many thousand kilometres a picture point covers. The shape has to be a ball round its own middle, turned like `place`. */
inline void earthSkin(const EarthLook& E, const Hit& h, float size, Skin& s) { s.rough = 1;
    V3 d = norm(h.po); const auto g = planet().read(d, size); V3 east = norm(cross({0, 1, 0}, d)), north = cross(d, east), n = norm(d + east * (g.east * 1.6f) + north * (g.north * 1.6f)); const float wet = smooth(.05f, .30f, g.wet), cl = E.cloudy * smooth(.18f, .85f, g.cloud); V3 land = g.col; land = mix(v3(lum(land)), land, .8f) * (.55f + .6f * g.open); V3 sea = mix(hex(0x0E3E66), hex(0x05182E), smooth(.1f, .7f, g.wet)); if (E.night > 0) { const float l = lum(land); land = mix(land, mix(v3(l), V3{.62f, .80f, 1.18f} * l, .75f) * 1.15f, E.night * .85f); sea = mix(sea, V3{.004f, .012f, .028f}, E.night); }
    s.col = mix(land, sea, wet); s.n = norm(mix(n, d, max(wet, cl * .8f))); s.coat = wet * (1 - cl); s.shine = clampf(.20f, .1f, .5f); s.col = mix(s.col, v3(.72f), cl); s.n = h.th->b.nrm(s.n);
    if (E.glint > 0 && wet > 0) { V3 v = norm(E.eye - h.p), hv = norm(v + E.moon), up = h.th->b.nrm(norm(mix(n, d, .96f))); const float nh = sat(dot(up, hv)); s.glow += V3{.60f, .78f, 1.05f} * (wet * (1 - cl) * E.glint * (1.9f * powf(nh, 420) + .50f * powf(nh, 70) + .10f * powf(nh, 9))); }
    float a = acosf(clampf(dot(d, place(29.6f, 31.6f)), -1, 1)), j = hf(cell3((int)floorf(d.x * 260), (int)floorf(d.y * 260), (int)floorf(d.z * 260))), burn = 1 - smooth(-.05f, .05f, a - E.lit + (j - .5f) * .12f); if (E.relight > 0) { a = acosf(clampf(dot(d, cityJerusalem()), -1, 1)); burn = max(burn, 1 - smooth(-.07f, .06f, a - E.relight + (j - .5f) * .16f)); const float front = expf(-powf((a - E.relight) / .05f, 2)); burn += front * .9f; }
    if (burn > 0) { const float e = g.light * burn * E.lampPower * (1 - .75f * cl); s.glow += mix(V3{1, .56f, .22f}, V3{1, .80f, .52f}, sat(g.light * 1.3f)) * (e * 3.4f); }
}
inline void moonSkin(const Hit& h, float size, Skin& s) { s.rough = 1;
    V3 d = norm(h.po); const float lat = asinf(clampf(d.y, -1, 1)), lon = atan2f(d.x, d.z); float t[3]; const Tex& m = selene().col; m.read(lon / TAU + .5f, .5f - lat / PI, m.lod(size / (TAU * MR / m.m[0].w)), .5f, t); s.col = V3{t[0], t[1], t[2]} * .62f; const float e = max(size * .7f, .0019f); V3 a = norm(cross({0, 1, 0}, d)), b = cross(d, a); const auto& S = selene(); const float k = 1.5e-6f, gx = (S.height(norm(d + a * (e / MR))) - S.height(norm(d - a * (e / MR)))) * k / (2 * e), gy = (S.height(norm(d + b * (e / MR))) - S.height(norm(d - b * (e / MR)))) * k / (2 * e); V3 n = norm(d - a * gx - b * gy); if (size < .004f) { const float f = 1 - smooth(.0015f, .004f, size); n = stuff::rough(d * 420, n, .3f, .22f * f, [](V3 p) { return fbm(p, 3); }); } s.n = h.th->b.nrm(n);
}

struct Space : Set {
  EarthLook look; V3 earthAt{}, moonAt{0, 0, 40}; Xf earthTurn, moonTurn;
  // the sun, as it stands in the sky, and a black disc before it
  bool seen = false; V3 sunAt, discAt; float ghost = 0; static constexpr float SUN = .046f;
  V3 sunSky(V3 d) const { const float a = acosf(clampf(dot(d, sunAt), -1, 1)), b = acosf(clampf(dot(d, discAt), -1, 1)), off = acosf(clampf(dot(sunAt, discAt), -1, 1)), open = ghost <= 0 ? 1 : max(1 - ghost, smooth(SUN * .02f, SUN * 1.6f, off)); const float disc = 1 - smooth(SUN * .97f, SUN * 1.03f, a), cover = (1 - smooth(SUN * 1.0f, SUN * 1.03f, b)) * ghost, ph = atan2f(dot(d - sunAt, V3{0, 0, 1}), d.y - sunAt.y), ray = .6f + .5f * gnoise({cosf(ph) * 2.6f, sinf(ph) * 2.6f, 4}); V3 c = v3(14) * disc + V3{1, .93f, .82f} * (a > SUN * .985f ? expf(-max(0.f, a - SUN) / .0045f) * 1.1f + .16f * ray * expf(-(a - SUN) / .035f) : 0.f) + V3{1, .93f, .80f} * (open * (3.2f * expf(-max(0.f, a - SUN) * 26) + .30f * expf(-a * 5) + .22f * ray * expf(-a * 9))); return mix(c, v3(.0015f), cover); }
  void build() override { planet().load(maps); selene().load(maps); heaven().load(maps);
    w.paint = [this](const World&, const Hit& h, float size, Skin& s) { paint(h, size, s); };
    w.sky = [this](V3 d, bool eye) { return eye && seen ? sunSky(d) : V3{}; }; }
  const Model& earth() { return model("earth", [] { return ball(900, 450, [](V3 d) { const double x = (mercX(atan2f(d.x, d.z) * 180 / PI) - planet().x0) / (planet().x1 - planet().x0), y = (mercY(asinf(d.y) * 180 / PI) - planet().y0) / (planet().y1 - planet().y0); const float e = min(min(x, 1 - x), min(y, 1 - y)); return ER - .016f * smooth(.05f, .11f, e); }, M_EARTH); }); }
  const Model& land() { return model("land", [] { const Planet& P = planet(); return sheet(1800, 1750, [&](float u, float v) { double X = P.x0 + u * (P.x1 - P.x0), Y = P.y0 + v * (P.y1 - P.y0); float edge = min(min(u, 1 - u), min(v, 1 - v)), k = smooth(0, .03f, edge); float lat = (float)(atan(sinh(M_PI * (1 - 2 * Y))) * 180 / M_PI), lon = X * 360 - 180; return place(lat, lon) * (ER + max(P.height(u, v), 0.f) * 1e-6f * 6.5f * k - (edge < .0005f ? .00045f : 0) + .00035f); }, [](V3, V3) { return M_EARTH; }); }); }
  const Model& moon() { return model("moon", [] { return ball(int(2600), 1300, [](V3 d) { return MR * (1 + selene().height(d) * 1e-6f / MR * 1.5f); }, M_MOON); }); }
  void paint(const Hit& h, float size, Skin& s) { s.rough = 1; if (h.mat == M_FLAME) { const float e = sat(-dot(h.n, V3{0, 0, -1})); s.col = {}; s.glow = V3{1, .90f, .74f} * (5.f + 6.f * e); return; } if (h.mat == M_GOLD) { s.col = {}; s.glow = V3{.80f, .92f, 1.1f} * h.th->k[0]; return; } if (h.mat == M_MOON) moonSkin(h, size, s); else earthSkin(look, h, size, s); }
  void place3() { put(earth(), Tr(earthAt) * earthTurn, 0); put(land(), Tr(earthAt) * earthTurn, 0); }
  void show(float t, float shutter, Shot& s) override;
};
