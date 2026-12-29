// Everybody on board: sailors, soldiers, travellers, prisoners. Faces belong to nobody. And the weather that is painted over the picture: rain, spray.
#pragma once
#include "people.h"
#include "papyrus.h"
#include "blaze.h"
#include "gear.h"

namespace crew {
  enum What { STAND, WATCH, SIT, HUDDLE, HOLD, HAUL, THROW, KNEEL, PRAY, POINT, WADE, WALK0, WALK1, WALK2, WALK3, REACH, WELCOME, KINDS };
  inline Folk man(int what, int who) { static const int ids[6] = {2, 4, 3, 5, 8, 2}; Folk f; f.id = ids[who % 6]; Pose p; p.look = K_MAN; p.seed = 3 + who * 2.7f + what; p.lh = {.24f, .90f, .14f}; p.rh = {-.24f, .92f, .14f}; f.m = mood::stern(); f.over = who % 3 == 0 ? O_SHAWL : O_NONE;
    if (what == WATCH) { p.nod = -.30f; f.m = Mood().set(SQUINT, .5f).set(FROWN, .4f); }
    if (what == SIT) { p = pose::sitting(3 + who, .15f + .3f * hf(who, 5)); p.look = K_MAN; f.over = O_SHAWL; }
    if (what == HUDDLE) { p = pose::sitting(3 + who, .55f); p.look = K_MAN; p.nod = .35f; f.over = O_SHAWL; f.m = Mood().set(WORRY, .7f).set(BLINK, .4f); }
    if (what == HOLD) { p.chest = {0, 1.30f, .12f}; p.head = {0, 1.55f, .20f}; p.ls = {.19f, 1.34f, .12f}; p.rs = {-.19f, 1.34f, .12f}; p.lh = {.34f, 1.06f, .46f}; p.rh = {-.34f, 1.06f, .46f}; p.lf = {.22f, .045f, -.12f}; p.rf = {-.22f, .045f, -.12f}; f.lh = f.rh = 2; f.m = mood::fear(); }
    if (what == HAUL) { p.chest = {0, 1.26f, -.16f}; p.head = {0, 1.50f, -.14f}; p.ls = {.19f, 1.31f, -.14f}; p.rs = {-.19f, 1.31f, -.14f}; p.lh = {.05f, 1.18f, .42f}; p.rh = {-.05f, 1.06f, .30f}; p.lf = {.14f, .045f, .34f}; p.rf = {-.14f, .045f, -.20f}; f.lh = f.rh = 2; f.m = Mood().set(FROWN, .8f).set(GRIM, .5f); }
    if (what == THROW) { p.chest = {0, 1.28f, .16f}; p.head = {0, 1.50f, .26f}; p.ls = {.19f, 1.33f, .18f}; p.rs = {-.19f, 1.33f, .18f}; p.lh = {.20f, 1.30f, .66f}; p.rh = {-.20f, 1.30f, .66f}; p.lf = {.16f, .045f, .24f}; p.rf = {-.16f, .045f, -.22f}; f.lh = f.rh = 1; f.m = Mood().set(FROWN, .7f).set(OPEN, .3f); }
    if (what == KNEEL || what == PRAY) { p = pose::kneeling(K_MAN, who * 1.3f, what == PRAY ? .75f : .1f); p.look = K_MAN; f.over = O_SHAWL; f.m = Mood().set(BLINK, .95f).set(WORRY, .4f); }
    if (what == POINT) { p.rh = {-.30f, 1.46f, .62f}; f.rh = 1; f.m = mood::wonder(); }
    if (what == WELCOME) { p.lh = {.47f, 1.12f, .34f}; p.rh = {-.44f, 1.20f, .38f}; f.lh = f.rh = 1; f.m = mood::merry(); }
    if (what == REACH) { p.chest = {0, 1.24f, .20f}; p.head = {0, 1.46f, .32f}; p.ls = {.19f, 1.29f, .22f}; p.rs = {-.19f, 1.29f, .24f}; p.lh = {.26f, 1.04f, .60f}; p.rh = {-.16f, 1.08f, .74f}; f.lh = f.rh = 1; f.m = mood::merry(); }
    if (what == WADE) { p = walking(.3f, K_MAN, who * 1.7f, .5f); p.lh = {.42f, 1.02f, .30f}; p.rh = {-.44f, 1.05f, .26f}; f.lh = f.rh = 1; f.m = Mood().set(OPEN, .5f).set(WORRY, .5f); }
    if (what >= WALK0 && what <= WALK3) p = walking((what - WALK0) / 4.f, K_MAN, who * 1.7f, .60f);
    p.settle(); p.knee = what == STAND || what == WATCH || what == HOLD || what == HAUL || what == THROW || what == POINT || what == WADE || what == REACH || what == WELCOME || (what >= WALK0 && what <= WALK3); f.P = p; return f; }
  inline void put(Set& S, int what, int who, const Xf& x, const Xf& was, uint32_t seed, bool near = false) { const Folk f = man(what, who); human(S, "crew" + std::to_string(what) + "-" + std::to_string(who % 6), f, x, was, seed, near, false); }
  /** What people are made of. wet: the storm has soaked them. */
  inline bool paint(const Hit& h, float size, Skin& s, float wet) { if (personSkin(h, size, s)) { if (h.mat == M_STRAND || h.mat == M_HAIR) { s.coat = max(s.coat, .16f * wet); s.shine = mix(s.shine, .30f, .8f * wet); s.col = s.col * mix(1.f, .6f, wet); } else if (h.mat != M_EYE && h.mat != M_TOOTH) { s.coat = max(s.coat, .46f * wet); s.shine = mix(s.shine, .22f, .8f * wet); } return true; } if ((h.mat == M_CLOTH || h.mat == M_CLOTH2) && (h.th->skin == 0 || (h.th->skin >= 50 && h.th->skin < 60))) { cloth::fabric(h, size, s, h.th->seed, false, false); const float l = lum(s.col); s.col = mix(v3(l), s.col, .62f) * mix(.82f, .42f, wet); s.coat = .45f * wet; s.shine = .30f; return true; } if (h.mat == M_HAND) { handSkin(h, size, cast()[h.th->skin >= 50 && h.th->skin < 60 ? h.th->skin - 50 : h.th->seed >= 200 && h.th->seed < 260 ? h.th->seed - 200 : 2].tan * .92f, s); s.coat = max(s.coat, .8f * wet); s.shine = mix(s.shine, .14f, wet); return true; } if (h.mat == M_CORD) { s.col = hex(0xB89A62) * h.tint; s.rough = .9f; return true; } return false; }

  // ---- places on the deck ----
  inline V3 deck(float x, float z) { const float s = (z - corbita::BOW) / corbita::L; return {x, corbita::floor_(s) + .10f, z}; }
  struct Spot { V3 p; float turn; int what, who; };
  /** The travellers: they sit and stand wherever there is room. */
  inline const vector<Spot>& travellers() { static const vector<Spot> T = [] { vector<Spot> v; for (int i = 0; i < 4000 && v.size() < 150; i++) { const V3 r = hv(i, 81), q = hv(i, 82); const float z = mix(-17.f, 17.5f, r.x), s = (z - corbita::BOW) / corbita::L, half_ = corbita::half(s) * .90f - .65f, x = (r.y * 2 - 1) * half_; if (half_ < .5f || (z > 8.9f && z < 16.4f) || (fabsf(x) < 1.9f && fabsf(z - 4.6f) < 2.3f) || hypotf(x, z - corbita::MAST) < .8f) continue; bool free_ = true; for (auto& o : v) if (len(o.p - V3{x, o.p.y, z}) < .72f) { free_ = false; break; } if (!free_) continue; const bool edge_ = fabsf(x) > half_ - .5f; v.push_back({deck(x, z), edge_ ? (x > 0 ? PI / 2 : -PI / 2) + .7f * (q.x - .5f) : q.x * TAU, edge_ || q.y > .55f ? STAND : SIT, (int)(q.z * 6)}); } return v; }(); return T; }
}

namespace weather {
  /** Rain: every drop is a line as long as it falls while the shutter is open. */
  inline void rain(Shot& s, float t, float amount, V3 wind, V3 col, float shutter = .4f) { const V3 v = wind + V3{0, -9.5f, 0}, c = s.cam.p; const float B = 13; for (int i = 0; i < 3400 * amount; i++) { const V3 r = hv(i, 91); V3 p{r.x * B, r.y * B, r.z * B}; p += v * t; auto near_ = [&](float a, float m) { return a + B * floorf((m - a) / B + .5f); }; p = {near_(p.x, c.x), near_(p.y, c.y), near_(p.z, c.z)}; const V3 d = p - c; const float l = len(d); if (l < .9f || dot(d, s.cam.f) < .3f) continue; s.sparks.push_back({p, p - v * (shutter / 30 * 1.2f) + (s.cam.p - s.was.p) * 0.f, col * smooth(7.f, 2.f, l), .0011f}); } }
  /** Water torn off the crests: soft white clouds that the wind carries along. */
  struct Puff { V3 p; float r, k; V3 way; uint32_t id; };
  inline void mist(Film& f, const Cam& c, const vector<Puff>& all, float t, V3 light, float shutter = .4f) { vector<Puff> v = all; std::sort(v.begin(), v.end(), [&](const Puff& a, const Puff& b) { return dot(a.p - c.p, c.f) > dot(b.p - c.p, c.f); }); for (auto& q : v) { float x, y, d, x1, y1, d1; if (!c.put(q.p, f.W, f.H, x, y, d) || d < .25f) continue; V3 way{}; if (c.put(q.p + q.way * (shutter / 30), f.W, f.H, x1, y1, d1)) way = {x1 - x, y1 - y, 0}; const float R = q.r * f.H / (2 * c.th * d); { const float l = hypotf(way.x, way.y), m = .05f * R; if (l > m) way = way * (m / l); } if (R < 1.2f || x + R < 0 || y + R < 0 || x - R > f.W || y - R > f.H) continue; const float near_ = smooth(.25f, 2.2f, d), out = c.lens > 0 ? fabsf(1 - c.focus / d) * c.lens / c.focus * f.H / (2 * c.th) : 0; const float s_ = (q.id % 977) * 3.7f; blaze::lay(f, x - R, y - R, x + R, y + R, max(1.f, max(R / 150, out * .45f)), out, way, d, q.r * .8f, [&](float X, float Y) { blaze::Bit b; const float u = (X - x) / R, w_ = (Y - y) / R, e = u * u + w_ * w_; if (e >= 1) return b; const float n = fbm({u * 1.7f + s_ + .5f * gnoise({w_ * 2, s_, t}), w_ * 1.7f + t * .7f, s_ + t * .5f}, 6), m = fbm({u * 5.f + s_, w_ * 5.f + t * 1.6f, s_}, 4); const float edge = powf(1 - e, 1.4f); const float a = sat(edge * (.30f + 1.9f * n + .55f * m)) * q.k * near_ * 1.15f; b.cover = sat(a); b.light = light * (b.cover * (1.f + .35f * n)); return b; }); } }
}
