// The air over the land: where the sun stands, what the sky looks like, how the distance fades. All of it can change smoothly from one time of day to another.
#pragma once
#include "ground.h"

/** A direction by the compass: 0 north, 90 east, 180 south, 270 west; el: degrees above the horizon. */
inline V3 comp(float az, float el = 0) { return {sinf(rad(az)) * cosf(rad(el)), sinf(rad(el)), -cosf(rad(az)) * cosf(rad(el))}; }

struct Hour { float az = 250, el = 13; V3 light{9.5f, 7.3f, 4.9f}, low{.60f, .60f, .60f}, glow{1.25f, .80f, .40f}, high{.115f, .205f, .40f}; float clear = 52000, top = 1700, amb = 1, cloud = .5f, stars = 0, moon = 0, gloom = 0, halo = 0; V3 mdir{0, 1, 0}; };        // moon: how much of the full moon's disc shows, mdir: where it stands        // clear: how far one can see, in metres; top: how high the haze reaches
namespace hour {
  inline Hour gold() { return {}; }                                                              // the sun stands low over the land he may not enter
  inline Hour day() { Hour h; h.az = 214; h.el = 40; h.light = {9.4f, 8.6f, 7.2f}; h.low = {.60f, .72f, .84f}; h.glow = {.95f, .92f, .84f}; h.high = {.075f, .185f, .44f}; h.clear = 150000; h.top = 2300; h.cloud = .35f; return h; }
  inline Hour night() { Hour h; h.az = 118; h.el = 34; h.light = {.055f, .085f, .15f}; h.low = {.020f, .034f, .064f}; h.glow = {.026f, .042f, .078f}; h.high = {.0045f, .0095f, .025f}; h.clear = 150000; h.top = 2600; h.cloud = .15f; h.stars = 1; return h; }
  inline Hour morning() { Hour h; h.az = 96; h.el = 15; h.light = {9.6f, 7.7f, 5.3f}; h.low = {.66f, .70f, .74f}; h.glow = {1.15f, .84f, .50f}; h.high = {.10f, .21f, .43f}; h.clear = 95000; h.top = 1900; h.cloud = .45f; return h; }
}
inline Hour mix(const Hour& a, const Hour& b, float k) { if (k <= 0) return a; if (k >= 1) return b; Hour r; float da = b.az - a.az; while (da > 180) da -= 360; while (da < -180) da += 360; r.az = a.az + da * k; r.el = mix(a.el, b.el, k); r.light = mix(a.light, b.light, k); r.low = mix(a.low, b.low, k); r.glow = mix(a.glow, b.glow, k); r.high = mix(a.high, b.high, k); r.clear = expf(mix(logf(a.clear), logf(b.clear), k)); r.top = mix(a.top, b.top, k); r.amb = mix(a.amb, b.amb, k); r.cloud = mix(a.cloud, b.cloud, k); r.stars = mix(a.stars, b.stars, k); r.moon = mix(a.moon, b.moon, k); r.gloom = mix(a.gloom, b.gloom, k); r.halo = mix(a.halo, b.halo, k); r.mdir = b.moon > a.moon ? b.mdir : a.mdir; return r; }

struct Air { Hour h; V3 sun; float drift = 0;
  void set(const Hour& q) { h = q; sun = comp(q.az, q.el); }
  /** The bright air low over the horizon, in this direction. */
  V3 veil(V3 d) const { const float l = hypotf(d.x, d.z), side = l > 1e-4f ? (d.x * sun.x + d.z * sun.z) / (l * max(.05f, hypotf(sun.x, sun.z))) : 0, a = sat(dot(d, sun)); return mix(h.low, h.glow, powf(sat(.5f + .5f * side), 3.2f)) + h.glow * (.55f * powf(a, 24) + .22f * powf(a, 6)); }
  V3 operator()(V3 d, bool eye) const { const float up = max(0.f, d.y); V3 c = mix(veil(d), h.high, 1 - expf(-up * 5.2f)); const float a = sat(dot(d, sun)); c += h.glow * (.75f * powf(a, 180) + .30f * powf(a, 30));
    if (h.cloud > 0 && up > .012f) { const V3 q = d * (1.f / (up + .10f)); const V3 p{q.x * .55f + drift, 2.5f, q.z * 1.35f - drift * .4f}; const float f = fbm(p, eye ? 6 : 3), g = fbm(p + sun * .20f, eye ? 4 : 2), k = smooth(.38f - .40f * h.cloud, .80f - .40f * h.cloud, f + .20f); const float lit = sat(.55f + 1.6f * (f - g)); const float side_ = sat(.5f + .5f * dot(norm(V3{d.x, 0, d.z}), norm(V3{sun.x, 0, sun.z}))), g_ = h.gloom * (1 - .72f * powf(side_, 5.f) * smooth(.55f, .05f, up)); const V3 dark = h.low * (.72f * (1 - .74f * g_)), bright = mix(h.glow * 1.02f + h.light * .035f, V3{.33f, .36f, .42f}, g_ * .86f); c = mix(c, mix(dark, bright, lit), .80f * k * smooth(.012f, .13f, up)); }
    if (h.moon > 0) { const float m = acosf(clampf(dot(d, h.mdir), -1, 1)); float cov = 0; const V3 disc = heaven().disc(d, h.mdir, .00475f, cov, 0, .35f); if (eye && cov > 0) c = mix(c, disc * V3{1.45f, 1.20f, .86f} * 1.25f + c * .35f, cov * h.moon); c += V3{1.f, .82f, .58f} * (h.moon * (.16f * expf(-m * 95) + .05f * expf(-m * 22))); }
    if (eye) c += h.light * (9.f * smooth(.99988f, .99996f, dot(d, sun)) * smooth(0, 1, h.light.x)); if (eye && h.halo > 0) c += h.light * (h.halo * (.55f * powf(a, 4200) + .085f * powf(a, 620) + .026f * powf(a, 90)));        // halo: the sun's wide, soft edge in thick evening air
    return eye ? c : c * h.amb; }
  /** Hands sun, sky and haze to a picture. */
  void into(Set& S, Shot& s) const { const Air A = *this; S.w.sky = [A](V3 d, bool eye) { return A(d.y < 0 ? V3{d.x, 0, d.z} : d, eye); }; S.w.suns.push_back({sun, h.light, .0052f, 0}); s.haze.thick = 1.f / h.clear; s.haze.fall = 1.f / h.top; s.haze.floor = -450; s.haze.tint = {.72f, 1.f, 1.42f}; s.mist = [A](V3, V3 d, float) { return A.veil(d) * .94f; }; if (h.moon > 0) heaven().load(Set::maps); if (h.stars > 0) { heaven().load(Set::maps); heaven().light(s, h.stars * .8f); } } };
