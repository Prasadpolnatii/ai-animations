// The camera: rays through the scene, light on every surface, haze and light shafts in the air.
#pragma once
#include "light.h"
#include "sculpt.h"
#include <embree4/rtcore.h>

struct Body {                                            // one object in the scene
  const Mesh* m = nullptr; Xf x, was; bool fixed = true; V3 tint{1, 1, 1}; float ambient = 1, glow = 0; int tag = 0; RTCScene sc = nullptr;
};
struct Surf { V3 p, n, ng, po, light; float tone = .5f, t = 0; uint8_t mat = 0; const Body* b = nullptr; uint32_t prim = 0; };
struct Shade { V3 col; V3 n; V3 glow; float gloss = 0, rough = .5f, metal = 0, wrap = 0; bool thin = false; };   // colour, bent normal, own light, shine; thin: a leaf or a petal, lit from behind as well

struct Cam {
  V3 p{0, 2, 40}, f{0, 0, -1}, r{1, 0, 0}, u{0, 1, 0}; float fov = 40, aspect = 9 / 16.f, th = .36f; float focus = 0, blur = 0;   // blur: size of out-of-focus spots at infinity, share of the picture's height
  void look(V3 from, V3 to, float fovDeg, float roll = 0) { p = from; f = norm(to - from); V3 up = fabsf(f.y) > .9995f ? V3{0, 0, f.y > 0 ? 1.f : -1.f} : V3{0, 1, 0}; r = norm(cross(f, up)); u = cross(r, f); spin(roll); fov = fovDeg; th = tanf(rad(fovDeg) / 2); }
  void frame(V3 from, V3 fwd, V3 up, float fovDeg, float roll = 0) { p = from; f = norm(fwd); r = norm(cross(f, up)); u = cross(r, f); spin(roll); fov = fovDeg; th = tanf(rad(fovDeg) / 2); }
  void spin(float a) { float c = cosf(rad(a)), s = sinf(rad(a)); V3 r2 = r * c + u * s; u = u * c - r * s; r = r2; }
  V3 dir(float sx, float sy) const { return norm(f + r * (sx * th * aspect) + u * (sy * th)); }                         // -1..1, y up
  bool put(V3 q, float W, float H, float& x, float& y, float& z) const { V3 d = q - p; z = dot(d, f); if (z < 1e-3f) return false; x = (dot(d, r) / (z * th * aspect) * .5f + .5f) * W; y = (.5f - dot(d, u) / (z * th) * .5f) * H; return true; }
};

/** Per-material looks. A set can add its own with `World::paint`. */
using Paint = std::function<void(const Surf&, V3 view, float size, float dither, Shade&)>;

struct World {
  RTCDevice dev = nullptr; RTCScene fixed = nullptr, top = nullptr, root = nullptr; vector<Body> bodies; vector<int> fixedOf, movingOf; vector<Lamp> lamps; Look look; Paint paint; float eps = .010f;       // eps: how far off a surface new rays start
  std::function<float(V3)> fill;                          // scales the baked light, for lamps that come on one by one
  std::function<V3(V3, const World&)> sky = [](V3 d, const World& w) { return skyAt(w.look, d); };
  std::function<V3(V3, const World&)> seen = [](V3 d, const World& w) { return skyAt(w.look, d, true); };       // the sky as the camera sees it: with stars and moon
  World() { dev = rtcNewDevice(("threads=" + std::to_string(cores())).c_str()); }
  ~World() { clear(); rtcReleaseDevice(dev); }
  void clear() { for (auto& b : bodies) if (b.sc) rtcReleaseScene(b.sc); for (auto& k : shared) rtcReleaseScene(k.second); shared.clear(); bodies.clear(); fixedOf.clear(); movingOf.clear(); if (top) rtcReleaseScene(top); if (fixed) rtcReleaseScene(fixed); top = fixed = root = nullptr; }
  static void pad(const Mesh& m) { auto& p = const_cast<Mesh&>(m).p; if (p.capacity() < p.size() + 2) p.reserve(p.size() + 2); }
  RTCGeometry geometry(const Mesh& m) { pad(m); RTCGeometry g = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE); rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, m.p.data(), 0, 12, m.p.size()); rtcSetSharedGeometryBuffer(g, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, m.idx.data(), 0, 12, m.idx.size() / 3); rtcCommitGeometry(g); return g; }
  int add(const Mesh* m, Body b = {}) { b.m = m; bodies.push_back(b); return bodies.size() - 1; }
  /** Builds the search trees. Call again after moving bodies; only the moving ones are redone. */
  void commit() {
    if (!fixed) { fixed = rtcNewScene(dev); rtcSetSceneBuildQuality(fixed, RTC_BUILD_QUALITY_MEDIUM); for (size_t i = 0; i < bodies.size(); i++) if (bodies[i].fixed) { RTCGeometry g = geometry(*bodies[i].m); unsigned id = rtcAttachGeometry(fixed, g); rtcReleaseGeometry(g); if (fixedOf.size() <= id) fixedOf.resize(id + 1); fixedOf[id] = i; } rtcCommitScene(fixed); }
    bool moving = false; for (auto& b : bodies) if (!b.fixed) moving = true; if (!moving) { root = fixed; return; }
    if (top) rtcReleaseScene(top); top = rtcNewScene(dev); rtcSetSceneBuildQuality(top, RTC_BUILD_QUALITY_MEDIUM); movingOf.clear();
    auto place = [&](RTCScene s, const Xf& x, int body) { RTCGeometry g = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_INSTANCE); rtcSetGeometryInstancedScene(g, s); float m[12] = {x.X.x, x.X.y, x.X.z, x.Y.x, x.Y.y, x.Y.z, x.Z.x, x.Z.y, x.Z.z, x.T.x, x.T.y, x.T.z}; rtcSetGeometryTransform(g, 0, RTC_FORMAT_FLOAT3X4_COLUMN_MAJOR, m); rtcCommitGeometry(g); unsigned id = rtcAttachGeometry(top, g); rtcReleaseGeometry(g); if (movingOf.size() <= id) movingOf.resize(id + 1); movingOf[id] = body; };
    place(fixed, Xf{}, -1); std::unordered_map<const Mesh*, RTCScene> made;
    for (size_t i = 0; i < bodies.size(); i++) { Body& b = bodies[i]; if (b.fixed) continue; if (!b.sc) { auto it = shared.find(b.m); if (it == shared.end()) { RTCScene s = rtcNewScene(dev); RTCGeometry g = geometry(*b.m); rtcAttachGeometry(s, g); rtcReleaseGeometry(g); rtcCommitScene(s); shared[b.m] = s; b.sc = s; } else b.sc = it->second; rtcRetainScene(b.sc); } if (len(b.x.X) > 1e-6f) place(b.sc, b.x, i); }
    rtcCommitScene(top); root = top;
  }
  std::unordered_map<const Mesh*, RTCScene> shared;
  /** Gives a moving body another mesh: the next step of a run, say. */
  void wear(int body, const Mesh* m) { Body& b = bodies[body]; if (b.m == m) return; if (b.sc) { rtcReleaseScene(b.sc); b.sc = nullptr; } b.m = m; }
  /** Call after changing a moving body's mesh, before `commit`. */
  void reshaped(int body) { Body& b = bodies[body]; auto it = shared.find(b.m); if (it != shared.end()) { rtcReleaseScene(it->second); shared.erase(it); } if (b.sc) { rtcReleaseScene(b.sc); b.sc = nullptr; } }

  int cutBody = -1; std::function<bool(V3)> gone;         // one body can have parts missing, decided point by point
  bool cast(V3 o, V3 d, float far, RTCRayHit& r, bool together, float near = 0) const {
    if (cutBody < 0) return shoot(o, d, far, r, together, near); for (int i = 0; i < 8; i++) { if (!shoot(o, d, far, r, together, near)) return false; if (&bodyOf(r.hit) != &bodies[cutBody] || !gone(o + d * r.ray.tfar)) return true; near = r.ray.tfar + max(eps * .25f, r.ray.tfar * 2e-6f); } return false; }
  bool shoot(V3 o, V3 d, float far, RTCRayHit& r, bool together, float near = 0) const {
    r.ray.org_x = o.x; r.ray.org_y = o.y; r.ray.org_z = o.z; r.ray.dir_x = d.x; r.ray.dir_y = d.y; r.ray.dir_z = d.z; r.ray.tnear = near; r.ray.tfar = far; r.ray.time = 0; r.ray.mask = ~0u; r.ray.flags = 0; r.hit.geomID = RTC_INVALID_GEOMETRY_ID; r.hit.instID[0] = RTC_INVALID_GEOMETRY_ID;
    RTCIntersectArguments a; rtcInitIntersectArguments(&a); a.flags = together ? RTC_RAY_QUERY_FLAG_COHERENT : RTC_RAY_QUERY_FLAG_INCOHERENT; rtcIntersect1(root, &r, &a); return r.hit.geomID != RTC_INVALID_GEOMETRY_ID; }
  bool blocked(V3 o, V3 d, float far, float near = 0) const { if (cutBody >= 0) { RTCRayHit h; return cast(o, d, far, h, false, near); } RTCRay r; r.org_x = o.x; r.org_y = o.y; r.org_z = o.z; r.dir_x = d.x; r.dir_y = d.y; r.dir_z = d.z; r.tnear = near; r.tfar = far; r.time = 0; r.mask = ~0u; r.flags = 0; RTCOccludedArguments a; rtcInitOccludedArguments(&a); a.flags = RTC_RAY_QUERY_FLAG_INCOHERENT; rtcOccluded1(root, &r, &a); return r.tfar < 0; }
  const Body& bodyOf(const RTCHit& h) const { if (root == fixed) return bodies[fixedOf[h.geomID]]; int b = movingOf[h.instID[0]]; return b < 0 ? bodies[fixedOf[h.geomID]] : bodies[b]; }
  void surface(const RTCRayHit& r, V3 o, V3 d, Surf& s) const {
    const Body& b = bodyOf(r.hit); const Mesh& m = *b.m; uint32_t i = r.hit.primID * 3, A = m.idx[i], B = m.idx[i + 1], C = m.idx[i + 2]; float u = r.hit.u, v = r.hit.v, w = 1 - u - v;
    s.b = &b; s.t = r.ray.tfar; s.p = o + d * s.t; s.prim = r.hit.primID; s.po = m.p[A] * w + m.p[B] * u + m.p[C] * v; V3 n = m.n[A] * w + m.n[B] * u + m.n[C] * v, g = cross(m.p[B] - m.p[A], m.p[C] - m.p[A]);
    if (!b.fixed) { n = b.x.nrm(n); g = b.x.nrm(g); } s.n = norm(n); s.ng = norm(g); if (dot(s.ng, d) > 0) s.ng = -s.ng; if (dot(s.n, s.ng) < 0) s.n = -s.n;
    s.mat = m.mat[w > u ? (w > v ? A : C) : (u > v ? B : C)]; float ta = m.mat[A] == s.mat ? w : 0, tb = m.mat[B] == s.mat ? u : 0, tc = m.mat[C] == s.mat ? v : 0; s.tone = (m.tone[A] * ta + m.tone[B] * tb + m.tone[C] * tc) / (ta + tb + tc) / 255.f;      // the dye of one cloth never runs into the next thing
    s.light = m.light.empty() ? v3(-1) : m.light[A] * w + m.light[B] * u + m.light[C] * v;
  }

  V3 towardSun(float a, float b) const { V3 x = norm(cross(look.sun, fabsf(look.sun.y) > .99f ? V3{1, 0, 0} : V3{0, 1, 0})), y = cross(x, look.sun); float r = sqrtf(a) * look.sunSize, q = b * TAU; return norm(look.sun + x * (r * cosf(q)) + y * (r * sinf(q))); }
  static V3 scatter(V3 n, float a, float b) { float q = a * TAU, z = 1 - 2 * b, r = sqrtf(max(0.f, 1 - z * z)); return norm(n * 1.0001f + V3{r * cosf(q), r * sinf(q), z}); }   // cosine-weighted
  /** Light from flames and lamps, each with its own soft shadow when it matters. */
  V3 flames(V3 p, V3 n, V3 ng, float wrap, float a, float b, float c, bool shadows) const {
    if (lamps.empty()) return {}; int N = lamps.size(); struct One { V3 e; float w; int i; }; thread_local vector<One> v; v.clear(); float sum = 0;
    for (int i = 0; i < N; i++) { const Lamp& l = lamps[i]; V3 d = l.p - p; float q = dot(d, d); if (q > l.reach * l.reach) continue; float inv = 1 / sqrtf(q + 1e-6f), c0 = max(0.f, (dot(d, n) * inv + wrap) / (1 + wrap)), f = c0 / (q + l.soft * l.soft + .02f) * powf(1 - q / (l.reach * l.reach), 2); if (f <= 0) continue; V3 e = l.col * f; float w = e.x + e.y + e.z; sum += w; v.push_back({e, w, i}); }
    V3 all{}; if (sum < 1e-6f) return all; int rays = 0; std::sort(v.begin(), v.end(), [](const One& x, const One& y) { return x.w > y.w; });
    for (auto& o : v) { if (shadows && rays < 4 && o.w > .04f * sum) { const Lamp& l = lamps[o.i]; float k = rays * .37f; V3 j = V3{fract(a + k) - .5f, fract(b + k) - .5f, fract(c + k) - .5f} * (l.soft * 1.6f), d = l.p + j - p; float L = len(d); rays++; if (L > l.soft * 1.2f && blocked(p + ng * eps, d / L, L - l.soft * 1.2f)) continue; } all += o.e; }
    return all;
  }

  /** Sky light and light bounced off everything else, worked out once for each point of the fixed objects. */
  void bake(vector<Mesh*> ms, int rays = 128, int bounces = 2, int smoothing = 3, bool lampsToo = false) {
    Clock ck; std::unordered_map<const Mesh*, int> at; for (size_t i = 0; i < ms.size(); i++) at[ms[i]] = i; vector<vector<V3>> direct(ms.size()), prev(ms.size());
    for (size_t k = 0; k < ms.size(); k++) { Mesh& m = *ms[k]; direct[k].resize(m.p.size()); prev[k].assign(m.p.size(), {}); parfor(m.p.size() / 1024 + 1, [&](int c) { for (size_t i = c * 1024; i < min(m.p.size(), (size_t)(c + 1) * 1024); i++) { V3 n = m.n[i], o = m.p[i] + n * (eps * 3), e{}; float nl = dot(n, look.sun); if (nl > 0) { int open = 0; for (int q = 0; q < 2; q++) open += !blocked(o, towardSun(hf(i, q), hf(i, q + 9)), 1e5f); e = look.sunCol * (nl * open * .5f); } e += flames(o, n, n, 0, hf(i, 3), hf(i, 4), hf(i, 5), true); direct[k][i] = e; } }); }
    for (int b = 0; b <= bounces; b++) { int R = b == bounces ? rays : max(24, rays / 4); vector<vector<V3>> next(ms.size());
      for (size_t k = 0; k < ms.size(); k++) { Mesh& m = *ms[k]; next[k].resize(m.p.size()); parfor(m.p.size() / 256 + 1, [&](int c) { for (size_t i = c * 256; i < min(m.p.size(), (size_t)(c + 1) * 256); i++) { V3 n = m.n[i], o = m.p[i] + n * (eps * 3), e{}; float r1 = hf(i, 71), r2 = hf(i, 72);
          for (int q = 0; q < R; q++) { V3 d = scatter(n, fract(r1 + q * .7548776662f), fract(r2 + q * .5698402910f)); RTCRayHit h; if (!cast(o, d, 1e6f, h, false)) { if (d.y > -.05f) e += sky(d, *this); continue; }
            const Body& bd = bodyOf(h.hit); auto it = at.find(bd.m); if (it == at.end()) continue; const Mesh& t = *bd.m; uint32_t A = t.idx[h.hit.primID * 3], B = t.idx[h.hit.primID * 3 + 1], C = t.idx[h.hit.primID * 3 + 2]; float u = h.hit.u, v = h.hit.v, w = 1 - u - v; int g = it->second;
            V3 E = (direct[g][A] + prev[g][A]) * w + (direct[g][B] + prev[g][B]) * u + (direct[g][C] + prev[g][C]) * v; e += plainColour(t.mat[A], t.tone[A] / 255.f, t.p[A]) * E; }
          next[k][i] = e / R; } }); }
      prev = std::move(next); }
    ck.say("  bounced light");
    for (size_t k = 0; k < ms.size(); k++) { Mesh& m = *ms[k]; for (int s = 0; s < smoothing; s++) { vector<V3> a(m.p.size()); vector<float> w(m.p.size(), 1.f); for (size_t i = 0; i < m.p.size(); i++) a[i] = prev[k][i]; auto mixIn = [&](uint32_t x, uint32_t y) { float c = dot(m.n[x], m.n[y]); if (c < .8f) return; c = (c - .8f) * 5; a[x] += prev[k][y] * c; w[x] += c; a[y] += prev[k][x] * c; w[y] += c; };
        for (size_t t = 0; t < m.idx.size(); t += 3) { mixIn(m.idx[t], m.idx[t + 1]); mixIn(m.idx[t + 1], m.idx[t + 2]); mixIn(m.idx[t + 2], m.idx[t]); } for (size_t i = 0; i < m.p.size(); i++) prev[k][i] = a[i] / w[i]; } m.light = std::move(prev[k]); if (lampsToo) parfor(m.p.size() / 512 + 1, [&](int c) { for (size_t i = c * 512; i < min(m.p.size(), (size_t)(c + 1) * 512); i++) m.light[i] += flames(m.p[i] + m.n[i] * (eps * 3), m.n[i], m.n[i], 0, .5f, .5f, .5f, true); }); }
    ck.say("  smoothing");
  }
};
