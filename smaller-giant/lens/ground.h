// The land itself: real heights and colours from the Valley of Elah to the Dead Sea. Metres: x east, z south of the battlefield, y above the sea. The Earth is
// round here: the ground sinks away with the square of the distance, as a line of sight sees it (the air bends light a little, which makes the Earth look 13 % larger).
#pragma once
#include "kit.h"

namespace land {
  constexpr float ROUND = 6371008.8f / (1 - .13f), DEAD = -400, GALILEE = -209, HULA = 70;
  inline float drop(float x, float z) { return (x * x + z * z) / (2 * ROUND); }

  /** One piece of the map: heights and colours on an even grid. */
  struct Layer { float x0, z0, w, d; int nx = 0, nz = 0; vector<float> h; Tex col, wood;
    void load(const string& name, float x, float z, float width, float depth) { x0 = x; z0 = z; w = width; d = depth; const string f = "assets/land/" + name; int c; uint16_t* q = stbi_load_16((f + "-h.png").c_str(), &nx, &nz, &c, 1); if (!q) die("cannot read " + f + "-h.png"); h.resize((size_t)nx * nz); parfor(nz, [&](int j) { for (int i = 0; i < nx; i++) h[(size_t)j * nx + i] = q[(size_t)j * nx + i] / 16.f - 600; }, 64); stbi_image_free(q); col = Tex::load(f + "-col.jpg", true, 3, false); wood = Tex::load(f + "-wood.jpg", false, 1, false); }
    float px(int i, int j) const { return h[(size_t)min(nz - 1, max(0, j)) * nx + min(nx - 1, max(0, i))]; }
    float at(float x, float z) const { const float u = (x - x0) / w * nx - .5f, v = (z - z0) / d * nz - .5f; const int i = floorf(u), j = floorf(v); const float a = u - i, b = v - j; auto c = [](float t, float* k) { k[0] = t * (-.5f + t * (1 - .5f * t)); k[1] = 1 + t * t * (-2.5f + 1.5f * t); k[2] = t * (.5f + t * (2 - 1.5f * t)); k[3] = t * t * (-.5f + .5f * t); }; float p[4], q[4], s = 0; c(a, p); c(b, q); for (int m = 0; m < 4; m++) for (int n = 0; n < 4; n++) s += px(i - 1 + n, j - 1 + m) * p[n] * q[m]; return s; }
    /** 1 well inside, 0 at the border. */
    float in(float x, float z, float soft) const { const float e = min(min(x - x0, x0 + w - x), min(z - z0, z0 + d - z)); return smooth(0, soft, e); } };
  struct All { Layer vale, way, wide, far_; All() { std::thread a([&] { way.load("way", -9000, -24000, 72000, 46000); }), b([&] { wide.load("wide", -130000, -160000, 300000, 320000); }), c([&] { far_.load("far", -1100000, -1100000, 2200000, 2200000); vale.load("vale", -6000, -6000, 12000, 12000); }); a.join(); b.join(); c.join(); } };
  inline const All& all() { static All A; return A; }

  /** Height above the sea, from the best map there is for this spot. */
  inline float real(float x, float z) { const All& A = all(); const float v = A.vale.in(x, z, 900), n = A.way.in(x, z, 1500); if (v >= 1) return A.vale.at(x, z); float h = 0; if (n < 1) { const float w = A.wide.in(x, z, 9000); h = w >= 1 ? A.wide.at(x, z) : w <= 0 ? A.far_.at(x, z) : mix(A.far_.at(x, z), A.wide.at(x, z), w); } if (n > 0) h = mix(h, A.way.at(x, z), n); if (v > 0) h = mix(h, A.vale.at(x, z), v); return h; }
  /** What the radar is too coarse to see: gullies, ledges and lumps, more of them where it is steep. `step`: how fine it has to be, in metres. */
  inline float small(float x, float z, float steep, float step) { float s = 0; const float k = .10f + .90f * smooth(.04f, .38f, steep); auto rid = [](float n) { return 1 - fabsf(n) * 2; }; if (step < 45) s += 5.2f * k * (rid(gnoise({x / 155.f, 3, z / 155.f})) - .5f); if (step < 20) s += 2.6f * k * (rid(gnoise({x / 62.f + .4f * gnoise({x / 90.f, 1, z / 90.f}), 7, z / 62.f})) - .5f); if (step < 9) s += 1.15f * k * (rid(gnoise({x / 24.f, 11, z / 24.f})) - .5f); if (step < 4) s += .50f * k * gnoise({x / 9.f, 13, z / 9.f}); if (step < 1.6f) s += .24f * k * fbm({x / 3.4f, 17, z / 3.4f}, 3); return s; }
  inline float steepAt(float x, float z, float e = 30) { const float h = real(x, z); return hypotf(real(x + e, z) - h, real(x, z + e) - h) / e; }

  // ---- the battlefield: a level floor, a brook with white pebbles, soil ----
  constexpr float FLOOR = 250.6f;
  /** The middle of the brook, metres south of the middle of the field, and how far a spot lies from it. */
  inline float brook(float x) { return -25.f + 5.5f * sinf(x / 33.f + .6f) + 2.2f * sinf(x / 12.5f + 2.f) - .0006f * x * x; }
  inline float half(float x) { return 3.1f + .7f * sinf(x / 9.f + 1) + .4f * sinf(x / 3.7f); }        // half the width of its bed
  inline float away(float x, float z) { const float e = .5f, s = (brook(x + e) - brook(x - e)) / (2 * e); return fabsf(z - brook(x)) / sqrtf(1 + s * s); }
  /** The ground near the fight. step: how fine it has to be, in metres. */
  inline float field(float x, float z, float step) { const float r = hypotf(x, z), far = smooth(95.f, 260.f, r); float h = FLOOR + .006f * x + .010f * max(0.f, fabsf(z) - 30); if (far > 0) { const float s = steepAt(x, z, 40); h = mix(h, real(x, z) + small(x, z, s, max(step, 2.f)), far); } const float d = away(x, z), w = half(x), run = smooth(430.f, 300.f, fabsf(x)); if (d < w + 5) { const float bed = smooth(w + 2.1f, w - .3f, d + .5f * gnoise({x / 1.7f, 1, z / 1.7f})); h -= 1.05f * bed * run; h += .16f * run * smooth(w + 3.5f, w + 1.8f, d) * smooth(w + .8f, w + 1.8f, d); if (step < .6f) h += .05f * bed * gnoise({x / 1.1f, 4, z / 1.1f}); }
    h += .10f * gnoise({x / 9.f, 3, z / 9.f}) * (1 - far); if (step < 1.2f) h += .045f * fbm({x / 1.6f, 7, z / 1.6f}, 3); if (step < .25f) h += .020f * fbm({x / .31f, 5, z / .31f}, 3); if (step < .06f) h += .007f * fbm({x / .070f, 9, z / .070f}, 3); return h; }

  /** A sheet of ground on an even grid; `skip` leaves out what a finer sheet covers. The rim hangs down, so that no gap shows. */
  inline Mesh tile(float x0, float z0, float x1, float z1, float step, std::function<bool(float, float)> skip, std::function<float(float, float)> height, float sink = 0) {
    const int nx = (x1 - x0) / step + .5f, nz = (z1 - z0) / step + .5f; vector<uint32_t> id((size_t)(nx + 1) * (nz + 1), 0xffffffffu); vector<uint32_t> per(nz + 2, 0); auto X = [&](int i) { return x0 + i * step; }; auto Z = [&](int j) { return z0 + j * step; };
    parfor(nz + 1, [&](int j) { uint32_t c = 0; for (int i = 0; i <= nx; i++) if (!skip || !skip(X(i), Z(j))) { id[(size_t)j * (nx + 1) + i] = c++; } per[j + 1] = c; }, 16); for (int j = 0; j <= nz; j++) per[j + 1] += per[j]; Mesh m; m.p.resize(per[nz + 1]); m.n.resize(m.p.size()); m.mat.assign(m.p.size(), M_EARTH); m.tone.assign(m.p.size(), 128);
    parfor(nz + 1, [&](int j) { for (int i = 0; i <= nx; i++) { uint32_t& k = id[(size_t)j * (nx + 1) + i]; if (k == 0xffffffffu) continue; k += per[j]; const float x = X(i), z = Z(j), h = height(x, z), e = step, a = height(x + e, z) - height(x - e, z), b = height(x, z + e) - height(x, z - e); const bool edge = i == 0 || j == 0 || i == nx || j == nz; m.p[k] = {x, h - drop(x, z) - (edge ? sink : 0), z}; m.n[k] = norm(V3{-(a / (2 * e) - x / ROUND), 1, -(b / (2 * e) - z / ROUND)}); } }, 8);
    vector<uint32_t> tri(nz + 1, 0); auto cell = [&](int i, int j, uint32_t* q) { const uint32_t a = id[(size_t)j * (nx + 1) + i], b = id[(size_t)j * (nx + 1) + i + 1], c = id[(size_t)(j + 1) * (nx + 1) + i], d = id[(size_t)(j + 1) * (nx + 1) + i + 1]; if (a == 0xffffffffu || b == 0xffffffffu || c == 0xffffffffu || d == 0xffffffffu) return false; if (q) { q[0] = a; q[1] = c; q[2] = b; q[3] = b; q[4] = c; q[5] = d; } return true; };
    parfor(nz, [&](int j) { uint32_t c = 0; for (int i = 0; i < nx; i++) c += cell(i, j, nullptr); tri[j + 1] = c; }, 16); for (int j = 0; j < nz; j++) tri[j + 1] += tri[j]; m.idx.resize((size_t)tri[nz] * 6); parfor(nz, [&](int j) { size_t o = (size_t)tri[j] * 6; for (int i = 0; i < nx; i++) if (cell(i, j, &m.idx[o])) o += 6; }, 16); return m; }

  /** The real colour of a spot, linear. `size`: how much ground one point of the picture covers. */
  inline V3 colour(float x, float z, float size, float dither, float* wood = nullptr) { const All& A = all(); auto get = [&](const Layer& L, float* out) { const float u = (x - L.x0) / L.w, v = (z - L.z0) / L.d; L.col.read(u, v, L.col.lod(size / (L.w / L.col.m[0].w)), dither, out); L.wood.read(u, v, L.wood.lod(size / (L.w / L.wood.m[0].w)), dither, out + 3); }; const float t = A.vale.in(x, z, 2600), n = A.way.in(x, z, 8500);        /* one picture of the land fades into the next over kilometres: no edge may be seen */ float c[4] = {0, 0, 0, 0}, q[4]; auto over = [&](const Layer& L, float k) { if (k <= 0) return; get(L, q); for (int i = 0; i < 4; i++) c[i] = mix(c[i], q[i], k); }; if (max(t, n) < 1) { const float w = A.wide.in(x, z, 9000); if (w < 1) over(A.far_, 1); over(A.wide, w); } if (t < 1) over(A.way, n); over(A.vale, t); if (wood) *wood = c[3]; return {c[0], c[1], c[2]}; }
}
