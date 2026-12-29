// The citadel of Sardis: the real hill and mountains (Terrain Tiles), and on its south side the cliff of which Herodotus says that nobody thought it could be climbed.
// Metres. x east, y up, z south, away from the cliff. The foot of the cliff is at y = 0, the wall stands at y = CH. The cliff is higher and steeper than
// what is left of the hill today: rain has worn it away for 2,500 years.
#pragma once
#include "helmet.h"
#include "sky.h"

/** Heights on an even grid of longitude and latitude. */
struct Grid { int w = 0, h = 0; float west = 0, north = 0, dx = 1, dy = 1; vector<float> z;
  void load(const string& f) { if (w) return; auto b = bytes(f); const int* i = (const int*)b.data(); const float* q = (const float*)b.data(); w = i[0]; h = i[1]; west = q[2]; north = q[3]; dx = q[4]; dy = q[5]; z.assign(q + 6, q + 6 + (size_t)w * h); }
  float px(int i, int j) const { return z[(size_t)min(h - 1, max(0, j)) * w + min(w - 1, max(0, i))]; }
  /** Smooth between the points (cubic). */
  float at(float lon, float lat) const { const float u = (lon - west) / dx, v = (north - lat) / dy; const int i = floorf(u), j = floorf(v); const float x = u - i, y = v - j; auto c = [](float t, float* k) { k[0] = t * (-.5f + t * (1 - .5f * t)); k[1] = 1 + t * t * (-2.5f + 1.5f * t); k[2] = t * (.5f + t * (2 - 1.5f * t)); k[3] = t * t * (-.5f + .5f * t); }; float a[4], b[4], s = 0; c(x, a); c(y, b); for (int q = 0; q < 4; q++) for (int p = 0; p < 4; p++) s += px(i - 1 + p, j - 1 + q) * a[p] * b[q]; return s; } };
inline Grid& sardis() { static Grid g = [] { Grid q; q.load(Set::maps + "/sardis.bin"); return q; }(); return g; }        // loaded once, before the threads ask

constexpr float CH = 100, SEA = 288;                  // height of the cliff; how high its foot lies above the sea
namespace land {
  constexpr float LON = 28.0444f, LAT = 38.47555f;
  inline float real(float x, float z) { return sardis().at(LON + x / 87150.f, LAT - z / 110990.f) - SEA; }
  /** The line of the edge: it bends back at both ends. */
  inline float rim(float x) { return -.00105f * x * x - 5.5f * smooth(18.f, 60.f, fabsf(x)) + 3.0f * gnoise({x * .021f, 1, 7}) * smooth(8.f, 40.f, fabsf(x)); }
  /** The way down that nobody has noticed: from ledge to ledge. */
  constexpr int LEGS = 7; static const V3 WAY[LEGS + 1] = {{3.0f, 100, 0}, {5.4f, 92.5f, 0}, {-9.5f, 80, 0}, {8.5f, 64.5f, 0}, {-7.5f, 49, 0}, {10.f, 33, 0}, {-5.f, 17, 0}, {4.f, 0, 0}};
  inline float wayY(int k, float x) { const V3 a = WAY[k], b = WAY[k + 1]; return mix(a.y, b.y, sat((x - a.x) / (b.x - a.x))); }
  /** How deep the ledge path is cut at a spot: 0 none. */
  inline float ledge(float x, float y) { float d = 0; for (int k = 0; k < LEGS; k++) { const float lo = min(WAY[k].x, WAY[k + 1].x) - .8f, hi = max(WAY[k].x, WAY[k + 1].x) + .8f; if (x < lo || x > hi) continue; const float e = y - wayY(k, x); d = max(d, smooth(-.10f, .10f, e) * smooth(3.4f, 1.7f, e) * smooth(lo, lo + .8f, x) * smooth(hi, hi - .8f, x)); } return d; }
  /** The rock: how far it stands out toward the south at a place along the cliff and a height. */
  inline float rock(float x, float y, int fine = 5) { const float v = sat(y / CH), w = 1 - v; const float wx = x + 5.5f * gnoise({x * .021f, y * .017f, 9}) + 1.6f * gnoise({x * .11f, y * .07f, 4}), wy = y + 4.5f * gnoise({x * .026f, y * .02f, 11}) + 1.1f * gnoise({x * .15f, y * .11f, 21});
    auto ridge = [](float n) { return 1 - 2 * fabsf(n); }; const float big = ridge(gnoise({wx * .034f, y * .0045f, 1})), mid = ridge(gnoise({wx * .088f, y * .013f, 5})), small = ridge(gnoise({wx * .23f, y * .040f, 8}));        // buttresses and gullies
    float z = 19.f * powf(w, 2.1f) + 7.5f * big * (.45f + .75f * w) + 3.0f * mid * (.5f + .6f * w) + .95f * small;
    // beds of hard and soft rock, broken off here and there
    const float th = 8.6f, q = wy / th + .10f * sinf(wy * .21f), n = floorf(q), f = q - n, hard = hf((uint32_t)(int)n + 91, 3), whole = smooth(-.35f, .15f, gnoise({x * .055f, n * 3.1f, 2})); z += whole * (.6f + 2.0f * hard) * (smooth(0, .09f, f) * (1 - smooth(.30f + .5f * hard, .98f, f)) - .4f);
    const float q2 = wy / 1.7f, n2 = floorf(q2), f2 = q2 - n2, whole2 = smooth(-.10f, .35f, gnoise({x * .16f, n2 * 1.7f, 6})); z += .42f * whole2 * smooth(0, .12f, f2) * (1 - f2);
    // blocks that have come loose, holes where others fell out
    const float cx = (wx + 1.3f * gnoise({x * .31f, y * .27f, 13})) / 3.4f + .37f * floorf(wy / 2.6f), cy = (wy + .9f * gnoise({x * .28f, y * .33f, 17})) / 2.6f; const int ix = floorf(cx), iy = floorf(cy); const uint32_t id = cell3(ix, iy, 5); const float e = min(min(cx - ix, 1 - cx + ix), min(cy - iy, 1 - cy + iy)); z += (hf(id, 1) - .5f) * .62f * smooth(.02f, .20f, e); if (hf(id, 2) > .90f) z -= 1.1f * smooth(.05f, .30f, e);
    z += 1.15f * fbm({x * .17f, y * .20f, 2}, fine) + .22f * fbm({x * .9f, y * 1.1f, 7}, max(2, fine - 2)); z -= 1.05f * ledge(x, y) + .5f * ledge(x, y) * gnoise({x * .6f, y * .6f, 3});
    return z; }
  inline V3 cliff(float x, float y, int fine = 5) { return {x, y, rim(x) + rock(x, y, fine) * smooth(CH + .5f, CH - 1.5f, y) + .35f * smooth(CH - 1.5f, CH + .5f, y)}; }
  /** The ground: the real land, cut away below the cliff, level on top. */
  inline float ground(float x, float z) { const float r = real(x, z), e = rim(x), s = z - e; const float out = sqrtf(x * x + z * z); const float side = smooth(230.f, 120.f, fabsf(x)); float y = r + 6 * fbm({x * .010f, 2, z * .010f}, 4) * smooth(60.f, 400.f, out);
    const float foot = -1.0f - 62 * smooth(12.f, 330.f, s) + 5 * gnoise({x * .02f, 1, z * .02f}) * smooth(20.f, 90.f, s) + 1.1f * fbm({x * .09f, 3, z * .09f}, 3), top = CH - .15f - .012f * max(0.f, -s);
    if (s > 0) return mix(y, min(y, foot), side * smooth(700.f, 260.f, s)); return mix(y, mix(top, y, smooth(70.f, 210.f, -s)), side); }
  /** Where the lens comes near the ground, it is made of small pieces: there the helmet lies, and there the letter is read. */
  static const V3 NEAR_[2] = {{-14.f, 0, 236.f}, {-12.f, 0, 146.f}};
  inline Mesh patch(int k) { const V3 c = NEAR_[k]; const int n = k ? 620 : 860; return sheet(n, n, [=](float u, float v) { auto g = [](float t) { const float q = (t - .5f) * 2; return (q < 0 ? -1 : 1) * (2.4f * fabsf(q) + 11.6f * powf(fabsf(q), 3.f)); }; const float x = c.x + g(u), z = c.z + g(v); return V3{x, ground(x, z) + (.011f * fbm({x * 5.3f, 1, z * 5.3f}, 3) + .0040f * fbm({x * 34.f, 2, z * 34.f}, 3)) * smooth(7.f, 2.f, hypotf(x - c.x, z - c.z)), z}; }, [](V3, V3) { return M_GRASS; }); }
  inline Mesh ground_() { const int n = 1500; return sheet(n, n, [](float u, float v) { auto g = [](float t) { const float q = (t - .5f) * 2; return (q < 0 ? -1 : 1) * (150 * fabsf(q) * 2.0f + 14500 * powf(fabsf(q), 3.6f)); }; const float x = g(u), z = g(v); float d = 1e9f; for (const V3& c : NEAR_) d = min(d, hypotf(x - c.x, z - c.z)); return V3{x, ground(x, z) - .6f * smooth(10.f, 5.f, d), z}; }, [](V3, V3) { return M_GRASS; }); }
  /** The rock near the way down is made of small triangles, the rest of larger ones. */
  inline Mesh face(int nx, int ny) { return sheet(nx, ny, [](float u, float v) { const float x = (gather(u, .5f, 5.5f) - .5f) * 460, y = mix(-7.f, CH + .25f, v); V3 p = cliff(x, y); const float end = smooth(120.f, 215.f, fabsf(x)); p.y = mix(p.y, min(p.y, ground(x, p.z + 1)), end); return p; }, [](V3, V3) { return M_ROCK; }); }

  /** A place on the way down, s from 0 (the top) to 1, and which way it goes. */
  inline V3 way(float s, V3* dir = nullptr) { const float q = sat(s) * LEGS; const int k = min(LEGS - 1, (int)q); const float f = q - k; auto P = [](int k_, float f_) { const float x = mix(WAY[k_].x, WAY[k_ + 1].x, f_), y = wayY(k_, x); V3 p = cliff(x, y + .12f, 4); p.y = y; p.z += .10f; return p; }; if (dir) *dir = norm(P(k, min(1.f, f + .05f)) - P(k, max(0.f, f - .05f))); return P(k, f); }
}

/** Rock, grass, trees seen from afar, fields. */
inline bool landSkin(const Hit& h, float size, Skin& s) { const V3 p = h.p;
  if (h.mat == M_ROCK) { const float bed = p.y + 1.8f * gnoise({p.x * .035f, p.y * .02f, 11}) + .012f * p.x; const float layer = hf((uint32_t)(int)floorf(bed / 1.9f) + 400, 5), big = fbm({p.x * .10f, p.y * .16f, p.z * .10f}, 4); s.col = mix(hex(0xA38A63), hex(0xDCC79B), sat(.48f + .85f * big + .55f * (layer - .5f))); s.col = mix(s.col, hex(0x8D7C62), .70f * smooth(.05f, .5f, gnoise({p.x * .38f, p.y * .045f, p.z * .38f}))); s.rough = .95f; const float mid = 1 - smooth(.02f, .25f, size), near = 1 - smooth(.002f, .02f, size);        // streaks of rain
    const float w = land::ledge(p.x, p.y); s.col = s.col * (1 - .25f * w); if (h.n.y > .55f) s.col = mix(s.col, mix(hex(0x9C9361), hex(0xB7A877), .5f + .5f * gnoise(p * .9f)), .7f * smooth(.55f, .8f, h.n.y));
    if (mid > 0) { s.n = stuff::rough(p * 1.7f, h.n, .06f, .50f * mid, [](V3 q) { return fbm(q, 4); }); const float c = fabsf(gnoise({p.x * .8f, p.y * .35f, p.z * .8f})); s.col = s.col * (1 - .42f * mid * smooth(.030f, .0f, c) * smooth(.05f, .35f, gnoise(p * .21f))); }        // cracks
    if (near > 0) { const V3 q = p * 13.f; const int cx = floorf(q.x), cy = floorf(q.y), cz = floorf(q.z); float best = 9, id = 0; V3 to{}; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) { const uint32_t k = cell3(cx + a, cy + b, cz + c); const V3 o{cx + a + hf(k, 1), cy + b + hf(k, 2), cz + c + hf(k, 3)}; if (hf(k, 5) < .80f - .34f * smooth(-.1f, .45f, gnoise({p.x * .22f, p.y * .55f, p.z * .22f}))) continue; const float d = len(q - o) + .40f - .52f * powf(hf(k, 4), .8f); if (d < best) { best = d; id = hf(k, 6); to = q - o; } } const float stone = smooth(.46f, .36f, best); s.col = mix(s.col, s.col * mix(.74f, 1.20f, id) + v3(.015f), .55f * stone * near); if (stone > 0) s.n = norm(mix(s.n, norm(to + h.n * .55f), .34f * stone * near)); s.n = stuff::rough(p * 60.f, s.n, .08f, .20f * near, [](V3 z) { return fbm(z, 3); }); }        // pebbles in the rock
    return true; }
  if (h.mat == M_GRASS) { const float hgt = p.y + SEA, steep = 1 - h.n.y, out = sqrtf(p.x * p.x + p.z * p.z); const float g = fbm({p.x * .006f, 1, p.z * .006f}, 5), f = fbm({p.x * .05f, 5, p.z * .05f}, 4); V3 dry = mix(hex(0xA99B62), hex(0xD0BE86), .5f + .6f * f), bush = mix(hex(0x59663A), hex(0x7B8550), .5f + .6f * gnoise({p.x * .4f, 3, p.z * .4f})), pine = mix(hex(0x2E4429), hex(0x47603A), .5f + .5f * f); s.col = mix(dry, bush, smooth(.0f, .38f, g + .35f * f + .3f * steep)); s.col = mix(s.col, pine, smooth(260.f, 620.f, hgt + 260 * g) * .9f); s.col = mix(s.col, mix(hex(0xB3A283), hex(0x90826B), .5f + f), smooth(.42f, .62f, steep + .12f * f)); s.col = mix(s.col, hex(0xF1F2F4), smooth(1560.f, 1820.f, hgt + 160 * f));        // snow on Tmolus
    if (hgt < 175) { const V3 q{p.x * .0062f + .25f * gnoise({p.x * .001f, 1, p.z * .001f}), 0, p.z * .0095f}; const float a = hf(cell3((int)floorf(q.x), 3, (int)floorf(q.z)), 7); const V3 field = mix(mix(hex(0xC9B36A), hex(0x8C9A52), smooth(.35f, .55f, a)), hex(0xE0CF93), smooth(.72f, .9f, a)); const float e = min(min(fract(q.x), 1 - fract(q.x)), min(fract(q.z), 1 - fract(q.z))); s.col = mix(s.col, field * (.8f + .3f * f) * (.7f + .3f * smooth(0, .03f, e)), smooth(175.f, 135.f, hgt) * smooth(1700.f, 2700.f, out)); }
    s.rough = .98f; if (size < .02f) { const float k = 1 - smooth(.004f, .02f, size), a = fbm(p * 3.1f, 4), b = fbm(p * 26.f, 3); V3 soil = mix(hex(0x7F6A47), hex(0xB39C70), sat(.5f + .7f * a + .3f * b)); const float c = hf(cell3((int)floorf(p.x * 260), 1, (int)floorf(p.z * 260)), 3); soil = soil * (.86f + .26f * c); const V3 moss = mix(hex(0x6A6B3C), hex(0x8E8A54), sat(.5f + .8f * a)) * (.90f + .20f * c); s.col = mix(s.col, mix(soil, moss, .75f * smooth(-.10f, .35f, gnoise(p * 1.1f) + .10f * b)), k); s.n = stuff::rough(p * 34.f, h.n, .06f, .40f * k, [](V3 q) { return fbm(q, 4); }); } const float near = 1 - smooth(.03f, .5f, size); if (near > 0 && size >= .004f) { s.n = stuff::rough({p.x * 2.2f, p.y, p.z * 2.2f}, h.n, .08f, .40f * near, [](V3 q) { return fbm(q, 3); }); s.col = s.col * (1 + .28f * near * gnoise(p * 5.f)); } (void)out; return true; }
  return false; }
