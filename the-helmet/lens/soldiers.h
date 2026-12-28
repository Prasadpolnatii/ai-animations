// The men on both sides. Lydians wear the helmet that was found at Sardis; Persians a soft felt cap with flaps, coat and trousers. Faces belong to nobody.
#pragma once
#include "helmet.h"
#include "people.h"

namespace men {
  /** The felt cap of the Persians; it sits in the frame between the eyes. */
  inline Mesh cap() { const V3 c{0, .036f, -.084f}; Mesh m = sheet(110, 60, [=](float u, float v) { const float a = u * TAU, back = sat(-cosf(a)), side = fabsf(sinf(a)); float y = -.012f + .150f * v, w = powf(max(0.f, 1 - powf(v, 2.6f)), .55f); y -= (.095f * powf(back, 1.4f) + .070f * powf(side, 3)) * smooth(.40f, 0, v) * (cosf(a) < .45f ? 1.f : 0.f) * smooth(.45f, .10f, cosf(a)); const float f = .0045f * gnoise({cosf(a) * 2.2f, v * 5, 3 + sinf(a) * 2.2f}) + .003f * gnoise({cosf(a) * 5, v * 11, 5 + sinf(a) * 5}); const float fall = .034f * smooth(.55f, 1.f, v); return c + V3{sinf(a) * (.0985f * w + .010f * smooth(.3f, 0, v) + f), y + f - .3f * fall, cosf(a) * (.1165f * w + .008f * smooth(.3f, 0, v) + f) + fall}; }, [](V3, V3) { return M_WOOL; }); helm::outward(m, c + V3{0, .02f, 0}); return m; }
  inline Mesh spear() { Mesh m; m.join(sheet(20, 10, [](float u, float v) { const float a = v * TAU, r = .0125f; return V3{r * cosf(a), -1.15f + 2.2f * u, r * sinf(a)}; }, [](V3, V3) { return M_WOOD; }), Xf{}); m.join(sheet(16, 8, [](float u, float v) { const float a = v * TAU, r = u > .30f ? .024f * sinf(PI * powf(1 - (u - .30f) / .70f, .8f)) + .0006f : .0105f; return V3{r * cosf(a), 1.02f + .34f * u, r * sinf(a) * (u > .30f ? .32f : 1.f)}; }, [](V3, V3) { return M_BRONZE; }), Xf{}); return m; }
  enum What { STAND, WATCH, LEAN, REACH, WALK0, WALK1, WALK2, WALK3, CLIMB0, CLIMB1, CROUCH, RUN0, RUN1, RUN2, RUN3 };
  inline Folk man(int what, int who) { static const int ids[4] = {2, 4, 3, 2}; Folk f; f.id = ids[who % 4]; Pose p; p.look = K_MAN; p.seed = 3 + who * 2.7f + what; p.lh = {.27f, 1.02f, .16f}; p.rh = {-.31f, 1.22f, .22f}; f.lh = 0; f.rh = 2; f.m = mood::stern(); f.over = O_NONE;
    if (what == WATCH) { p.nod = -.30f; f.m = Mood().set(SQUINT, .4f).set(FROWN, .4f); }
    if (what == LEAN) { p.chest = {0, 1.30f, .10f}; p.head = {0, 1.55f, .18f}; p.ls = {.19f, 1.34f, .10f}; p.rs = {-.19f, 1.34f, .10f}; p.lh = {.30f, 1.08f, .42f}; p.rh = {-.26f, 1.08f, .44f}; f.lh = f.rh = 0; p.nod = .10f; f.m = Mood().set(BLINK, .35f); }
    if (what == REACH) { p.chest = {0, 1.24f, .24f}; p.head = {0, 1.46f, .40f}; p.ls = {.19f, 1.29f, .25f}; p.rs = {-.19f, 1.29f, .27f}; p.lh = {.30f, 1.06f, .52f}; p.rh = {-.10f, 1.10f, .86f}; f.lh = 0; f.rh = 1; p.nod = .5f; f.m = mood::fear(); }
    if (what >= WALK0 && what <= WALK3) { p = walking((what - WALK0) / 4.f, K_MAN, who * 1.7f, .60f); p.rh = {-.30f, 1.20f, .20f}; f.rh = 2; }
    if (what == CLIMB0 || what == CLIMB1) { const float s = what == CLIMB0 ? 1.f : -1.f; p.lh = {.23f, 1.66f + .15f * s, .30f}; p.rh = {-.23f, 1.66f - .15f * s, .30f}; p.lf = {.14f, .12f - .16f * s, .16f}; p.rf = {-.14f, .12f + .16f * s, .16f}; p.hip.z = -.08f; p.chest.z = .0f; p.head.z = -.02f; p.nod = -.55f; f.lh = f.rh = 1; f.m = Mood().set(FROWN, .7f).set(SQUINT, .3f); }
    if (what == CROUCH) { p = pose::sitting(3, .5f); p.look = K_MAN; f.lh = f.rh = 0; f.m = Mood().set(SQUINT, .5f).set(FROWN, .5f); }
    if (what >= RUN0) { p = pose::running((what - RUN0) / 4.f, who * 2.1f, 1); p.look = K_MAN; f.lh = 2; f.rh = 2; }
    p.settle(); p.knee = what != CROUCH; f.P = p; return f; }
  /** Puts a man into the set. gear: 1 a Lydian helmet, 2 a spear, 4 a Persian cap. */
  inline void put(Set& S, int what, int who, const Xf& x, const Xf& was, uint32_t seed, int gear, bool near = false) { const Folk f = man(what, who); human(S, "man" + std::to_string(what) + "-" + std::to_string(who % 4), f, x, was, seed, near, false); const Xf e = eyesOf(f.P); if (gear & 1) { const Xf g = e * Tr(0, .034f, -.088f) * Sc(1.02f); helm::put(S, x * g, was * g, .03f, .03f); } if (gear & 4) S.move(S.model("felt-cap", cap), was * e, x * e, 0, seed); if (gear & 2) { const Xf g = Tr(palmOf(f.P, false)) * Rx(.05f); S.move(S.model("man-spear", spear), was * g, x * g); } }
}
