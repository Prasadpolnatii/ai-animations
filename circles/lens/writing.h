// The hand that draws: how its fingers are bent, and where the wrist has to be.
#pragma once
#include "hand.h"
#include "matter.h"

/** A hand that writes: the forefinger is stretched, the others are half closed. It ends in light above the wrist: nobody is there. */
struct WritingHand { static Bends pose(float t) { Bends b; const float q = .03f * sinf(t * 9); b.j[0][0] = .30f; b.j[0][1] = .28f; b.j[0][2] = .30f; b.s[0] = .12f; b.j[1][0] = .38f + q; b.j[1][1] = .22f; b.j[1][2] = .10f; b.j[2][0] = .92f; b.j[2][1] = 1.05f + q; b.j[2][2] = .55f; b.j[3][0] = 1.08f; b.j[3][1] = 1.20f; b.j[3][2] = .62f; b.j[4][0] = 1.12f; b.j[4][1] = 1.22f + q; b.j[4][2] = .64f; b.s[2] = -.03f; b.s[3] = -.05f; b.s[4] = -.08f; return b; }
  /** Where the wrist has to be so that the fingertip touches `p` on a wall that faces +z. Mirrored: it is a left hand, so that the letters it has written stay in sight. */
  static Xf wrist(const Bends& b, V3 p, float size, float sway) { Arm& A = arm("m"); A.prepare("m", 3); Xf B[Arm::NB]; const V3 F = norm(V3{-.34f + sway, .52f, -.78f}), N = norm(V3{-.30f, -.62f, -.36f} - F * dot(V3{-.30f, -.62f, -.36f}, F)); Xf to, from; to.X = F; to.Y = cross(F, N); to.Z = -N; from.X = A.F0; from.Y = A.A0; from.Z = -A.N0; from.T = A.wr; Xf w = to * undo(from) * A.rest[Arm::WRIST]; w.T = {}; A.bones(b, w, nullptr, nullptr, B); const V3 tip = B[Arm::F1 + 5].pt({0, A.size[Arm::F1 + 5] * 1.02f, 0}); Xf r = w; r.T = mirrored(p) / size - tip; Xf m = mirrored(r); m.X = m.X * size; m.Y = m.Y * size; m.Z = m.Z * size; m.T = m.T * size; return m; } };
