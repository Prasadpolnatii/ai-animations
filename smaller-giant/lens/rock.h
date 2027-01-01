// The stone. A fist of limestone, and on it, too fine to notice at first, the relief of the whole Earth. Seen from near it is a planet; its seas are water.
#pragma once
#include "kit.h"

/** The Earth's real heights (map/world.py): the globe, the lands round Judea, the shore of the Dead Sea. */
namespace world {
  struct Layer { float w = 0, e = 0, s = 0, n = 0; int nx = 0, ny = 0; vector<uint16_t> h; Tex lake; bool lakes = false;
    void load(const string& name) { const string f = "assets/world/" + name; auto j = bytes(f + ".json"); const string t(j.begin(), j.end()); auto num = [&](const char* k) { const size_t i = t.find(string("\"") + k + "\""); return strtof(t.c_str() + t.find(':', i) + 1, nullptr); }; w = num("w"); e = num("e"); s = num("s"); n = num("n"); int c; uint16_t* q = stbi_load_16((f + "-h.png").c_str(), &nx, &ny, &c, 1); if (!q) die("cannot read " + f + "-h.png"); h.assign(q, q + (size_t)nx * ny); stbi_image_free(q); if (FILE* l = fopen((f + "-lake.png").c_str(), "rb")) { fclose(l); lake = Tex::load(f + "-lake.png", false, 1, false); lakes = true; } }
    float px(int i, int j) const { return h[(size_t)min(ny - 1, max(0, j)) * nx + min(nx - 1, max(0, i))] * .5f - 12000; }
    float at(float lon, float lat) const { const float u = (lon - w) / (e - w) * nx - .5f, v = (n - lat) / (n - s) * ny - .5f; const int i = floorf(u), j = floorf(v); const float a = u - i, b = v - j; auto c = [](float t, float* k) { k[0] = t * (-.5f + t * (1 - .5f * t)); k[1] = 1 + t * t * (-2.5f + 1.5f * t); k[2] = t * (.5f + t * (2 - 1.5f * t)); k[3] = t * t * (-.5f + .5f * t); }; float p[4], q[4], r = 0; c(a, p); c(b, q); for (int m = 0; m < 4; m++) for (int k = 0; k < 4; k++) r += px(i - 1 + k, j - 1 + m) * p[k] * q[m]; return r; }
    float in(float lon, float lat, float soft) const { return smooth(0, soft, min(min(lon - w, e - lon), min(lat - s, n - lat))); }
    /** Over 0 on a lake; in cells of the map from its shore. */
    float wet(float lon, float lat) const { if (!lakes) return -99; float q; lake.read((lon - w) / (e - w), (n - lat) / (n - s), 0, 0, &q); return (q * 255 - 128) / 6; } };
  struct All { Layer earth, lands, shore; All() { std::thread a([&] { earth.load("earth"); }), b([&] { lands.load("lands"); }); shore.load("shore"); a.join(); b.join(); } };
  inline const All& all() { static All A; return A; }
  /** Metres above the sea; `fine`: how many degrees one step of the shape is, so that nothing finer is asked for. */
  inline float metres(float lon, float lat, float fine) { const All& A = all(); const float a = fine < .03f ? A.shore.in(lon, lat, .12f) : 0; if (a >= 1) return A.shore.at(lon, lat); const float b = fine < .2f ? A.lands.in(lon, lat, 1.2f) : 0; float h = b < 1 ? A.earth.at(lon, lat) : 0; if (b > 0) h = mix(h, A.lands.at(lon, lat), b); if (a > 0) h = mix(h, A.shore.at(lon, lat), a); return h; }
  inline float lake(float lon, float lat) { const All& A = all(); return A.shore.in(lon, lat, .02f) > 0 ? A.shore.wet(lon, lat) : -99; }
  constexpr float DEAD = -392;                    // how high the Dead Sea stood in 1947
  /** East, north -> a direction. North is +y, 0 E lies toward +z, 90 E toward +x. */
  inline V3 dir(float lon, float lat) { const float a = rad(lon), b = rad(lat); return {cosf(b) * sinf(a), sinf(b), cosf(b) * cosf(a)}; }
  inline float lonOf(V3 d) { return atan2f(d.x, d.z) * 180 / PI; } inline float latOf(V3 d) { return asinf(clampf(d.y, -1, 1)) * 180 / PI; }
}

namespace rock {
  /** Lumps and broken faces of the stone, without anything fine: about 1. wild: 0 a ball, 1 a stone from the slope. */
  inline float base(V3 d, float wild = 1) { float r = 1.03f + wild * (.105f * gnoise(d * 1.15f + v3(4.3f)) + .050f * gnoise(d * 2.4f + v3(1.7f)) + .018f * gnoise(d * 5.2f + v3(2.9f))); if (wild <= 0) return r; static const vector<std::pair<V3, float>> F = [] { vector<std::pair<V3, float>> f; for (int i = 0; i < 11; i++) { const V3 h = hv(i, 623); const float z = 1 - 2 * (i + .5f) / 11, a = i * 2.39996f + 2.4f * h.x, q = sqrtf(1 - z * z); f.push_back({norm(V3{q * cosf(a), z + .5f * (h.y - .5f), q * sinf(a)}), .835f + .150f * h.z}); } return f; }(); float e = r; for (auto& f : F) { const float c = dot(d, f.first); if (c > .25f) e = smin(e, f.second / c * (1 + .030f * gnoise(d * 2.6f + f.first * 9.f) + .012f * gnoise(d * 7.f + f.first * 5.f)), .055f); } return mix(r, e, wild); }
  /** What the hammer of time has left: grain, pores, small chips. */
  inline float grain(V3 d, float step) { float s = .0075f * fbm(d * 6.f + v3(9), 4); if (step < .02f) s += .0032f * fbm(d * 26.f + v3(3), 4); if (step < .006f) { const float p = gnoise(d * 47.f + v3(11)); s -= .0050f * smooth(.38f, .62f, p) * smooth(-.1f, .4f, gnoise(d * 7.f)); s += .0011f * fbm(d * 95.f, 3); } return s; }
  /** How far a place of the map stands out. coast: the step at the shore, land and sea: one metre, all in radii. */
  struct Relief { float coast = .0085f, land = 5.6e-6f, sea = 1.5e-6f; float operator()(float m) const { return m > 0 ? coast * smooth(0, 60, m) + m * land : -coast * .35f * smooth(0, -300, m) + m * sea; } };
  /** A few cracks that run through it. */
  inline float crack(V3 d) { float s = 0; for (int i = 0; i < 3; i++) { const V3 h = hv(i, 631) - v3(.5f), n = norm(h); const float q = dot(d, n) - .22f * (i - 1) + .10f * gnoise(d * 2.3f + v3(i * 7.f)) + .025f * gnoise(d * 11.f + v3(i * 3.f)); s = max(s, (1 - smooth(.0015f, .0085f, fabsf(q))) * smooth(-.05f, .35f, gnoise(d * 1.7f + v3(40.f + i * 5)))); } return s; }
  inline float outer(V3 d, const Relief& L, float step, float wild = 1) { return base(d, wild) + L(world::metres(world::lonOf(d), world::latOf(d), step * 57)) + grain(d, step) * (.35f + .65f * wild) - .020f * wild * crack(d); }
  inline Mesh stone(int nu, int nv, float wild = 1, Relief L = Relief{.0050f, 4.2e-6f, .9e-6f}) { const float step = TAU / nu; Mesh m = sheet(nu, nv, [=](float u, float v) { const V3 d = world::dir(u * 360 - 180, 90 - v * 180); return d * outer(d, L, step, wild); }, [](V3, V3) { return M_ROCK; }); for (size_t i = 0; i < m.p.size(); i++) if (dot(m.n[i], m.p[i]) < 0 || !(dot(m.n[i], m.n[i]) > .5f)) m.n[i] = !(dot(m.n[i], m.n[i]) > .5f) ? norm(m.p[i]) : -m.n[i];
    for (int j = 0; j <= nv; j++) { const size_t a = (size_t)j * (nu + 1), b = a + nu; const V3 n = norm(m.n[a] + m.n[b]); m.n[a] = m.n[b] = n; } return m; }       // where the sheet closes, both ends look the same way
  /** Limestone. o: where on the stone (radius 1), size: how much of it one point of the picture covers. */
  inline void paint(V3 o, V3 n, float size, Skin& s, float show = 1) { const V3 d = norm(o); const float m = world::metres(world::lonOf(d), world::latOf(d), max(size * 57, .05f)), land = smooth(-60, 60, m);
    const float a = fbm(o * 2.1f, 4), b = fbm(o * 9.f + v3(5), 4), c = fbm(o * 3.3f + v3(21), 3); s.col = mix(hex(0xA99A80), hex(0xD9CCB2), sat(.5f + .55f * a + .30f * b)); s.col = mix(s.col, hex(0xB08B52), .55f * smooth(.10f, .62f, c)); s.col = mix(s.col, hex(0x6F675A), .50f * smooth(.22f, .60f, gnoise(o * 4.6f + v3(31)) + .35f * b));
    s.col = s.col * mix(1.f, mix(.60f, 1.13f, land), show); s.col = mix(s.col, hex(0xEFE8D8), .45f * show * smooth(2600, 4600, m)); s.col = s.col * (1 - .62f * crack(d));        /* the seas have a darker skin, the land is rubbed bright */
    const float near = 1 - smooth(.0012f, .010f, size); if (near > 0) { const float p = gnoise(o * 47.f + v3(11)); s.col = s.col * (1 - .42f * near * smooth(.36f, .62f, p) * smooth(-.1f, .4f, gnoise(o * 7.f))); s.col = s.col * (1 + .10f * near * gnoise(o * 130.f)); }
    s.rough = mix(.62f, .92f, land); s.spec = .8f; const float f = 1 - smooth(.0006f, .006f, size); s.n = f > 0 ? stuff::rough(o * 70.f, n, .12f, .20f * f, [](V3 q) { return fbm(q, 4); }) : n; }
}
