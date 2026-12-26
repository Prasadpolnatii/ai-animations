// Every way a person stands, walks, kneels or sleeps in this film.
#pragma once
#include "folk.h"

namespace pose {
  inline Pose sitting(uint32_t seed, float lean) { Pose p; p.look = seed % 3 == 0 ? K_HOOD : K_MAN; p.seed = seed * 1.7f; p.hip = {0, .46f, 0}; p.chest = {.0f, .84f, .06f + lean * .30f}; p.head = {.0f, 1.10f - lean * .03f, .12f + lean * .42f}; p.ls = {.19f, .90f, .05f + lean * .27f}; p.rs = {-.19f, .90f, .05f + lean * .27f}; p.lh = {.22f, .62f, .40f + lean * .25f}; p.rh = {-.20f, .60f, .38f + lean * .25f}; p.lf = {.12f, .04f, .42f}; p.rf = {-.12f, .04f, .36f}; p.settle({0, 1, .4f}); return p; }
  /** Walking with a load: 0 nothing, 1 a bundle on the shoulder, 2 a staff, 3 a child on the arm, 4 a torch held high. */
  inline Pose carrying(float beat, int look, float seed, int load) { Pose p = walking(beat, look, seed); if (load == 1) { p.lh = {.16f, 1.62f, .10f}; p.rh = {-.10f, 1.25f, .24f}; } if (load == 2) p.rh = {-.33f, 1.12f, .32f}; if (load == 3) { p.lh = {.02f, 1.12f, .26f}; p.rh = {-.06f, 1.02f, .27f}; } if (load == 4) p.rh = {-.33f, 1.62f, .26f}; p.settle(); return p; }
  /** The commander: planted, one arm thrown up to the sky. `up` 0..1: how far it is raised. */
  inline Pose command(float up, V3 to) { Pose p; p.look = K_MAN; p.seed = 21; p.hip = {0, .93f, 0}; p.chest = {0, 1.36f, -.02f}; p.head = {.0f, 1.635f, .01f}; p.lf = {.20f, .045f, .16f}; p.rf = {-.20f, .045f, -.14f}; p.ls = {.19f, 1.41f, .02f}; p.rs = {-.19f, 1.41f + .03f * up, -.02f}; p.lh = {.40f, 1.02f, .20f}; p.rh = mix(V3{-.30f, .90f, .12f}, p.rs + norm(to) * .565f, up); p.settle({0, 0, 1}, {0, -1, -.4f}); return p; }
  inline Pose running(float beat, float seed, int arms) { Pose p = walking(beat, K_FIGHTER, seed, 1.02f); p.hip.y -= .05f; p.chest += V3{0, -.05f, .13f}; p.head += V3{0, -.06f, .21f}; p.ls += V3{0, -.05f, .13f}; p.rs += V3{0, -.05f, .13f}; const float a = beat * TAU, s = sinf(a); p.lf.y += .16f * max(0.f, -s); p.rf.y += .16f * max(0.f, s); if (arms == 0) { p.rh = {-.34f, 1.52f, .10f}; p.lh = {.26f, 1.16f, .46f}; } else if (arms == 1) { p.rh = {-.30f, 1.22f, .06f}; p.lh = {.24f, 1.20f, .48f}; } else { p.rh = {-.10f, 1.36f, .22f}; p.lh = {.18f, 1.42f, .72f}; } p.settle(); return p; }
  /** Kneeling, folded hands resting on a rock before him; `bow` 0 looks up, 1 bows deep. */
  inline Pose kneeling(int look, float seed, float bow) { Pose p; p.look = look; p.seed = seed; p.hip = {0, .50f, -.06f}; p.chest = mix(V3{0, .93f, .06f}, V3{0, .86f, .22f}, bow); p.head = mix(V3{0, 1.19f, .06f}, V3{0, 1.03f, .43f}, bow); V3 s = p.chest + V3{0, .045f, .0f}; p.ls = s + V3{.19f, 0, 0}; p.rs = s - V3{.19f, 0, 0}; p.lh = {.035f, .84f - .10f * bow, .50f}; p.rh = {-.035f, .84f - .10f * bow, .50f}; p.lf = {.12f, .05f, -.50f}; p.rf = {-.12f, .05f, -.50f}; p.hem = .0f; p.settle(); p.lk = {.13f, .09f, .05f}; p.rk = {-.13f, .09f, .05f}; p.le = joint(p.ls, p.lh, .29f, .28f, {.6f, -1, -.2f}); p.re = joint(p.rs, p.rh, .29f, .28f, {-.6f, -1, -.2f}); return p; }
  /** Asleep, sitting against something behind him, the head fallen to one side. */
  inline Pose asleep(float seed, float side, int look) { Pose p; p.look = look; p.seed = seed; p.hip = {0, .17f, 0}; p.chest = {.03f * side, .57f, -.13f}; p.head = {.13f * side, .79f, -.03f}; p.ls = {.20f, .62f + .02f * side, -.10f}; p.rs = {-.18f, .62f - .02f * side, -.10f}; p.lh = {.12f, .30f, .24f}; p.rh = {-.16f, .20f, .22f}; p.lf = {.14f, .05f, .78f}; p.rf = {-.16f, .05f, .62f}; p.hem = -.02f; p.settle({.3f * side, 1, .1f}, {0, -1, -.1f}); return p; }
  /** Asleep on the ground, lying on one side, an arm under the head. */
  inline Pose lying(float seed) { Pose p; p.look = K_HOOD; p.seed = seed; p.hip = {0, .16f, 0}; p.chest = {.42f, .17f, .05f}; p.head = {.70f, .15f, .12f}; p.ls = {.46f, .30f, .0f}; p.rs = {.46f, .08f, .10f}; p.lh = {.40f, .13f, .38f}; p.rh = {.72f, .06f, .24f}; p.lf = {-.62f, .08f, .20f}; p.rf = {-.60f, .06f, .05f}; p.hem = -.06f; p.settle({0, 0, 1}, {0, 0, 1}); return p; }
  /** A shepherd who has just seen the light: thrown back, one arm before the eyes. */
  inline Pose dazzled(float seed, int look) { Pose p; p.look = look; p.seed = seed; p.hip = {0, .88f, .02f}; p.chest = {0, 1.30f, -.08f}; p.head = {.02f, 1.55f, -.12f}; p.ls = {.19f, 1.35f, -.06f}; p.rs = {-.19f, 1.35f, -.08f}; p.lh = {.34f, 1.10f, .26f}; p.rh = {-.05f, 1.68f, .20f}; p.lf = {.12f, .045f, .22f}; p.rf = {-.14f, .045f, -.26f}; p.settle(); return p; }
}

/** Only for looking at the figures: all poses in daylight. */
struct Bench : Set { void build() override { w.sky = [](V3 d, bool) { return dome(d, {.50f, .56f, .62f}, {.16f, .26f, .46f}); }; w.paint = [](const World&, const Hit& h, float size, Skin& s) { common(h, size, s); }; }
  void show(float t, float, Shot& s) override; };
