// The real land one sees from the cave: the plain, the Dead Sea, the mountains of Moab. Metres; x east, z south of Mount Nebo (map of the film "There is a drone shot in the Bible").
#pragma once
#include "kit.h"

namespace shore {
  constexpr float DEAD = -400, CX = -25590, CZ = 1660;                        // the sea of that time; where the cave is
  struct Layer { float x0, z0, w, d; int nx = 0, nz = 0; vector<float> h; Tex col;
    void load(const string& name, float x, float z, float width, float depth) { x0 = x; z0 = z; w = width; d = depth; const string f = "assets/land/" + name; int c; uint16_t* q = stbi_load_16((f + "-h.png").c_str(), &nx, &nz, &c, 1); if (!q) die("cannot read " + f + "-h.png"); h.resize((size_t)nx * nz); parfor(nz, [&](int j) { for (int i = 0; i < nx; i++) h[(size_t)j * nx + i] = q[(size_t)j * nx + i] / 16.f - 600; }, 64); stbi_image_free(q); col = Tex::load(f + "-col.jpg", true, 3, false); }
    float px(int i, int j) const { return h[(size_t)min(nz - 1, max(0, j)) * nx + min(nx - 1, max(0, i))]; }
    float at(float x, float z) const { const float u = (x - x0) / w * nx - .5f, v = (z - z0) / d * nz - .5f; const int i = floorf(u), j = floorf(v); const float a = u - i, b = v - j; return mix(mix(px(i, j), px(i + 1, j), a), mix(px(i, j + 1), px(i + 1, j + 1), a), b); } };
  inline const Layer& near_() { static Layer L = [] { Layer l; l.load("near", -50000, -26000, 66000, 52000); return l; }(); return L; }
  inline float real(float x, float z) { return near_().at(x, z); }
  inline V3 colour(float x, float z, float size) { const Layer& L = near_(); float c[3]; const float u = (x - L.x0) / L.w, v = (z - L.z0) / L.d; L.col.read(u, v, L.col.lod(size / (L.w / L.col.m[0].w)), .5f, c); return {c[0], c[1], c[2]}; }
}
