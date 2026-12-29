// Papyrus and ink from near, and a hand that is laid somewhere.
#pragma once
#include "people.h"

/** Papyrus is made of strips laid crosswise. u, v: centimetres along and across. */
inline void papyrus(Skin& s, float u, float v, float size, V3 n) { const float f1 = fbm({u * .35f, v * 9.f, 1}, 3), f2 = fbm({u * 9.f, v * .35f, 7}, 3), strip = hf((uint32_t)(int)floorf(u / 1.7f + .2f * gnoise({v * .2f, 1, 1}) + 50), 3), big = fbm({u * .22f, v * .25f, 3}, 4); s.col = mix(hex(0xBD9656), hex(0xE7CB92), sat(.50f + .30f * f1 + .22f * f2 + .26f * big + .22f * (strip - .5f))); const float dark = smooth(.42f, .62f, gnoise({u * .8f, v * 14.f, 5})); s.col = mix(s.col, hex(0x8E6A38), .35f * dark); s.rough = .82f; s.spec = .5f; const float near = 1 - smooth(.0004f, .003f, size); if (near > 0) s.n = stuff::rough({u * 2.2f, v * 9.5f, 2}, n, .1f, .040f * near, [](V3 q) { return gnoise({q.x * .35f, q.y, 2}) + .5f * gnoise({q.x * 4.f, q.y * .08f, 4}); }); }
inline void inked(Skin& s, float k, float wet) { s.col = mix(hex(0x17110C), s.col, k); s.coat = max(s.coat, wet * (1 - k)); s.shine = .12f; }

/** A hand laid somewhere: F where its fingers point, N where the palm looks; elbow and shoulder. */
inline Mesh handAt(V3 wrist, V3 F, V3 N, V3 E, V3 S, bool left, const Bends& b, int level = 3) { Arm& A = arm("m"); A.prepare("m", level); const V3 w0 = left ? mirrored(wrist) : wrist; if (left) { F = mirrored(F); N = mirrored(N); } F = norm(F); N = norm(N - F * dot(N, F)); Xf to, from; to.X = F; to.Y = cross(F, N); to.Z = -N; to.T = w0; from.X = A.F0; from.Y = A.A0; from.Z = -A.N0; from.T = A.wr; Xf w = to * undo(from) * A.rest[Arm::WRIST]; if (left) w = mirrored(w); Mesh m = A.mesh(b, w, E, S, left, level, .3f, M_HAND); for (size_t j = 0; j < m.p.size(); j++) { m.p[j] = w.pt(m.p[j]); m.n[j] = w.nrm(m.n[j]); } return m; }
