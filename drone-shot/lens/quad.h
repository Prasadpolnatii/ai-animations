// The drone: a small flying camera with four rotors, no brand on it. It looks along +z; about 34 cm from rotor to rotor.
#pragma once
#include "matter.h"

namespace quad {
  constexpr float ARM_X = .118f, FRONT = .112f, BACK = -.104f, HIGH = .038f, BLADE = .094f;
  inline V3 hub(int i) { return {i & 1 ? ARM_X : -ARM_X, i & 2 ? HIGH - .006f : HIGH + .004f, i & 2 ? FRONT : BACK}; }
  inline float bodyAt(V3 p) { float d = smin(sdEgg(p, {0, .008f, -.005f}, {.040f, .024f, .100f}), sdBox(p, {0, .004f, -.02f}, {.034f, .020f, .070f}, .014f), .020f); d = smin(d, sdEgg(p, {0, .016f, .050f}, {.030f, .017f, .048f}), .016f); for (int i = 0; i < 4; i++) { const V3 h = hub(i), a{(i & 1 ? .028f : -.028f), .006f, i & 2 ? .050f : -.050f}; d = smin(d, sdRod(p, a, h - V3{0, .016f, 0}, .0105f, .0072f), .010f); d = smin(d, sdRod(p, h - V3{0, .020f, 0}, h + V3{0, .002f, 0}, .0138f, .0128f), .004f); d = min(d, sdRod(p, h - V3{0, .02f, 0}, h - V3{0, .052f, 0}, .0055f, .0040f)); } d = smax(d, -sdBox(p, {0, .033f, -.030f}, {.020f, .004f, .0008f}, 0), .001f); return d; }
  inline float eyeAt(V3 p) { float d = sdBox(p, {}, {.0165f, .0150f, .0150f}, .006f); d = smin(d, sdRod(p, {0, 0, .010f}, {0, 0, .0205f}, .0125f, .0125f), .003f); return smax(d, -sdRod(p, {0, 0, .0215f}, {0, 0, .040f}, .0098f, .0098f), .0008f); }
  /** What it is made of: 0 shell, 1 dark parts. */
  inline Mesh body(float h) { return shape(bodyAt, {{-.15f, -.05f, -.14f}, {.15f, .06f, .14f}}, h, [](V3 p) { return M_STEEL; }); }
  inline Mesh eye(float h) { return shape(eyeAt, {{-.03f, -.03f, -.03f}, {.03f, .03f, .03f}}, h, [](V3) { return M_BLACK; }); }
  inline Mesh glass() { return sheet(48, 10, [](float u, float v) { const float a = u * TAU, r = v * .0097f; return V3{r * cosf(a), r * sinf(a), .0175f + .0028f * (1 - v * v)}; }, [](V3, V3) { return M_GLASS; }); }
  inline Mesh disc() { return sheet(96, 6, [](float u, float v) { const float a = u * TAU, r = mix(.006f, BLADE, v); return V3{r * cosf(a), .0f, r * sinf(a)}; }, [](V3, V3) { return M_SAIL; }); }
  /** x: where it is and how it is turned; look: how far the camera is tilted down, in radians. */
  inline void put(Set& S, float t, const Xf& was, const Xf& x, float look = 0) { Model& B = S.model("quad-body", [] { return body(.0016f); }); Model& E = S.model("quad-eye", [] { return eye(.0007f); }); Model& G = S.model("quad-glass", glass); Model& D = S.model("quad-disc", disc); Model& L = S.model("quad-lamp", [] { return ::ball(16, 12, [](V3) { return 1.f; }, M_FLAME); }); S.move(B, was, x, 5, 0); const Xf g = Tr(0, -.020f, .088f) * Rx(look); S.move(E, was * g, x * g, 5, 0); S.move(G, was * g, x * g, 5, 0); for (int i = 0; i < 4; i++) { const V3 h = hub(i) + V3{0, .0075f, 0}; Thing& q = S.move(D, was * Tr(h), x * Tr(h), 5, i); q.k[0] = t * (i == 0 || i == 3 ? 61.f : -61.f) + i; const Xf l = Tr(hub(i) - V3{0, .0535f, 0}) * Sc(.0036f); Thing& f = S.move(L, was * l, x * l, 5, i); f.k[0] = i & 2 ? 1 : (fract(t * 1.4f) < .14f ? 3.2f : .15f); } }
  inline bool paint(const Hit& h, float size, Skin& s) { if (!h.th || h.th->skin != 5) return false; const V3 o = h.po; switch (h.mat) {
      case M_STEEL: { const bool dark = o.y < -.013f || (fabsf(o.x) > .100f && o.y > .004f) || (o.z > .085f && o.y < .012f); s.col = dark ? hex(0x24272B) : hex(0xAFB4B8); s.rough = dark ? .55f : .42f; s.coat = dark ? .15f : .35f; s.shine = .30f; return true; }
      case M_BLACK: s.col = hex(0x15171A); s.rough = .4f; s.coat = .6f; s.shine = .16f; return true;
      case M_GLASS: s.col = V3{.006f, .008f, .012f}; s.coat = 1; s.shine = .02f; s.rough = .3f; return true;
      case M_FLAME: s.col = {}; s.glow = (h.th->seed & 2 ? V3{.55f, 1.f, .45f} : V3{1.f, .98f, .92f}) * (h.th->k[0] * 6.f); return true;
      case M_SAIL: { const float a = atan2f(o.z, o.x) - h.th->k[0], r = hypotf(o.x, o.z) / BLADE, w = .5f + .5f * cosf(2 * a), blade = smooth(.55f, 1.f, w); s.clear = 1 - (.10f + .30f * blade) * (1 - .4f * r); s.ior = 1; s.col = v3(1); if (s.clear < .999f) s.col = mix(v3(1), v3(1), 0); s.rough = .6f; s.spec = .3f; return true; }
      default: return false; } }
}
