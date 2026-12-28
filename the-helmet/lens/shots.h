// Cameras, light and the order of the scenes.
#pragma once
#include "helmet.h"
#include "sky.h"
#include "citadel.h"
#include "treasury.h"
#include "river.h"
#include "watcher.h"

/** Only for looking at the helmet. */
struct Studio : Set { DaySky day; float rust = 0; void build() override { w.sky = [this](V3 d, bool eye) { return day(d, eye); }; w.paint = [this](const World&, const Hit& h, float size, Skin& s) { if (h.th->skin >= 60 && helm::paint(h, size, s, h.th->k[0])) return; common(h, size, s); }; }
  void show(float t, float, Shot& s) override { const int k = (int)t; const float a = fract(t) * TAU; const bool old = k == 1 || k == 3; helm::put(*this, Tr(0, .16f, 0), Tr(0, .16f, 0), .05f, .12f, old); for (auto& q : w.things) q.k[0] = old ? 1 : 0; put(model("floor", [] { Mesh m; boxInto(m, Tr(0, -.02f, 0), {3, .02f, 3}, M_ROCK); return m; }), Xf{}); const float r = k >= 2 ? .34f : .62f; const V3 mid{0, k >= 2 ? .22f : .185f, 0}; s.cam.look(mid + V3{r * sinf(a), k >= 2 ? .05f : .10f, r * cosf(a)}, mid, 34); s.was = s.cam; s.cam.focus = s.was.focus = r - .08f; s.cam.lens = s.was.lens = .0025f; w.suns.push_back({day.sun, V3{1, .88f, .68f} * 6.f, .010f, 0}); s.haze.thick = 0; s.g.contrast = 1.36f; s.g.bloom = .09f; } };

#define SETS SET("studio", Studio) SET("citadel", Citadel) SET("treasury", Treasury) SET("river", River) SET("watcher", Watcher)
struct Cut { string scene, next; float mix = 0, hole = 0, shift = 0; };
struct Name { const char* key; const char* set; float a, b; V3 p; };
constexpr float LOOP = 80.f;
inline Cut plan(float) { return {"studio", ""}; }
inline vector<Name> labels() { return {}; }
