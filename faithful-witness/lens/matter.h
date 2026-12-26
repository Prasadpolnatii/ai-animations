// What things on Earth are made of. Everything is worked out, nothing is a photograph.
#pragma once
#include "folk.h"
#include "space.h"

/** Water seen from above: dark, mirroring, with foam where `foam` says so. `chop`: fine ripples, moving with `t`. */
inline void waterSkin(const Hit& h, float size, float t, float chop, float foam, Skin& s, V3 deep = {.004f, .013f, .022f}) {
  s.col = deep; s.coat = 1; s.shine = .045f + .20f * smooth(.004f, .35f, size); s.rough = 1; const float f = 1 - smooth(.02f, .5f, size); V3 p = h.p; s.n = h.n;
  if (f > 0 && chop > 0) { auto w = [&](float x, float z) { return gnoise({x * 2.3f + t * .7f, z * 2.3f, t * 1.1f}) + .55f * gnoise({x * 5.7f - t * 1.2f, z * 5.7f, t * 1.7f}) + .32f * gnoise({x * 13.f, z * 13.f + t * 2, t * 2.4f}); }; const float e = .03f, a = w(p.x, p.z); s.n = norm(h.n - V3{(w(p.x + e, p.z) - a) / e, 0, (w(p.x, p.z + e) - a) / e} * (.045f * chop * f)); }
  if (foam > 0) { const float n = .5f + .5f * fbm({p.x * 2.2f, p.z * 2.2f, t * .35f}, 4), k = smooth(1 - foam, 1.12f - foam * .75f, n + .15f * gnoise({p.x * 17, p.z * 17, t})); s.col = mix(s.col, v3(.62f), k * .9f); s.coat *= 1 - k; } }

inline V3 dyed(uint32_t seed, bool over) { static const uint32_t A[9] = {0xCDBE9F, 0xB8A27C, 0x9A8262, 0xD8CCB4, 0x7E6A52, 0xA89B84, 0x8D7A5E, 0xC2AE88, 0xB5AA98}, B[8] = {0x5A4A3A, 0x4A5560, 0x7A5E3E, 0x39454F, 0x6B5A48, 0x8A7048, 0x44503F, 0x5E4B40}; return over ? hex(B[hu(seed, 11) % 8]) : hex(A[hu(seed, 7) % 9]); }

inline void common(const Hit& h, float size, Skin& s) {
  const V3 p = h.p, o = h.po; const uint32_t seed = h.th ? h.th->seed : 0; s.rough = .95f; const float near = 1 - smooth(.002f, .02f, size);
  switch (h.mat) {
    case M_CLOTH: case M_CLOTH2: case M_LINEN: { s.col = h.mat == M_LINEN ? hex(0xD9CFB8) : h.th->skin == 7 ? (h.mat == M_CLOTH ? hex(0xE9E2D2) : hex(0xD2C5AC)) : dyed(seed, h.mat == M_CLOTH2); s.col = s.col * (.86f + .22f * gnoise(o * 5.f) + .12f * (1 - smooth(.0003f, .0010f, size)) * sinf(o.y * 3300) * sinf((o.x + o.z) * 2900)); if (near > 0) s.n = stuff::rough(o * 26, h.n, .1f, .16f * near, [](V3 q) { return fbm(q, 2); }); break; }
    case M_SKIN: s.col = mix(hex(0xA9764F), hex(0x7C5236), hf(seed, 3)); s.rough = .62f; break;
    case M_HAIR: s.col = mix(hex(0x2B1D13), hex(0x4A3626), .5f + .5f * gnoise(o * 40.f)); s.rough = .6f; break;
    case M_WOOL: s.col = mix(hex(0xE6DFCE), hex(0xBFB49C), .5f + .5f * gnoise(o * 9.f)); break;
    case M_WOOD: { V3 q{o.x * 5, o.y * 5, o.z * .8f}; const float g = gnoise({q.x * 4, q.y * 4, q.z}) + .4f * gnoise({q.x * 14, q.y * 14, q.z * 2}); s.col = mix(hex(0x6B4F34), hex(0x3E2C1C), .5f + .6f * g); s.rough = .72f; if (near > 0) s.n = stuff::rough({o.x * 40, o.y * 40, o.z * 4}, h.n, .1f, .14f * near, [](V3 z) { return gnoise(z); }); break; }
    case M_ROPE: s.col = hex(0xA68A5C) * (.8f + .3f * sinf((o.y + o.x + o.z) * 260)); break;
    case M_BARK: { const float g = gnoise({o.x * 9, o.y * 2.2f, o.z * 9}) + .5f * gnoise({o.x * 23, o.y * 5, o.z * 23}); s.col = mix(hex(0x8A8172), hex(0x4B4238), .5f + .55f * g); s.n = stuff::rough({o.x * 12, o.y * 3, o.z * 12}, h.n, .08f, .30f, [](V3 z) { return gnoise(z) + .5f * gnoise(z * 2.7f); }); break; }
    case M_LEAF: { const float g = hf((uint32_t)(h.tone * 255), seed); s.col = mix(hex(0x6E7A4E), hex(0x99A07C), h.tone * .7f + .3f * g); s.rough = .55f; s.coat = .25f; s.shine = .35f; break; }
    case M_GRASS: s.col = mix(hex(0x6F7440), hex(0xA59A5E), h.tone); break;
    case M_SAND: { const float g = fbm(p * .35f, 3), f = 1 - smooth(.01f, .2f, size); s.col = mix(hex(0xCDB189), hex(0xE2CDA6), .5f + .6f * g); if (f > 0) { auto w = [](float x, float z) { const float a = x * .80f + z * .60f + .9f * gnoise({x * .5f, 3, z * .5f}); return .5f * sinf(a * 26) + .3f * gnoise({x * 9, 1, z * 9}); }; const float e = .01f, a = w(p.x, p.z); s.n = norm(h.n - V3{(w(p.x + e, p.z) - a) / e, 0, (w(p.x, p.z + e) - a) / e} * (.012f * f)); } break; }
    case M_SOIL: { const float g = fbm(p * .55f, 4), f = 1 - smooth(.01f, .12f, size); s.col = mix(hex(0x8F7A58), hex(0xB7A27A), .5f + .7f * g); s.col = mix(s.col, hex(0x6E7046), sat(.55f * fbm(p * .19f + v3(5), 3) + .18f)); s.col = s.col * (1 + .25f * gnoise(p * 9.f)); if (f > 0) s.n = stuff::rough(p * 14, h.n, .12f, .30f * f, [](V3 q) { return fbm(q, 3); }); break; }
    case M_ROCK: { const float g = fbm(p * .9f, 4), f = 1 - smooth(.01f, .12f, size); s.col = mix(hex(0xA99D86), hex(0xD5CBB4), .5f + .7f * g); s.col = s.col * (1 - .35f * smooth(.1f, .6f, gnoise({p.x * .6f, p.y * 5, p.z * .6f}))); if (f > 0) s.n = stuff::rough(p * 7, h.n, .1f, .30f * f, [](V3 q) { return fbm(q, 4); }); break; }
    case M_STONE: case M_PLASTER: { const float f = 1 - smooth(.02f, .35f, size); V3 q = h.th->skin == 9 ? p : o; const bool side = fabsf(h.no.y) < .6f; float a = fabsf(h.no.x) > fabsf(h.no.z) ? q.z : q.x, y = q.y; s.col = mix(hex(0xC9B792), hex(0xE6D9BC), .5f + .5f * fbm(q * .8f, 3)); if (h.mat == M_STONE && side) { const float hgt = .52f, row = floorf(y / hgt), wd = 1.15f + .3f * hf((uint32_t)(int)row, 3), x = a / wd + .5f * ((int)row & 1), u = fract(x), v = fract(y / hgt), j = min(min(u, 1 - u) * wd, min(v, 1 - v) * hgt), k = hf(cell3((int)floorf(x), (int)row, 5)); s.col = s.col * (.80f + .30f * k); s.col = s.col * mix(1.f, .45f, f * (1 - smooth(.006f, .022f, j))); } else s.col = s.col * .96f; if (f > 0) s.n = stuff::rough(q * 9, h.n, .1f, .14f * f, [](V3 z) { return fbm(z, 3); }); break; }
    case M_METAL: s.col = mix(hex(0xB9A06A), hex(0x8E8F92), hf(seed, 5)); s.metal = 1; s.rough = .34f + .2f * gnoise(o * 22.f); break;
    case M_GOLD: s.col = hex(0xF0B94C); s.metal = 1; s.rough = .24f; break;
    case M_FLAME: { const float y = sat(h.tone); s.col = {}; s.glow = y < .35f ? mix(V3{1, .62f, .22f} * 5.0f, V3{1, .66f, .26f} * 7.5f, y / .35f) : mix(V3{1, .66f, .26f} * 7.5f, V3{1, .26f, .045f} * 1.5f, (y - .35f) / .65f); break; }
    case M_DOOR: s.col = {}; s.glow = V3{1, .62f, .26f} * (h.th->k[0] > 0 ? h.th->k[0] : 3.2f); break;
    case M_FOAM: s.col = v3(.75f); break;
    case M_BLACK: s.col = v3(.01f); break;
    default: s.col = v3(.5f); } }

/** Night sky with torn clouds, brightest round the Moon. */
struct NightSky { V3 low{.020f, .034f, .062f}, high{.004f, .009f, .024f}, moon{0, .5f, -.85f}, tint{.62f, .78f, 1.05f}; float size = .030f, power = 1, cloud = .5f, drift = 0, bite = 0, halo = .55f; float shown = 1, phase = 1;       // phase: how much of the Moon is lit, 1 full; negative: the left side is the bright one
  V3 operator()(V3 d, bool eye) const { V3 c = dome(d, low, high); const float a = acosf(clampf(dot(d, moon), -1, 1)); V3 aura = tint * (halo * (.16f * expf(-a * 9) + .045f * expf(-a * 2.6f))) * shown; float cov = 0; if (cloud > 0 && d.y > .01f) { V3 q = d * (1.f / (d.y + .16f)); const float n = fbm({q.x * 1.15f + drift, 4 + drift * .3f, q.z * 1.15f}, eye ? 6 : 3), k = smooth(.28f - cloud * .62f, .62f - cloud * .30f, n * 1.25f); const float thick = smooth(.1f, .9f, n * 1.6f + cloud * .5f); V3 lit = tint * (halo * (.75f * expf(-a * 5.5f) + .11f * expf(-a * 1.7f)) * (1 - .72f * thick)) * shown + low * .55f; c = mix(c + aura, lit, k * smooth(.01f, .10f, d.y)); cov = k * smooth(.01f, .10f, d.y); } else c += aura;
    if (eye && power > 0) { float cover; V3 m = heaven().disc(d, moon, size, cover, bite, .5f, phase); c = mix(c, m * power, cover * (1 - cov * .86f)); } return c; } };
