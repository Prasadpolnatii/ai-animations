// What each material looks like up close.
#pragma once
#include "lens.h"

/** Fine swept bands in the stone, a hand's width to a metre apart, about -1..1. */
inline float bedding2(V3 p) { float b = p.y + .10f * p.x + .05f * p.z + .9f * gnoise(p * .11f) + .16f * gnoise(p * .7f); return .6f * gnoise({p.x * .05f, b * 2.6f, p.z * .05f}) + .45f * gnoise({p.x * .09f, b * 9.f, p.z * .09f}) + .5f * gnoise({p.x * .03f, b * .8f, p.z * .03f}); }

inline void paintBasic(const World& w, const Surf& s, V3 view, float size, float dither, Shade& o) {
  const Stones& T = stones(); V3 bend{}, c; V3 p = s.b->fixed ? s.p : s.po;   // moving things carry their pattern with them
  (void)view; if (s.b->glow < 0) { o.glow = {}; } float close = smooth(.05f, .004f, size); o.n = s.n; o.glow = {}; o.gloss = 0; o.metal = 0; o.wrap = 0; o.rough = .7f;
  auto turn = [&](float k = 1) { V3 b = bend * k; b -= s.n * dot(b, s.n); o.n = norm(s.n + b); };
  switch (s.mat) {
    case M_ROCK: { V3 a = T.read(Stones::WORN, p, s.n, bend, size, dither, .75f), b = T.read(Stones::LEDGES, p, s.n, bend, size, dither, .50f, 1.7f); V3 k = mix(a, b, .5f); float g = lum(k); float band = bedding2(p); c = sandstone(p, s.tone + .22f * (g - 1) + .16f * band, false, 1 - fabsf(s.n.y)) * mix(v3(g), k, .4f); turn(); break; }
    case M_CARVED: { V3 a = T.read(Stones::SANDSTONE, p, s.n, bend, size, dither, .65f), b = T.read(Stones::WORN, p, s.n, bend, size, dither, .34f, 2.3f); float g = mix(lum(a), lum(b), .45f), band = bedding2(p); c = sandstone(p, .20f + .62f * s.tone + .24f * (g - 1) + .20f * band, true) * mix(1.f, g * g, .75f);
      float stain = smooth(.18f, .70f, gnoise({p.x * .8f, p.y * .10f, p.z * .8f}) + .35f * gnoise(p * 2.f)) * smooth(9, 0, p.y); c = mix(c, c * V3{.70f, .64f, .63f}, stain * .8f); c *= .86f + .20f * smooth(-.4f, .3f, gnoise(p * .33f)); turn(); break; }
    case M_STEP: { V3 a = T.read(Stones::SANDSTONE, p, s.n, bend, size, dither, .5f); c = sandstone(p, .55f, true) * a * .92f; turn(); break; }
    case M_SAND: { V3 q{p.x * .82f - p.z * .57f, p.y, p.x * .57f + p.z * .82f}; V3 a = T.read(Stones::GRAVEL, p, s.n, bend, size, dither, .55f), b = T.read(Stones::PEBBLES, q, s.n, bend, size, dither, .40f, 1.9f), e = T.read(Stones::FINE, q, s.n, bend, size, dither, .35f, 5.3f); float m = smooth(-.25f, .35f, gnoise(p * V3{.31f, 0, .31f}) + .5f * gnoise(p * V3{1.1f, 0, 1.1f}));
      c = hex(0xD2B794) * mix(lum(a), lum(b), .25f + .5f * m) * mix(1.f, lum(e), .7f) * (.92f + .22f * gnoise(p * V3{.13f, 0, .13f}) + .12f * gnoise(p * V3{.6f, 0, .6f})); turn(); break; }
    case M_COIN: { float up = s.tone; c = mix(hex(0x5A4C3A), hex(0xEFE6D2), smooth(.18f, .60f, up)); c = mix(c, hex(0xA58F66), .30f * smooth(-.2f, .5f, gnoise(s.po * 5.f))); o.metal = .68f; o.gloss = mix(.35f, 1.f, smooth(.3f, .6f, up)); o.rough = mix(.60f, .27f, smooth(.35f, .75f, up)) + .06f * gnoise(s.po * 40.f); break; }
    case M_BRONZE: { V3 a = T.read(Stones::WORN, s.po, s.n, bend, size, dither, .06f, .9f); float g = lum(a); c = mix(hex(0x5E4A30), hex(0xB48E58), smooth(.6f, 1.2f, g)); o.metal = .80f; o.gloss = .8f; o.rough = .52f; turn(); break; }
    case M_CURL: { c = hex(0x3B2B20) * ((.22f + 1.35f * s.tone) * (.85f + .3f * vnoise(s.po * V3{300, 90, 300}))); o.wrap = .22f; o.gloss = .30f; o.rough = .45f; break; }      // tone: how far out of the shadow of the others
    case M_HAIR: { c = hex(0x2B221C) * (.75f + .5f * vnoise(s.po * V3{420, 60, 420})); o.wrap = .10f; o.gloss = .12f; o.rough = .7f; break; }
    case M_IRON: { c = hex(0x6B6660); o.metal = .8f; o.gloss = .7f; o.rough = .45f; break; }
    case M_SKIN: { c = hex(0x8B6B53) * (.88f + .16f * gnoise(s.po * 20.f) + .10f * gnoise(s.po * 6.f)); o.wrap = .15f; o.gloss = .25f; o.rough = .6f; break; }
    case M_CLOTH: { V3 q = s.po; float weave = .5f + .5f * sinf(q.y * 900) * sinf((q.x + q.z) * 900); float worn = .82f + .30f * fbm(q * 4.f, 3) + .10f * gnoise(q * 40.f); float k = s.tone * 255; c = k < 45 ? hex(0x5A4330) : k < 95 ? hex(0x39435A) : k < 148 ? hex(0xB79C78) : k < 202 ? hex(0xA8783C) : hex(0xE0D6C2); c *= worn * (.94f + .10f * weave * close); o.wrap = .12f; break; }
    case M_LEAF: { V3 q = s.po; float st = fract(q.y * 7.f + .3f * sinf(q.x * 11)); c = st < .18f ? hex(0xD9C08A) : st < .5f ? hex(0x7E2F2A) : st < .64f ? hex(0x24303F) : hex(0x96542F); if (fabsf(fract(q.x * 9) - .5f) < .10f && st > .5f) c = hex(0xD0A860); c *= .85f + .3f * vnoise(q * 30.f); break; }
    case M_CAMEL: { float n = fbm(s.po * V3{14, 5, 14}, 3); c = mix(hex(0xA98258), hex(0xD2B187), .5f + n) * (.92f + .16f * gnoise(s.po * 60.f)); o.wrap = .18f; break; }
    case M_WICKER: { c = mix(hex(0x7A5830), hex(0xC19A5E), s.tone) * (.80f + .35f * vnoise(s.po * V3{70, 300, 70})); o.gloss = .2f; o.rough = .55f; break; }
    case M_ROPE: { c = hex(0xB59A6C) * (.75f + .4f * vnoise(s.po * 160.f)); break; }
    case M_WOOD: { V3 q = s.po; if (fabsf(s.n.y) > .6f || (q.y > 6.6f && q.y < 7.f && q.z > .1f)) std::swap(q.y, q.z);      // the grain runs along beams and up planks
      float g = vnoise({q.x * 55, q.y * 2.2f, q.z * 55}) * .6f + vnoise({q.x * 14, q.y * .8f, q.z * 14}) * .4f; c = mix(hex(0x4A3B2C), hex(0x94785A), g); o.gloss = .12f; break; }
    case M_BONE: { float n = fbm(s.po * 24.f, 3), stain = smooth(-.1f, .5f, gnoise(s.po * 6.f)); c = mix(hex(0xF0E4C8), hex(0xBFA47C), .25f + .6f * n) * mix(1.f, .80f, stain); c = mix(c, hex(0xB99B72), .16f * smooth(.75f, .98f, s.n.y)); o.wrap = .10f; o.gloss = .18f; o.rough = .6f; break; }
    case M_CLAY: { float n = fbm(s.po * 38.f, 3); c = mix(hex(0xA97F5C), hex(0x86583C), .5f + n); float dusty = smooth(.05f, .9f, s.n.y + .35f * fbm(s.po * 14.f, 3)); c = mix(c, hex(0xBFA680), .30f + .55f * dusty); c *= .85f + .3f * vnoise(s.po * 90.f); o.gloss = .10f; break; }
    case M_FLAME: { c = {}; o.glow = V3{9.f, 4.3f, 1.25f} * s.b->glow; break; }
    case M_BLOCK: { V3 a = T.read(Stones::BLOCKS, p, s.n, bend, size, dither, .70f), b = T.read(Stones::SANDSTONE, p, s.n, bend, size, dither, .35f); float g = mix(lum(a), lum(b), .4f); c = mix(hex(0xB19A7A), hex(0xCDB896), s.tone) * mix(1.f, g, .95f); c = mix(c, c * V3{.62f, .58f, .55f}, .7f * smooth(.1f, .6f, gnoise({p.x * .7f, p.y * .09f, p.z * .7f}) + .3f * gnoise(p * 1.7f))); turn(); break; }
    case M_PLASTER: { V3 a = T.read(Stones::SANDSTONE, p, s.n, bend, size, dither, .35f), b = T.read(Stones::FINE, p, s.n, bend, size, dither, .20f, 2.2f); float g = mix(lum(a), lum(b), .5f); c = mix(hex(0xBFA27C), hex(0xD8C4A2), s.tone) * mix(1.f, g, .8f) * (.90f + .18f * gnoise(p * .9f)); turn(); break; }
    case M_ROOF: { V3 a = T.read(Stones::FINE, p, s.n, bend, size, dither, .4f); c = mix(hex(0xA98F6C), hex(0xC6AE88), s.tone) * lum(a) * (.9f + .2f * gnoise(p * .5f)); turn(); break; }
    case M_GROUND: { V3 q{p.x * .82f - p.z * .57f, p.y, p.x * .57f + p.z * .82f}; V3 a = T.read(Stones::GRAVEL, p, s.n, bend, size, dither, .6f), b = T.read(Stones::PEBBLES, q, s.n, bend, size, dither, .45f, 1.8f); c = hex(0xB59C78) * mix(lum(a), lum(b), .5f) * (.85f + .3f * gnoise(p * V3{.05f, 0, .05f}) + .15f * gnoise(p * V3{.4f, 0, .4f})); turn(); break; }
    case M_TOMB: { V3 a = T.read(Stones::SANDSTONE, p, s.n, bend, size, dither, .8f), b = T.read(Stones::WORN, p, s.n, bend, size, dither, .5f); float g = mix(lum(a), lum(b), .5f); c = sandstone(p, .25f + .5f * s.tone + .25f * bedding2(p * 1.5f), true) * mix(1.f, g, .95f) * .82f; turn(); break; }
    case M_DUST: { V3 a = T.read(Stones::FINE, p, s.n, bend, size, dither, .7f, .55f), b = T.read(Stones::PEBBLES, p, s.n, bend, size, dither, .4f, .7f); c = hex(0x9C7E5A) * mix(lum(a), lum(b), .35f) * (.88f + .3f * gnoise(p * 1.3f)); turn(); break; }
    case M_WINDOW: { c = hex(0x3A2A1C); float q = hf((int)(s.tone * 255), 4); o.glow = mix(V3{3.2f, 1.55f, .52f}, V3{3.4f, 2.0f, .85f}, q) * ((.9f + 1.5f * q) * (s.b->glow > 0 ? s.b->glow : 1.f)); break; }
    case M_TREE: { c = mix(hex(0x363A2C), hex(0x71785F), .5f * s.tone + .5f * vnoise(p * 1.3f)); o.wrap = .25f; break; }
    case M_GOLD: { float n = .5f + .5f * gnoise(s.po * 2.3f), w2 = fbm(s.po * 5.f, 3); c = mix(hex(0xE09A1C), hex(0xFFD766), sat(.50f + .8f * w2 + .2f * n)); o.metal = .55f; o.gloss = 1; o.rough = .30f + .10f * w2; o.wrap = .12f; o.glow = V3{1.05f, .68f, .17f} * (max(0.f, s.b->glow) * (.55f + .45f * n)); break; }
    default: { c = fullColour(s.mat, s.tone, p); V3 a = T.read(Stones::FINE, p, s.n, bend, size, dither, .3f * close); c = c * lum(a); turn(); }
  }
  o.col = vmin(s.mat == M_SKIN ? c : c * s.b->tint, v3(.92f)); (void)w;
}
