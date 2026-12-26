// The jar of alabaster and its price: three hundred denarii. One unit high as made; the outside, the hollow, the oil inside.
#pragma once
#include "coin.h"

inline Turned jarOut() { return {{{0, .150f}, {.025f, .175f}, {.055f, .160f}, {.11f, .185f}, {.20f, .235f}, {.32f, .268f}, {.44f, .272f}, {.56f, .246f}, {.66f, .195f}, {.73f, .135f}, {.785f, .092f}, {.84f, .080f}, {.90f, .082f}, {.935f, .105f}, {.965f, .138f}, {.985f, .142f}, {1.0f, .134f}}}; }
/** Smooth outline: the corners of the turned shape are rounded by blending. */
inline float jarSolid(V3 p) { static const Turned T = jarOut(); float d = T(p, {}); return d - .004f; }
inline float jarHollow(V3 p) { static const Turned T{{{.05f, .10f}, {.12f, .160f}, {.22f, .208f}, {.34f, .238f}, {.46f, .240f}, {.57f, .212f}, {.67f, .158f}, {.74f, .098f}, {.80f, .060f}, {.90f, .058f}, {.96f, .078f}, {1.06f, .105f}}}; return T(p, {}) + .004f; }
inline float jarAt(V3 p) { return smax(jarSolid(p), -jarHollow(p), .012f) + .0012f * gnoise(p * 14.f); }
inline Mesh jarMesh(float h) { return shape([](V3 p) { return jarAt(p); }, {{-.32f, -.03f, -.32f}, {.32f, 1.04f, .32f}}, h, [](V3) { return M_ALAB; }); }
/** The sealed neck: a stopper of linen and wax. */
inline Mesh sealMesh(float h) { return shape([](V3 p) { const float r = hypotf(p.x, p.z), a = atan2f(p.x, p.z); float d = sdEgg(p, {0, .985f, 0}, {.128f + .008f * sinf(a * 9), .060f, .128f + .008f * sinf(a * 9)}); d = smin(d, max(fabsf(p.y - .925f) - .030f, r - .100f - .006f * sinf(a * 17)), .02f); return d + .003f * gnoise(p * 40.f); }, {{-.2f, .86f, -.2f}, {.2f, 1.1f, .2f}}, h, [](V3) { return M_LINEN; }); }
/** Honey-coloured bands in milky stone; light goes a little way into it. */
inline void alabaster(const Hit& h, float size, V3 sun, Skin& s) { (void)size; const V3 o = h.po; const V3 q = o + V3{gnoise(o * 2.3f), gnoise(o * 2.3f + v3(7)), gnoise(o * 2.3f + v3(15))} * .16f; const float band = sinf((q.y * 1.0f + q.x * .55f + q.z * .25f) * 34 + 5 * gnoise(q * 3.1f)), veil = fbm(q * 5.f, 4); V3 c = mix(hex(0xF6EEDC), hex(0xDDBF8E), sat(.30f + .34f * band + .5f * veil)); c = mix(c, hex(0xFFFDF6), smooth(.25f, .6f, gnoise(q * 7.f)) * .5f); s.col = c; s.rough = .55f; s.coat = .75f; s.shine = .11f; const float rim = 1 - sat(fabsf(dot(h.n, norm(V3{h.n.x, 0, h.n.z})))); (void)rim; const float back = sat(.5f - .6f * dot(h.n, sun)); s.glow = c * V3{1, .82f, .55f} * (.10f + .20f * back); }
inline void silverSkin(const Hit& h, float size, Skin& s) { (void)size; const float g = sat((h.tone - .36f) * 2.6f), n = gnoise(h.po * 6.f + v3(h.th->seed % 91)); s.metal = 1; s.col = mix(hex(0x6E675C), hex(0xF6F3EC), smooth(.0f, .50f, g + .18f * n)); s.rough = mix(.50f, .24f, smooth(.1f, .7f, g)) + .05f * n; s.coat = .15f; s.shine = .2f; }
