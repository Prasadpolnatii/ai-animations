// The one stage of the film: a board of 72 x 140 blocks in a dark hall, and everything that can stand on it.
#pragma once
#include "pieces.h"

struct Stage {
  World w; std::unordered_map<string, std::unique_ptr<Model>> kit; vector<std::unique_ptr<Model>> relief; string cache; float detail = 1;
  Model& model(const string& name, std::function<Mesh()> make) { auto& m = kit[name]; if (m) return *m; m = std::make_unique<Model>(); string f = cache + "/" + name + ".mesh"; if (cache.empty() || !m->m.load(f)) { m->m = make(); if (!cache.empty()) m->m.save(f); } w.ready(*m); return *m; }
  Model& get(const string& n) { auto it = kit.find(n); if (it == kit.end()) die("no such shape: " + n); return *it->second; }
  static constexpr float LIFT = .00046f, SEA = -.07f;                            // blocks a metre of height is drawn as; the sea lies a little lower
  static float ground(float u, float v) { const Board& B = board(); float x = clampf(u * 10, 0, 719.99f), y = clampf(v * 10, 0, 1399.99f); int i = x, j = y; x -= i; y -= j; auto g = [&](int a, int b) { float h = B.h[(size_t)b * 721 + a]; return h > 0 ? .035f + h * LIFT : SEA; }; return mix(mix(g(i, j), g(i + 1, j), x), mix(g(i, j + 1), g(i + 1, j + 1), x), y); }

  Stage(const string& cacheDir, const string& map, const string& letters, float d) : cache(cacheDir), detail(d) {
    board().load(map, letters); board().smoothen(ground); w.paint = paintAll; const float q = 1 / d; Clock ck; vector<std::pair<string, std::function<Mesh()>>> all = {{"king", king}, {"queen", queen}, {"vizier", vizier}, {"pawn", pawn}, {"guard", guard}, {"knight", [=] { return knight(.022f * q); }}, {"die", [=] { return die(.014f * q); }}, {"column", column}, {"rod", rod}, {"door", door}, {"INDIA", [=] { return standing(letters + "/word-INDIA.png", 3.f, .55f, .045f * q); }}, {"ETHIOPIA", [=] { return standing(letters + "/word-ETHIOPIA.png", 3.f, .55f, .045f * q); }}, {"PERSIA", [=] { return standing(letters + "/word-PERSIA.png", 3.f, .55f, .045f * q); }}, {"flat", [] { return slab(.25f); }}, {"post", post}};
    for (auto& a : all) model(a.first, a.second);
    model("floor", [] { Mesh m; auto quad = [&](float x0, float z0, float x1, float z1) { uint32_t f = m.p.size(); for (int k = 0; k < 4; k++) m.add({k & 1 ? x1 : x0, 0, k & 2 ? z1 : z0}, {0, 1, 0}, P_FLOOR); m.tri(f, f + 2, f + 1); m.tri(f + 1, f + 2, f + 3); }; quad(-900, -900, 0, 900); quad(72, -900, 900, 900); quad(0, 0, 72, 900); quad(0, -900, 72, -140); return m; }); model("shaft", shaft); for (int r = 0; r < 4; r++) model("wall" + std::to_string(r), [=] { return wall(r, 4.2f, .11f * q); });
    model("frame", [] { Mesh m; auto box = [&](V3 lo, V3 hi) { V3 c = (lo + hi) * .5f, h = (hi - lo) * .5f; static const V3 N[6] = {{1, 0, 0}, {-1, 0, 0}, {0, 1, 0}, {0, -1, 0}, {0, 0, 1}, {0, 0, -1}}; for (auto& n : N) { V3 q = fabsf(n.y) > .5f ? V3{1, 0, 0} : V3{0, 1, 0}, b = cross(n, q); uint32_t v[4]; for (int k = 0; k < 4; k++) v[k] = m.add(c + (n + q * (k & 1 ? 1.f : -1.f) + b * (k & 2 ? 1.f : -1.f)) * h, n, P_RIM); m.tri(v[0], v[1], v[2]); m.tri(v[1], v[3], v[2]); } }; const float t = 2.2f, y0 = -1.6f, y1 = .35f; box({-t, y0, -140 - t}, {0, y1, t}); box({72, y0, -140 - t}, {72 + t, y1, t}); box({0, y0, 0}, {72, y1, t}); box({0, y0, -140 - t}, {72, y1, -140}); return m; });
    relief.resize(Board::NI * Board::NJ); parfor(relief.size(), [&](int n) { int i = n % Board::NI, j = n / Board::NI; relief[n] = std::make_unique<Model>(); relief[n]->m = slab(.25f, [&](float x, float z) { return ground(i + .5f + x, j + .5f - z); }, 10, P_RELIEF); }, 32); for (auto& r : relief) w.ready(*r, RTC_BUILD_QUALITY_MEDIUM); ck.say("the board");
  }
};
