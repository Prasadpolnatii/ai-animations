// Cameras, light and the order of the scenes.
#pragma once
#include "helmet.h"
#include "sky.h"
#include "citadel.h"
#include "treasury.h"
#include "river.h"
#include "watcher.h"
#include "lamps.h"
#include "dig.h"

/** Only for looking at the helmet. */
struct Studio : Set { DaySky day; float rust = 0; void build() override { w.sky = [this](V3 d, bool eye) { return day(d, eye); }; w.paint = [this](const World&, const Hit& h, float size, Skin& s) { if (h.th->skin >= 60 && helm::paint(h, size, s, h.th->k[0])) return; common(h, size, s); }; }
  void show(float t, float, Shot& s) override { const int k = (int)t; const float a = fract(t) * TAU; const bool old = k == 1 || k == 3; helm::put(*this, Tr(0, .16f, 0), Tr(0, .16f, 0), .05f, .12f, old); for (auto& q : w.things) q.k[0] = old ? 1 : 0; put(model("floor", [] { Mesh m; boxInto(m, Tr(0, -.02f, 0), {3, .02f, 3}, M_ROCK); return m; }), Xf{}); const float r = k >= 2 ? .34f : .62f; const V3 mid{0, k >= 2 ? .22f : .185f, 0}; s.cam.look(mid + V3{r * sinf(a), k >= 2 ? .05f : .10f, r * cosf(a)}, mid, 34); s.was = s.cam; s.cam.focus = s.was.focus = r - .08f; s.cam.lens = s.was.lens = .0025f; w.suns.push_back({day.sun, V3{1, .88f, .68f} * 6.f, .010f, 0}); s.haze.thick = 0; s.g.contrast = 1.36f; s.g.bloom = .09f; } };

#define SETS SET("studio", Studio) SET("citadel", Citadel) SET("treasury", Treasury) SET("river", River) SET("watcher", Watcher) SET("lamps", Lamps) SET("ink", Ink) SET("dig", Dig) SET("dig-new", DigNew)
struct Cut { string scene, next; float mix = 0, hole = 0, shift = 0; bool calm = false; };        // shift: how much later or earlier the clock of the next scene stands; calm: the circle has a soft, even edge
struct Name { const char* key; const char* set; float a, b; V3 p; };
#define LOOP at("end")
/** Which set is filmed at `t`, and how one hands over to the next: a hard cut, two that melt, or a circle that opens. */
inline Cut plan(float t) { struct Step { const char* set; float a, before, after; bool ring; }; static const Step S[] = {{"citadel", 0, 0, 0, false}, {"river", at("river"), .10f, .14f, false}, {"treasury", at("coins"), .16f, .12f, true}, {"citadel", at("gates"), .10f, .14f, false}, {"watcher", at("watch"), 0, 0, false}, {"citadel", at("path"), 0, 0, false}, {"lamps", at("letter"), .06f, .16f, false}, {"ink", at("wake"), 0, 0, false}, {"citadel", at("thief"), .05f, .08f, false}, {"dig", at("dig"), .14f, .16f, false}, {"watcher", at("eyes"), .16f, .12f, false}}; const int n = sizeof S / sizeof *S; int i = 0; while (i + 1 < n && t >= S[i + 1].a) i++; Cut c; c.scene = S[i].set; auto over = [&](const Step& q, const char* from) { const float k = ramp(t, q.a - q.before, q.a + q.after); c.scene = from; c.next = q.set; if (q.ring) c.hole = .004f + 1.20f * powf(k, 1.6f); else c.mix = k; }; if (i && S[i].after > 0 && t < S[i].a + S[i].after) over(S[i], S[i - 1].set); else if (i + 1 < n && S[i + 1].before > 0 && t > S[i + 1].a - S[i + 1].before) over(S[i + 1], S[i].set);
  const float Q = at("whose"), Y = at("eyes"); if (c.scene == "dig" && c.next.empty() && t > Q + .30f && t < Y - .3f) { const float k = bump(t, Q + .55f, Q + 1.15f, Y - 1.55f, Y - .75f); if (k > .002f) { c.next = "dig-new"; c.mix = k; if (k > .998f) { c.scene = "dig-new"; c.next = ""; c.mix = 0; } } }        // for a while it is again as it was
  const float Z = LOOP; if (t > Z - .34f) { c.scene = "watcher"; c.next = "citadel"; c.shift = -Z; c.calm = true; c.hole = .070f + 1.15f * powf(sat((t - Z + .34f) / .32f), 2.0f); } return c; }
inline vector<Name> labels() { return {{"lydia", "treasury", at("more") + .5f, at("toss"), persia().at(31.9f, 37.95f)}, {"persia", "treasury", at("oracle"), at("toss"), persia().at(49.6f, 33.4f)}}; }
