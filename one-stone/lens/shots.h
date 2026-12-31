// Which scene is on, and how one becomes the next.
#pragma once
#include "direct.h"

#define SETS SET("site", Site) SET("roll", Roll) SET("desk", Desk) SET("inner", Inner) SET("planet", Planet) SET("legion", Legion) SET("table", Table) SET("press", Press) SET("reading", Reading)
struct Cut { string scene, next; float mix = 0, hole = 0, shift = 0; bool calm = false; float cx = .5f, cy = .5f, tear = 0, veil = 0; V3 veilCol{1, 1, 1}; float whip = 0, wx = 1, wy = 0, go = 0, first = 0, rim = 0, dark = 1, leaf = -1, leafWas = -1, start = 0, lid = 0, oval = 0, page = -1, pageWas = -1; };        // page: the old picture is turned over like the page of a book, 0..1        // oval: how long the straight part of the opening is, against its radius
struct Name { const char* key; const char* set; float a, b; V3 p; };
inline vector<Name> labels() { return {}; }
inline Cut plan(float t) { Cut c; const float I = at("inside"), P = at("pen"), R = at("rome"), L = at("closes"), W_ = at("turns") - .85f, U = at("until") + .30f, T = at("treasure"), H = at("leather"), D = at("worthless"), S = at("seven") + .02f, M = at("misc"), O = at("older"), E = at("empires");
  c.scene = t < I ? "site" : t < P ? "roll" : t < R + .02f ? "desk" : t < L ? "legion" : t < W_ ? "inner" : t < U ? "planet" : t < T ? "site" : t < H ? "inner" : t < S ? "table" : t < M ? "planet" : t < O ? "press" : t < E ? "reading" : "site";
  auto cross_ = [&](float m, float half, const char* a, const char* b) { if (fabsf(t - m) >= half) return; c.scene = a; c.next = b; c.mix = ease(sat((t - m + half) / (2 * half))); }; auto hump = [&](float m, float half) { const float q = sat(1 - fabsf(t - m) / half); return q * q * (3 - 2 * q); };
  /** A round opening from radius r0 to r1 in which the next scene is seen. */
  auto iris = [&](float a, float b, const char* outside, const char* inside, float r0, float r1, float cx, float cy, float in, float out) { if (t < a || t > b) return; c.scene = outside; c.next = inside; c.calm = true; c.hole = r0 * powf(r1 / r0, ease(sat((t - a) / (b - a)))); c.mix = in * out; c.cx = cx; c.cy = cy; c.rim = .10f; c.dark = .8f; };
  cross_(I, .13f, "site", "roll"); cross_(P, .11f, "roll", "desk"); cross_(R + .03f, .16f, "desk", "legion");                                      // four drops become four torches
  iris(L - .22f, L + .36f, "inner", "legion", 1.25f, .068f, .516f, .502f, 1, 1 - smooth(L + .22f, L + .36f, t));                                        // the night is seen from inside the jar
  cross_(W_, .14f, "inner", "planet"); cross_(U, .07f, "planet", "site"); cross_(T, .10f, "site", "inner");
  iris(H - .14f, H + .26f, "inner", "table", .108f, 1.25f, .527f, .501f, smooth(H - .14f, H - .04f, t), 1);                                              // through the mouth of the jar into his hands
  if (fabsf(t - D) < .17f) { c.whip = .34f * hump(D, .17f); c.wx = 1; c.wy = .16f; }
  iris(S - .16f, S + .30f, "table", "planet", .046f, 1.25f, .500f, .489f, smooth(S - .16f, S - .05f, t), 1);                                             // through the roll, out over the earth
  cross_(M, .07f, "planet", "press"); if (fabsf(t - M) < .18f) { c.whip = .42f * hump(M, .18f); c.wx = .22f; c.wy = 1; }
if (t > O - .30f && t < O + .42f) { auto k = [&](float x) { return sat((x - O + .30f) / .72f); }; c.scene = "press"; c.next = "reading"; c.page = k(t); c.pageWas = k(t - .017f); }          // the newspaper is turned like a page
  cross_(E - .02f, .10f, "reading", "site"); if (t > E - .60f && t < E + .50f) { c.veil = .94f * (t < E ? smooth(E - .60f, E - .06f, t) : 1 - smooth(E + .02f, E + .50f, t)); c.veilCol = V3{.98f, .80f, .55f}; }
  return c; }
