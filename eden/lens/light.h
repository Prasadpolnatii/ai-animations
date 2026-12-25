// The sun or moon, the sky, and what colour things are. Radiance leaving a matte surface = its colour x the light on it.
#pragma once
#include "img.h"

struct Look {                                            // one lighting set-up
  V3 sun = aim(-34, 52), sunCol{3.55f, 3.25f, 2.80f}; float sunSize = .0060f;                 // direction to the light, its strength, half-width in radians
  V3 zenith{.115f, .235f, .50f}, horizon{.44f, .55f, .68f}, glow{.55f, .43f, .29f};
  float sky = 1.25f, stars = 0, moon = 0;                     // moon: apparent half-width in radians; it hangs in the direction `sun`
  float fog = .0009f, fogFall = .012f, shafts = 1, mie = .62f; V3 fogCol{.34f, .35f, .37f};  // haze per metre, how fast it thins with height, light shafts, forward glow
  V3 fill{.36f, .30f, .23f};                              // light bounced onto moving things, which have no baked light of their own
  float exposure = 1, night = 0; float clouds = 0; V3 beyond{}, open{};                  // open: colour of the light from the whole sky, for sets that only know how much sky each spot sees
};
inline V3 starsAt(V3 d) {
  V3 c{}; for (int l = 0; l < 2; l++) { float R = l ? 210.f : 120.f; V3 q = d * R, i{floorf(q.x), floorf(q.y), floorf(q.z)}; uint32_t h = cell3(i.x + 900, i.y + 900, i.z + 900 + l * 77); if (hf(h) > (l ? .030f : .020f)) continue; V3 s = norm(i + V3{.3f + .4f * hf(h + 1), .3f + .4f * hf(h + 2), .3f + .4f * hf(h + 3)}); float a2 = 2 * (1 - dot(s, d)), big = powf(hf(h + 4), 5), w = l ? .0010f : .0011f + .0009f * big; c += mix(V3{.75f, .85f, 1}, V3{1, .86f, .68f}, hf(h + 5)) * ((.10f + 1.7f * big) * (l ? .5f : 1.f) * expf(-a2 / (w * w))); }
  float band = expf(-powf(dot(d, norm({.35f, .55f, -.75f})) * 3.1f, 2)); float dust = .5f + .5f * fbm(d * 5.f, 4); return c + V3{.020f, .022f, .030f} * (band * dust * dust * 1.3f); }
/** The moon's face: grey seas, bright rays, a few craters. (u, v) from -1 to 1 across the disc. */
inline V3 moonFace(float u, float v) { float z = sqrtf(max(0.f, 1 - u * u - v * v)); V3 p{u, v, z}; float sea = smooth(-.10f, .22f, fbm(p * 1.55f + V3{2.3f, 7.7f, 1}, 4) + .10f * gnoise(p * 6.f)), fine = fbm(p * 9.f, 3), ring = 0; for (int i = 0; i < 46; i++) { V3 r = hv(i, 1203); V3 c = norm({r.x * 2 - 1, r.y * 2 - 1, .25f + r.z}); float R = .018f + .06f * powf(hf(i, 1204), 4), d = len(p - c) / R; if (d < 2.2f) ring += (d < 1 ? -.22f * (1 - d * d) : 0) + .24f * expf(-powf((d - 1) * 4, 2)); } float ray = .16f * expf(-len(p - norm({-.15f, -.72f, .6f})) * 3.2f); return mix(V3{.86f, .84f, .80f}, V3{.42f, .43f, .47f}, sea) * (1 + .22f * fine + ring + ray) * (.72f + .28f * powf(z, .4f)); }
inline V3 skyAt(const Look& L, V3 d, bool sharp = false) {
  float e = max(d.y, 0.f), mu = dot(d, L.sun); V3 c = mix(L.horizon, L.zenith, powf(e, .52f));
  c += L.glow * (.55f * powf(max(mu, 0.f), 6.f) + 1.5f * powf(max(mu, 0.f), 48.f)) * (1 - .4f * e); if (d.y < 0) c = mix(c, L.horizon * .55f, sat(-d.y * 6));
  if (L.stars > 0 && sharp && d.y > 0) c += starsAt(d) * (L.stars * smooth(0, .12f, d.y) * .8f);
  if (L.moon > 0) { float a = acosf(clampf(mu, -1, 1)); if (a < L.moon) { if (sharp) { V3 x = norm(cross(L.sun, {0, 1, 0})), y = cross(x, L.sun); V3 f = moonFace(dot(d, x) / L.moon, dot(d, y) / L.moon); c = mix(c, f * V3{1.02f, .98f, .88f} * 1.15f, smooth(1, .985f, a / L.moon)); } } else c += L.sunCol * (.30f * expf(-(a - L.moon) * 16) + .07f * expf(-(a - L.moon) * 4.5f)); }
  return c * L.sky;
}

struct Lamp { V3 p, col; float soft = .25f; float reach = 40; bool shiny = true; };   // a flame or lamp: position, strength, size of the flame; one that is not shiny leaves no glint

enum Mat : uint8_t { M_ROCK, M_CARVED, M_SAND, M_STEP, M_BONE, M_CLAY, M_TOMB, M_DUST, M_CLOTH, M_IRON, M_BRONZE, M_WOOD, M_WICKER, M_ROPE, M_BLOCK, M_PLASTER, M_SKIN, M_FLAME, M_COIN, M_EARTH, M_CAMEL, M_WINDOW, M_LEAF, M_GROUND, M_ROOF, M_TREE, M_GOLD, M_HAIR, M_JUDEA, M_FLAG, M_WHITE, M_SCALE, M_HIDE, M_LIMEROCK, M_WATER, M_SEAL, M_PAPYRUS, M_LETTER, M_PRISM, M_PRISMTOP, M_FEATHER, M_CURL,
  M_FOLIAGE, M_BARK, M_GRASS, M_PETAL, M_FRUIT, M_TURF, M_WING, M_BLADE, M_GATE, M_DOOR, M_CLIFF, M_SCREEN, M_BLACKGLASS, M_STEEL, M_FOIL, M_SOLAR, M_PANEL, M_PAGE, M_GILT, M_LEATHER, M_VEIN, M_DUNE, M_BED, M_FLOOR, M_SEA, M_PATH, M_COUNT };

struct Stone { Tex col, nor; float metres; V3 mean; };              // one photographed surface: size of a tile in metres and its average colour
struct Stones {
  vector<Stone> s; enum { SANDSTONE, WORN, CLIFF, LEDGES, GRAVEL, PEBBLES, FINE, BLOCKS, RUBBLE, YELLOW, FLAGS };
  void load(const string& dir) {
    struct { const char* n; float m; } k[] = {{"sandstone_cracks", 3.2f}, {"worn_rock_natural_01", 4.5f}, {"cliff_side", 9.f}, {"old_sandstone_02", 7.f}, {"sandy_gravel_02", 2.6f}, {"gravelly_sand", 2.2f}, {"dense_sand", 2.4f}, {"sandstone_blocks_04", 5.2f}, {"medieval_blocks_05", 4.6f}, {"yellow_stone_wall", 4.2f}, {"monastery_stone_floor", 4.f}};
    s.resize(sizeof k / sizeof *k); parfor(s.size(), [&](int i) { s[i].col = Tex::load(dir + "/" + k[i].n + "-Diffuse.jpg", true); s[i].nor = Tex::load(dir + "/" + k[i].n + "-nor_gl.jpg", false); s[i].metres = k[i].m; float c[3]; s[i].col.read(.5f, .5f, 20, 0, c); s[i].mean = {c[0], c[1], c[2]}; });
  }
  /** Reads a stone on the two walls that face it most squarely. Returns colour over its average, and bends the normal. */
  V3 read(int which, V3 p, V3 n, V3& bend, float size, float dither, float strength, float zoom = 1) const {
    const Stone& t = s[which]; V3 a = vabs(n); int ma = a.x > a.y && a.x > a.z ? 0 : a.y > a.z ? 1 : 2, mi = a.x < a.y && a.x < a.z ? 0 : a.y < a.z ? 1 : 2, me = 3 - ma - mi; if (ma == mi) { ma = 0; mi = 1; me = 2; }
    float w1 = powf((&a.x)[ma], 6), w2 = powf((&a.x)[me], 6), sum = max(w1 + w2, 1e-9f); w1 /= sum; w2 /= sum; float m = t.metres * zoom, lv = t.col.lod(size / m * t.col.m[0].w); V3 c{};
    auto side = [&](int ax, float w) { if (w < .02f) return; float u, v; V3 U, W; if (ax == 0) { u = p.z; v = -p.y; U = {0, 0, 1}; W = {0, 1, 0}; } else if (ax == 1) { u = p.x; v = p.z; U = {1, 0, 0}; W = {0, 0, -1}; } else { u = p.x; v = -p.y; U = {1, 0, 0}; W = {0, 1, 0}; }
      float q[3]; t.col.read(u / m, v / m, lv, dither, q); c += V3{q[0], q[1], q[2]} * w; t.nor.read(u / m, v / m, lv, dither, q); bend += (U * (q[0] * 2 - 1.0039f) + W * (q[1] * 2 - 1.0039f)) * (w * strength); };
    side(ma, w1); side(me, w2); return {c.x / t.mean.x, c.y / t.mean.y, c.z / t.mean.z};
  }
};
inline Stones& stones() { static Stones s; return s; }

/** Petra's sandstone: honey, cream and pale rose in swept bands, dark streaks where water ran. Red is kept in hand on purpose. */
inline V3 sandstone(V3 p, float t, bool carved, float steep = 1) {
  static const V3 cream = hex(0xDDC09A), honey = hex(0xC2956B), rose = hex(0xB08068), brown = hex(0x7C5C4A), pale = hex(0xEEDFC4), umber = hex(0x4A3B32);
  V3 c = mix(honey, cream, smooth(.38f, .74f, t)); c = mix(c, rose, smooth(.50f, .26f, t) * .7f); c = mix(c, brown, smooth(.24f, .06f, t) * .7f); c = mix(c, pale, smooth(.78f, .95f, t) * .7f);
  if (carved) return mix(c, cream, .22f);
  float run = gnoise({p.x * .55f, p.y * .022f, p.z * .55f}) + .5f * gnoise({p.x * 1.7f, p.y * .05f, p.z * 1.7f}); return mix(c * .92f, umber, smooth(.10f, .60f, run) * smooth(4, 28, p.y) * smooth(.35f, .8f, steep) * .78f);
}
/** Average colour, for light bouncing off things out of shot. */
inline V3 fullColour(uint8_t m, float tone, V3 p) {
  switch (m) { case M_ROCK: return sandstone(p, tone, false); case M_CARVED: case M_STEP: return sandstone(p, tone, true); case M_SAND: return hex(0xD9BD98); case M_TOMB: return hex(0xB9946E); case M_DUST: return hex(0xC4A681); case M_BONE: return hex(0xD8C7A6); case M_CLAY: return hex(0xA8704A);
    case M_BLOCK: return hex(0xB9A283); case M_PLASTER: return hex(0xC9B08C); case M_ROOF: return hex(0xB39B7A); case M_GROUND: return hex(0xA48D6C); case M_WOOD: return hex(0x5E4128); case M_CLOTH: return hex(0x8A6F55); case M_LEAF: return hex(0x8A4A34); case M_TREE: return hex(0x3E4A2A); case M_JUDEA: return hex(0xA8957A); case M_FLAG: case M_WHITE: return hex(0xCDBFA6); case M_LIMEROCK: return hex(0xB6A68A); case M_WATER: return hex(0x1E4A52); case M_GOLD: return hex(0xC89A3A); default: return hex(0x9A8468); }
}
/** The same, a little greyer: with several bounces in a narrow canyon pure colour would pile up into red. */
inline V3 plainColour(uint8_t m, float tone, V3 p) { V3 c = fullColour(m, tone, p); return mix(c, v3(lum(c)), .42f) * 1.12f; }
