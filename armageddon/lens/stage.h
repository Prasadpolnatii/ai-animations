// Loads, builds and lights the sets. Everything heavy is made once and kept in a cache folder.
#pragma once
#include "earth.h"
#include "floor.h"
#include "fx.h"
#include "hill.h"
#include <sys/stat.h>

namespace at {   // the places in the story
constexpr LL megiddo{32.5848, 35.1838}, field{32.6035, 35.2080}, valley{32.6350, 35.2450}, brow{32.6810, 35.2986}, nazareth{32.7022, 35.2978}, dig{32.5735, 35.1880};
}
inline bool there(const string& f) { struct stat s; return stat(f.c_str(), &s) == 0; }
inline void dye(Mesh& m, uint8_t mat, int tone) { for (size_t i = 0; i < m.mat.size(); i++) if (m.mat[i] == mat) m.tone[i] = clampf(tone + (m.tone[i] - 128) * .12f, 0, 255); }
enum Dye { BROWN = 20, INDIGO = 70, WOOL = 120, OCHRE = 175, WHITE = 230 };
/** Unit vector toward a compass bearing, `el` degrees above the ground. */
inline V3 compass(float bearing, float el = 0) { return {sinf(rad(bearing)) * cosf(rad(el)), sinf(rad(el)), -cosf(rad(bearing)) * cosf(rad(el))}; }

/** The lighting set-ups. */
inline Look lookNamed(const string& n) {
  Look L; L.fog = 0; L.shafts = 0; L.sky = 1; L.zenith = L.horizon = L.glow = {}; L.fill = {.34f, .40f, .50f}; const V3 moonlight{.26f, .44f, 1.0f};
  if (n == "space") { L.sun = aim(3, 62); L.sunCol = V3{3.7f, 3.35f, 2.8f}; L.stars = .5f; }
  if (n == "late") { L.sky = 1.5f; L.sun = compass(297, 17); L.sunCol = V3{3.9f, 3.15f, 2.15f}; L.zenith = {.10f, .19f, .38f}; L.horizon = {.34f, .38f, .42f}; L.fill = {.26f, .30f, .37f}; }                            // late afternoon: the slice is in shade, so its lamps show
  if (n == "map") { L.sun = compass(238, 38); L.sunCol = V3{3.7f, 3.3f, 2.75f}; L.stars = .6f; }
  if (n == "night") { L.sun = compass(305, 24); L.sunCol = moonlight * .95f; L.sky = .10f; L.stars = 5; L.night = 1; L.fill = {.03f, .04f, .07f}; }
  if (n == "battle") { L.sun = compass(236, 13); L.sunCol = V3{5.0f, 3.75f, 2.3f}; L.zenith = {.12f, .20f, .36f}; L.horizon = {.50f, .47f, .42f}; L.glow = {.55f, .40f, .22f}; L.fill = {.34f, .32f, .31f}; L.fog = .0015f; L.fogFall = .05f; L.shafts = 1.2f; L.fogCol = {.40f, .36f, .30f}; }
  if (n == "dawn") { L.sun = compass(100, 13); L.sunCol = V3{3.6f, 2.7f, 1.75f}; L.fill = {.22f, .27f, .36f}; L.stars = .2f; }
  if (n == "brow") { L.sun = compass(262, 14); L.sunCol = V3{3.7f, 2.75f, 1.70f}; L.zenith = {.13f, .22f, .40f}; L.horizon = {.44f, .43f, .40f}; L.fill = {.30f, .32f, .37f}; }
  if (n == "dig") { L.sun = aim(52, 27); L.sunCol = V3{4.0f, 3.45f, 2.6f}; L.zenith = {.16f, .27f, .48f}; L.horizon = {.44f, .47f, .50f}; L.glow = {.4f, .33f, .22f}; L.fill = {.34f, .36f, .40f}; L.sky = 1.1f; }
  return L;
}

struct Stage {
  string cache, letters, maps; std::unique_ptr<Globe> globe; float night = 0, seaGlow = 0, sandGlow = 0, dim = 0; vector<Lit> lit; float wordGlow[6] = {}; Floor floor;
  float detail; World w; string set, look; vector<std::unique_ptr<Mesh>> keep; std::unordered_map<string, int> tag; std::unordered_map<string, Tex> named; vector<V3> sliceDay, sliceLamp; vector<uint8_t> sliceTown; Mesh* sliceIs = nullptr;
  Globe& earth() { if (!globe) { Clock c; globe = std::make_unique<Globe>(); globe->load(maps); c.say("map"); } return *globe; }
  const Tex& word(const string& n) { auto i = named.find(n); if (i == named.end()) i = named.emplace(n, Tex::load(letters + "/" + n + ".png", false, 3, false)).first; return i->second; }
  Stage(string cacheDir, string lettersDir, string textures, string mapDir, float d) : cache(std::move(cacheDir)), letters(std::move(lettersDir)), maps(std::move(mapDir)), detail(d) { stones().load(textures); w.paint = [this](const Surf& s, V3 view, float size, float dither, Shade& o) { paint(s, view, size, dither, o); }; }

  // ---- surfaces ----
  static float desert(LL p) { static const float edge[][2] = {{28, 35.1f}, {30, 35.9f}, {31, 36.15f}, {32, 36.45f}, {33, 36.85f}, {34, 37.1f}, {35, 37.6f}, {36, 38.6f}, {36.6f, 40.5f}, {37, 44}}; if (p.lat < 28 || p.lat > 37 || p.lon > 48) return 0; float e = 60; for (int i = 0; i + 1 < 10; i++) if (p.lat <= edge[i + 1][0]) { e = mix(edge[i][1], edge[i + 1][1], (p.lat - edge[i][0]) / (edge[i + 1][0] - edge[i][0])); break; } return smooth(0, 1.1f, (float)p.lon - e + .25f * gnoise({(float)p.lon * 1.7f, (float)p.lat * 1.7f, 3})) * smooth(28, 29.5f, p.lat); }
  /** The planet's surface: real colour and slope, soil and scrub where the satellite runs out of detail, sea with a glint, and routes that light the ground. */
  void paintEarth(const Surf& s, V3 view, float size, float dither, Shade& o) {
    const Globe& G = *globe; const Look& L = w.look; LL p = G.where(s.p); Globe::Ground g = G.read(p, size, dither); V3 u, e, n; G.frame(s.p, u, e, n); float relief = size > 400 ? 2.2f : 1.25f; V3 c = Globe::land(g.col), bump{};
    if (size < 9) { float k = 1 - smooth(4, 9, size); V3 q = s.p; float a = fbm(q * .021f, 4) + .5f * fbm(q * .10f, 3) * (1 - smooth(1, 4, size)); c *= 1 + .42f * a * k; float d = 3.5f; V3 q1 = q + e * d, q2 = q + n * d; auto H = [](V3 r) { return 2.6f * fbm(r * .03f, 4); }; float h = H(q); bump = (e * (h - H(q1)) + n * (h - H(q2))) * (k / d); }
    if (size < 1.6f) { float k = 1 - smooth(.5f, 1.6f, size); const Stones& T = stones(); V3 b{}; V3 q{s.p.x * .82f - s.p.z * .57f, s.p.y, s.p.x * .57f + s.p.z * .82f}; V3 a1 = T.read(Stones::GRAVEL, s.p, s.n, b, size * 2.6f, dither, .55f, 1.3f), a2 = T.read(Stones::PEBBLES, q, s.n, b, size * 2.6f, dither, .45f, 4.7f); float t = mix(lum(a1), lum(a2), .5f); c *= mix(1.f, t * (.90f + .30f * gnoise(s.p * .35f)), k); bump += b * (k * .8f); }
    V3 slope = size < 14 ? bump : (e * g.east + n * g.north) * relief; o.n = norm((size < 14 ? s.n : u) + slope); float day = smooth(-.10f, .16f, dot(u, L.sun)), wrap = .5f + .5f * dot(o.n, L.sun), open = mix(.55f, 1.2f, g.open); o.gloss = 0; o.metal = 0; o.wrap = 0; o.rough = .7f; o.glow = {};
    float wet = smooth(.03f, .07f, g.wet) * g.sure; if (wet > 0) { float deep = clampf((g.wet - .0627f) / .9373f, 0, 1); c = mix(c, Globe::sea(deep) * .9f, wet); V3 m = norm(u + (e * gnoise(s.p * .004f) + n * gnoise(s.p * .0043f + v3(5))) * .03f); o.n = norm(mix(o.n, m, wet)); V3 r = view * -1.f; r = r - m * (2 * dot(r, m)); float mu = max(0.f, dot(r, L.sun)); o.glow += L.sunCol * (wet * day * (.55f * powf(mu, 40) + .25f * powf(mu, 9))); }
    if (night > .05f) c = mix(c, V3{.80f, 1.0f, 1.25f} * lum(c), .72f * wet);                    // water loses its colour in moonlight
    if (dim > 0) { float keep = 1; if (seaGlow > 0) keep = max(keep * (1 - dim), wet); if (sandGlow > 0) keep = max(keep * (1 - dim), desert(p)); if (seaGlow <= 0 && sandGlow <= 0) keep = 1 - dim; c *= keep; }
    o.col = vmin(c * mix(open, 1.f, wet), v3(.9f)); V3 sky = mix(V3{.102f, .310f, .710f}, v3(1), .25f) * L.sky; o.glow += o.col * (sky * (.30f * wrap * day) + V3{.10f, .16f, .34f} * night);
    if (seaGlow > 0) o.glow += V3{.05f, .34f, .62f} * (seaGlow * wet); if (sandGlow > 0) o.glow += V3{.95f, .55f, .17f} * (sandGlow * desert(p) * (.35f + 1.1f * lum(c)));
    for (auto& q : lit) { float k = G.shine(q, p, size, dither); if (k > 0) o.glow += q.col * (q.power * k * (.4f + 2.2f * lum(c))); } }
  void paint(const Surf& s, V3 view, float size, float dither, Shade& o) {
    if (s.mat == M_EARTH) { paintEarth(s, view, size, dither, o); return; } paintBasic(w, s, view, size, dither, o); const Stones& T = stones(); V3 bend{}, p = s.b->fixed ? s.p : s.po; auto turn = [&](float k) { V3 b = bend * k; b -= s.n * dot(b, s.n); o.n = norm(s.n + b); };
    if (s.mat == M_TILE) { static const V3 col[12] = {hex(0xE2D6BE), hex(0xF0EADC), hex(0x2E2C2E), hex(0x3A485C), hex(0x687C8E), hex(0xA4B4BC), hex(0x8C6246), hex(0xBE9254), hex(0xDEB86C), hex(0xCEB896), hex(0x747658), hex(0x96846C)}; int v = (int)(s.tone * 255 + .5f), k = min(11, v & 15), word = v >> 4; V3 cell = s.p / Floor::T; uint32_t id = hu((int)floorf(cell.x + 500), (int)floorf(cell.z + 500)); V3 c = col[k]; c *= .80f + .36f * hf(id, 1); c = mix(c, c * V3{1.06f, .99f, .90f}, hf(id, 2)); float grain = fbm(s.p * 420.f + v3(hf(id, 3) * 30), 3); c *= 1 + .16f * grain; float dust = smooth(-.15f, .75f, gnoise(s.p * 6.f) + .5f * gnoise(s.p * 23.f)) * .30f + .30f * smooth(.3f, .9f, 1 - s.n.y); c = mix(c, hex(0xB79F7C), dust); o.col = c; o.gloss = .34f * (1 - dust); o.rough = .42f + .2f * hf(id, 4); o.glow = {}; if (word > 0 && word < 6 && wordGlow[word] > 0) { o.col = mix(o.col, hex(0xE8B23A), sat(wordGlow[word])); o.glow = V3{1.9f, 1.12f, .30f} * (wordGlow[word] * (.75f + .5f * hf(id, 5))); } return; }
    if (s.mat == M_LIME) { V3 a = T.read(Stones::WORN, p, s.n, bend, size, dither, .7f, .55f), b = T.read(Stones::LEDGES, p, s.n, bend, size, dither, .4f, .5f); float g = mix(lum(a), lum(b), .4f); V3 c = mix(hex(0xA59C8A), hex(0xD2CABA), s.tone) * mix(1.f, g, .95f); c = mix(c, hex(0x6E6A54), .55f * smooth(.1f, .5f, gnoise(p * 1.9f) + .4f * gnoise(p * 7.f)) * smooth(.2f, .8f, s.n.y)); float low = smooth(.35f, -.05f, s.n.y - .75f + .4f * gnoise(p * 2.3f)); c = mix(hex(0x9A8460) * (.7f + .6f * lum(a)), c, max(low, smooth(-.02f, .10f, p.y - browAt(0, 0)) * .7f)); turn(1); o.col = vmin(c, v3(.9f)); return; }
    if (s.mat == M_GRASS) { float k = s.tone * 255; V3 c = k > 240 ? hex(0xE9DFC6) : mix(hex(0x6E6A35), hex(0xC2A768), sat((k - 40) / 130)); o.col = c; o.wrap = .55f; o.n = s.n; o.gloss = .1f; return; }
    if (s.b->tag == 7 && (s.mat == M_BLOCK || s.mat == M_PLASTER)) { static const V3 dye[7] = {{1.0f, .95f, .86f}, {.70f, .66f, .60f}, {1.10f, 1.05f, .96f}, {.80f, .72f, .60f}, {.92f, .90f, .88f}, {.62f, .56f, .48f}, {1.02f, .92f, .76f}}; o.col = vmin(o.col * dye[(int)(s.tone * 6.99f)], v3(.9f)); }
    if (s.mat == M_STRATA) { V3 a = T.read(Stones::WORN, p, s.n, bend, size, dither, .8f, .8f), b = T.read(Stones::GRAVEL, p, s.n, bend, size, dither, .6f, .7f); float g = mix(lum(a), lum(b), .5f), q = s.tone; V3 c = q < .25f ? hex(0x8A7256) : q < .45f ? hex(0xA08A6C) : q < .62f ? hex(0x6E5C4A) : q < .8f ? hex(0xB29C7C) : hex(0x94806A); float y = p.y / LAYER; float ash = smooth(.06f, .0f, fabsf(fract(y + .25f * gnoise({p.x * .06f, 5, y * .3f})) - .20f) - .02f) * smooth(-.1f, .3f, gnoise({p.x * .15f, y, 8})); c = mix(c * mix(1.f, g, .95f), hex(0x2E2925), .75f * ash); turn(1); o.col = c; return; }
  }

  // ---- building ----
  string file(const string& s) const { return cache + "/" + s; }
  Mesh* piece(const string& name, std::function<Mesh()> make) { auto m = std::make_unique<Mesh>(); if (!m->load(file(name + ".mesh"))) { fprintf(stderr, " building %s\n", name.c_str()); *m = make(); m->save(file(name + ".mesh")); } keep.push_back(std::move(m)); return keep.back().get(); }
  /** A piece of land: it carries its own sky light. */
  int land(const string& name, std::function<Mesh()> make) { Mesh* m = piece(name, make); Body b; b.ambient = 0; return tag[name] = w.add(m, b); }
  int stand(const string& name, std::function<Mesh()> make, V3 tint = {1, 1, 1}, float ambient = 1) { Mesh* m = piece(name, make); Body b; b.tint = tint; b.ambient = ambient; return tag[name] = w.add(m, b); }
  int prop(const string& name, std::function<Mesh()> make, V3 tint = {1, 1, 1}, float ambient = 1) { Mesh* m = piece(name, make); Body b; b.fixed = false; b.x = b.was = Sc(0); b.tint = tint; b.ambient = ambient; return tag[name] = w.add(m, b); }
  int copy(const Mesh* m, Xf x, V3 tint = {1, 1, 1}, float ambient = 1) { Body b; b.fixed = false; b.x = b.was = x; b.tint = tint; b.ambient = ambient; int i = w.add(m, b); resting.push_back({i, x}); return i; }
  vector<std::pair<int, Xf>> resting; vector<int> army[2]; vector<const Mesh*> stride[2];

  void hill() {      // Tel Megiddo with its slice, standing in the real landscape
    float k = 1 / detail; land("hillback", [=] { Mesh all; turned(all, hillSkin(false, .60f * k)); return all; }); stand("wings", [=] { Mesh all; turned(all, sliceWings(.20f * k)); return all; }, {1, 1, 1}, .8f); stand("ruins", [=] { Mesh all; turned(all, ruinMesh(.19f * k)); return all; }, {1, 1, 1}, .9f);
    int s = stand("slice", [=] { Mesh all; turned(all, sliceMesh(.085f * k)); return all; }); sliceIs = keep.back().get(); w.bodies[s].tag = 7; prop("flank", [=] { Mesh all; turned(all, hillSkin(true, .50f * k)); return all; }, {1, 1, 1}, 0);
    vector<const Mesh*> palms, trees; for (int i = 0; i < 3; i++) palms.push_back(piece("palm" + std::to_string(i), [i] { return palm(i + 3); })); for (int i = 0; i < 4; i++) trees.push_back(piece("tree" + std::to_string(i), [i, k] { return tree(i + 11, .11f * k); }));
    static const float P[][2] = {{-60, 70}, {-52, 82}, {-44, 74}, {38, 86}, {46, 78}, {70, 40}, {-84, 34}, {-96, 20}, {12, 60}, {20, 66}, {88, 60}, {-20, 92}, {-30, 40}, {62, 88}}; for (int i = 0; i < 14; i++) copy(palms[i % 3], Tr(hillWorld({P[i][0], hillAt(P[i][0], P[i][1]) - .1f, P[i][1]})) * Ry(i * 2.1f) * Sc(.85f + .3f * hf(i, 5)));
    Globe& G = *globe; for (int i = 0, n = 0; i < 6000 && n < 620; i++) { V3 r = hv(i, 901); float a = r.x * TAU, d = 190 + 1500 * powf(r.y, .8f); V3 q{cosf(a) * d, 0, sinf(a) * d}; V3 l = hillTurn().inv(q); if (hillShare(l.x, l.z) < 1.25f) continue; float wood = gnoise(q * .006f) + .5f * gnoise(q * .02f); if (wood < (l.z > 0 ? .42f : -.05f)) continue; LL p = G.where(q); q = G.on(p); q.y -= G.press ? G.press(q) : 0; if (hillShare(l.x, l.z) < 1.72f) q.y = max(q.y, hillAt(l.x, l.z)); copy(trees[i % 4], Tr(q - V3{0, .15f, 0}) * Ry(r.z * 6) * Sc(.75f + .7f * hf(i, 902)), {.9f + .2f * hf(i, 903), 1, .9f}, .9f); n++; } }
  static float pressHill(V3 q) { V3 l = hillTurn().inv(q); float r = hillShare(l.x, l.z), before = smooth(210, 130, fabsf(l.x)) * smooth(360, 270, l.z) * smooth(CUT - 20, CUT - 17, l.z); if (r > 2.2f && before <= 0) return 0; float to = l.z > CUT - 18 ? -.5f : hillAt(l.x, l.z) - 2.5f; float w = mix(smooth(1.10f, .98f, r), smooth(2.15f, 1.72f, r), smooth(-10, 50, l.z)); return max(0.f, q.y - to) * max(w, before); }

  void open(const string& s, const string& l) {
    Clock ck; if (s != set) { w.clear(); keep.clear(); tag.clear(); resting.clear(); army[0].clear(); army[1].clear(); stride[0].clear(); stride[1].clear(); sliceIs = nullptr; w.lamps.clear(); w.fill = nullptr; set = s; look = ""; float k = 1 / detail; int f = detail < .8f ? 2 : 1; w.eps = s == "floor" ? .0004f : s == "brow" ? .003f : .010f;
      bool planet = s != "floor"; w.seen = [planet](V3 d, const World& wd) { Look q = wd.look; if (planet && q.fog <= 0) q.zenith = q.horizon = q.glow = {}; return skyAt(q, d, true); };
      if (planet) { Globe& G = earth(); G.press = nullptr; G.exag = 1; G.unlay();
        if (s == "globe") { G.centre(at::megiddo, 113); G.use({"world", "levant", "land", "jezreel", "megiddo"}); G.press = pressHill; land("g-megiddo", [&] { return G.patch("megiddo", 1500 / f, 1500 / f); }); land("g-jezreel", [&] { return G.patch("jezreel", 1500 / f, 1500 / f, "megiddo", 5); }); land("g-land", [&] { return G.patch("land", 900 / f, 1120 / f, "jezreel"); }); land("g-levant", [&] { return G.patch("levant", 800 / f, 920 / f, "land"); }); land("g-world", [&] { return G.patch("world", 900 / f, 740 / f, "levant"); }); land("g-ball", [&] { return G.ball(); }); hill(); }
        if (s == "map") { G.centre(at::valley, 60); G.use({"world", "levant", "land", "jezreel"}); G.exag = 2.1f; land("m-jezreel", [&] { return G.patch("jezreel", 1100 / f, 1100 / f, "", 5); }); land("m-land", [&] { return G.patch("land", 1300 / f, 1610 / f, "jezreel"); }); land("m-levant", [&] { return G.patch("levant", 1200 / f, 1380 / f, "land"); }); land("m-world", [&] { return G.patch("world", 1000 / f, 820 / f, "levant"); }); land("m-ball", [&] { return G.ball(); }); }
        if (s == "valley") { G.centre(at::valley, 60); G.use({"levant", "land", "jezreel", "megiddo", "brow"}); G.exag = 1.35f; land("v-jezreel", [&] { return G.patch("jezreel", 1900 / f, 1900 / f, "", 7); }); land("v-land", [&] { return G.patch("land", 1100 / f, 1360 / f, "jezreel"); }); land("v-levant", [&] { return G.patch("levant", 700 / f, 800 / f, "land"); }); }
        if (s == "field") { G.centre(at::field, 0); G.use({"levant", "land", "jezreel", "megiddo"}); float up = G.height(at::field); G.centre(at::field, up); land("f-megiddo", [&] { return G.patch("megiddo", 900 / f, 900 / f); }); land("f-jezreel", [&] { return G.patch("jezreel", 1100 / f, 1100 / f, "megiddo", 5); }); land("f-land", [&] { return G.patch("land", 700 / f, 860 / f, "jezreel"); });
          for (int side = 0; side < 2; side++) for (int b = 0; b < 8; b++) stride[side].push_back(piece("runner" + std::to_string(side) + std::to_string(b), [=] { Mesh m = runnerMesh(b / 8.f, side, .0135f * k); dye(m, M_CLOTH, side ? BROWN : INDIGO); return m; }));
          for (int side = 0; side < 2; side++) for (int i = 0; i < 1500; i++) { Body b; b.fixed = false; b.x = b.was = Sc(0); b.tint = V3{.85f, .85f, .85f} + V3{.3f, .3f, .3f} * hf(i, 930 + side); b.ambient = .85f; army[side].push_back(w.add(stride[side][0], b)); } }
        if (s == "brow") { G.centre(at::brow, 0); G.use({"levant", "land", "jezreel", "brow"}); float up = G.height(at::brow); G.centre(at::brow, up + 2.2f); G.press = [](V3 q) { return 9 * smooth(46, 12, hypotf(q.x, q.z)); }; land("b-brow", [&] { return G.patch("brow", 1400 / f, 1400 / f, "", 3); }); land("b-jezreel", [&] { return G.patch("jezreel", 1900 / f, 1900 / f, "brow", 5); }); land("b-land", [&] { return G.patch("land", 1100 / f, 1360 / f, "jezreel"); }); land("b-levant", [&] { return G.patch("levant", 600 / f, 690 / f, "land"); });
          Xf turn = Ry(rad(180 - 225)); stand("ledge", [=] { Mesh all; all.join(browMesh(.030f * k), turn); return all; }, {1, 1, 1}, .9f); stand("boy", [=] { Mesh m = boyMesh(.0030f * k), all; dye(m, M_CLOTH, WOOL); dye(m, M_CURL, 16); m.join(curlsMesh()); all.join(m, turn * Tr(0, browAt(0, 0) - .012f, 0)); return all; }, {1.05f, 1.02f, .96f}, .9f); for (int i = 0; i < 4; i++) prop("grass" + std::to_string(i), [i] { return grassMesh(i); }, {1, 1, 1}, .8f); } }
      if (s == "floor") { if (floor.px.empty()) floor.load(letters + "/mosaic.png"); stand("stones", [&] { return floor.stones(); }, {1, 1, 1}, 1); stand("bed", [&] { return floor.bed(); }, V3{.62f, .55f, .47f}, .8f); stand("pit", [&] { return floor.pit(); }, V3{.80f, .83f, .85f}, .9f); prop("skin", [&] { return floor.skin(); }, V3{.80f, .83f, .85f}, .95f); prop("spade", [] { return spadeMesh(.0017f); }); }
      ck.say(("set " + s).c_str()); }
    if (l != look) { look = l; w.look = lookNamed(l); w.commit(); if (sliceIs && l == "late") bakeSlice(); }
    for (auto& b : w.bodies) if (!b.fixed) b.x = b.was = Sc(0); for (auto& r : resting) w.bodies[r.first].x = w.bodies[r.first].was = r.second;
    w.lamps.clear(); w.fill = nullptr; w.cutBody = -1; w.gone = nullptr; w.look = lookNamed(l); night = seaGlow = sandGlow = dim = 0; lit.clear(); for (float& g : wordGlow) g = 0;
  }
  Body& body(const string& n) { return w.bodies[tag.at(n)]; }

  /** The slice twice over: once by the light of the sky, once by its own lamps, so that the lamps can come on town by town. */
  void bakeSlice() {
    Mesh& m = *sliceIs; size_t n = m.p.size(); string f = file("slice.light"); vector<V3> both(n * 2); FILE* i = fopen(f.c_str(), "rb"); bool ok = false; if (i) { ok = fread(both.data(), 12, n * 2, i) == n * 2 && fgetc(i) == EOF; fclose(i); }
    if (!ok) { fprintf(stderr, " lighting the slice\n"); int rays = detail < .8f ? 24 : 72; Xf hide = w.bodies[tag["flank"]].x; w.bodies[tag["flank"]].x = Sc(0); w.commit(); w.bake({&m}, rays, 1, 2, false); std::copy(m.light.begin(), m.light.end(), both.begin()); Look day = w.look; w.look.sunCol = {}; w.look.sky = 0; for (auto& q : roomLamps()) w.lamps.push_back({hillWorld(q.first), V3{1.0f, .60f, .26f} * 2.1f, .05f, 9.f}); w.bake({&m}, rays / 2, 1, 1, true); std::copy(m.light.begin(), m.light.end(), both.begin() + n); w.look = day; w.lamps.clear(); w.bodies[tag["flank"]].x = hide; FILE* o = fopen(f.c_str(), "wb"); if (!o) die("cannot write " + f); fwrite(both.data(), 12, n * 2, o); fclose(o); }
    sliceDay.assign(both.begin(), both.begin() + n); sliceLamp.assign(both.begin() + n, both.end()); sliceTown.resize(n); parfor(n / 4096 + 1, [&](int c) { for (size_t q = (size_t)c * 4096; q < min(n, (size_t)(c + 1) * 4096); q++) { V3 p = hillTurn().inv(m.p[q]); sliceTown[q] = clampf(floorf((p.y + sag(p.x, p.y / LAYER) + .05f) / LAYER), 0, CITIES - 1); } }); lightSlice(vector<float>(CITIES, 0.f)); }
  void lightSlice(const vector<float>& on) { if (!sliceIs || sliceDay.empty()) return; Mesh& m = *sliceIs; m.light.resize(m.p.size()); parfor(m.p.size() / 4096 + 1, [&](int c) { for (size_t q = (size_t)c * 4096; q < min(m.p.size(), (size_t)(c + 1) * 4096); q++) m.light[q] = sliceDay[q] + sliceLamp[q] * on[sliceTown[q]]; }); }
  static float flicker(float t, float s) { return .86f + .10f * sinf(t * 11 + s * 7) * sinf(t * 7.3f + s) + .08f * gnoise({t * 9, s * 5, 1}); }
};
