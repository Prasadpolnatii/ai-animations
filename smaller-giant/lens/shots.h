// Which scene is on, and how one becomes the next.
#pragma once
#include "cave.h"
#include "fit.h"
#include "journey.h"
#include "shreds.h"
#include "unroll.h"

#define SETS SET("land", Journey) SET("cliff", Cliff) SET("jar", Jar) SET("roll", Unroll) SET("shreds", Shreds) SET("fit", Fits)
struct Cut { string scene, next; float mix = 0, hole = 0, shift = 0; bool calm = false; float cx = .5f, cy = .5f, tear = 0, veil = 0; V3 veilCol{1, 1, 1}; float whip = 0, wx = 1, wy = 0, go = 0, first = 0, rim = 0, dark = 1, leaf = -1, leafWas = -1, start = 0, lid = 0, oval = 0, page = -1, pageWas = -1; };        // page: the old picture is turned over like the page of a book, 0..1        // oval: how long the straight part of the opening is, against its radius
struct Name { const char* key; const char* set; float a, b; V3 p; };
inline vector<Name> labels() { return {}; }
inline Cut plan(float t) { Cut c; const float ND = at("notd"), T1 = at("this1"), MO = at("most"), AN = at("another") + .02f, IN = at("into") + .72f, SC = at("scrolls") - .04f, HU = at("hunt"), C4 = at("cave4"), CH = at("changed") + .10f, A2 = at("and2") - .10f, EV = at("every"), BO = at("boy"), SP = at("spelling"), AW = at("aword"), FA = at("falls") + .05f, SM = at("smaller"), E = at("end");
  c.scene = t < AN ? "land" : t < IN ? "cliff" : t < SC ? "jar" : t < HU ? "roll" : t < C4 ? "land" : t < CH ? "shreds" : t < A2 ? "fit" : "land";
  auto cross_ = [&](float m, float half, const char* a, const char* b) { if (fabsf(t - m) >= half) return; c.scene = a; c.next = b; c.mix = ease(sat((t - m + half) / (2 * half))); }; auto hump = [&](float m, float half) { const float q = sat(1 - fabsf(t - m) / half); return q * q * (3 - 2 * q); };
  /** The camera is torn round: both pictures are blurred in the same direction, the cut lies in the middle. */
  auto whip = [&](float m, float half, float much, float x, float y) { if (fabsf(t - m) < half) { c.whip = much * hump(m, half); c.wx = x; c.wy = y; } };
  /** A round opening from radius r0 to r1 in which the next scene is seen. */
  auto iris = [&](float a, float b, const char* outside, const char* inside, float r0, float r1, float cx, float cy, float in, float out) { if (t < a || t > b) return; c.scene = outside; c.next = inside; c.calm = true; c.hole = r0 * powf(r1 / r0, ease(sat((t - a) / (b - a)))); c.mix = in * out; c.cx = cx; c.cy = cy; c.rim = .10f; c.dark = .8f; }; (void)iris;
  auto veil = [&](float m, float before, float after, float much, V3 col) { if (t > m - before && t < m + after) { c.veil = much * (t < m ? smooth(m - before, m - .01f, t) : 1 - smooth(m + .01f, m + after, t)); c.veilCol = col; } };
  whip(ND, .17f, .44f, 1, .10f); whip(T1, .16f, .40f, -1, .35f); whip(MO, .08f, .10f, 0, 1);
  cross_(AN, .07f, "land", "cliff"); whip(AN, .18f, .42f, 1, -.12f);
  cross_(IN, .10f, "cliff", "jar"); cross_(SC, .12f, "jar", "roll");
  cross_(HU, .13f, "roll", "land"); cross_(C4, .08f, "land", "shreds"); whip(C4, .17f, .30f, .2f, 1);
  cross_(CH, .17f, "shreds", "fit"); veil(CH, .30f, .34f, .78f, V3{.96f, .93f, .86f});
  whip(SP, .07f, .16f, 1, 0); whip(AW, .07f, .16f, 1, 0);
  cross_(A2, .20f, "fit", "land"); veil(A2, .26f, .36f, .80f, V3{.05f, .055f, .065f});
  whip(EV, .15f, .36f, -1, 0); whip(BO, .11f, .24f, 1, .05f); whip(FA, .05f, .10f, 0, 1); whip(SM, .15f, .30f, 0, 1); (void)E; return c; }
