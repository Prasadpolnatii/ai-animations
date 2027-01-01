// What every set of the film is built with: shapes kept on disk, wide sheets of ground and water, the night sky and the real Moon.
#pragma once
#include "develop.h"

// ---- time ----
inline std::unordered_map<string, float>& marks() { static std::unordered_map<string, float> m; return m; }
inline float at(const char* k) { auto i = marks().find(k); if (i == marks().end()) die(string("no such moment: ") + k); return i->second; }
inline vector<uint8_t> bytes(const string& f) { FILE* i = fopen(f.c_str(), "rb"); if (!i) die("cannot read " + f); fseek(i, 0, SEEK_END); vector<uint8_t> v(ftell(i)); rewind(i); if (fread(v.data(), 1, v.size(), i) != v.size()) die("cannot read " + f); fclose(i); return v; }
// The film runs at the speed of the narrator ("marks" in src/score.json). Everything in this folder is written for the clock of the stage, on which the
// scenes were directed ("stage"): at() asks that one. Between two marks the stage runs a little faster or slower than the film; its speed never jumps.
struct Clocks { vector<float> x, y, m; };
inline Clocks& clocks() { static Clocks c; return c; }
/** What the stage clock shows at second t of the film (monotone cubic, the same as in audio/clock.py). */
inline float stage(float t) { const Clocks& c = clocks(); const int n = c.x.size(); if (n < 2) return t; if (t <= c.x[0]) return c.y[0] + c.m[0] * (t - c.x[0]); if (t >= c.x[n - 1]) return c.y[n - 1] + c.m[n - 1] * (t - c.x[n - 1]); const int i = min(n - 2, max(0, (int)(std::upper_bound(c.x.begin(), c.x.end(), t) - c.x.begin()) - 1)); const float h = c.x[i + 1] - c.x[i], u = (t - c.x[i]) / h, v = 1 - u; return c.y[i] * (1 + 2 * u) * v * v + c.m[i] * h * u * v * v + c.y[i + 1] * u * u * (3 - 2 * u) - c.m[i + 1] * h * u * u * v; }
/** When a moment of the stage is seen in the film. */
inline float film(float s) { const Clocks& c = clocks(); if (c.x.size() < 2) return s; float a = c.x[0] - 5, b = c.x.back() + 5; for (int i = 0; i < 40; i++) { const float m = (a + b) * .5f; (stage(m) < s ? a : b) = m; } return (a + b) * .5f; }
inline void loadScore(const string& f) { auto b = bytes(f); string s(b.begin(), b.end()); auto read = [&](const char* name) { std::unordered_map<string, float> out; const size_t a = s.find(string("\"") + name + "\""); if (a == string::npos) return out; const size_t e = s.find('}', a); for (size_t p = s.find('{', a); p < e;) { size_t q = s.find('"', p + 1); if (q == string::npos || q > e) break; size_t r = s.find('"', q + 1), c = s.find(':', r); out[s.substr(q + 1, r - q - 1)] = strtof(s.c_str() + c + 1, nullptr); p = s.find_first_of(",}", c); } return out; };
  const auto seen = read("marks"); const auto staged = read("stage"); if (staged.empty()) { marks() = seen; return; } marks() = staged; vector<std::pair<float, float>> k; for (auto& q : seen) { auto i = staged.find(q.first); if (i != staged.end()) k.push_back({q.second, i->second}); } std::sort(k.begin(), k.end()); Clocks& c = clocks(); for (auto& q : k) { c.x.push_back(q.first); c.y.push_back(q.second); } const int n = k.size(); c.m.resize(n); auto h = [&](int i) { return c.x[i + 1] - c.x[i]; }; auto d = [&](int i) { return (c.y[i + 1] - c.y[i]) / h(i); }; c.m[0] = d(0); c.m[n - 1] = d(n - 2); for (int i = 1; i < n - 1; i++) { const float a_ = 2 * h(i) + h(i - 1), b_ = h(i) + 2 * h(i - 1); c.m[i] = (a_ + b_) / (a_ / d(i - 1) + b_ / d(i)); } }
/** 0 to 1 between two times, without a jerk at either end. */
inline float go(float t, float a, float b) { float x = sat((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); }
inline float bump(float t, float a, float b, float c, float d) { return ramp(t, a, b) * (1 - ramp(t, c, d)); }
/** A smooth way through points given with their times. */
struct Track { struct K { float t; V3 p; }; vector<K> k; V3 operator()(float t) const { if (t <= k[0].t) return k[0].p; if (t >= k.back().t) return k.back().p; size_t i = 0; while (t > k[i + 1].t) i++; auto tan = [&](size_t j) { return j == 0 || j + 1 == k.size() ? V3{} : (k[j + 1].p - k[j - 1].p) / (k[j + 1].t - k[j - 1].t); }; float h = k[i + 1].t - k[i].t, x = (t - k[i].t) / h, x2 = x * x, x3 = x2 * x; return k[i].p * (2 * x3 - 3 * x2 + 1) + tan(i) * (h * (x3 - 2 * x2 + x)) + k[i + 1].p * (3 * x2 - 2 * x3) + tan(i + 1) * (h * (x3 - x2)); } };

// ---- what a surface can be made of ----
enum Mat : uint8_t { M_DUST, M_EARTH, M_MOON, M_WATER, M_WALL, M_FOAM, M_SAND, M_ROCK, M_SOIL, M_CLOTH, M_CLOTH2, M_SKIN, M_HAIR, M_WOOD, M_BARK, M_LEAF, M_STONE, M_PLASTER, M_METAL, M_GOLD, M_ICE, M_FLAME, M_WOOL, M_DOOR, M_GRASS, M_CLOUD, M_BLACK, M_FOIL, M_ROPE, M_LINEN,
  M_SILK, M_CORD, M_GOLDCORD, M_WEAVE, M_PICTURE, M_STEEL, M_PETAL, M_STEM, M_PAPER, M_ALAB, M_OIL, M_SILVER, M_SAIL, M_PLANK, M_SNOW, M_DUNE, M_GLASS, M_CAMEL, M_VELVET, M_HAND, M_GLAZE, M_BRICK, M_MORTAR, M_ASPHALT, M_CLAYB, M_CARVED, M_ROBE, M_BRONZE, M_TILE, M_MUD, M_PALM, M_WINE, M_DARKSTONE, M_FACE, M_EYE, M_STRAND, M_TOOTH, M_BIRCH };

/** One picture's worth of everything that is not in the world itself. */
struct Shot { int bounces = 0; float more = 1; Cam cam, was; Haze haze; Grade g; vector<Spark> sparks; bool jump = false; std::function<void(Film&, const Cam&)> after; std::function<V3(V3, V3, float)> mist; };
struct Set {
  World w; std::unordered_map<string, std::unique_ptr<Model>> kept; string cache; float detail = 1; static inline string maps = "assets/map"; static inline float fine = 1; static inline bool blind = false; static inline int picture = 0; /* the number of this picture, twice (and one more for the second scene of a dissolve) */         // blind: only the camera is asked for       // fine: under 1 in 4K, where people close to the lens get smaller triangles
  static string close(const string& name) { return fine < 1 ? name + "-close" : name; }
  virtual ~Set() { for (auto& k : kept) if (k.second && k.second->sc) rtcReleaseScene(k.second->sc); }
  virtual void build() = 0; virtual void show(float t, float shutter, Shot& s) = 0;
  Model& model(const string& name, std::function<Mesh()> make) { auto& m = kept[name]; if (m) return *m; m = std::make_unique<Model>(); string f = cache + "/" + name + ".mesh"; if (cache.empty() || !m->m.load(f)) { m->m = make(); if (!cache.empty()) m->m.save(f); } w.ready(*m); return *m; }
  /** Several shapes made at the same time, those that are not there yet. */
  void together(vector<std::pair<string, std::function<Mesh()>>> jobs) { vector<std::pair<string, std::function<Mesh()>>> todo; for (auto& j : jobs) { if (kept.count(j.first)) continue; if (FILE* f = cache.empty() ? nullptr : fopen((cache + "/" + j.first + ".mesh").c_str(), "rb")) { fclose(f); model(j.first, j.second); } else todo.push_back(j); } if (todo.empty()) return; vector<Mesh> out(todo.size()); parfor(todo.size(), [&](int i) { out[i] = todo[i].second(); }); for (size_t i = 0; i < todo.size(); i++) model(todo[i].first, [&] { return std::move(out[i]); }); }
  /** Threads: kept, or new in every picture. */
  Model& threads(const string& name, std::function<void(Threads&)> make) { auto& m = kept[name]; if (m) return *m; m = std::make_unique<Model>(); make(m->h); w.ready(*m); return *m; }
  Model& freshThreads(const string& name, std::function<void(Threads&)> make) { auto& m = kept[name]; if (!m) m = std::make_unique<Model>(); if (m->sc) { rtcReleaseScene(m->sc); m->sc = nullptr; } vector<V4> old = m->h.p; make(m->h); m->hwas.clear(); if (m->stamp == picture - 2 && old.size() == m->h.p.size()) m->hwas = std::move(old); m->stamp = picture; if (m->h.size()) w.ready(*m, RTC_BUILD_QUALITY_LOW); return *m; }
  /** A shape that is new in every picture. */
  Model& fresh(const string& name, Mesh&& mesh) { auto& m = kept[name]; if (!m) m = std::make_unique<Model>(); if (m->sc) { rtcReleaseScene(m->sc); m->sc = nullptr; } m->was.clear(); if (m->stamp == picture - 2 && m->m.p.size() == mesh.p.size() && m->m.idx.size() == mesh.idx.size()) m->was = std::move(m->m.p); m->stamp = picture; m->m = std::move(mesh); w.ready(*m, RTC_BUILD_QUALITY_LOW); return *m; }
  Thing& put(const Model& g, const Xf& x, int skin = 0, uint32_t seed = 0) { Thing t; t.g = &g; if (g.seen != picture) { if (g.seen == picture - 2) std::swap(g.earlier, g.here); else g.earlier.clear(); g.here.clear(); g.seen = picture; } if (g.here.size() < 5) { t.nth = (uint8_t)g.here.size(); g.here.push_back({x, x}); } t.a = t.b = x; t.skin = skin; t.seed = seed; w.things.push_back(t); return w.things.back(); }
  Thing& move(const Model& g, const Xf& a, const Xf& b, int skin = 0, uint32_t seed = 0) { Thing& t = put(g, b, skin, seed); t.a = a; t.moves = true; if (t.nth < g.here.size()) g.here[t.nth].first = a; return t; }
  /** While trying things out: a free camera from outside. */
  static bool freely(Shot& s) { const char* e = getenv("LENS_LOOK"); if (!e) return false; float v[8] = {0, 1, 5, 0, 1, 0, 45, 0}; sscanf(e, "%f,%f,%f,%f,%f,%f,%f,%f", v, v + 1, v + 2, v + 3, v + 4, v + 5, v + 6, v + 7); s.cam.look({v[0], v[1], v[2]}, {v[3], v[4], v[5]}, v[6]); s.cam.lens = v[7]; s.cam.focus = len(V3{v[3] - v[0], v[4] - v[1], v[5] - v[2]}); s.was = s.cam; return true; }
  void clear() { w.things.clear(); w.lamps.clear(); w.suns.clear(); w.panels.clear(); }
};

// ---- sheets ----
/** A piece of ground or water: `f` turns (u, v) in 0..1 into a point. */
inline Mesh sheet(int nx, int ny, std::function<V3(float, float)> f, std::function<uint8_t(V3, V3)> mat, std::function<uint8_t(V3)> tone = {}) {
  Mesh m; const size_t N = (size_t)(nx + 1) * (ny + 1); m.p.resize(N); m.n.resize(N); m.mat.resize(N); m.tone.assign(N, 128); parfor(ny + 1, [&](int j) { for (int i = 0; i <= nx; i++) m.p[(size_t)j * (nx + 1) + i] = f((float)i / nx, (float)j / ny); }, 8);
  parfor(ny + 1, [&](int j) { for (int i = 0; i <= nx; i++) { auto P = [&](int a, int b) { return m.p[(size_t)min(ny, max(0, b)) * (nx + 1) + min(nx, max(0, a))]; }; V3 n = norm(cross(P(i, j + 1) - P(i, j - 1), P(i + 1, j) - P(i - 1, j))); size_t k = (size_t)j * (nx + 1) + i; m.n[k] = n; m.mat[k] = mat(m.p[k], n); if (tone) m.tone[k] = tone(m.p[k]); } }, 8);
  m.idx.resize((size_t)nx * ny * 6); parfor(ny, [&](int j) { for (int i = 0; i < nx; i++) { uint32_t a = (uint32_t)j * (nx + 1) + i, *q = &m.idx[((size_t)j * nx + i) * 6]; const uint32_t b = a + 1, c = a + nx + 1, d = c + 1; const bool turn = dot(m.n[a], m.n[d]) > dot(m.n[b], m.n[c]) + 1e-4f;        /* each square is folded along the edge of the relief, not across it: no saw teeth */ q[0] = a; q[1] = c; q[2] = turn ? d : b; q[3] = turn ? a : b; q[4] = turn ? d : c; q[5] = turn ? b : d; } }, 16); return m; }
/** Spreads steps so that they are finest round `c`: k = 0 even, larger = tighter. x in 0..1 -> 0..1. */
inline float gather(float x, float c, float k) { auto s = [&](float v) { return asinhf(v * k); }; if (k < 1e-3f) return x; float a = s(-c), b = s(1 - c); return c + sinhf(mix(a, b, x)) / k; }
inline Mesh shape(Field f, Box b, float h, std::function<uint8_t(V3)> mat) { Sculpt s; s.add(b, f); s.skinReach = .02f; s.look = [mat](V3 p, V3) { return std::pair<uint8_t, uint8_t>{mat(p), 128}; }; return s.mesh(b, h); }
/** A ball of triangles, points outward. */
inline Mesh ball(int nu, int nv, std::function<float(V3)> r, uint8_t mat) { Mesh m = sheet(nu, nv, [&](float u, float v) { float a = v * PI, b = u * TAU; V3 d{sinf(a) * sinf(b), cosf(a), sinf(a) * cosf(b)}; return d * r(d); }, [=](V3, V3) { return mat; }); for (size_t i = 0; i < m.p.size(); i++) if (dot(m.n[i], m.p[i]) < 0 || !(dot(m.n[i], m.n[i]) > .5f)) m.n[i] = norm(m.p[i]); return m; }
inline void boxInto(Mesh& m, const Xf& x, V3 h, uint8_t mat, uint8_t tone = 128) { for (int f = 0; f < 6; f++) { int a = f >> 1; float s = f & 1 ? 1 : -1; V3 n{}, u{}, v{}; (&n.x)[a] = s; (&u.x)[(a + 1) % 3] = 1; (&v.x)[(a + 2) % 3] = s; uint32_t o = m.p.size(); for (int k = 0; k < 4; k++) { V3 q = n + u * (k & 1 ? 1.f : -1.f) + v * (k & 2 ? 1.f : -1.f); m.add(x.pt(q * h), x.nrm(n), mat, tone); } m.tri(o, o + 1, o + 2); m.tri(o + 1, o + 3, o + 2); } }

// ---- the sky ----
struct Heaven {
  Tex moon; vector<std::pair<V3, V3>> stars;             // direction, colour
  void load(const string& maps) { if (stars.empty()) { if (FILE* f = fopen((maps + "/moon-col.jpg").c_str(), "rb")) { fclose(f); moon = Tex::load(maps + "/moon-col.jpg", true, 3); } for (int i = 0; i < 9000; i++) { V3 h = hv(i, 77); float z = h.x * 2 - 1, a = h.y * TAU, r = sqrtf(1 - z * z); V3 d{r * cosf(a), z, r * sinf(a)}; float band = dot(d, norm({.35f, .55f, .76f})); if (h.z > .45f + .75f * expf(-band * band * 14)) continue; float m = powf(hf(i, 5), 7), c = hf(i, 9); stars.push_back({d, mix(V3{1, .86f, .72f}, V3{.74f, .86f, 1}, c) * (.10f + 2.6f * m)}); } } }
  /** Stars as specks at the end of the world; they draw streaks when the camera turns. */
  void light(Shot& s, float power, float floor = -.02f, float far = 3.9e5f) const { if (power <= 0) return; const float fov = s.cam.th * 1.25f; for (auto& q : stars) { if (q.first.y < floor) continue; float c = dot(q.first, s.cam.f); if (c < .2f || sqrtf(max(0.f, 1 - c * c)) / c > fov * 1.2f) continue; s.sparks.push_back({s.cam.p + q.first * far, s.was.p + q.first * far, q.second * (power * smooth(floor, floor + .12f, q.first.y)), far * 2 * s.cam.th * .00034f * (.8f + .7f * sat(lum(q.second)))}); } }
  /** The Moon itself, face on: 0 outside its disc. `bite`: how far the Earth's shadow has moved over it (0 none, 1 half). */
  V3 disc(V3 d, V3 to, float size, float& cover, float bite = 0, float tilt = .5f, float phase = 1) const { cover = 0; V3 e = d - to * dot(d, to); if (dot(d, to) < 0) return {}; float r = len(e) / size; if (r > 1.02f) return {}; V3 up = norm(V3{0, 1, 0} - to * to.y), right = cross(to, up); float x0 = dot(e, right) / size, y0 = dot(e, up) / size, c = cosf(tilt), s = sinf(tilt), x = x0 * c + y0 * s, y = y0 * c - x0 * s; cover = 1 - smooth(.985f, 1.015f, r); float z = sqrtf(max(0.f, 1 - r * r)), lat = asinf(clampf(y, -1, 1)), lon = atan2f(x, z); float t[3]; if (!moon.m.empty()) moon.read(lon / TAU + .5f, .5f - lat / PI, 1.2f, .5f, t); else { const float g = .52f + .30f * fbm({x * 1.7f, y * 1.7f, z * 1.7f + 4}, 4); t[0] = t[1] = g; t[2] = g * .96f; } V3 col = V3{t[0], t[1], t[2]} * (1.9f * (.80f + .20f * z)); if (phase < .999f) { const float w = phase < 0 ? 1 : 0, half = acosf(clampf(2 * fabsf(phase) - 1, -1, 1)); (void)w; const float sx = (phase < 0 ? -1.f : 1.f) * sinf(half), sz = cosf(half), l = x0 * sx + z * sz; const float lit = smooth(-.03f, .20f, l); col = col * (.35f + .65f * lit); cover *= smooth(0, .25f, lit); } if (bite > 0) { float q = hypotf(x0 - (2.35f - 1.6f * bite), y0 + 1.15f) / 2.05f, dark = 1 - smooth(.93f, 1.03f, q); col = mix(col, col * V3{.16f, .075f, .045f}, dark); } return col; }
};
inline Heaven& heaven() { static Heaven h; return h; }
/** Colour of a night or day sky between horizon and zenith. */
inline V3 dome(V3 d, V3 low, V3 high, float bend = .45f) { return mix(low, high, powf(sat(d.y), bend)); }

namespace stuff {
  inline V3 warp(V3 p, float a) { return p + V3{gnoise(p * .7f + v3(3)), gnoise(p * .7f + v3(17)), gnoise(p * .7f + v3(31))} * a; }
  inline float vein(V3 p, float sharp) { return expf(-fabsf(gnoise(p) + .5f * gnoise(p * 2.1f + v3(5))) * sharp); }
  /** Tilts a normal by the slope of a height field given as a function, `e` apart. */
  template <class F> inline V3 rough(V3 p, V3 n, float e, float amount, F f) { float h = f(p); V3 g{f(p + V3{e, 0, 0}) - h, f(p + V3{0, e, 0}) - h, f(p + V3{0, 0, e}) - h}; g = g / e; g -= n * dot(g, n); return norm(n - g * amount); }
}
