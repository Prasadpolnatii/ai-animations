// Names as solid letters that stand in the land, as high as mountains.
#pragma once
#include "ground.h"

namespace names {
  inline float wide(const string& w) { static std::unordered_map<string, float> W; auto i = W.find(w); if (i != W.end()) return i->second; auto b = bytes("assets/names/" + w + ".bin"); return W[w] = *(const float*)(b.data() + 8); }
  inline Mesh load(const string& w) { auto b = bytes("assets/names/" + w + ".bin"); const uint32_t* h = (const uint32_t*)b.data(); const float* q = (const float*)(b.data() + 12); Mesh m; m.p.resize(h[0]); m.n.resize(h[0]); memcpy(m.p.data(), q, h[0] * 12); memcpy(m.n.data(), q + h[0] * 3, h[0] * 12); m.idx.resize(h[1] * 3); memcpy(m.idx.data(), q + h[0] * 6, h[1] * 12); m.mat.assign(h[0], M_ALAB); m.tone.assign(h[0], 128); return m; }
  /** Where a name stands: kilometres east and south of Nebo, how high its letters are, from which side it is read (the compass direction in which the reader looks). */
  struct Place { const char* key; float x, z, high, look; };
  inline const vector<Place>& all() { static const vector<Place> P = {{"gilead", 6.f, -37.f, 3.3f, 352}, {"dan", -7.f, -164.f, 6.6f, 356}, {"naphtali", -32.f, -136.f, 3.5f, 250}, {"manasseh", -45.f, -72.f, 3.4f, 190}, {"ephraim", -47.f, -40.f, 4.1f, 188}, {"judah", -52.f, 16.f, 3.9f, 200}, {"the-sea", -112.f, 14.f, 4.4f, 262}, {"negev", -62.f, 64.f, 4.0f, 146}, {"jericho", -23.5f, -15.f, 3.0f, 357}, {"zoar", -21.f, 84.f, 5.2f, 178}, {"tabor", -31.9f, -103.f, 1.3f, 343}}; return P; }
  inline const Place& of(const string& k) { for (auto& p : all()) if (k == p.key) return p; die("no such name in the land: " + k); }
  /** x, y, z in metres on the ground; turned so that somebody who looks in the direction `look` reads it. rise: 0 under the ground, 1 it stands. */
  inline Xf stand(float x, float z, float high, float look, float rise = 1, float scaleY = 1, float ground = -9999) { float g = ground; if (g <= -9000) { const V3 s{cosf(rad(look)), 0, sinf(rad(look))}; vector<float> h; for (int i = -5; i <= 5; i++) h.push_back(max(land::real(x + s.x * high * .62f * i, z + s.z * high * .62f * i), -400.f)); std::sort(h.begin(), h.end()); g = mix(h[5], h[8], .6f); }        /* not the middle of the word alone: no letter may drown in a hill */ Xf r = Ry(rad(180 - look) + PI) * Sc(high); r.T = V3{x, (g - land::drop(x, z)) * scaleY - high * 1.05f * (1 - rise), z}; return r; }
}
