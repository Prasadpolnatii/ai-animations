// Solid shapes described by distance: add, cut, blend, wear down, then turned into a fine mesh.
#pragma once
#include <unordered_map>
#include "core.h"
#include <array>

struct Box { V3 lo{-1e9f, -1e9f, -1e9f}, hi{1e9f, 1e9f, 1e9f};
  bool meets(const Box& b) const { return lo.x <= b.hi.x && hi.x >= b.lo.x && lo.y <= b.hi.y && hi.y >= b.lo.y && lo.z <= b.hi.z && hi.z >= b.lo.z; }
  Box grown(float r) const { return {lo - v3(r), hi + v3(r)}; } };

// ---- shapes: distance from p, negative inside ----
inline float sdBox(V3 p, V3 c, V3 h, float r = 0) { V3 q = vabs(p - c) - h + v3(r); return len(vmax(q, V3{})) + min(maxc(q), 0.f) - r; }
inline float sdBall(V3 p, V3 c, float r) { return len(p - c) - r; }
inline float sdEgg(V3 p, V3 c, V3 r) { V3 q = p - c; float k0 = len({q.x / r.x, q.y / r.y, q.z / r.z}), k1 = len({q.x / (r.x * r.x), q.y / (r.y * r.y), q.z / (r.z * r.z)}); return k1 < 1e-9f ? -min(r.x, min(r.y, r.z)) : k0 * (k0 - 1) / k1; }
inline float sdRod(V3 p, V3 a, V3 b, float ra, float rb) { V3 d = b - a; float t = sat(dot(p - a, d) / max(dot(d, d), 1e-12f)); return len(p - a - d * t) - mix(ra, rb, t); }
inline float sdRing(V3 p, V3 c, float R, float r) { V3 q = p - c; float h = sqrtf(q.x * q.x + q.z * q.z) - R; return sqrtf(h * h + q.y * q.y) - r; }  // lying flat
/** A turned shape: outline given as (height, radius) pairs, straight between them. */
struct Turned { vector<std::pair<float, float>> o;
  float at(float y) const { if (y <= o[0].first) return o[0].second; for (size_t i = 1; i < o.size(); i++) if (y <= o[i].first) { float d = o[i].first - o[i - 1].first; return d < 1e-6f ? o[i].second : mix(o[i - 1].second, o[i].second, (y - o[i - 1].first) / d); } return o.back().second; }
  float operator()(V3 p, V3 c) const { V3 q = p - c; float r = sqrtf(q.x * q.x + q.z * q.z), best = 1e9f; bool in = q.y > o[0].first && q.y < o.back().first && r < at(q.y);
    auto seg = [&](float ax, float ay, float bx, float by) { float dx = bx - ax, dy = by - ay, t = sat(((r - ax) * dx + (q.y - ay) * dy) / max(dx * dx + dy * dy, 1e-12f)); float X = r - ax - dx * t, Y = q.y - ay - dy * t; best = min(best, X * X + Y * Y); };
    seg(0, o[0].first, o[0].second, o[0].first); for (size_t i = 1; i < o.size(); i++) seg(o[i - 1].second, o[i - 1].first, o[i].second, o[i].first); seg(o.back().second, o.back().first, 0, o.back().first);
    return in ? -sqrtf(best) : sqrtf(best); } };
inline float smin(float a, float b, float k) { if (k <= 0) return min(a, b); float h = max(k - fabsf(a - b), 0.f) / k; return min(a, b) - h * h * k * .25f; }
inline float smax(float a, float b, float k) { return -smin(-a, -b, k); }

using Field = std::function<float(V3)>;
struct Op { bool cut; float k; Box box; Field f; };

struct Mesh {
  vector<V3> p, n; vector<uint32_t> idx; vector<uint8_t> mat; vector<uint8_t> tone;  // tone: free per-material value
  vector<V3> light;                                                                   // baked sky and bounced light
  vector<V3> dye, raw;                                                                // the colour of every point, and where it is on the shape at rest (hands)
  size_t tris() const { return idx.size() / 3; }
  uint32_t add(V3 a, V3 nn, uint8_t m, uint8_t t = 128) { p.push_back(a); n.push_back(nn); mat.push_back(m); tone.push_back(t); return p.size() - 1; }
  void tri(uint32_t a, uint32_t b, uint32_t c) { idx.insert(idx.end(), {a, b, c}); }
  void join(const Mesh& m, const Xf& x = Xf{}) { uint32_t o = p.size(); bool moved = true; (void)moved;
    for (size_t i = 0; i < m.p.size(); i++) { p.push_back(x.pt(m.p[i])); n.push_back(x.nrm(m.n[i])); } mat.insert(mat.end(), m.mat.begin(), m.mat.end()); tone.insert(tone.end(), m.tone.begin(), m.tone.end()); for (auto i : m.idx) idx.push_back(i + o); }
  /** Takes the corners out of a coarse cloth: every point goes half way to the middle of its neighbours and nearly as far back (so nothing shrinks). Points on a rim only follow the rim. */
  void round_(int times) { if (times < 1) return; std::unordered_map<uint64_t, int> e; e.reserve(idx.size()); for (size_t i = 0; i < idx.size(); i += 3) for (int k = 0; k < 3; k++) { const uint32_t a = idx[i + k], b = idx[i + (k + 1) % 3]; e[((uint64_t)min(a, b) << 32) | max(a, b)]++; } vector<char> rim(p.size()); for (auto& q : e) if (q.second == 1) rim[q.first >> 32] = rim[(uint32_t)q.first] = 1;
    vector<V3> s(p.size()); vector<int> c(p.size()); for (int t = 0; t < 2 * times; t++) { std::fill(s.begin(), s.end(), V3{}); std::fill(c.begin(), c.end(), 0); for (auto& q : e) { const uint32_t a = q.first >> 32, b = (uint32_t)q.first; if (!rim[a] || q.second == 1) { s[a] += p[b]; c[a]++; } if (!rim[b] || q.second == 1) { s[b] += p[a]; c[b]++; } } for (size_t i = 0; i < p.size(); i++) if (c[i]) p[i] += (s[i] / (float)c[i] - p[i]) * (t % 2 ? -.52f : .5f); }
    vector<V3> N(p.size()); for (size_t i = 0; i < idx.size(); i += 3) { const V3 q = cross(p[idx[i + 1]] - p[idx[i]], p[idx[i + 2]] - p[idx[i]]); for (int k = 0; k < 3; k++) N[idx[i + k]] += q; } for (size_t i = 0; i < p.size(); i++) if (len(N[i]) > 1e-12f) { const V3 q = norm(N[i]); n[i] = dot(q, n[i]) < 0 ? q * -1.f : q; } }
  /** Drops every triangle that lies wholly inside the box, and the points nobody uses any more. */
  void drop(const Box& b) { auto in = [&](uint32_t i) { V3 q = p[i]; return q.x > b.lo.x && q.y > b.lo.y && q.z > b.lo.z && q.x < b.hi.x && q.y < b.hi.y && q.z < b.hi.z; }; vector<uint32_t> keep; keep.reserve(idx.size()); for (size_t t = 0; t < idx.size(); t += 3) if (!(in(idx[t]) && in(idx[t + 1]) && in(idx[t + 2]))) keep.insert(keep.end(), {idx[t], idx[t + 1], idx[t + 2]}); idx = std::move(keep);
    vector<uint32_t> to(p.size(), ~0u); uint32_t c = 0; for (auto& i : idx) { if (to[i] == ~0u) { to[i] = c++; } } vector<V3> P(c), N(c); vector<uint8_t> M(c), T(c); for (size_t i = 0; i < to.size(); i++) if (to[i] != ~0u) { P[to[i]] = p[i]; N[to[i]] = n[i]; M[to[i]] = mat[i]; T[to[i]] = tone[i]; } for (auto& i : idx) i = to[i]; p = P; n = N; mat = M; tone = T; light.clear(); }
  void save(const string& f) const { FILE* o = fopen(f.c_str(), "wb"); if (!o) die("cannot write " + f); uint64_t h[4] = {p.size(), idx.size(), light.size(), dye.empty() ? 7u : 8u}; fwrite(h, 8, 4, o);
    fwrite(p.data(), 12, p.size(), o); fwrite(n.data(), 12, n.size(), o); fwrite(mat.data(), 1, mat.size(), o); fwrite(tone.data(), 1, tone.size(), o); fwrite(idx.data(), 4, idx.size(), o); fwrite(light.data(), 12, light.size(), o); if (!dye.empty()) { fwrite(dye.data(), 12, p.size(), o); fwrite(raw.data(), 12, p.size(), o); } fclose(o); }
  bool load(const string& f) { FILE* i = fopen(f.c_str(), "rb"); if (!i) return false; uint64_t h[4]; if (fread(h, 8, 4, i) != 4 || (h[3] != 7 && h[3] != 8)) { fclose(i); return false; } p.resize(h[0]); n.resize(h[0]); mat.resize(h[0]); tone.resize(h[0]); idx.resize(h[1]); light.resize(h[2]);
    size_t ok = fread(p.data(), 12, h[0], i) + fread(n.data(), 12, h[0], i) + fread(mat.data(), 1, h[0], i) + fread(tone.data(), 1, h[0], i) + fread(idx.data(), 4, h[1], i) + fread(light.data(), 12, h[2], i); if (h[3] == 8) { dye.resize(h[0]); raw.resize(h[0]); ok += fread(dye.data(), 12, h[0], i) + fread(raw.data(), 12, h[0], i); } fclose(i); return ok == h[0] * (h[3] == 8 ? 6 : 4) + h[1] + h[2]; }
};

struct Sculpt {
  vector<Op> ops;
  Field skin;                                      // added to the distance at the end: wear, strata, chips
  float skinReach = .3f;                           // the most that `skin` can move the surface
  std::function<std::pair<uint8_t, uint8_t>(V3, V3)> look = [](V3, V3) { return std::pair<uint8_t, uint8_t>{0, 128}; };
  void add(Box b, Field f, float k = 0) { ops.push_back({false, k, b, std::move(f)}); }
  void cut(Box b, Field f, float k = 0) { ops.push_back({true, k, b, std::move(f)}); }
  float raw(V3 p, const vector<int>& use) const { float d = 1e9f; for (int i : use) { const Op& o = ops[i]; float e = o.f(p); d = o.cut ? smax(d, -e, o.k) : smin(d, e, o.k); } return d; }
  float at(V3 p, const vector<int>& use) const { float d = raw(p, use); return skin && fabsf(d) < skinReach * 3 ? d + skin(p) : d; }
  vector<int> near(const Box& b, float reach) const { vector<int> r; for (size_t i = 0; i < ops.size(); i++) if (ops[i].box.grown(reach + ops[i].k).meets(b)) r.push_back(i); return r; }
  float at(V3 p) const { return at(p, near({p, p}, 1.f)); }

  /** Surface nets over a sparse set of blocks. One point per cell the surface crosses, pulled exactly onto it. */
  Mesh mesh(Box region, float h, bool closed = false) const {
    constexpr int N = 16; const float S = N * h; Clock ck;
    int bx = ceilf((region.hi.x - region.lo.x) / S), by = ceilf((region.hi.y - region.lo.y) / S), bz = ceilf((region.hi.z - region.lo.z) / S);
    struct Block { vector<float> d; vector<int32_t> id; vector<V3> p; uint32_t base = 0; vector<int> use; };
    vector<std::unique_ptr<Block>> bl((size_t)bx * by * bz);
    auto corner = [&](int i, int j, int k) { return region.lo + V3{(float)i, (float)j, (float)k} * S; };
    constexpr int M = N + 2; auto at3 = [](int i, int j, int k) { return (k * M + j) * M + i; };   // samples 0..N+1
    parfor(bx * by * bz, [&](int b) {
      int i = b % bx, j = (b / bx) % by, k = b / bx / by; V3 o = corner(i, j, k); Box bb{o, o + v3(S + 2 * h)};
      float half = S * .5f * 1.7321f + 2 * h; auto use = near(bb, half + skinReach + .5f); if (use.empty()) return;
      if (fabsf(raw(o + v3(S * .5f), use)) > half * 1.35f + skinReach) return;
      use = near(bb, skinReach + 2 * h + .05f);          // close up, only the shapes that can touch this block matter
      auto B = std::make_unique<Block>(); B->d.resize(M * M * M); bool neg = false, pos = false;
      for (int z = 0; z < M; z++) for (int y = 0; y < M; y++) for (int x = 0; x < M; x++) { float v = at(o + V3{(float)x, (float)y, (float)z} * h, use); if (closed) { V3 q = o + V3{(float)x, (float)y, (float)z} * h; v = max(v, sdBox(q, (region.lo + region.hi) * .5f, (region.hi - region.lo) * .5f - v3(h * 1.5f))); } B->d[at3(x, y, z)] = v; (v < 0 ? neg : pos) = true; }
      if (!neg || !pos) return;
      B->id.assign((N + 1) * (N + 1) * (N + 1), -1); B->use = use;
      for (int z = 0; z <= N; z++) for (int y = 0; y <= N; y++) for (int x = 0; x <= N; x++) {
        float c[8]; int m = 0; for (int q = 0; q < 8; q++) { c[q] = B->d[at3(x + (q & 1), y + ((q >> 1) & 1), z + (q >> 2))]; if (c[q] < 0) m |= 1 << q; }
        if (m == 0 || m == 255 || x == N || y == N || z == N) continue;
        V3 s{}; int n = 0; static const int E[12][2] = {{0, 1}, {2, 3}, {4, 5}, {6, 7}, {0, 2}, {1, 3}, {4, 6}, {5, 7}, {0, 4}, {1, 5}, {2, 6}, {3, 7}};
        for (auto& e : E) { float a = c[e[0]], bq = c[e[1]]; if ((a < 0) == (bq < 0)) continue; float t = a / (a - bq); V3 u{(float)(e[0] & 1), (float)((e[0] >> 1) & 1), (float)(e[0] >> 2)}, w{(float)(e[1] & 1), (float)((e[1] >> 1) & 1), (float)(e[1] >> 2)}; s += mix(u, w, t); n++; }
        B->id[(z * (N + 1) + y) * (N + 1) + x] = B->p.size(); B->p.push_back(o + (V3{(float)x, (float)y, (float)z} + s / n) * h);
      }
      bl[b] = std::move(B);
    }, 4);
    Mesh m; size_t n = 0; for (auto& b : bl) if (b) { b->base = n; n += b->p.size(); }
    m.p.resize(n); m.n.resize(n); m.mat.resize(n); m.tone.resize(n); ck.say("  fields");
    parfor(bl.size(), [&](int b) { if (!bl[b]) return; auto& B = *bl[b]; const float e = h * .45f;
      for (size_t i = 0; i < B.p.size(); i++) { V3 p = B.p[i], g; auto grad = [&](V3 q) { return V3{at(q + V3{e, 0, 0}, B.use) - at(q - V3{e, 0, 0}, B.use), at(q + V3{0, e, 0}, B.use) - at(q - V3{0, e, 0}, B.use), at(q + V3{0, 0, e}, B.use) - at(q - V3{0, 0, e}, B.use)} / (2 * e); };
        g = grad(p); float d = at(p, B.use), gg = dot(g, g); V3 q = p - g * (d / max(gg, .25f)); if (len(q - p) < h * .7f) p = q; g = grad(p);
        m.p[B.base + i] = p; m.n[B.base + i] = norm(g); auto l = look(p, m.n[B.base + i]); m.mat[B.base + i] = l.first; m.tone[B.base + i] = l.second; } }, 4);
    ck.say("  surface");
    vector<vector<uint32_t>> part(bl.size());
    parfor(bl.size(), [&](int b) { if (!bl[b]) return; auto& B = *bl[b]; int bi = b % bx, bj = (b / bx) % by, bk = b / bx / by; auto& out = part[b];
      auto cell = [&](int x, int y, int z) -> int64_t { int i = bi, j = bj, k = bk; if (x < 0) { x += N; i--; } if (y < 0) { y += N; j--; } if (z < 0) { z += N; k--; } if (i < 0 || j < 0 || k < 0) return -1; auto& Q = bl[((size_t)k * by + j) * bx + i]; if (!Q) return -1; int id = Q->id[(z * (N + 1) + y) * (N + 1) + x]; return id < 0 ? -1 : (int64_t)Q->base + id; };
      auto quad = [&](int64_t a, int64_t b2, int64_t c, int64_t d, bool flip) { if (a < 0 || b2 < 0 || c < 0 || d < 0) return; if (flip) std::swap(b2, d);
        // split along the shorter diagonal
        if (len(m.p[a] - m.p[c]) < len(m.p[b2] - m.p[d])) out.insert(out.end(), {(uint32_t)a, (uint32_t)b2, (uint32_t)c, (uint32_t)a, (uint32_t)c, (uint32_t)d}); else out.insert(out.end(), {(uint32_t)a, (uint32_t)b2, (uint32_t)d, (uint32_t)b2, (uint32_t)c, (uint32_t)d}); };
      for (int z = 0; z < N; z++) for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { bool s = B.d[at3(x, y, z)] < 0;
        if (s != (B.d[at3(x + 1, y, z)] < 0)) quad(cell(x, y - 1, z - 1), cell(x, y, z - 1), cell(x, y, z), cell(x, y - 1, z), !s);
        if (s != (B.d[at3(x, y + 1, z)] < 0)) quad(cell(x - 1, y, z - 1), cell(x - 1, y, z), cell(x, y, z), cell(x, y, z - 1), !s);
        if (s != (B.d[at3(x, y, z + 1)] < 0)) quad(cell(x - 1, y - 1, z), cell(x, y - 1, z), cell(x, y, z), cell(x - 1, y, z), !s); } }, 4);
    size_t t = 0; for (auto& q : part) t += q.size(); m.idx.reserve(t); for (auto& q : part) m.idx.insert(m.idx.end(), q.begin(), q.end());
    ck.say("  faces"); fprintf(stderr, "    %.2f M points, %.2f M triangles at %.3f m\n", m.p.size() / 1e6, m.tris() / 1e6, h);
    return m;
  }
};
