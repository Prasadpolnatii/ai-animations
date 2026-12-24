// Loads, builds and lights the sets. Everything heavy is made once and kept in a cache folder.
#pragma once
#include "chunks.h"
#include "coin.h"
#include "damascus.h"
#include "earth.h"
#include "film.h"
#include "letters3d.h"
#include "tomb.h"
#include <sys/stat.h>

inline bool there(const string& f) { struct stat s; return stat(f.c_str(), &s) == 0; }
inline void dye(Mesh& m, uint8_t mat, int tone) { for (size_t i = 0; i < m.mat.size(); i++) if (m.mat[i] == mat) m.tone[i] = clampf(tone + (m.tone[i] - 128) * .12f, 0, 255); }
enum Dye { BROWN = 20, INDIGO = 70, WOOL = 120, OCHRE = 175, WHITE = 230 };

/** The lighting set-ups. */
inline Look lookNamed(const string& n) {
  Look L; if (n == "day") { L.sun = aim(-32, 50); }
  if (n == "run") { L.sun = aim(3, 68); L.sunCol = V3{3.7f, 3.35f, 2.8f}; L.fog = .0026f; L.shafts = 1.5f; }
  if (n == "dusk") { L.sun = aim(-41, 37); L.sunCol = V3{3.0f, 2.25f, 1.45f}; L.zenith = {.12f, .21f, .42f}; L.horizon = {.42f, .47f, .55f}; L.glow = {.60f, .42f, .25f}; L.sky = 1.15f; L.fog = .0014f; L.fogCol = {.27f, .27f, .29f}; }
  const V3 moonlight{.26f, .44f, 1.0f};
  if (n == "night" || n == "words") { L.sun = aim(-24, 58); L.sunCol = moonlight * .22f; L.zenith = {.004f, .010f, .034f}; L.horizon = {.012f, .026f, .066f}; L.glow = {.01f, .02f, .05f}; L.fogCol = {.010f, .020f, .048f}; L.fog = .0014f; L.night = 1; L.stars = 1; }
  if (n == "words") { L.sun = aim(-36, 52); L.sunCol = moonlight * .10f; L.fog = .0022f; }
  if (n != "day" && n != "run") L.fill = n == "dusk" ? V3{.20f, .16f, .14f} : V3{.022f, .030f, .050f}; if (n == "tomb") { L.sun = {0, 1, 0}; L.sunCol = {}; L.zenith = L.horizon = {.012f, .016f, .024f}; L.glow = {}; L.fog = .004f; L.fogFall = 0; L.fogCol = {.05f, .04f, .03f}; L.shafts = 0; }
  if (n == "cup") { L.sun = {0, 1, 0}; L.sunCol = {}; L.zenith = L.horizon = {.0035f, .0045f, .007f}; L.glow = {}; L.fog = 0; L.shafts = 0; }
  if (n == "city" || n == "gate" || n == "wall") { L.sun = aim(n == "city" ? -118 : -46, n == "city" ? 28 : 37); L.sunCol = moonlight * (n == "city" ? .62f : .20f); L.zenith = {.003f, .008f, .028f}; L.horizon = {.012f, .027f, .068f}; L.glow = {.01f, .02f, .05f}; L.fogCol = {.009f, .018f, .044f}; L.fog = n == "city" ? .00022f : .0014f; L.fogFall = n == "city" ? .004f : .02f; L.stars = 1; L.night = 1; }
  if (n == "moonrise") { L.sun = norm({1, .185f, .036f}); L.sunCol = V3{.62f, .74f, 1.0f} * .55f; L.zenith = {.004f, .010f, .034f}; L.horizon = {.022f, .040f, .085f}; L.glow = {.05f, .07f, .11f}; L.fogCol = {.012f, .022f, .050f}; L.fog = .0014f; L.shafts = .16f; L.stars = .8f; L.night = 1; L.moon = .082f; }
  if (n == "space") { L.sun = aim(3, 62); L.sunCol = V3{3.7f, 3.35f, 2.8f}; L.fog = 0; L.stars = .5f; L.zenith = L.horizon = L.glow = {}; L.sky = 1; }
  if (n == "march") { L.sun = norm({-.62f, .60f, .50f}); L.sunCol = moonlight * .50f; L.sky = .10f; L.zenith = L.horizon = L.glow = {}; L.fog = 0; L.stars = 6; L.night = 1; }
  if (n == "dawn") { L.sun = norm({.80f, .16f, .10f}); L.sunCol = V3{2.9f, 2.05f, 1.25f}; L.sky = .55f; L.zenith = L.horizon = L.glow = {}; L.fog = 0; L.stars = 1.4f; }
  if (n == "noon") { L.sun = aim(-20, 58); }
  return L;
}

struct Stage {
  string cache, letters, maps; std::unique_ptr<Globe> globe; float wayHead = 0, wayGlow = 0, night = 0;
  Globe& earth() { if (!globe) { Clock c; globe = std::make_unique<Globe>(); globe->load(maps); c.say("map"); } return *globe; }
  float detail; World w; string set, look; vector<std::unique_ptr<Mesh>> keep; vector<Mesh*> fixed; vector<Chunk> chunks; ChunkFinder finder; std::unordered_map<string, int> tag; vector<Tex> words; int firstMoving = 0;
  Stage(string cacheDir, string lettersDir, string textures, string mapDir, float d) : cache(std::move(cacheDir)), letters(std::move(lettersDir)), maps(std::move(mapDir)), detail(d) { stones().load(textures); for (int i = 0; i < 5; i++) words.push_back(Tex::load(letters + "/verse-" + std::to_string(i) + ".png", false, 3, false)); w.paint = [this](const Surf& s, V3 view, float size, float dither, Shade& o) { paint(s, view, size, dither, o); }; }

  /** Words of light on the canyon walls. */
  struct Decal { V3 at, right, up, out; float w, h, power, cut; int tex; }; vector<Decal> decals;
  /** The planet's surface: real colour and slope, bare rock and scrub where the satellite runs out of detail, sea with a glint, and the torches' light on the road. */
  void paintEarth(const Surf& s, V3 view, float size, float dither, Shade& o) {
    const Globe& G = *globe; const Look& L = w.look; LL p = G.where(s.p); Globe::Ground g = G.read(p, size, dither); V3 u, e, n; G.frame(s.p, u, e, n); float relief = size > 400 ? 2.2f : 1.25f; V3 c = Globe::land(g.col); V3 bump{};
    if (size < 9) { float k = 1 - smooth(4, 9, size); V3 q = s.p; float a = fbm(q * .021f, 4) + .5f * fbm(q * .10f, 3) * (1 - smooth(1, 4, size)); c *= 1 + .75f * a * k; float d = 3.5f; V3 q1 = q + e * d, q2 = q + n * d; auto H = [](V3 r) { return 6 * fbm(r * .03f, 4); }; float h = H(q); bump = (e * (h - H(q1)) + n * (h - H(q2))) * (k / d); if (Globe::rim(s.p) < 700) c = mix(sandstone(q, .5f + .5f * gnoise(q * .03f), false, 0) * .95f, c, smooth(40, 700, Globe::rim(s.p)) * .8f + .1f); }
    V3 slope = size < 14 ? bump : (e * g.east + n * g.north) * relief; o.n = norm((size < 14 ? s.n : u) + slope); float day = smooth(-.10f, .16f, dot(u, L.sun)), wrap = .5f + .5f * dot(o.n, L.sun), open = mix(.55f, 1.2f, g.open); o.gloss = 0; o.metal = 0; o.wrap = 0; o.rough = .7f; o.glow = {};
    float wet = smooth(.03f, .07f, g.wet); if (wet > 0) { float deep = clampf((g.wet - .0627f) / .9373f, 0, 1); c = mix(c, Globe::sea(deep) * .9f, wet); V3 m = norm(u + (e * gnoise(s.p * .004f) + n * gnoise(s.p * .0043f + v3(5))) * .03f); o.n = norm(mix(o.n, m, wet)); V3 r = view * -1.f; r = r - m * (2 * dot(r, m)); float mu = max(0.f, dot(r, L.sun)); o.glow += L.sunCol * (wet * day * (.55f * powf(mu, 40) + .25f * powf(mu, 9))); }
    o.col = vmin(c * mix(open, 1.f, wet), v3(.9f)); V3 sky = mix(V3{.102f, .310f, .710f}, v3(1), .25f) * L.sky; o.glow += o.col * (sky * (.30f * wrap * day) + V3{.10f, .16f, .34f} * night);
    if (wayGlow > 0 && g.wayGlow > .01f) { float lit = smooth(wayHead + .004f, wayHead - .01f, g.wayShare); o.glow += V3{1.0f, .46f, .13f} * (wayGlow * lit * (g.wayGlow * g.wayGlow * .55f + g.wayLine * 1.2f) * (.4f + 2.2f * lum(c))); } }
  void paint(const Surf& s, V3 view, float size, float dither, Shade& o) {
    if (s.mat == M_EARTH) { paintEarth(s, view, size, dither, o); return; }
    paintBasic(w, s, view, size, dither, o);
    for (auto& d : decals) { V3 q = s.p - d.at; float z = dot(q, d.out); if (fabsf(z) > 9 || dot(s.n, d.out) < .05f) continue; float u = dot(q, d.right) / d.w, v = dot(q, d.up) / d.h; if (fabsf(u) > .5f || fabsf(v) > .5f) continue; float m[3]; const Tex& t = words[d.tex]; float lv = t.lod(size / d.w * t.m[0].w); t.read(u + .5f, .5f - v, lv, dither, m); float a = smooth(.25f, .75f, m[0]), e = 2.2f / t.m[0].w, m2[3], m3[3]; t.read(u + .5f + e, .5f - v, lv, dither, m2); t.read(u + .5f, .5f - v - e, lv, dither, m3); o.n = norm(o.n + (d.right * (m2[0] - m[0]) + d.up * (m3[0] - m[0])) * 1.6f); float edge = 1 - fabsf(m[0] * 2 - 1);
      float g = lum(o.col) / .35f; o.col = mix(o.col, o.col * .45f, a * d.cut); o.glow += V3{3.0f, 1.75f, .55f} * (d.power * (a * (.55f + .45f * g) + edge * .5f)); }
  }

  std::unordered_map<string, Tex> named; const Tex& word(const string& n) { auto i = named.find(n); if (i == named.end()) i = named.emplace(n, Tex::load(letters + "/" + n + ".png", false, 3, false)).first; return i->second; }
  string file(const string& s) const { return cache + "/" + s; }
  Mesh* piece(const string& name, std::function<Mesh()> make) { auto m = std::make_unique<Mesh>(); if (!m->load(file(name + ".mesh"))) { fprintf(stderr, " building %s\n", name.c_str()); *m = make(); m->save(file(name + ".mesh")); } keep.push_back(std::move(m)); return keep.back().get(); }
  /** Part of the set. `loose` parts can be taken away for a shot; they are there unless a shot moves them. */
  void stand(const string& name, std::function<Mesh()> make, bool loose = false) { Mesh* m = piece(name, make); fixed.push_back(m); Body b; b.fixed = !loose; tag[name] = w.add(m, b); if (loose) resting.push_back(tag[name]); }
  vector<int> resting;
  int prop(const string& name, std::function<Mesh()> make, V3 tint = {1, 1, 1}, float ambient = 1) { Mesh* m = piece(name, make); Body b; b.fixed = false; b.x = b.was = Sc(0); b.tint = tint; b.ambient = ambient; return tag[name] = w.add(m, b); }
  Body& body(const string& n) { return w.bodies[tag.at(n)]; }

  void petra() {
    float k = 1 / detail; auto S = [] { return petraRock(true); };
    stand("facade", [=] { return S().mesh({{-17.5f, -2.6f, -9}, {18, 51.5f, 8.6f}}, .052f * k); }); stand("room", [=] { return S().mesh({{-8, -1, -23}, {8, 13, -8.4f}}, .16f * k); });
    stand("court", [=] { Mesh m = S().mesh({{-60, -3, -13}, {64, 82, 62}}, .24f * k); m.drop({{-17.2f, -9, -99}, {17.7f, 51.2f, 8.3f}}); m.drop({{-12, -9, 9}, {14, 1.2f, 37}}); return m; }); stand("floor", [=] { Mesh m = S().mesh({{-12.5f, -3, 8.2f}, {14.5f, 1.5f, 37.5f}}, .09f * k); return m; });
    stand("siq", [=] { Mesh m = S().mesh({{-27, -3, 36}, {29, 15, 250}}, .15f * k); return m; }); stand("siqtop", [=] { return S().mesh({{-29, 14.7f, 36}, {31, 88, 250}}, .34f * k); });
    stand("mountain", [=] { Mesh m = S().mesh({{-150, 30, -120}, {150, 92, 330}}, 1.2f * k); m.drop({{-59, -9, -12.5f}, {63, 99, 61}}); m.drop({{-28, -9, 36.5f}, {30, 99, 249}}); return m; });
    stand("life", [=] { Mesh all; auto put = [&](Mesh m, int tone, Xf x) { dye(m, M_CLOTH, tone); all.join(m, x); }; float h = .016f * k;
      put(camelMesh(true, 1, .024f * k), OCHRE, Tr(-5.6f, COURT + .02f, 11.2f) * Ry(.25f)); put(camelMesh(true, 4, .024f * k), OCHRE, Tr(-2.2f, COURT + .02f, 13.4f) * Ry(-.12f)); put(camelMesh(false, 2, .024f * k), OCHRE, Tr(6.6f, COURT + .02f, 9.4f) * Ry(2.7f)); put(robedMesh(0, 1, h), WHITE, Tr(-7.4f, COURT + .03f, 9.6f) * Ry(.6f)); put(robedMesh(0, 3, h), INDIGO, Tr(4.6f, COURT + .03f, 10.6f) * Ry(2.4f)); put(robedMesh(1, 5, h), WOOL, Tr(1.7f, COURT + .03f, 7.4f) * Ry(3.0f)); put(robedMesh(0, 7, h), BROWN, Tr(-1.1f, .02f, .9f) * Ry(.3f)); put(robedMesh(0, 9, h), WHITE, Tr(.15f, COURT + .03f, 9.0f) * Ry(3.3f)); put(robedMesh(0, 11, h), OCHRE, Tr(9.8f, COURT + .03f, 7.2f) * Ry(-1.2f)); return all; }, true);
    stand("stones", [] { Mesh all; for (int i = 0; i < 1500; i++) { V3 r = hv(i, 211), q = hv(i, 212); V3 p; float R; if (i < 900) { float s = r.x * 215; p = siq().on(s); float side = (r.y < .5f ? -1 : 1) * (1.1f + 1.9f * q.x); V3 d = norm(siq().on(s + 1) - siq().on(max(-6.f, s - 1))); p += V3{d.z, 0, -d.x} * side; p.y = COURT + .02f + .004f * s; R = .03f + .20f * powf(q.y, 5); } else { p = {(r.x - .5f) * 52, COURT + .02f, 9 + r.y * 25}; R = .02f + .16f * powf(q.y, 6) + .10f * smooth(14, 24, fabsf(p.x)) * q.z; }
          Xf x = Tr(p + V3{0, R * .15f, 0}) * Ry(q.z * 9) * Sc(R * (.8f + .6f * q.x), R * (.45f + .4f * q.z), R); const int n = 7, m = 5; uint32_t o = all.p.size(); for (int a = 0; a <= m; a++) for (int b = 0; b <= n; b++) { float t = a * PI / m, u = b * TAU / n; V3 d{sinf(t) * cosf(u), cosf(t), sinf(t) * sinf(u)}; V3 e = d * (1 + .35f * gnoise(d * 1.6f + v3(i * 3.1f))); all.add(x.pt(e), x.nrm(d), M_ROCK, 90 + 90 * q.y); } for (int a = 0; a < m; a++) for (int b = 0; b < n; b++) { uint32_t c = o + a * (n + 1) + b; all.tri(c, c + 1, c + n + 1); all.tri(c + 1, c + n + 2, c + n + 1); } } return all; });
    chunks = rockFace(); firstMoving = w.bodies.size(); for (auto& c : chunks) { Body b; b.fixed = false; b.x = b.was = Sc(0); b.ambient = .85f; b.tint = {1.12f, 1.0f, .87f}; w.add(&c.m, b); } finder.set(chunks); prop("face", [=] { return blankFace(.10f * k); }, {1, 1, 1}, .95f);
    static const float wide[] = {15.0f, 17.0f, 8.4f, 17.6f, 11.5f}; for (int i = 0; i < 5; i++) prop("word" + std::to_string(i), [this, i, k] { return wordMesh(words[i], wide[i], i == 3 ? 2.0f : 1.2f, (i == 3 ? .080f : .06f) * k); });
    prop("coin", [=, this] { return CoinArt(letters).mesh(560); });
  }
  void land(const string& name, std::function<Mesh()> make) { Mesh* m = piece(name, make); Body b; b.ambient = 0; tag[name] = w.add(m, b); }
  void open(const string& s, const string& l) {
    Clock ck; if (s != set) { w.clear(); w.shared.clear(); keep.clear(); fixed.clear(); chunks.clear(); tag.clear(); resting.clear(); w.eps = s == "cup" ? .0006f : s == "tomb" ? .003f : s == "wall" ? .006f : s == "city" ? .04f : .010f; w.lamps.clear(); decals.clear(); w.fill = nullptr; set = s; look = ""; float k = 1 / detail;
      if (s == "petra") petra();
      if (s == "dive") { petra(); Globe& G = earth(); G.exag = 1; int f = detail < .8f ? 2 : 1; land("dive-near", [&, f] { return G.patch(3, 1500 / f, 1500 / f, -1, false); }); land("dive-petra", [&, f] { return G.patch(2, 1000 / f, 1000 / f, 3, false); }); land("dive-levant", [&, f] { return G.patch(0, 900 / f, 1000 / f, 2, false); }); land("dive-ball", [&] { return G.ball(); }); }
      if (s == "north") { Globe& G = earth(); G.exag = 1.9f; int f = detail < .8f ? 2 : 1; land("north-road", [&, f] { return G.patch(1, 760 / f, 1900 / f, -2, false); }); land("north-levant", [&, f] { return G.patch(0, 900 / f, 1000 / f, 1, false); }); land("north-ball", [&] { return G.ball(); }); }
      if (s == "letters") { Globe& G = earth(); G.exag = 2.5f; land("letters-levant", [&] { return G.patch(0, 700, 800, -2, false); }); land("letters-ball", [&] { return G.ball(); }); }
      if (s == "tomb") { stand("tombroom", [=] { return tombRoom().mesh({{-7, -.4f, -8.5f}, {7, 3.6f, 8.5f}}, .030f * k); }); stand("tombbones", [=] { return tombBones(.0055f * k); }); }
      if (s == "cup") { stand("cupfloor", [=] { Sculpt q; q.add({}, [](V3 p) { return p.y + .03f - .022f * gnoise(p * 3.1f) - .008f * gnoise(p * 11.f) - .05f * smooth(.5f, 1.6f, len(p)); }); q.skin = [](V3 p) { return -.0022f * gnoise(p * 45.f) - .0012f * gnoise(p * 110.f); }; q.skinReach = .01f; q.look = [](V3 p, V3) { return std::pair<uint8_t, uint8_t>{M_DUST, (uint8_t)clampf(128 + 80 * gnoise(p * 3.f), 0, 255)}; }; return q.mesh({{-1.9f, -.2f, -1.9f}, {1.9f, .3f, 1.9f}}, .010f * k); });
        stand("cupbones", [=] { Mesh all = shape([](V3 p) { return bones(p, 2, 2.4f); }, {{-1.0f, -.08f, -.33f}, {.96f, .24f, .33f}}, .0030f * k, [](V3) { return M_BONE; }); return all; }); Xf at = Tr(.36f, .118f, .035f) * Ry(-1.9f) * Rz(.10f);
        stand("cupjug", [=] { Mesh all; all.join(shape([](V3 p) { return jug(p); }, {{-.1f, -.01f, -.1f}, {.1f, .19f, .1f}}, .0011f * k, [](V3) { return M_CLAY; }), at); all.join(shape([](V3 p) { return grip(p); }, {{-.08f, -.18f, -.08f}, {.12f, .1f, .2f}}, .0011f * k, [](V3) { return M_BONE; }), at); return all; }); }
      if (s == "city") stand("city", [] { return damascusCity(); });
      if (s == "wall") { stand("wall", [=] { Mesh m = wallSet().mesh({{-52, -1.2f, -12.5f}, {66, 16.4f, 34}}, .075f * k); m.drop({{-4.75f, -.55f, -4.6f}, {4.75f, 11.8f, 2.4f}}); m.drop({{WINDOW_X - 4.2f, 6.6f, -9}, {WINDOW_X + 4.2f, 14.95f, 1.1f}}); return m; }); stand("wallgate", [=] { return wallSet().mesh({{-4.9f, -.7f, -4.75f}, {4.9f, 11.95f, 2.55f}}, .034f * k); }); stand("wallhouse", [=] { return wallSet().mesh({{WINDOW_X - 4.35f, 6.45f, -9.15f}, {WINDOW_X + 4.35f, 15.1f, 1.25f}}, .042f * k); }); stand("walltown", [] { return wallTown(); });
        stand("guards", [=] { Mesh all; auto put = [&](Mesh m, int tone, Xf x) { dye(m, M_CLOTH, tone); all.join(m, x); }; float h = .0085f * k; put(guardMesh(0, h), INDIGO, Tr(-3.4f, .06f, 3.0f) * Ry(.10f)); put(guardMesh(1, h), INDIGO, Tr(-1.5f, .06f, 2.4f) * Ry(-.05f)); put(guardMesh(0, h), BROWN, Tr(1.5f, .06f, 2.4f) * Ry(.06f)); put(guardMesh(1, h), INDIGO, Tr(3.4f, .06f, 3.0f) * Ry(-.12f)); put(guardMesh(0, h), BROWN, Tr(-5.6f, .06f, 5.6f) * Ry(.35f)); put(guardMesh(1, h), INDIGO, Tr(5.8f, .06f, 5.4f) * Ry(-.4f)); return all; });
        stand("friends", [=] { Mesh all; auto put = [&](Mesh m, int tone, Xf x) { dye(m, M_CLOTH, tone); all.join(m, x); }; float h = .0055f * k; put(robedMesh(2, 5, h), WOOL, Tr(WINDOW_X - .24f, WINDOW_Y - .88f, -.42f) * Rx(.24f)); put(robedMesh(2, 8, h), INDIGO, Tr(WINDOW_X + .30f, WINDOW_Y - .92f, -.62f) * Ry(-.15f) * Rx(.16f)); return all; }, true);
        auto wicker = [=] { Mesh all = shape([](V3 p) { return basket(p); }, {{-.7f, -.05f, -.7f}, {.7f, .85f, .7f}}, .0062f * k, [](V3) { return M_WICKER; }); auto cord = [&](V3 a, V3 b, float r) { all.join(shape([=](V3 p) { V3 d = norm(b - a), u = norm(cross(d, {.3f, .1f, 1})), v = cross(d, u); V3 q = p - a; float t = dot(q, d), an = atan2f(dot(q, v), dot(q, u)); return (sdRod(p, a, b, r, r) - r * .22f * sinf(an * 3 + t * 120)) * .7f; }, {vmin(a, b) - v3(.05f), vmax(a, b) + v3(.05f)}, .0052f * k, [](V3) { return M_ROPE; })); }; for (int i = 0; i < 4; i++) { float a = PI / 4 + i * PI / 2; cord({sinf(a) * .55f, .76f, cosf(a) * .55f}, {0, 2.25f, 0}, .013f); } all.join(shape([](V3 p) { return sdEgg(p, {0, 2.27f, 0}, {.045f, .06f, .045f}) - .006f * sinf(p.y * 160 + atan2f(p.x, p.z) * 2); }, {{-.08f, 2.15f, -.08f}, {.08f, 2.4f, .08f}}, .006f * k, [](V3) { return M_ROPE; })); return all; };
        prop("basket", wicker, {1, 1, 1}, .9f); prop("paul", [=] { Mesh m = shape([](V3 p) { return huddled(p); }, {{-.5f, 0, -.45f}, {.5f, 1.25f, .5f}}, .0042f * k, [](V3 p) { uint8_t t; huddled(p, &t); return t; }); dye(m, M_CLOTH, BROWN + 14); return m; }, {1, 1, 1}, .9f); prop("paulface", [=] { return shape([](V3 p) { return paulFace(p); }, {{-.10f, .83f, -.03f}, {.10f, 1.115f, .165f}}, .0016f * k, [](V3 p) { uint8_t t; paulFace(p, &t); return t; }); }, {1, 1, 1}, .9f);
        prop("rope", [=] { return shape([](V3 p) { float an = atan2f(p.x, p.z); return (max(hypotf(p.x, p.z) - .017f - .0035f * sinf(an * 3 + p.y * 95), fabsf(p.y - 5.5f) - 5.5f)) * .7f; }, {{-.04f, -.02f, -.04f}, {.04f, 11.02f, .04f}}, .0065f * k, [](V3) { return M_ROPE; }); }); prop("rope2", [=] { return shape([](V3 p) { float an = atan2f(p.x, p.z); return (max(hypotf(p.x, p.z) - .017f - .0035f * sinf(an * 3 + p.y * 95), fabsf(p.y - .5f) - .5f)) * .7f; }, {{-.04f, -.02f, -.04f}, {.04f, 1.02f, .04f}}, .0055f * k, [](V3) { return M_ROPE; }); }); { Mesh* m2 = keep.back().get(); Body q; q.fixed = false; q.x = q.was = Sc(0); tag["rope3"] = w.add(m2, q); } for (int i = 0; i < 2; i++) prop("patrol" + std::to_string(i), [=] { Mesh m = guardMesh(i ? 0 : 2, .010f * k); dye(m, M_CLOTH, i ? INDIGO : BROWN); return m; }); }
      ck.say(("set " + s).c_str()); }
    if (l != look) { look = l; w.look = lookNamed(l); for (int b : resting) w.bodies[b].x = w.bodies[b].was = Xf{}; w.commit(); if (fixed.empty()) { ck.say(("look " + l).c_str()); goto lit; } { string f = file(set == "dive" ? string("petra.run.light") : set + "." + l + ".light"); size_t n = 0; for (auto m : fixed) n += m->p.size(); vector<V3> all(n); FILE* i = fopen(f.c_str(), "rb"); bool ok = false; if (i) { ok = fread(all.data(), 12, n, i) == n && fgetc(i) == EOF; fclose(i); }
      if (ok) { size_t o = 0; for (auto m : fixed) { m->light.assign(all.begin() + o, all.begin() + o + m->p.size()); o += m->p.size(); } } else { fprintf(stderr, " lighting %s as %s\n", set.c_str(), l.c_str()); auto kept = w.lamps; w.lamps = houseLights(); if (set == "dive") w.look = lookNamed("run"); w.bake(fixed, detail < .8f ? 40 : 110, set == "petra" ? 3 : 2, 3, l == "words"); w.lamps = kept; w.look = lookNamed(l); size_t o = 0; for (auto m : fixed) { std::copy(m->light.begin(), m->light.end(), all.begin() + o); o += m->p.size(); } FILE* q = fopen(f.c_str(), "wb"); if (!q) die("cannot write " + f); fwrite(all.data(), 12, n, q); fclose(q); } ck.say(("look " + l).c_str()); } }
    lit:
    for (size_t b = 0; b < w.bodies.size(); b++) if (!w.bodies[b].fixed) w.bodies[b].x = w.bodies[b].was = Sc(0); for (int b : resting) w.bodies[b].x = w.bodies[b].was = Xf{};
    w.lamps.clear(); decals.clear(); w.fill = nullptr; w.cutBody = -1; w.look = lookNamed(l); wayGlow = wayHead = night = 0;
  }
  /** The flames whose bounced light is baked in. */
  vector<Lamp> houseLights() const {
    vector<Lamp> v; if (look == "words") for (auto& p : candles()) v.push_back({p + V3{0, .16f, 0}, V3{1, .56f, .22f} * .55f, .05f, 26}); if (set == "tomb") for (int i = 0; i < 6; i++) for (int s : {-1, 1}) v.push_back(tombLamp(i, s, 1));
    if (set == "cup") v.push_back({{.95f, .62f, .55f}, V3{1.0f, .66f, .36f} * .55f, .05f, 6}); if (set == "city") { for (auto& g : gates()) for (int s : {-1, 1}) v.push_back(gateLamp(g, s, 1)); }
    if (set == "wall") { for (auto& l : wallLamps(0)) v.push_back(l); v.push_back(windowLamp(0)); } return v; }
  /** Candles all over the court, as on the evenings when Petra is lit that way today. */
  static vector<V3> candles() { vector<V3> v; for (int i = 0; i < 420; i++) { V3 r = hv(i, 505); float x = (r.x - .5f) * 27, z = 6.2f + 26 * r.y; if (fabsf(x) < 1.25f + .02f * z) continue; v.push_back({x, COURT + .06f, z}); } for (int i = 0; i < 26; i++) for (int k : {-1, 1}) v.push_back({k * 1.35f, COURT + .06f, 6.0f + i * 1.12f}); return v; }
  static Lamp tombLamp(int row, int side, float on) { return {{side * 3.05f, .62f, (row - 2.5f) * ROW + .62f}, V3{1.0f, .66f, .36f} * (2.0f * on), .07f, 6.5f}; }
  static Lamp gateLamp(const Gate& g, int s, float on) { bool side = fabsf(g.x) > 600; return {{g.x + (side ? (g.x > 0 ? 9.f : -9.f) : s * 6.f), 7, g.z + (side ? s * 6.f : (g.z > 0 ? 9.f : -9.f))}, V3{1, .52f, .18f} * (900 * on), 1.2f, 190}; }
  static float flicker(float t, float s) { return .86f + .10f * sinf(t * 11 + s * 7) * sinf(t * 7.3f + s) + .08f * gnoise({t * 9, s * 5, 1}); }
  static vector<Lamp> wallLamps(float t) { vector<Lamp> v; for (int s : {-1, 1}) v.push_back({{s * 3.35f, 3.55f, 1.75f}, V3{1, .50f, .17f} * (8.5f * flicker(t, s + 2.f)), .10f, 42}); v.push_back({{-5.55f, 2.9f, 6.1f}, V3{1, .50f, .17f} * (4 * flicker(t, 5)), .10f, 26}); return v; }
  static Lamp windowLamp(float t) { return {{WINDOW_X + .9f, WINDOW_Y + 1.6f, -2.6f}, V3{1, .58f, .24f} * (8 * (.94f + .06f * flicker(t, 9))), .09f, 16}; }
};
