// People, animals and bones, built from simple rounded shapes. Faces are always in shadow or turned away.
#pragma once
#include "light.h"
#include "sculpt.h"

struct Bits { float d = 1e9f; void rod(V3 p, V3 a, V3 b, float r0, float r1, float k = 0) { d = smin(d, sdRod(p, a, b, r0, r1), k); } void egg(V3 p, V3 c, V3 r, float k = 0) { d = smin(d, sdEgg(p, c, r), k); } };

// ---- bones: a skeleton on its back, x toward the head, y up, metres ----
/** pose 0: arms at the sides, 1: hands over the hips, 2: right hand raised on the chest around the jug */
inline float bones(V3 p, int pose, float seed) {
  Bits b; V3 q = p; q.y -= .012f * sinf(p.x * 3 + seed);
  { V3 h = Turn({1, 0, 0}, .35f * sinf(seed * 2.1f)).pt(q - V3{.80f, .035f, .01f * sinf(seed)}); float s = sdEgg(h, {.02f, .012f, 0}, {.098f, .074f, .073f}); s = smin(s, sdEgg(h, {-.062f, .028f, 0}, {.055f, .048f, .048f}), .03f); s = smin(s, sdRod(h, {-.115f, .034f, -.022f}, {-.115f, .034f, .022f}, .016f, .016f), .03f);
    for (int i : {-1, 1}) { s = smin(s, sdRod(h, {-.04f, .0f, i * .054f}, {-.112f, .028f, i * .026f}, .011f, .012f), .012f); s = smax(s, -sdEgg(h, {-.050f, .083f, i * .029f}, {.017f, .030f, .019f}), .008f); s = smin(s, sdRod(h, {-.03f, .055f, i * .062f}, {.03f, .02f, i * .072f}, .006f, .008f), .008f); }
    s = smax(s, -sdEgg(h, {-.079f, .083f, 0}, {.013f, .026f, .009f}), .005f); float teeth = fabsf(h.x + .100f) - .0016f; if (h.y > .035f && fabsf(h.z) < .03f) s = max(s, -max(teeth, .040f - h.y)); b.d = s; }
  for (int i = 0; i < 19; i++) { float t = i / 18.f; b.egg(q, {mix(.68f, .05f, t), -.012f + .018f * sinf(t * 5), 0}, {.0165f, .016f + .006f * t, .017f + .008f * t}, .004f); }
  for (int i : {-1, 1}) { b.rod(q, {.63f, .045f, i * .02f}, {.605f, .035f, i * .165f}, .0085f, .010f); b.egg(q, {.56f, -.01f, i * .12f}, {.055f, .008f, .045f});
    for (int r = 0; r < 10; r++) { float x = .60f - r * .036f, W = .098f + .046f * sinf((r + 1.5f) / 11 * PI), up = .118f - .05f * fabsf(r - 4) / 6, sag = 1 - .35f * hf(r * 3 + (int)(seed * 91), i + 5); V3 a{x, -.012f, i * .015f}; int n = 6; float last = r > 7 ? .52f : .86f; for (int k = 1; k <= n; k++) { float th = last * PI * k / n; V3 c{x - .055f * (1 - cosf(th)) * .5f - .01f * k * .3f, -.012f + up * sag * (1 - cosf(th)) * .5f, i * W * sinf(th) + i * .01f}; b.rod(q, a, c, .0066f, .0062f); a = c; } }
    b.egg(q, {.0f, .005f, i * .072f}, {.088f, .022f, .058f}, .012f); b.egg(q, {-.045f, -.004f, i * .085f}, {.03f, .026f, .026f}, .01f);
    float kz = i * (.105f + .02f * sinf(seed + i)); b.rod(q, {-.05f, .004f, i * .105f}, {-.47f, .012f, kz}, .0150f, .0165f); b.egg(q, {-.48f, .012f, kz}, {.032f, .024f, .034f}, .015f); b.egg(q, {-.485f, .042f, kz}, {.019f, .010f, .018f});
    b.rod(q, {-.50f, .008f, kz}, {-.87f, .004f, kz * .85f}, .0150f, .0115f); b.rod(q, {-.51f, .002f, kz + i * .028f}, {-.87f, -.002f, kz * .85f + i * .022f}, .0065f, .0065f); b.egg(q, {-.51f, .008f, kz}, {.022f, .02f, .032f}, .012f);
    V3 heel{-.90f, .0f, kz * .85f}; b.egg(q, heel, {.028f, .024f, .022f}, .01f); for (int f = 0; f < 5; f++) { V3 mid = heel + V3{-.015f, .085f, (f - 2) * .013f + i * .02f}; b.rod(q, heel + V3{0, .02f, (f - 2) * .008f}, mid, .0072f, .0062f); b.rod(q, mid, mid + V3{-.012f, .038f, (f - 2) * .003f}, .0060f, .0048f); }
    // arms
    V3 sh{.585f, .012f, i * .175f}, el{.30f, .004f, i * (.225f + .02f * sinf(seed * 3))}, wr{.05f, .012f, i * .235f}; if (pose == 1) wr = {.06f, .085f, i * .055f}; if (pose == 2 && i > 0) { el = {.335f, .006f, i * .245f}; wr = {.44f, .125f, i * .080f}; }
    b.rod(q, sh, el, .0125f, .0115f); b.egg(q, sh, {.024f, .022f, .023f}, .012f); b.egg(q, el, {.022f, .017f, .025f}, .012f); V3 dir = norm(wr - el), sd = norm(cross(dir, {0, 1, 0})); b.rod(q, el + sd * .008f, wr + sd * .010f, .0078f, .0074f); b.rod(q, el - sd * .008f, wr - sd * .010f, .0070f, .0070f);
    if (!(pose == 2 && i > 0)) { V3 palm = wr + dir * .035f; b.egg(q, wr + dir * .008f, {.017f, .011f, .017f}, .008f); for (int f = 0; f < 5; f++) { V3 k = palm + dir * .04f + sd * ((f - 2) * .0165f) + V3{0, .004f, 0}; b.rod(q, wr + sd * ((f - 2) * .007f), k, .0050f, .0056f); V3 t = k + dir * (.032f + .006f * (2 - abs(f - 2))) + V3{0, -.006f, 0}; b.rod(q, k, t, .0050f, .0044f); b.rod(q, t, t + dir * .022f + V3{0, -.010f, 0}, .0044f, .0034f); } } }
  b.egg(q, {.46f, .098f, 0}, {.085f, .008f, .018f}, .004f); b.egg(q, {.055f, .0f, 0}, {.055f, .022f, .042f}, .015f);
  return b.d + .0016f * gnoise(p * 60.f + v3(seed)) + .0010f * gnoise(p * 170.f);
}
/** The upper part of a broken jug. Standing on its rim it looks just like a chalice. Metres, y up, foot at 0. */
inline float jug(V3 p) {
  static const Turned out{{{0, .0445f}, {.004f, .0470f}, {.010f, .0455f}, {.016f, .034f}, {.024f, .0265f}, {.040f, .0225f}, {.056f, .0230f}, {.066f, .0285f}, {.069f, .0310f}, {.073f, .0290f}, {.082f, .0400f}, {.098f, .0590f}, {.116f, .0735f}, {.134f, .0820f}, {.150f, .0850f}, {.166f, .0845f}}};
  float a = atan2f(p.x, p.z), r = sqrtf(p.x * p.x + p.z * p.z), d = out(p, {}); float in = r - max(out.at(p.y) - .0062f, .0f); d = max(d, -max(in, .060f - p.y)); d = max(d, -max(r - .0165f, p.y - .07f));      // hollow, and open through the neck
  float edge = .146f + .016f * gnoise({cosf(a) * 1.9f, sinf(a) * 1.9f, 3}) + .007f * gnoise({cosf(a) * 6, sinf(a) * 6, 1}) - .030f * smooth(.55f, .2f, fabsf(a - 2.1f)); d = max(d, p.y - edge);
  d = min(d, max(sdRing(Rx(PI / 2).pt(p - V3{.036f, .046f, 0}), {}, .022f, .0062f), p.y - .058f - .004f * gnoise(p * 80.f)));    // stump of the handle
  d += .00028f * (sinf(p.y * 900 + 2 * gnoise(p * 30.f)) + .8f * sinf(p.y * 2100)) * smooth(.07f, .09f, p.y) + .0006f * gnoise(p * 130.f) + .0011f * smooth(.25f, .6f, gnoise(p * 45.f)); return d * .85f;
}
/** One long bone: slim in the middle, wider at both ends, and a hair short of its neighbours. */
inline void bone(Bits& b, V3 p, V3 a, V3 c, float r, bool tip = false) { V3 d = norm(c - a); a += d * .0010f; c -= d * .0010f; b.d = min(b.d, [&] { float k = sdRod(p, a, c, r * .62f, r * (tip ? .42f : .56f)); k = smin(k, sdEgg(p, a + d * (r * .9f), v3(r * 1.06f)), r * .9f); if (!tip) k = smin(k, sdEgg(p, c - d * (r * .8f), v3(r)), r * .9f); return k; }()); }
/** The bones of a hand closed round the jug's stem, wrist coming in from below. */
inline float grip(V3 p) {
  Bits b; const V3 w{.020f, -.026f, .070f}; for (int i = 0; i < 7; i++) { V3 r = hv(i, 641); b.egg(p, w + V3{-.016f + .0105f * (i % 4), .003f + .0095f * (i / 4), (r.z - .5f) * .006f}, V3{.0068f, .0056f, .0062f} * (.85f + .35f * r.x), .0012f); }
  bone(b, p, w + V3{.006f, -.006f, .004f}, w + V3{.056f, -.126f, .104f}, .0098f); bone(b, p, w + V3{-.014f, -.007f, .003f}, w + V3{.030f, -.132f, .106f}, .0080f);
  static const float high[4] = {.029f, .0415f, .0540f, .0660f}, round_[4] = {.0335f, .0292f, .0296f, .0372f}, long_[4] = {.88f, 1.0f, 1.06f, .98f};
  for (int f2 = 0; f2 < 4; f2++) { float y = high[f2], R = round_[f2]; V3 a = w + V3{-.015f + .0092f * f2, .013f, -.002f}; for (int k = 0; k < 4; k++) { float t0 = -.10f + (k == 0 ? 0 : k == 1 ? 1.02f : k == 2 ? 1.86f : 2.52f) * long_[f2]; V3 c{-sinf(t0) * R, y + .0022f * k * (1 - k * .2f), cosf(t0) * R}; if (k == 0) c = {.002f - .001f * f2, y + .002f, R + .0105f}; bone(b, p, a, c, k == 0 ? .0066f : k == 1 ? .0060f : k == 2 ? .0052f : .0046f, k == 3); a = c; } }
  { V3 a = w + V3{.019f, .010f, -.004f}, c{.0365f, .020f, .034f}, e{.0300f, .045f, .004f}, g{.0215f, .054f, -.016f}; bone(b, p, a, c, .0076f); bone(b, p, c, e, .0066f); bone(b, p, e, g, .0054f, true); }
  return b.d + .00022f * gnoise(p * 220.f) + .00010f * gnoise(p * 600.f);
}

// ---- the living. y up, facing +z, feet at 0, about 1.75 tall ----
inline float folds(float a, float y, float n, float seed) { return .5f * sinf(a * n + 1.3f * sinf(a * 2.1f + seed) + y * 1.2f) + .5f * gnoise({a * n * .35f, y * 1.1f, seed}); }
inline float robe(V3 p, float y0, float y1, float r0, float r1, float n, float amp, float seed, float squash = .8f) {  // a hanging garment, wide below
  float t = sat((p.y - y0) / (y1 - y0)), a = atan2f(p.x, p.z / squash), r = sqrtf(p.x * p.x + p.z * p.z / squash / squash), R = mix(r0, r1, powf(t, .8f)) + amp * folds(a, p.y * 2, n, seed) * (1 - .75f * t); return max((r - R) * .7f, max(y0 - p.y + .012f * sinf(a * 5 + seed), p.y - y1)); }
/** A bearded face looking along +z: `c` the middle of the head, `k` its size (1 = life size). `hair` gets the beard, brows and locks, `eye` the eyeballs. */
inline float face(V3 p, V3 c, float k, float& hair, float* eye = nullptr) {
  V3 q = (p - c) / k; float side = q.x < 0 ? -1.f : 1.f; q.x = fabsf(q.x); float d = sdEgg(q, {}, {.066f, .098f, .072f}); d = smin(d, sdEgg(q, {.031f, -.014f, .045f}, {.021f, .016f, .019f}), .016f); d = smin(d, sdEgg(q, {.0f, .027f, .056f}, {.046f, .010f, .014f}), .012f); d = smin(d, sdEgg(q, {0, -.058f, .038f}, {.036f, .034f, .032f}), .02f);
  d = -smin(-d, sdEgg(q, {.0245f, .0085f, .0755f}, {.0165f, .0110f, .0140f}), .007f); float ball = sdBall(q, {.0245f, .0070f, .0530f}, .0118f); if (eye) *eye = ball * k * .8f; else d = min(d, ball); d = min(d, max(sdBall(q, {.0245f, .0074f, .0532f}, .0134f), -(q.y - .0100f - .10f * (q.x - .0245f)))); d = min(d, max(sdBall(q, {.0245f, .0070f, .0528f}, .0130f), q.y - .0010f));   // lids over and under
  d = smin(d, sdRod(q, {0, .022f, .064f}, {0, -.013f, .0845f}, .0060f, .0088f), .009f); d = smin(d, sdEgg(q, {.0088f, -.0165f, .0745f}, {.0068f, .0056f, .0085f}), .005f); d += .0006f * gnoise(q * 90.f);
  float h = sdEgg(q, {0, -.070f, .036f}, {.055f, .058f, .049f}); h = smin(h, sdEgg(q, {.050f, -.022f, .018f}, {.017f, .058f, .032f}), .018f); h = smin(h, sdEgg(q, {.058f, .030f, .006f}, {.016f, .062f, .044f}), .02f); h = smin(h, sdEgg(q, {0, .083f, .012f}, {.052f, .036f, .052f}), .02f); h = -smin(-h, sdEgg(q, {0, -.0390f, .0900f}, {.0150f, .0040f, .0200f}), .004f);
  h = min(h, sdRod(q, {.002f, -.0262f, .0805f}, {.029f, -.0400f, .0650f}, .0062f, .0040f)); h = min(h, min(sdRod(q, {.0100f, .0268f, .0705f}, {.0250f, .0310f, .0680f}, .0046f, .0044f), sdRod(q, {.0250f, .0310f, .0680f}, {.0410f, .0268f, .0600f}, .0044f, .0026f))); h += .0016f * gnoise(V3{q.x * side * 330, q.y * 60, q.z * 330}) + .0010f * gnoise(V3{q.x * side, q.y, q.z} * 480.f); hair = h * k * .8f; return d * k * .85f; }
/** White of the eye, or the dark in the middle of it. */
inline uint8_t eyeAt(V3 p, V3 c, float k) { V3 q = (p - c) / k; q.x = fabsf(q.x); return len(q - V3{.0235f, .0066f, .0650f}) < .0058f ? M_HAIR : M_BONE; }
/** A sentry: helmet, cloak, spear and round shield. Nabataean soldiers of the time armed themselves in the Greek way. */
inline float guard(V3 p, int kind, uint8_t* part = nullptr) {
  float lean = kind == 1 ? .03f : 0, d; V3 q = p; q.x -= lean * p.y; float skin = 1e9f, cloth = 1e9f, metal = 1e9f, wood = 1e9f; Bits b;
  for (int i : {-1, 1}) { b.rod(q, {i * .105f, .47f, .01f}, {i * .125f, .09f, .0f}, .058f, .042f, .02f); b.egg(q, {i * .13f, .045f, .055f}, {.048f, .045f, .125f}, .03f); } skin = b.d;
  cloth = robe(q, .50f, 1.02f, .255f, .165f, 11, .016f, 2.f + kind); metal = sdEgg(q, {0, 1.18f, 0}, {.200f, .26f, .140f}); metal = smin(metal, sdEgg(q, {0, 1.36f, -.01f}, {.225f, .10f, .115f}), .06f); float scales = .006f * fabsf(sinf(q.y * 95)) * fabsf(sinf(atan2f(q.x, q.z) * 13)); metal -= scales; cloth = min(cloth, sdRing(q, {0, .985f, 0}, .168f, .022f));
  // head and helmet
  const V3 fc{0, 1.605f, .018f}; float hair, eye, head = face(q, fc, 1.12f, hair, &eye); head = smin(head, sdRod(q, {0, 1.42f, 0}, {0, 1.55f, .005f}, .055f, .052f), .02f); skin = min(skin, head);
  float helm = max(fabsf(sdEgg(q, {0, 1.635f, .0f}, {.108f, .145f, .122f})) - .008f, 1.625f - q.y - .06f * smooth(.05f, -.08f, q.z)); helm = min(helm, max(sdEgg(q, {0, 1.632f, .015f}, {.150f, .012f, .165f}), -q.z * .3f - .06f)); helm = min(helm, sdRod(q, {0, 1.77f, 0}, {0, 1.835f, -.005f}, .020f, .006f)); for (int i : {-1, 1}) helm = min(helm, sdEgg(q, {i * .086f, 1.575f, .035f}, {.012f, .055f, .036f})); metal = min(metal, helm);
  // cloak down the back, pinned at the shoulder
  { float a = atan2f(q.x, -q.z), y = q.y, t = sat((1.44f - y) / 1.2f); float R = .165f + .17f * t + .022f * folds(a, y * 2.4f, 9, 7.f + kind) * (.3f + t); float r = sqrtf(q.x * q.x + (q.z + .01f) * (q.z + .01f) * 1.25f); float c = max(max(fabsf(r - R) - .011f, fabsf(a) - (1.35f + .25f * t)), max(.24f - y + .02f * sinf(a * 6), y - 1.45f)) * .6f; cloth = min(cloth, c); cloth = smin(cloth, sdRing(Rx(.25f).pt(q - V3{0, 1.43f, .01f}), {}, .135f, .035f), .03f); }
  // arms, spear, shield
  V3 rs{-.215f, 1.37f, 0}, re{-.33f, 1.12f, .06f}, rh{-.36f, 1.20f, .30f}; if (kind == 1) { re = {-.31f, 1.13f, .02f}; rh = {-.40f, 1.02f, .24f}; } V3 ls{.215f, 1.37f, 0}, le{.31f, 1.09f, .03f}, lh{.27f, .98f, .24f}; Bits ar; ar.rod(q, rs, re, .052f, .042f, .02f); ar.rod(q, re, rh, .040f, .030f, .02f); ar.egg(q, rh, {.040f, .042f, .042f}, .01f); ar.rod(q, ls, le, .052f, .042f, .02f); ar.rod(q, le, lh, .040f, .032f, .02f); skin = min(skin, ar.d);
  if (kind < 2) { V3 base{rh.x - .02f, 0, rh.z + .01f}, tip{rh.x + .02f, 2.35f, rh.z - .02f}; wood = sdRod(q, base, tip, .0145f, .0125f); metal = min(metal, max(sdRod(q, tip, tip + V3{.002f, .24f, 0}, .028f, .002f), fabsf(q.z - tip.z) - .008f)); V3 s = q - V3{.30f, 1.0f, .30f}; s = Ry(.35f).pt(s); float rr = sqrtf(s.x * s.x + s.y * s.y); float bowl = fabsf(s.z + rr * rr * .30f) - .012f; float sh = max(bowl, rr - .43f); sh = min(sh, sdRing(Rx(PI / 2).pt(s + V3{0, 0, .055f}), {}, .42f, .017f)); sh = min(sh, sdEgg(s, {0, 0, .0f}, {.085f, .085f, .05f})); metal = min(metal, sh * .8f); }
  else { wood = sdRod(q, rh + V3{0, -.35f, -.05f}, rh + V3{.01f, .42f, .04f}, .020f, .026f); metal = min(metal, sdRod(q, rh + V3{.01f, .42f, .04f}, rh + V3{.012f, .50f, .048f}, .045f, .055f)); }
  d = min(min(min(skin, cloth), min(metal, wood)), min(hair, eye)); if (part) *part = d == eye ? eyeAt(q, fc, 1.12f) : d == hair ? M_HAIR : d == skin ? M_SKIN : d == cloth ? M_CLOTH : d == metal ? M_BRONZE : M_WOOD; return d;
}
/** Somebody in a long robe and head cloth. `arm` 0: at rest, 1: pointing up, 2: hauling a rope in front */
inline float robed(V3 p, int arm, float seed, uint8_t* part = nullptr) {
  V3 q = p; float cloth = robe(q, .03f, 1.42f, .30f, .175f, 9, .026f, seed); cloth = smin(cloth, sdEgg(q, {0, 1.36f, 0}, {.215f, .12f, .135f}), .06f); const V3 fc{0, 1.605f, .012f}; float hair, eye, skin = face(q, fc, 1.08f, hair, &eye);
  float hood = sdEgg(q, {0, 1.635f, -.012f}, {.118f, .140f, .130f}); hood = max(hood, -sdEgg(q, {0, 1.60f, .13f}, {.070f, .100f, .10f})); hood = smin(hood, robe(q - V3{0, 0, -.02f}, 1.22f, 1.60f, .215f, .115f, 7, .012f, seed + 3), .03f); float band = min(sdRing(q, {0, 1.70f, -.012f}, .108f, .011f), sdRing(q, {0, 1.725f, -.012f}, .100f, .011f)); Bits a;
  V3 rs{-.20f, 1.36f, 0}, re{-.29f, 1.09f, .05f}, rh{-.24f, .92f, .22f}, ls{.20f, 1.36f, 0}, le{.29f, 1.08f, .04f}, lh{.25f, .88f, .18f}; if (arm == 1) { re = {-.36f, 1.50f, .16f}; rh = {-.42f, 1.78f, .32f}; } if (arm == 2) { re = {-.24f, 1.18f, .26f}; rh = {-.05f, 1.22f, .52f}; le = {.24f, 1.12f, .26f}; lh = {.04f, 1.06f, .50f}; }
  float sl = 1e9f; for (auto& [s, e, h] : {std::array<V3, 3>{rs, re, rh}, std::array<V3, 3>{ls, le, lh}}) { sl = smin(sl, sdRod(q, s, e, .075f, .078f), .05f); sl = smin(sl, sdRod(q, e, mix(e, h, .72f), .075f, .066f), .04f); { V3 dir = norm(h - e), sd = norm(cross(dir, {0, 1, 0})); a.egg(q, h, {.040f, .036f, .040f}, .01f); for (int k = 0; k < 4; k++) { V3 o = h + V3{0, -.030f + .020f * k, 0}; a.rod(q, o + sd * .020f + dir * .012f, o + dir * .044f, .0115f, .0105f, .004f); a.rod(q, o + dir * .044f, o - sd * .024f + dir * .020f, .0105f, .0095f, .004f); } a.rod(q, h - sd * .02f + V3{0, .02f, 0}, h + dir * .030f + V3{0, .050f, 0}, .013f, .010f, .005f); a.rod(q, mix(e, h, .55f), h, .033f, .027f, .01f); } } cloth = smin(cloth, sl + .008f * folds(q.y * 14, q.x * 4, 2, seed), .05f); cloth = min(cloth, hood); skin = min(skin, a.d);
  float d = min(min(min(cloth, skin), band), min(hair, eye)); if (part) *part = d == eye ? eyeAt(q, fc, 1.08f) : d == hair ? M_HAIR : d == skin ? M_SKIN : d == band ? M_WOOD : M_CLOTH; return d;
}
/** Paul in the basket: crouched under a hooded cloak, both hands on the ropes. Basket floor at y = 0. His face is a finer piece of its own. */
inline float huddled(V3 p, uint8_t* part = nullptr) {
  V3 q = p; float a = atan2f(q.x, q.z), far = smooth(.02f, .12f, hypotf(q.x, q.z)); float body = sdEgg(q, {0, .42f, -.04f}, {.30f, .46f, .31f}); body = smin(body, sdEgg(q, {0, .26f, .16f}, {.27f, .24f, .26f}), .12f); body = smin(body, sdEgg(q, {0, .74f, -.05f}, {.235f, .20f, .19f}), .10f);
  float hood = sdEgg(q, {0, 1.02f, .02f}, {.135f, .175f, .165f}); hood = max(hood, -sdEgg(q, {0, .985f, .165f}, {.088f, .124f, .158f})); hood = smin(hood, sdEgg(q, {0, .88f, -.02f}, {.17f, .13f, .15f}), .08f); hood = max(hood, -sdEgg(q, {0, .985f, .150f}, {.080f, .118f, .118f})); float cloth = smin(body, hood, .06f); cloth = max(cloth, -sdEgg(q, {0, .955f, .160f}, {.066f, .110f, .100f})); cloth += (.013f * folds(a, q.y * 3, 8, 4) + .010f * sinf(q.y * 26 + 3 * sinf(a * 2)) * smooth(.9f, .3f, q.y)) * far + .008f * gnoise(q * 9.f);
  Bits h; for (int i : {-1, 1}) { V3 s{i * .20f, .78f, .02f}, e{i * .37f, .84f, .15f}, w{i * .39f, 1.10f, .19f}; cloth = smin(cloth, sdRod(q, s, e, .085f, .070f) + .006f * folds(q.y * 12, q.x * 4, 2, 1), .06f); cloth = smin(cloth, sdRod(q, e, mix(e, w, .6f), .068f, .060f), .03f); h.rod(q, mix(e, w, .5f), w, .032f, .027f); h.egg(q, w + V3{0, .02f, 0}, {.028f, .044f, .024f}, .01f); for (int k = 0; k < 4; k++) { V3 g = w + V3{0, -.008f + k * .019f, .0f}; h.rod(q, g + V3{-i * .012f, 0, -.014f}, g + V3{-i * .022f, 0, .022f}, .0095f, .0085f, .004f); h.rod(q, g + V3{-i * .022f, 0, .022f}, g + V3{i * .010f, .001f, .034f}, .0085f, .0075f, .004f); } }
  float d = min(cloth, h.d); if (part) *part = d == h.d ? M_SKIN : M_CLOTH; return d;
}
constexpr V3 PAULFACE{0, .990f, .058f};
inline float paulFace(V3 p, uint8_t* part = nullptr) { float hair, eye, skin = face(p, PAULFACE, 1.06f, hair, &eye), d = min(min(skin, hair), eye); if (part) *part = d == hair ? M_HAIR : d == eye ? eyeAt(p, PAULFACE, 1.06f) : M_SKIN; return d; }
/** A strong round basket of split willow, rows woven over and under the uprights. */
inline float basket(V3 p) {
  float a = atan2f(p.x, p.z), r = sqrtf(p.x * p.x + p.z * p.z), y = p.y, R = .50f + .075f * sinf(sat(y / .78f) * 2.4f); const int N = 26; const float row = .036f; float k = floorf(y / row), fy = (y / row - k - .5f) * row; float side = (((int)k) & 1) ? 1.f : -1.f, wave = .013f * cosf(a * N * .5f) * side; float x = r - R - wave; float weave = sqrtf(x * x * .8f + fy * fy) - .0155f + .002f * gnoise({a * 30, y * 40, 1});
  float u = fract(a / TAU * N) - .5f; float stake = sqrtf(powf(u / N * TAU * R, 2) + powf(r - R, 2)) - .0125f; float d = max(min(weave, stake), max(-.02f - y, y - .76f)); d = min(d, max(fabsf(y - .012f) - .012f, r - .51f));
  float rim = sqrtf(powf(r - R, 2) + powf(y - .775f, 2)) - .032f - .006f * sinf(a * 40 + atan2f(y - .775f, r - R) * 2); return min(d, rim) * .75f;
}
/** A resting camel, legs folded, with a saddle cloth. Facing +x, about 2.6 long. */
inline float camel(V3 p, bool down, float seed, uint8_t* part = nullptr) {
  V3 q = p; float up = down ? 0 : 1.02f; q.y -= up; Bits b; b.egg(q, {0, .62f, 0}, {.86f, .46f, .42f}); b.egg(q, {-.06f, 1.08f, 0}, {.40f, .34f, .22f}, .22f); b.egg(q, {.62f, .60f, 0}, {.40f, .38f, .32f}, .15f); b.egg(q, {-.68f, .58f, 0}, {.36f, .38f, .34f}, .15f);
  float turn = .10f * sinf(seed); b.rod(q, {.85f, .58f, 0}, {1.22f, .52f, turn}, .23f, .15f, .12f); b.rod(q, {1.22f, .52f, turn}, {1.46f, .98f, turn * 2}, .145f, .105f, .10f); b.rod(q, {1.46f, .98f, turn * 2}, {1.50f, 1.36f, turn * 2.4f}, .105f, .095f, .08f); V3 h{1.60f, 1.50f, turn * 2.5f}; b.egg(q, h, {.17f, .105f, .095f}, .06f); b.egg(q, h + V3{.20f, -.045f, 0}, {.13f, .068f, .062f}, .05f); for (int i : {-1, 1}) b.egg(q, h + V3{-.11f, .10f, i * .07f}, {.022f, .045f, .018f}, .02f);
  if (down) { for (int i : {-1, 1}) { b.rod(q, {.60f, .36f, i * .28f}, {.95f, .10f, i * .30f}, .13f, .085f, .06f); b.rod(q, {.95f, .10f, i * .30f}, {.42f, .06f, i * .34f}, .075f, .05f, .03f); b.rod(q, {-.62f, .40f, i * .30f}, {-.28f, .12f, i * .44f}, .17f, .10f, .08f); b.rod(q, {-.28f, .12f, i * .44f}, {-.98f, .06f, i * .42f}, .08f, .055f, .03f); } }
  else for (int i : {-1, 1}) { b.rod(q, {.58f, .45f, i * .20f}, {.60f, -.42f, i * .19f}, .13f, .062f, .06f); b.rod(q, {.60f, -.42f, i * .19f}, {.58f, -.96f, i * .19f}, .060f, .045f, .02f); b.egg(q, {.62f, -.99f, i * .19f}, {.10f, .04f, .08f}, .02f); b.rod(q, {-.66f, .45f, i * .20f}, {-.55f, -.30f, i * .20f}, .17f, .07f, .06f); b.rod(q, {-.55f, -.30f, i * .20f}, {-.70f, -.96f, i * .20f}, .065f, .045f, .02f); b.egg(q, {-.66f, -.99f, i * .20f}, {.10f, .04f, .08f}, .02f); }
  b.rod(q, {-1.0f, .66f, 0}, {-1.10f, .25f, .02f}, .035f, .025f, .03f); float hide = b.d + .012f * fbm(q * 6.f, 2); float cloth = max(max(sdEgg(q, {-.05f, .66f, 0}, {.92f, .50f, .47f}), fabsf(q.x + .05f) - .46f), .42f - q.y - .05f * sinf(q.x * 9)); cloth = min(cloth, max(sdEgg(q, {-.06f, 1.10f, 0}, {.43f, .37f, .26f}), .98f - q.y)); cloth += .010f * sinf(q.x * 30) * .5f;
  float d = min(hide, cloth); if (part) *part = d == cloth ? M_LEAF : M_CAMEL; return d;
}

inline Mesh shape(Field f, Box b, float h, std::function<uint8_t(V3)> mat) { Sculpt s; s.add(b, std::move(f)); s.look = [mat](V3 p, V3) { return std::pair<uint8_t, uint8_t>{mat(p), (uint8_t)clampf(128 + 90 * gnoise(p * 3.f), 0, 255)}; }; return s.mesh(b.grown(h * 2), h); }
inline Mesh guardMesh(int kind, float h = .012f) { return shape([=](V3 p) { return guard(p, kind); }, {{-.6f, -.02f, -.5f}, {.85f, 2.65f, .8f}}, h, [=](V3 p) { uint8_t m; guard(p, kind, &m); return m; }); }
inline Mesh robedMesh(int arm, float seed, float h = .012f) { return shape([=](V3 p) { return robed(p, arm, seed); }, {{-.6f, 0, -.5f}, {.6f, 1.95f, .75f}}, h, [=](V3 p) { uint8_t m; robed(p, arm, seed, &m); return m; }); }
inline Mesh camelMesh(bool down, float seed, float h = .02f) { return shape([=](V3 p) { return camel(p, down, seed); }, {{-1.4f, 0, -.7f}, {2.1f, down ? 1.8f : 2.85f, .7f}}, h, [=](V3 p) { uint8_t m; camel(p, down, seed, &m); return m; }); }
