// What a goldsmith of the pharaohs works with: gold, bronze, lapis lazuli, turquoise, green feldspar, honey-coloured stone, calcite.
#pragma once
#include "sky.h"

namespace gem {
  inline V3 GOLD() { return {1.00f, .715f, .270f}; }
  inline V3 BRONZE() { return {.800f, .565f, .275f}; }
  /** Beaten and polished metal. p: a place on the thing, one unit is about a hand; hammer: how much of the blows one still sees. */
  inline void metal(Skin& s, V3 col, V3 p, V3 n, float size, float rough, float hammer) { s.metal = 1; s.col = col * (.97f + .06f * gnoise(p * 7.f)); s.rough = rough * (1 + .30f * gnoise(p * 23.f)); s.n = n; if (hammer > 0) { const float f = 1 - smooth(.02f, .20f, size); if (f > 0) s.n = stuff::rough(p * 9.f, n, .08f, hammer * f, [](V3 q) { return gnoise(q) + .45f * gnoise(q * 2.3f + v3(9)); }); } }
  /** Deep blue with clouds of lighter blue, a few pale threads and specks of fool's gold. q: one unit is about a finger's breadth. */
  inline void lapis(Skin& s, V3 q, float size, float shade) { const float a = fbm(q * 1.3f, 4), b = stuff::vein(q * .9f + v3(7), 9.f); s.col = mix(V3{.0050f, .0185f, .170f}, V3{.0140f, .0560f, .360f}, sat(.42f + .75f * a)) * shade; s.col = mix(s.col, V3{.34f, .40f, .55f}, .22f * b * smooth(.1f, .5f, a)); s.rough = 1; s.coat = 1; s.shine = .055f; const float f = 1 - smooth(.012f, .10f, size); if (f > 0) { const V3 c = q * 7.f; const V3 i{floorf(c.x), floorf(c.y), floorf(c.z)}; const uint32_t k = cell3((int)i.x, (int)i.y, (int)i.z); if (hf(k) < .13f) { const V3 at = i + hv(k, 5); if (len(c - at) < .10f + .20f * hf(k, 6)) { s.col = mix(s.col, V3{.95f, .74f, .32f}, f); s.metal = f; s.rough = .25f; s.coat = 1 - f; } } } }
  /** Turquoise with fine brown threads of the rock it grew in. */
  inline void turquoise(Skin& s, V3 q, float size, float shade) { const float a = fbm(q * 1.1f + v3(3), 3), b = stuff::vein(q * 1.6f, 22.f); s.col = mix(V3{.016f, .285f, .250f}, V3{.060f, .480f, .400f}, sat(.5f + .7f * a)) * shade; s.col = mix(s.col, V3{.10f, .085f, .045f}, .50f * b * (1 - smooth(.05f, .5f, size))); s.rough = 1; s.coat = .9f; s.shine = .10f; }
  /** Green feldspar and malachite: soft bands. */
  inline void green(Skin& s, V3 q, float size, float shade) { const float a = sinf(q.x * 2.1f + q.z * 3.3f + 3.2f * fbm(q * .55f, 3)); s.col = mix(V3{.012f, .125f, .052f}, V3{.050f, .300f, .125f}, sat(.5f + .5f * a)) * shade; (void)size; s.rough = 1; s.coat = 1; s.shine = .075f; }
  inline void calcite(Skin& s, V3 q, float size, float shade) { const float a = fbm(q * .8f + v3(11), 4), b = fabsf(sinf(q.x * 1.3f + q.z * .8f + 2.6f * fbm(q * .4f, 3))); s.col = mix(V3{.66f, .49f, .27f}, V3{.86f, .72f, .47f}, sat(.5f + .8f * a)) * shade; s.col = s.col * (.90f + .12f * b); (void)size; s.rough = 1; s.coat = 1; s.shine = .085f; }
  /** Stone like honey: light goes a little way in. */
  inline void honey(Skin& s, V3 q, float size, float shade) { const float a = fbm(q * 1.0f + v3(23), 4); s.col = mix(V3{.52f, .245f, .050f}, V3{.80f, .430f, .115f}, sat(.5f + .9f * a)) * shade; (void)size; s.rough = 1; s.coat = 1; s.shine = .06f; }
}
