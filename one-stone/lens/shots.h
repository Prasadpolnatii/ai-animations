// Which scene is on, and how one becomes the next.
#pragma once
#include "direct.h"

#define SETS SET("site", Site) SET("roll", Roll) SET("desk", Desk) SET("inner", Inner) SET("planet", Planet)
struct Cut { string scene, next; float mix = 0, hole = 0, shift = 0; bool calm = false; float cx = .5f, cy = .5f, tear = 0, veil = 0; V3 veilCol{1, 1, 1}; float whip = 0, wx = 1, wy = 0, go = 0, first = 0, rim = 0, dark = 1, leaf = -1, leafWas = -1, start = 0, lid = 0, oval = 0; };        // oval: how long the straight part of the opening is, against its radius
struct Name { const char* key; const char* set; float a, b; V3 p; };
inline vector<Name> labels() { return {}; }
inline Cut plan(float t) { Cut c; c.scene = t < at("inside") ? "site" : t < at("pen") ? "roll" : t < at("rome") + .1f ? "desk" : t < at("turns") ? "inner" : t < at("until") + .30f ? "planet" : t < at("treasure") ? "site" : t < at("leather") ? "inner" : t < at("seven") + .1f ? "site" : t < at("misc") ? "planet" : "site"; return c; }
