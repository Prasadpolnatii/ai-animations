#pragma once
#include "body.h"
namespace gol {
  inline bool paint(const Hit& h, float size, Skin& s) { if (h.mat == M_HAND && h.th->skin == 3) { bodySkin(h, size, cast()[h.th->seed], s, len(h.th->b.X)); return true; } return false; }
  inline void trial(Set& S, int k, float u) { Stance st; if (k & 1) { st.hand[1] = {-.42f, 1.30f, .30f}; st.fingers[1] = {.5f, .1f, .8f}; st.palm[1] = {.8f, 0, -.5f}; for (int f = 1; f < 5; f++) { st.grip[1].j[f][0] = 1.0f; st.grip[1].j[f][1] = 1.2f; st.grip[1].j[f][2] = .7f; } st.grip[1].j[0][0] = .3f; st.grip[1].j[0][1] = .5f; st.grip[1].j[0][2] = .5f; st.hand[0] = {.34f, .96f, .16f}; st.chest = Ry(.15f); st.head = Ry(-.25f) * Rx(.12f); } embody(S, "try" + std::to_string(k), k < 2 ? "giant" : "boy", k < 2 ? 10 : 11, st, k < 2 ? mood::stern() : mood::calm(), Xf{}, Xf{}, 2, 3, .85f, false); }
}
