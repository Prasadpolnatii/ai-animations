// Names as solid letters that stand in the land, as high as mountains.
#pragma once
#include "ground.h"

namespace names {
  inline float wide(const string& w) { static std::unordered_map<string, float> W; auto i = W.find(w); if (i != W.end()) return i->second; auto b = bytes("assets/names/" + w + ".bin"); return W[w] = *(const float*)(b.data() + 8); }
  inline Mesh load(const string& w) { auto b = bytes("assets/names/" + w + ".bin"); const uint32_t* h = (const uint32_t*)b.data(); const float* q = (const float*)(b.data() + 12); Mesh m; m.p.resize(h[0]); m.n.resize(h[0]); memcpy(m.p.data(), q, h[0] * 12); memcpy(m.n.data(), q + h[0] * 3, h[0] * 12); m.idx.resize(h[1] * 3); memcpy(m.idx.data(), q + h[0] * 6, h[1] * 12); m.mat.assign(h[0], M_ALAB); m.tone.assign(h[0], 128); return m; }
  /** Where a name stands: kilometres east and south of Nebo, how high its letters are, from which side it is read (the compass direction in which the reader looks). */
  struct Place { const char* key; float x, z, high, look; };
  inline const vector<Place>& all() { static const vector<Place> P = {{"gilead", 6.f, -37.f, 3.3f, 352}, {"dan", -7.f, -164.f, 4.6f, 356}, {"naphtali", -30.f, -134.f, 3.3f, 300}, {"manasseh", -44.f, -70.f, 3.3f, 196}, {"ephraim", -46.f, -40.f, 3.3f, 192}, {"judah", -52.f, 16.f, 3.9f, 200}, {"the-sea", -112.f, 14.f, 4.4f, 262}, {"negev", -66.f, 62.f, 4.2f, 170}, {"jericho", -27.2f, -14.6f, 1.55f, 330}, {"zoar", -20.f, 80.f, 2.4f, 188}, {"tabor", -31.9f, -103.f, 1.3f, 343}}; return P; }
  inline const Place& of(const string& k) { for (auto& p : all()) if (k == p.key) return p; die("no such name in the land: " + k); }
  /** x, y, z in metres on the ground; turned so that somebody who looks in the direction `look` reads it. rise: 0 under the ground, 1 it stands. */
  inline Xf stand(float x, float z, float high, float look, float rise = 1, float scaleY = 1, float ground = -9999) { const float g = ground > -9000 ? ground : max(land::real(x, z), -400.f); Xf r = Ry(rad(180 - look) + PI) * Sc(high); r.T = V3{x, (g - land::drop(x, z)) * scaleY - high * 1.05f * (1 - rise), z}; return r; }
}
