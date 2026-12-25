// The real planet: satellite colour, measured heights, sea, cloud, air, and the routes across it.
// Metres, centred on whichever place a scene is about: x east, y up, z south.
#pragma once
#include "lens.h"

constexpr double RE = 6371008.8;
struct LL { double lat, lon; };
inline double mercX(double lon) { return (lon + 180) / 360; }
inline double mercY(double lat) { double s = sin(lat * M_PI / 180); return .5 - log((1 + s) / (1 - s)) / (4 * M_PI); }
inline LL unmerc(double X, double Y) { return {atan(sinh(M_PI * (1 - 2 * Y))) * 180 / M_PI, X * 360 - 180}; }

struct Way {     // a route: evenly spaced points, and a picture of how close every spot on the "levant" map is to it
  vector<LL> ll; vector<V3> p; Tex near;
};
struct Lit { const Way* way; float head, tail, power; V3 col; };        // the part of a route that shines: from `tail` to `head`, shares of its length

struct Globe {
  struct Layer { string name; double x0, x1, y0, y1; Tex col, rel, wat; vector<float> h; int hw = 0, hh = 0; float soft; double cell;
    bool holds(double X, double Y, double in) const { double x = (X - x0) / (x1 - x0), y = (Y - y0) / (y1 - y0); return x > in && x < 1 - in && y > in && y < 1 - in; } };
  string dir; std::unordered_map<string, std::unique_ptr<Layer>> kept; vector<const Layer*> lv; const Layer* waysOn = nullptr; Tex all, allRel, allWat, med, cloud; std::unordered_map<string, Way> ways;
  double E[3], U[3], N[3], ground = 0; float exag = 1; std::function<float(V3)> press;                                                                    // press: how far to push the land down, where a scene has a finer piece of its own
  /** Puts the middle of the scene somewhere; y = 0 is `metres` above the sea. */
  void centre(LL p, double metres) { double a = p.lat * M_PI / 180, o = p.lon * M_PI / 180; E[0] = -sin(o); E[1] = cos(o); E[2] = 0; U[0] = cos(a) * cos(o); U[1] = cos(a) * sin(o); U[2] = sin(a); N[0] = -sin(a) * cos(o); N[1] = -sin(a) * sin(o); N[2] = cos(a); ground = metres; }
  V3 at(LL p, double up) const { double a = p.lat * M_PI / 180, o = p.lon * M_PI / 180, r = RE + up, d[3] = {cos(a) * cos(o) * r, cos(a) * sin(o) * r, sin(a) * r}; auto k = [&](const double* b) { return d[0] * b[0] + d[1] * b[1] + d[2] * b[2]; }; return {(float)k(E), (float)(k(U) - RE - ground), (float)-k(N)}; }
  LL where(V3 p, double* height = nullptr) const { double x = p.x, y = p.y + RE + ground, z = -p.z, d[3]; for (int i = 0; i < 3; i++) d[i] = E[i] * x + U[i] * y + N[i] * z; double r = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); if (height) *height = r - RE; return {asin(d[2] / r) * 180 / M_PI, atan2(d[1], d[0]) * 180 / M_PI}; }
  V3 up(V3 p) const { return norm({p.x, (float)(p.y + RE + ground), p.z}); }
  void frame(V3 p, V3& u, V3& e, V3& n) const { u = up(p); V3 axis{0, (float)U[2], (float)-N[2]}; e = norm(cross(axis, u)); n = cross(u, e); }
  float height(LL p) const { double X = mercX(p.lon), Y = mercY(p.lat); float best = 0; bool got = false; for (auto* l : lv) { double u = (X - l->x0) / (l->x1 - l->x0), v = (Y - l->y0) / (l->y1 - l->y0); if (u < 0 || v < 0 || u > 1 || v > 1) continue; float x = clampf(u * l->hw - .5f, 0, l->hw - 1.001f), y = clampf(v * l->hh - .5f, 0, l->hh - 1.001f); int i = x, j = y; float a = x - i, b = y - j; const float* q = &l->h[(size_t)j * l->hw + i]; float h = mix(mix(q[0], q[1], a), mix(q[l->hw], q[l->hw + 1], a), b); float edge = min(min(u, 1 - u), min(v, 1 - v)), w = smooth(0, l->soft, edge); best = got ? mix(best, h, w) : h * smooth(0, .04f, edge); got = true; } return best; }
  /** On the ground at a place (with this scene's exaggeration), `lift` metres up. */
  V3 on(LL p, float lift = 0) const { return at(p, height(p) * exag + lift); }

  const Layer* layer(const string& n) const { auto i = kept.find(n); if (i == kept.end()) die("map " + n + " is not loaded"); return i->second.get(); }
  void load(const string& d) {
    dir = d; all = Tex::load(dir + "/earth-8k.jpg", true); med = Tex::load(dir + "/earth-europe-mena.jpg", true, 3, false); allRel = Tex::load(dir + "/globe-rel.jpg", false); allWat = Tex::load(dir + "/globe-wat.png", false, 1); cloud = Tex::load(dir + "/clouds.jpg", false, 1); }
  /** Chooses the maps a scene needs, wide ones first. */
  void use(const vector<string>& names) {
    vector<string> fresh; for (auto& n : names) if (!kept.count(n)) { fresh.push_back(n); kept[n] = std::make_unique<Layer>(); }
    parfor(fresh.size(), [&](int i) { Layer& l = *kept[fresh[i]]; l.name = fresh[i]; string base = dir + "/" + l.name; FILE* f = fopen((base + ".json").c_str(), "r"); if (!f) die("no map " + l.name); char b[600]; size_t n = fread(b, 1, 599, f); b[n] = 0; fclose(f); auto num = [&](const char* k) { const char* p = strstr(b, (string("\"") + k + "\"").c_str()); return atof(strchr(p, ':') + 1); }; l.x0 = num("x0"); l.x1 = num("x1"); l.y0 = num("y0"); l.y1 = num("y1"); l.hw = num("hw"); l.hh = num("hh"); l.cell = num("cell"); l.soft = l.name == "region" ? .06f : l.name == "sinai" || l.name == "canaan" ? .05f : .12f;
      l.h.resize((size_t)l.hw * l.hh); f = fopen((base + ".hgt").c_str(), "rb"); if (!f || fread(l.h.data(), 4, l.h.size(), f) != l.h.size()) die("short heights in " + l.name); fclose(f); l.col = Tex::load(base + "-col.jpg", true, 3, false); l.rel = Tex::load(base + "-rel.jpg", false, 3, false); l.wat = Tex::load(base + "-wat.png", false, 1, false); });
    lv.clear(); waysOn = nullptr; deep = nullptr; for (auto& n : names) { lv.push_back(kept[n].get()); if (n == "world") waysOn = lv.back(); if (n == "gulf") deep = lv.back(); } if (deep && bed.empty()) { bed.resize(deep->h.size()); FILE* f = fopen((dir + "/gulf.flo").c_str(), "rb"); if (!f || fread(bed.data(), 4, bed.size(), f) != bed.size()) die("no sea floor"); fclose(f); net = Tex::load(dir + "/gulf-net.png", false, 3, false); } }
  // ---- the floor of the Gulf ----
  const Layer* deep = nullptr; vector<float> bed; Tex net, dry; static constexpr float DEEP = 62;      // the Gulf is a very shallow dish: shown this many times deeper than it is
  /** Metres above today's sea; below 0 is sea floor. */
  float bedAt(LL p) const { if (!deep) return 1; float u = (mercX(p.lon) - deep->x0) / (deep->x1 - deep->x0), v = (mercY(p.lat) - deep->y0) / (deep->y1 - deep->y0); if (u < 0 || v < 0 || u > 1 || v > 1) return 1; float x = clampf(u * deep->hw - .5f, 0, deep->hw - 1.001f), y = clampf(v * deep->hh - .5f, 0, deep->hh - 1.001f); int i = x, j = y; float a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const float* q = &bed[(size_t)j * deep->hw + i]; return mix(mix(q[0], q[1], a), mix(q[deep->hw], q[deep->hw + 1], a), b); }
  /** The Gulf's own piece of the map: land as elsewhere, and the sea floor laid bare under the water. */
  Mesh basin(int nx, int ny) const { const Layer* l = deep; Mesh m = grid(nx, ny, [=, this](float u, float v) { double X = u * (l->x1 - l->x0) + l->x0, Y = v * (l->y1 - l->y0) + l->y0; LL p = unmerc(X, Y); float b = bedAt(p), edge = min(min(u, 1 - u), min(v, 1 - v)), h = b < 0 ? -min(105.f, -b) * DEEP : max(height(p), .3f) * exag; if (b < 0) { V3 q = at(p, 0); h += min(1.f, -b / 6) * (260 * fbm({q.x / 21000, 1, q.z / 21000}, 3) + 90 * fbm({q.x / 5200, 2, q.z / 5200}, 3)); h = min(h, -20.f); } if (edge < .001f) h -= 900; return at(p, h); }, nullptr); std::fill(m.mat.begin(), m.mat.end(), M_FLOOR); return m; }
  /** Its water, as a sheet that can sink. */
  Mesh sheet(int nx, int ny) const { const Layer* l = deep; Mesh m = grid(nx, ny, [=, this](float u, float v) { return at(unmerc(u * (l->x1 - l->x0) + l->x0, v * (l->y1 - l->y0) + l->y0), -6); }, [this](V3 p) { return bedAt(where(p)) > 0; }); std::fill(m.mat.begin(), m.mat.end(), M_SEA); return m; }
  /** A route, laid on the ground of the present scene. */
  const Way& way(const string& n) { Way& w = ways[n]; if (w.ll.empty()) { FILE* f = fopen((dir + "/way-" + n + ".f64").c_str(), "rb"); if (!f) die("no route " + n); double q[2]; while (fread(q, 8, 2, f) == 2) w.ll.push_back({q[0], q[1]}); fclose(f); w.near = Tex::load(dir + "/way-" + n + ".png", false, 3, false); } if (w.p.empty()) { w.p.resize(w.ll.size()); parfor(w.p.size(), [&](int i) { w.p[i] = on(w.ll[i]); }, 64); } return w; }
  void unlay() { for (auto& w : ways) w.second.p.clear(); }
  V3 along(const Way& w, float s, float lift = 0) const { float x = sat(s) * (w.p.size() - 1); int i = min((int)x, (int)w.p.size() - 2); V3 p = mix(w.p[i], w.p[i + 1], x - i); return p + up(p) * lift; }

  // ---- meshes ----
  Mesh grid(int nx, int ny, std::function<V3(float, float)> f, std::function<bool(V3)> skip) const { Mesh m; vector<V3> P((size_t)(nx + 1) * (ny + 1)); parfor(ny + 1, [&](int j) { for (int i = 0; i <= nx; i++) P[(size_t)j * (nx + 1) + i] = f((float)i / nx, (float)j / ny); }); m.n.resize(P.size()); m.mat.assign(P.size(), M_EARTH); m.tone.assign(P.size(), 128); vector<uint8_t> out(P.size()); parfor(ny + 1, [&](int j) { for (int i = 0; i <= nx; i++) { auto q = [&](int a, int b) { return P[(size_t)min(ny, max(0, b)) * (nx + 1) + min(nx, max(0, a))]; }; V3 g = cross(q(i, j + 1) - q(i, j - 1), q(i + 1, j) - q(i - 1, j)); size_t k = (size_t)j * (nx + 1) + i; m.n[k] = dot(g, up(q(i, j))) < 0 ? norm(-g) : norm(g); out[k] = skip && skip(P[k]); } });
    m.p = std::move(P); m.idx.reserve((size_t)nx * ny * 6); for (int j = 0; j < ny; j++) for (int i = 0; i < nx; i++) { uint32_t a = (uint32_t)j * (nx + 1) + i; if (out[a] && out[a + 1] && out[a + nx + 1] && out[a + nx + 2]) continue; m.tri(a, a + nx + 1, a + 1); m.tri(a + 1, a + nx + 1, a + nx + 2); } return m; }
  /** The rest of the planet, with a hole where the widest map lies. */
  Mesh ball() const { auto in = [this](V3 p) { LL q = where(p); return lv[0]->holds(mercX(q.lon), mercY(q.lat), .02); }; return grid(720, 420, [&](float u, float v) { double a = v * v * v * M_PI * .9999, r = RE - 160 * smooth(0, .2f, v) - 500 * smooth(.6f, 1, v), t = u * TAU; double s = sin(a), c = cos(a); return V3{(float)(r * s * sin(t)), (float)(r * c - RE - ground), (float)(-r * s * cos(t))}; }, in); }
  /** One map as a piece of land, leaving out the part a finer map covers. `craggy` adds broken rock, in metres, where the real slopes are steep. */
  Mesh patch(const string& name, int nx, int ny, const vector<string>& inner = {}, float craggy = 0) const { const Layer* l = nullptr; vector<const Layer*> k; for (auto* q : lv) { if (q->name == name) l = q; if (std::find(inner.begin(), inner.end(), q->name) != inner.end()) k.push_back(q); } if (!l) die("no patch " + name); auto skip = [=, this](V3 p) { LL q = where(p); for (auto* i : k) if (i->holds(mercX(q.lon), mercY(q.lat), .012)) return true; return false; };
    double step = (l->y1 - l->y0) / ny; return grid(nx, ny, [=, this](float u, float v) { double X = u * (l->x1 - l->x0) + l->x0, Y = v * (l->y1 - l->y0) + l->y0; LL p = unmerc(X, Y); float h = height(p), edge = min(min(u, 1 - u), min(v, 1 - v));
      if (craggy > 0) { LL a = unmerc(X + step * 2, Y), b = unmerc(X, Y + step * 2); double m = 2 * M_PI * RE * cos(p.lat * M_PI / 180) * step * 2; float steep = smooth(.22f, .75f, hypotf(height(a) - h, height(b) - h) / m); if (steep > 0) { V3 q = at(p, h), w{q.x, 0, q.z}; float ridge = 0, am = 1, fq = 1 / 330.f; for (int o = 0; o < 6; o++) { float n = 1 - fabsf(gnoise(w * fq + v3(o * 7.f))) * 2; ridge += am * n * n; am *= .5f; fq *= 2.07f; } h += (ridge - .75f) * craggy * steep * smooth(.0f, .06f, edge); } }
      if (edge < .001f) h -= 900 / exag; V3 q = at(p, h * exag); if (press) q.y -= press(q); return q; }, skip); }

  // ---- surface ----
  struct Ground { V3 col; float east, north, open, wet, sure = 1; };      // wet: water, and how deep; sure: how much of its colour to use
  Ground read(LL p, float size, float dither) const {
    Ground g{}; double X = mercX(p.lon), Y = mercY(p.lat); float c[3], r[3], w[3]; float u = p.lon / 360 + .5, v = .5 - p.lat / 180; float eq = size / 4891.f; all.read(u, v, all.lod(eq), dither, c); allRel.read(u, v, allRel.lod(eq * allRel.m[0].w / 8192.f), dither, r); allWat.read(u, v, allWat.lod(eq), dither, w);
    float a = (p.lon + 30) / 90, b = (72 - p.lat) / 74; if (a > 0 && a < 1 && b > 0 && b < 1) { float m[3]; med.read(a, b, med.lod(size / 1850.f), dither, m); float k = smooth(0, .02f, min(min(a, 1 - a), min(b, 1 - b))); for (int i = 0; i < 3; i++) c[i] = mix(c[i], m[i], k); }
    float shore[3]; allWat.read(u, v, allWat.lod(30000 / 4891.f), .5f, shore); const float known = smooth(.004f, .03f, shore[0]), depth = mix(.45f, max(w[0], .08f), known), open = smooth(.2f, .4f, w[0]);   // the sea keeps its measured depth; lakes the globe does not know get one
    // the close satellite pictures take the broad colour of the wide one, so no patch shows from high up
    V3 match{1, 1, 1}; { const Layer& l = *lv[0]; float x = (X - l.x0) / (l.x1 - l.x0), y = (Y - l.y0) / (l.y1 - l.y0); if (x > 0 && y > 0 && x < 1 && y < 1 && a > 0 && a < 1 && b > 0 && b < 1) { float far[3], near[3]; med.read(a, b, med.lod(16000 / 1850.f), .5f, far); l.col.read(x, y, l.col.lod(16000 / (float)l.cell), .5f, near); for (int i = 0; i < 3; i++) (&match.x)[i] = clampf((far[i] + .01f) / (near[i] + .01f), .45f, 1.7f); } }
    for (auto* q : lv) { const Layer& l = *q; float x = (X - l.x0) / (l.x1 - l.x0), y = (Y - l.y0) / (l.y1 - l.y0); if (x < 0 || y < 0 || x > 1 || y > 1) continue; float k = smooth(0, l.soft, min(min(x, 1 - x), min(y, 1 - y))); if (q != lv[0] && size > l.cell * 24) continue; float m[3], n[3], t[1]; float lod = l.col.lod(size / (float)l.cell); l.col.read(x, y, lod, dither, m); l.rel.read(x, y, lod, dither, n); l.wat.read(x, y, lod, dither, t); for (int i = 0; i < 3; i++) { c[i] = mix(c[i], m[i] * (&match.x)[i], k); r[i] = mix(r[i], n[i], k); } bool outer = q == lv[0]; w[0] = mix(w[0], max(t[0], outer ? open : 0.f) * depth, outer ? mix(1.f, k, known) : k); if (outer) g.sure = mix(k, 1.f, known); }      // a lake cut by the edge of the map fades into the wide picture; its edge is no shore
    g.col = {c[0], c[1], c[2]}; auto un = [](float t) { t = t * 2 - 1.0039f; return t / sqrtf(max(.02f, 1 - t * t)); }; g.east = un(r[0]); g.north = un(r[1]); g.open = r[2]; g.wet = w[0]; return g; }
  /** How brightly the lit part of a route shines on this spot. */
  float shine(const Lit& q, LL p, float size, float dither) const { if (!waysOn) return 0; const Layer& l = *waysOn; float x = (mercX(p.lon) - l.x0) / (l.x1 - l.x0), y = (mercY(p.lat) - l.y0) / (l.y1 - l.y0); if (x < 0 || y < 0 || x > 1 || y > 1) return 0; float t[3]; const Tex& m = q.way->near; m.read(x, y, m.lod(size / (float)(l.cell * l.col.m[0].w / m.m[0].w)), dither, t); if (t[0] < .01f) return 0; return t[0] * t[0] * smooth(q.head + .004f, q.head - .012f, t[1]) * smooth(q.tail - .012f, q.tail + .004f, t[1]); }
  static V3 land(V3 c) { float lead = c.y - max(c.x, c.z), leaf = max(smooth(.0f, .025f, lead), smooth(0, .22f, lead / (c.y + .004f))); V3 a = c; a.x -= max(a.x - a.y * 1.32f, 0.f) * .72f; a.z += max(a.y * .56f - a.z, 0.f) * .40f; a.y -= max(a.y - a.x * .86f, 0.f) * .55f * (1 - leaf); float l = lum(a); V3 dry = mix(v3(l), a, .60f), wet = mix(V3{.92f, 1.08f, .42f} * l, a, .45f); dry = dry * V3{.985f, .965f, .835f} * mix(1.f, .52f, smooth(.10f, .70f, l)); return mix(dry, wet * 1.2f, leaf); }
  static V3 sea(float w) { static const V3 s[4] = {hex(0x4FB0B8), hex(0x1D6F95), hex(0x0C3C68), hex(0x061F40)}; V3 c = mix(s[0], s[1], smooth(0, .13f, w)); c = mix(c, s[2], smooth(.10f, .45f, w)); return mix(c, s[3], smooth(.4f, .95f, w)); }
  float clouds(V3 dir) const { double x = dir.x, y = dir.y, z = -dir.z, d[3]; for (int i = 0; i < 3; i++) d[i] = E[i] * x + U[i] * y + N[i] * z; float u = atan2(d[1], d[0]) / (2 * M_PI) + .5, v = .5 - asin(clampf(d[2], -1, 1)) / M_PI; float c[3]; cloud.read(u, v, 0, 0, c); return c[0]; }
};

/** Light scattered by the whole depth of the air, seen from anywhere up to space. Returns the added light; `through` is what survives of the view. */
struct Air { V3 cool{.102f, .310f, .710f}, warm{1.0f, .53f, .22f}; float H = 7500, D = 8.5e-6f; };
inline V3 airAlong(const Globe& G, const Air& A, V3 sun, V3 o, V3 d, float far, float& through, int N = 9) {
  V3 c{o.x, (float)(o.y + RE + G.ground), o.z}; double b = (double)c.x * d.x + (double)c.y * d.y + (double)c.z * d.z, r2 = (double)c.x * c.x + (double)c.y * c.y + (double)c.z * c.z, top = RE + A.H * 8, q = b * b - (r2 - top * top); through = 1; if (q < 0) return {}; q = sqrt(q); double t0 = max(-b - q, 0.0), t1 = min(-b + q, (double)far); if (t1 <= t0) return {}; bool inside = t0 == 0; float mu = dot(d, sun), tau = 0; V3 s{};
  for (int i = 0; i < N; i++) { float x = (i + .5f) / N; double t = t0 + (inside ? x * x : x) * (t1 - t0); float w = (inside ? 2 * x : 1.f) / N * (t1 - t0); double px = c.x + d.x * t, py = c.y + d.y * t, pz = c.z + d.z * t, l = sqrt(px * px + py * py + pz * pz); float rho = expf(-max(0.0, l - RE) / A.H) * A.D * w; float day = (px * sun.x + py * sun.y + pz * sun.z) / l, lit = smooth(-.16f, .22f, day), low = 1 - smooth(0, .5f, day); float w2 = clampf(low * (.02f + .95f * powf(max(mu, 0.f), 3)), 0, 1); V3 k = mix(A.cool, A.warm, w2) * (1 + 1.3f * w2) + A.warm * (powf(max(mu, 0.f), 30) * (.5f + low)); tau += rho; s += k * (lit * rho * expf(-tau)); }
  through = expf(-tau); return s; }
