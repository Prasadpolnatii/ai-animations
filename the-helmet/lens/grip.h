// A real hand that takes the helmet by the ball on its crown: thumb and forefinger look for their places by themselves.
#pragma once
#include "helmet.h"
#include "people.h"

/** Thumb and forefinger on something small. Everything in metres, in the space of the helmet. */
struct Grip { Bends shut, open; Xf at; V3 elbow, shoulder; bool ready = false;
  static Bends rest(float k) { Bends b; const float I[3] = {.78f, .50f, .16f}, M[3] = {.62f, .52f, .22f}, N[3] = {.50f, .50f, .22f}, L[3] = {.36f, .44f, .20f}; for (int j = 0; j < 3; j++) { b.j[1][j] = I[j]; b.j[2][j] = M[j]; b.j[3][j] = N[j]; b.j[4][j] = L[j]; } b.j[1][0] -= .34f * k; b.j[1][1] -= .12f * k; b.s[2] = -.04f; b.s[3] = -.10f; b.s[4] = -.18f; return b; }
  void make() { if (ready) return; ready = true; Arm& A = arm("m"); A.prepare("m", 3); shut = rest(0); const Xf w0 = A.rest[Arm::WRIST]; Xf B[Arm::NB]; A.bones(shut, w0, nullptr, nullptr, B); const int T = Arm::F1 + 5; const V3 palm = B[T].vec(V3{0, 0, 1}) * A.curl[T], tip = B[T].pt({0, A.size[T] * .62f, 0}), c = tip + palm * .0112f, along = norm(B[T].Y); const V3 n = palm, side = norm(cross(along, n)); auto ball_ = [=](V3 p) { return len(p - c) - .0046f; }; A.thumb(ball_, w0, shut, c + n * .0046f, .0006f); open = rest(1); open.j[0][0] = shut.j[0][0] - .24f; open.j[0][1] = shut.j[0][1] - .14f; open.j[0][2] = shut.j[0][2] - .06f; open.s[0] = shut.s[0] + .12f; open.twist = shut.twist;
    const V3 down = norm(V3{.55f, -.84f, 0}), z{0, 0, 1}; Xf from, to; from.X = along; from.Y = n; from.Z = cross(from.X, from.Y); from.T = c; to.X = down; to.Y = z * -1.f; to.Z = cross(to.X, to.Y); to.T = V3{0, helm::TOP + .0438f, 0}; at = to * undo(from) * w0; elbow = at.T + V3{-.120f, .150f, -.165f}; shoulder = elbow + V3{-.05f, .30f, -.16f}; }
  static Mesh sleeve(V3 a, V3 e, V3 sh) { auto P = [=](float u) { return u < .5f ? mix(a, e, smooth(0, 1, u * 2)) : mix(e, sh, (u - .5f) * 2); }; return sheet(120, 60, [=](float u, float v) { const V3 c = P(u), d = norm(P(min(1.f, u + .02f)) - P(max(0.f, u - .02f))), X = norm(cross(d, V3{.2f, .1f, 1})), Y = cross(d, X); const float b = v * TAU, w = mix(.062f, .080f, smooth(0, .6f, u)) + .006f * smooth(.05f, 0, u) + .0060f * sinf(b * 4 + u * 11 + 2 * gnoise({u * 5, 1, 1})) + .004f * sinf(u * 46 + 3 * sinf(b)); return c + (X * cosf(b) + Y * sinf(b)) * w; }, [](V3, V3) { return M_LINEN; }); }
};
inline Grip& grip() { static Grip g; g.make(); return g; }
