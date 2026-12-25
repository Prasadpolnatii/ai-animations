// People, built from simple rounded shapes and turned into fine meshes. Faces are in shadow or turned away.
// y up, facing +z, feet at 0, about 1.75 tall.
#pragma once
#include "shapes.h"

struct Bits { float d = 1e9f; void rod(V3 p, V3 a, V3 b, float r0, float r1, float k = 0) { d = smin(d, sdRod(p, a, b, r0, r1), k); } void egg(V3 p, V3 c, V3 r, float k = 0) { d = smin(d, sdEgg(p, c, r), k); } };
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

