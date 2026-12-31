// Which scene is on, and how one becomes the next.
#pragma once
#include "direct.h"

#define SETS SET("jewel", Land) SET("hall", Treasure) SET("karnak", Temple) SET("sign", Sign) SET("found", Found) SET("bangle", Bangle) SET("court", Parade) SET("forge", Forge) SET("room", Room)
struct Cut { string scene, next; float mix = 0, hole = 0, shift = 0; bool calm = false; float cx = .5f, cy = .5f, tear = 0, veil = 0; V3 veilCol{1, 1, 1}; float whip = 0, wx = 1, wy = 0, go = 0, first = 0, rim = 0, dark = 1, leaf = -1, leafWas = -1, start = 0, lid = 0, oval = 0; };        // oval: how long the straight part of the opening is, against its radius
struct Name { const char* key; const char* set; float a, b; V3 p; };
inline vector<Name> labels() { return {}; }
inline Cut plan(float t) { Cut c; struct Step { const char* set; float a; }; const Step S[] = {{"court", 0}, {"sign", at("signed") - .08f}, {"hall", at("king") + .04f}, {"jewel", at("fifth") - .10f}, {"karnak", at("wall") - .04f}, {"jewel", at("map") + .42f}, {"found", at("stone") - .02f}, {"jewel", at("missing") + .10f}, {"hall", at("paid") + .02f}, {"bangle", at("where") - .02f}, {"forge", at("newking") - .04f}, {"court", at("walk") - .12f}, {"room", at("away") + .02f}, {"court", at("same1") - .04f}, {"room", at("nogold") + .02f}, {"court", at("began") - .30f}};
  const int n = sizeof S / sizeof *S; int i = 0; while (i < n - 1 && t >= S[i + 1].a) i++; c.scene = S[i].set; auto fade = [&](int k, float before, float after) { const float T = S[k].a; if (t < T - before || t > T + after) return; const float u = (t - T + before) / (before + after); c.scene = S[k - 1].set; c.next = S[k].set; c.mix = ease(u); };
  fade(1, .10f, .04f); fade(3, .22f, .14f); fade(8, .14f, .12f); fade(9, .30f, .12f); fade(11, .20f, .12f); fade(12, .10f, .10f); fade(15, .04f, .50f);
  auto open_ = [&](int k, float before, float after, float r0, float oval, float r1 = 1.35f) { const float T = S[k].a; if (t < T - before || t > T + after) return; const float u = (t - T + before) / (before + after); c.scene = S[k - 1].set; c.next = S[k].set; c.calm = true; c.mix = 1; c.hole = r0 * powf(r1 / r0, powf(u, 1.5f)); c.oval = oval; c.rim = 2.4f * (1 - u); };
  open_(2, .26f, .22f, .030f, 1.05f); open_(7, .26f, .24f, .012f, 0); open_(10, .30f, .24f, .012f, 0);
  { const float T = S[4].a; if (fabsf(t - T) < .24f) { c.whip = .34f * (1 - fabsf(t - T) / .24f); c.wx = 1; c.wy = .06f; c.go = t < T ? 1 : -1; } } { const float T = S[6].a; if (t > T - .20f && t < T + .36f) { c.veil = .96f * bump(t, T - .20f, T - .02f, T + .02f, T + .36f); c.veilCol = V3{.62f, .47f, .28f}; } } { const float T = S[14].a; if (t > T - .22f && t < T + .20f) { c.veil = .97f * bump(t, T - .22f, T - .02f, T + .0f, T + .18f); c.veilCol = V3{2.6f, 2.2f, 1.6f}; } }
  { const float T = Bangle::turns(); if (t > T - .08f && t < T + .15f) { c.veil = .90f * bump(t, T - .08f, T - .005f, T + .01f, T + .15f); c.veilCol = V3{3.0f, 2.25f, 1.15f}; } }
  { const float T = at("informative") + .80f; if (fabsf(t - T) < .22f) { c.whip = .30f * (1 - fabsf(t - T) / .22f); c.wx = 1; c.wy = -.04f; c.go = t < T ? 1 : -1; } }
  return c; }
