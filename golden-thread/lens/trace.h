// Light paths: every picture is made of rays that bounce through the scene, with area lights, polished coats, metals, real focus and real motion.
#pragma once
#include "img.h"
#include "sculpt.h"
#include <embree4/rtcore.h>

/** Threads: round curves, each with its own colour. Four points a curve, w is the radius there. kind: what it is made of. */
struct alignas(16) V4 { float x, y, z, w; };
struct Threads { vector<V4> p; vector<uint32_t> idx; vector<V3> col; vector<uint8_t> kind; vector<float> from;        // from: how much of the cord lies before this curve, so that its twist runs on
  size_t size() const { return idx.size(); }
  void add(V3 a, V3 b, V3 c, V3 d, float ra, float rb, float rc, float rd, V3 tint, uint8_t k) { idx.push_back(p.size()); p.push_back({a.x, a.y, a.z, ra}); p.push_back({b.x, b.y, b.z, rb}); p.push_back({c.x, c.y, c.z, rc}); p.push_back({d.x, d.y, d.z, rd}); col.push_back(tint); kind.push_back(k); }
  void clear() { p.clear(); idx.clear(); col.clear(); kind.clear(); from.clear(); }
  void room(size_t n) { p.resize(n * 4); idx.resize(n); col.resize(n); kind.resize(n); for (size_t i = 0; i < n; i++) idx[i] = i * 4; }
  void set(size_t i, V3 a, V3 b, V3 c, V3 d, float ra, float rb, float rc, float rd, V3 tint, uint8_t k) { V4* q = &p[i * 4]; q[0] = {a.x, a.y, a.z, ra}; q[1] = {b.x, b.y, b.z, rb}; q[2] = {c.x, c.y, c.z, rc}; q[3] = {d.x, d.y, d.z, rd}; col[i] = tint; kind[i] = k; }
  /** A soft line through points: one curve between two neighbours. */
  void line(const vector<V3>& q, float r, V3 tint, uint8_t k, bool taper = false) { const int n = q.size(); float run = 0; for (int i = 0; i + 1 < n; i++) { from.resize(idx.size() + 1, 0.f); from.back() = run; run += len(q[i + 1] - q[i]); V3 a = q[i], b = q[i + 1], t0 = (b - q[max(0, i - 1)]) * (i ? .5f : 1.f), t1 = (q[min(n - 1, i + 2)] - a) * (i + 2 < n ? .5f : 1.f); auto w = [&](int j) { return taper ? r * (.25f + .75f * sqrtf(sat(4.f * j * (n - 1 - j) / (float)((n - 1) * (n - 1))))) : r; }; add(a, a + t0 / 3, b - t1 / 3, b, w(i), mix(w(i), w(i + 1), .33f), mix(w(i), w(i + 1), .67f), w(i + 1), tint, k); } } };
/** A shape, built once and placed as often as we like. */
struct Model { Mesh m; Threads h; RTCScene sc = nullptr; std::function<uint8_t(V3)> part; };       // part: what a spot is made of, asked for every point the camera sees, so that borders are not saw-toothed
/** One placed shape. a and b: where it is when the shutter opens and closes. */
struct Thing { const Model* g = nullptr; Xf a, b; int skin = 0; float k[4] = {0, 0, 0, 0}; uint32_t seed = 0; bool moves = false; };
/** A flat light: centre and half-edges; it shines along cross(u, v). tight: how strongly it is aimed; seen: does the camera see it. */
struct Panel { V3 c, u, v, col; float tight = 0; bool seen = false; float beam = 0; };

/** Parallel light, the sun or the moon. dir: toward it; col: how much falls on a surface that faces it; size: half-angle of its disc in radians; beam: how much of it shows in the haze. */
struct Sun { V3 dir{0, 1, 0}, col; float size = .01f, beam = 0; };
/** A small light all round: a flame, a window. col: its light at a distance of one. */
struct Lamp { V3 p, col; float r = .05f; };

struct Hit { bool in = false; V3 p, n, ng, po, no; float t = 0, tone = .5f, time = 0; uint8_t mat = 0; const Thing* th = nullptr; bool thread = false; V3 tint, along, raw; float u = 0, thick = 0, run = 0, from = 0; uint32_t prim = 0; };        // thread: along: which way it runs, u: how far along, thick: its radius, run: its length
/** What a spot of a surface is like. */
struct Skin { V3 col{.5f, .5f, .5f}, glow{}; V3 n; float metal = 0, rough = .5f, coat = 0, shine = .05f, clear = 0, ior = 1.31f; V3 murk; };        // coat: polished layer on top, shine: its roughness; clear: how much light goes through, murk: what is lost on the way

struct Cam {
  V3 p{0, 2, 40}, f{0, 0, -1}, r{1, 0, 0}, u{0, 1, 0}; float th = .36f, aspect = 9 / 16.f, focus = 10, lens = 0, bend = 0;            // lens: radius of the opening in metres; bend: 0 straight, 1 the whole world curls round the middle
  void look(V3 from, V3 to, float fovDeg, float roll = 0, V3 up = {0, 1, 0}) { p = from; f = norm(to - from); if (fabsf(dot(f, norm(up))) > .9995f) up = fabsf(f.z) < .9f ? V3{0, 0, -1} : V3{0, 1, 0}; r = norm(cross(f, up)); u = cross(r, f); spin(roll); th = tanf(rad(fovDeg) / 2); }
  void basis(V3 from, V3 fwd, V3 up, float fovDeg, float roll = 0) { p = from; f = norm(fwd); r = norm(cross(f, up)); u = cross(r, f); spin(roll); th = tanf(rad(fovDeg) / 2); }
  void spin(float a) { float c = cosf(rad(a)), s = sinf(rad(a)); V3 r2 = r * c + u * s; u = u * c - r * s; r = r2; }
  V3 dir(float sx, float sy) const { float x = sx * th * aspect, y = sy * th; if (bend > 0) { float q = sqrtf(x * x + y * y); if (q > 1e-6f) { float straight = atanf(q), curled = 2 * atanf(q * .5f * (1 + bend)), a = mix(straight, curled, bend), s = sinf(a) / q; return norm(f * cosf(a) + r * (x * s) + u * (y * s)); } } return norm(f + r * x + u * y); }
  bool put(V3 q, float W, float H, float& x, float& y, float& z) const { V3 d = q - p; z = dot(d, f); if (z < 1e-3f) return false; x = (dot(d, r) / (z * th * aspect) * .5f + .5f) * W; y = (.5f - dot(d, u) / (z * th) * .5f) * H; return true; }
  static Cam between(const Cam& a, const Cam& b, float t) { Cam c = b; c.p = mix(a.p, b.p, t); c.f = norm(mix(a.f, b.f, t)); V3 u = mix(a.u, b.u, t); c.r = norm(cross(c.f, u)); c.u = cross(c.r, c.f); c.th = mix(a.th, b.th, t); c.focus = mix(a.focus, b.focus, t); c.lens = mix(a.lens, b.lens, t); c.bend = mix(a.bend, b.bend, t); return c; }
};

struct World {
  RTCDevice dev = nullptr; RTCScene top = nullptr; vector<Thing> things; vector<Panel> panels; vector<Sun> suns; vector<Lamp> lamps; vector<int> of;
  std::function<void(const World&, const Hit&, float size, Skin&)> paint; std::function<V3(V3, bool)> sky = [](V3, bool) { return V3{}; };
  World() { dev = rtcNewDevice(("threads=" + std::to_string(cores())).c_str()); }
  ~World() { if (top) rtcReleaseScene(top); rtcReleaseDevice(dev); }
  void ready(Model& g, RTCBuildQuality q = RTC_BUILD_QUALITY_HIGH) { if (g.sc) rtcReleaseScene(g.sc); if (g.m.p.capacity() < g.m.p.size() + 2) g.m.p.reserve(g.m.p.size() + 2); g.sc = rtcNewScene(dev); rtcSetSceneBuildQuality(g.sc, q); if (g.h.size()) { RTCGeometry e = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_ROUND_BEZIER_CURVE); rtcSetSharedGeometryBuffer(e, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT4, g.h.p.data(), 0, 16, g.h.p.size()); rtcSetSharedGeometryBuffer(e, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT, g.h.idx.data(), 0, 4, g.h.idx.size()); rtcSetGeometryBuildQuality(e, q); rtcCommitGeometry(e); rtcAttachGeometry(g.sc, e); rtcReleaseGeometry(e); rtcCommitScene(g.sc); return; }
    RTCGeometry e = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_TRIANGLE); rtcSetSharedGeometryBuffer(e, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, g.m.p.data(), 0, 12, g.m.p.size()); rtcSetSharedGeometryBuffer(e, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, g.m.idx.data(), 0, 12, g.m.idx.size() / 3); rtcCommitGeometry(e); rtcAttachGeometry(g.sc, e); rtcReleaseGeometry(e); rtcCommitScene(g.sc); }
  /** Places everything for one picture. */
  void commit() {
    if (top) rtcReleaseScene(top); top = rtcNewScene(dev); rtcSetSceneBuildQuality(top, RTC_BUILD_QUALITY_MEDIUM); of.clear(); vector<RTCGeometry> g(things.size(), nullptr); auto row = [](const Xf& x, float* m) { float v[12] = {x.X.x, x.X.y, x.X.z, x.Y.x, x.Y.y, x.Y.z, x.Z.x, x.Z.y, x.Z.z, x.T.x, x.T.y, x.T.z}; memcpy(m, v, sizeof v); };
    parfor(things.size() / 256 + 1, [&](int c) { for (size_t i = c * 256; i < min(things.size(), (size_t)(c + 1) * 256); i++) { const Thing& t = things[i]; if (!t.g || !t.g->sc) continue; RTCGeometry e = rtcNewGeometry(dev, RTC_GEOMETRY_TYPE_INSTANCE); rtcSetGeometryInstancedScene(e, t.g->sc); float m[12]; if (t.moves) { rtcSetGeometryTimeStepCount(e, 2); row(t.a, m); rtcSetGeometryTransform(e, 0, RTC_FORMAT_FLOAT3X4_COLUMN_MAJOR, m); row(t.b, m); rtcSetGeometryTransform(e, 1, RTC_FORMAT_FLOAT3X4_COLUMN_MAJOR, m); } else { row(t.b, m); rtcSetGeometryTransform(e, 0, RTC_FORMAT_FLOAT3X4_COLUMN_MAJOR, m); } rtcSetGeometryMask(e, t.skin == 99 ? 2 : t.skin == 98 ? 1 : 3); rtcCommitGeometry(e); g[i] = e; } });
    for (size_t i = 0; i < g.size(); i++) if (g[i]) { unsigned id = rtcAttachGeometry(top, g[i]); rtcReleaseGeometry(g[i]); if (of.size() <= id) of.resize(id + 1); of[id] = i; } rtcCommitScene(top);
  }
  bool cast(V3 o, V3 d, float time, Hit& h, bool together, float near = 0) const {
    RTCRayHit r; r.ray.org_x = o.x; r.ray.org_y = o.y; r.ray.org_z = o.z; r.ray.dir_x = d.x; r.ray.dir_y = d.y; r.ray.dir_z = d.z; r.ray.tnear = near; r.ray.tfar = 1e6f; r.ray.time = time; r.ray.mask = together ? 1 : 2; r.ray.flags = 0; r.hit.geomID = RTC_INVALID_GEOMETRY_ID; r.hit.instID[0] = RTC_INVALID_GEOMETRY_ID; RTCIntersectArguments a; rtcInitIntersectArguments(&a); a.flags = together ? RTC_RAY_QUERY_FLAG_COHERENT : RTC_RAY_QUERY_FLAG_INCOHERENT; rtcIntersect1(top, &r, &a); if (r.hit.geomID == RTC_INVALID_GEOMETRY_ID) return false;
    const Thing& T = things[of[r.hit.instID[0]]]; if (T.g->h.size()) { const Threads& H = T.g->h; const V4* q = &H.p[H.idx[r.hit.primID]]; const float u = r.hit.u, w = 1 - u; auto P = [&](int k) { return V3{q[k].x, q[k].y, q[k].z}; }; const Xf* x = &T.b; Xf mid; if (T.moves) { mid.X = mix(T.a.X, T.b.X, time); mid.Y = mix(T.a.Y, T.b.Y, time); mid.Z = mix(T.a.Z, T.b.Z, time); mid.T = mix(T.a.T, T.b.T, time); x = &mid; }
      h.th = &T; h.thread = true; h.prim = r.hit.primID; h.t = r.ray.tfar; h.p = o + d * h.t; h.time = time; h.po = x->inv(h.p); h.no = norm(V3{r.hit.Ng_x, r.hit.Ng_y, r.hit.Ng_z}); h.n = h.ng = x->nrm(h.no); h.in = dot(h.n, d) > 0; if (h.in) h.n = h.ng = -h.n; h.along = norm(x->vec((P(1) - P(0)) * (w * w) + (P(2) - P(1)) * (2 * u * w) + (P(3) - P(2)) * (u * u))); h.tint = H.col[r.hit.primID]; h.mat = H.kind[r.hit.primID]; h.u = u; h.thick = (q[0].w * w * w * w + 3 * q[1].w * w * w * u + 3 * q[2].w * w * u * u + q[3].w * u * u * u) * len(x->X); h.run = len(P(3) - P(0)) * len(x->X); h.from = r.hit.primID < H.from.size() ? H.from[r.hit.primID] * len(x->X) : 0; return true; }
    h.thread = false; const Mesh& m = T.g->m; uint32_t i = r.hit.primID * 3, A = m.idx[i], B = m.idx[i + 1], C = m.idx[i + 2]; float u = r.hit.u, v = r.hit.v, w = 1 - u - v; h.th = &T; h.t = r.ray.tfar; h.p = o + d * h.t; h.time = time; h.po = m.p[A] * w + m.p[B] * u + m.p[C] * v; h.no = norm(m.n[A] * w + m.n[B] * u + m.n[C] * v); V3 g = cross(m.p[B] - m.p[A], m.p[C] - m.p[A]);
    const Xf* x = &T.b; Xf mid; if (T.moves) { mid.X = mix(T.a.X, T.b.X, time); mid.Y = mix(T.a.Y, T.b.Y, time); mid.Z = mix(T.a.Z, T.b.Z, time); mid.T = mix(T.a.T, T.b.T, time); x = &mid; } h.n = x->nrm(h.no); h.ng = x->nrm(g); h.in = dot(h.n, d) > 0; if (dot(h.ng, d) > 0) h.ng = -h.ng; if (dot(h.n, h.ng) < 0) h.n = -h.n; h.mat = m.mat[w > u ? (w > v ? A : C) : (u > v ? B : C)]; h.tone = (m.tone[A] * w + m.tone[B] * u + m.tone[C] * v) / 255.f; if (!m.dye.empty()) { h.tint = m.dye[A] * w + m.dye[B] * u + m.dye[C] * v; h.raw = m.raw[A] * w + m.raw[B] * u + m.raw[C] * v; } if (together && T.g->part) h.mat = T.g->part(h.po); return true; }
  bool blocked(V3 o, V3 d, float far, float time) const { RTCRay r; r.org_x = o.x; r.org_y = o.y; r.org_z = o.z; r.dir_x = d.x; r.dir_y = d.y; r.dir_z = d.z; r.tnear = 0; r.tfar = far; r.time = time; r.mask = 2; r.flags = 0; RTCOccludedArguments a; rtcInitOccludedArguments(&a); a.flags = RTC_RAY_QUERY_FLAG_INCOHERENT; rtcOccluded1(top, &r, &a); return r.tfar < 0; }
  /** The nearest light panel along a ray, before `far`. */
  int panelAt(V3 o, V3 d, float far, bool eye, float& t) const { int best = -1; t = far; for (size_t i = 0; i < panels.size(); i++) { const Panel& q = panels[i]; if (eye && !q.seen) continue; V3 n = cross(q.u, q.v); float dn = dot(d, n); if (dn >= 0) continue; float s = dot(q.c - o, n) / dn; if (s <= 1e-3f || s >= t) continue; V3 e = o + d * s - q.c; float a = dot(e, q.u) / dot(q.u, q.u), b = dot(e, q.v) / dot(q.v, q.v); if (fabsf(a) > 1 || fabsf(b) > 1) continue; t = s; best = i; } return best; }
  static float aimed(const Panel& q, float c) { return q.tight > 0 ? powf(c, q.tight) : 1; }
  static float edge(float a, float b) { float x = 1 - a * a, y = 1 - b * b; return 2.25f * x * y; }       // a panel is brightest in the middle, so its reflection has no hard edge
};

// ---- how light leaves a surface ----
struct Lobe {                                             // one spot of a surface, seen from one side
  V3 n, x, y, wo; Skin s; float fc = 0, pc = 0, pm = 0, pd = 0;
  static float fres(float f0, float c) { float k = 1 - sat(c); float k2 = k * k; return f0 + (1 - f0) * k2 * k2 * k; }
  Lobe(const Skin& sk, V3 out) : n(sk.n), wo(out), s(sk) { x = norm(cross(n, fabsf(n.y) > .9f ? V3{1, 0, 0} : V3{0, 1, 0})); y = cross(n, x); float c = max(.02f, dot(n, wo)); s.rough = max(s.rough, .03f); s.shine = max(s.shine, .02f); fc = s.coat * fres(.045f, c); float a = fc, b = (1 - fc) * (s.metal * maxc(s.col) + (1 - s.metal) * .04f), d = (1 - fc) * (1 - s.metal) * maxc(s.col), q = a + b + d + 1e-6f; pc = max(a / q, s.coat > 0 ? .15f : 0.f); pm = max(b / q, .05f); pd = d > 0 ? max(d / q, .10f) : 0; q = pc + pm + pd; pc /= q; pm /= q; pd /= q; }
  static float D(float nh, float a) { float a2 = a * a, q = nh * nh * (a2 - 1) + 1; return a2 / (PI * q * q); }
  static float G1(float c, float a) { float a2 = a * a; return 2 * c / (c + sqrtf(a2 + (1 - a2) * c * c)); }
  V3 half(float a, float u1, float u2) const { V3 v{dot(wo, x) * a, dot(wo, y) * a, max(1e-3f, dot(wo, n))}; v = norm(v); float ph = TAU * u1, z = fmaf(1 - u2, 1 + v.z, -v.z), st = sqrtf(max(0.f, 1 - z * z)); V3 c{st * cosf(ph), st * sinf(ph), z}, h = c + v; h = norm(V3{h.x * a, h.y * a, max(1e-6f, h.z)}); return norm(x * h.x + y * h.y + n * h.z); }     // a microscopic facet we can see (Dupuy and Benyoub 2023)
  /** Light carried from wi to wo, cosine included, and how likely `pick` is to choose wi. */
  V3 carry(V3 wi, float& pdf) const {
    float ci = dot(n, wi), co = max(.02f, dot(n, wo)); pdf = 0; if (ci <= 0) return {}; V3 h = norm(wi + wo); float nh = sat(dot(n, h)), vh = max(1e-3f, dot(wo, h)); V3 f{}; auto lobe = [&](float r, float& p) { float a = r * r, d = D(nh, a), g = G1(co, a); p = g * d / (4 * co); return d * g * G1(ci, a) / (4 * co); };
    float p; if (s.coat > 0) { float q = lobe(s.shine, p); f += v3(s.coat * fres(.045f, vh) * q); pdf += pc * p; } float q = lobe(s.rough, p), under = 1 - fc; if (s.metal > 0) { float k = powf(1 - vh, 5); f += (s.col + (v3(1) - s.col) * k) * (under * s.metal * q); } if (s.metal < 1) { f += v3(under * (1 - s.metal) * fres(.04f, vh) * q * (1 - s.coat)) + s.col * (under * (1 - s.metal) * .96f * ci / PI); } pdf += pm * p + pd * ci / PI; return f; }
  bool pick(float r, float u1, float u2, V3& wi) const { if (r < pd) { float a = TAU * u1, z = sqrtf(u2), q = sqrtf(1 - u2); wi = norm(x * (q * cosf(a)) + y * (q * sinf(a)) + n * z); return true; } float a = r < pd + pm ? s.rough : s.shine; V3 h = half(a * a, u1, u2); wi = h * (2 * dot(wo, h)) - wo; return dot(wi, n) > 1e-4f; }
};

struct Haze { V3 col{.010f, .014f, .022f}; float thick = .0045f, fall = .05f;                                     // colour of the far dark, how thick, how fast it thins with height
  float depth(V3 o, V3 d, float t) const { float k = fall * d.y, base = thick * expf(-fall * max(-5.f, o.y)); t = min(t, 4e3f); return fabsf(k * t) < 1e-3f ? base * t : max(0.f, base * (1 - expf(clampf(-k * t, -60, 60))) / k); } };

/** Depth in slices, so that a blurred edge in front of a bright haze stays soft: every picture point knows how much of it lies how far away. */
struct Slices { static constexpr int K = 12; static constexpr float REACH = 170; static float at(float x) { return REACH * powf(x, 1.9f); } static int of(float z) { return min(K - 1, (int)(powf(sat(z / REACH), 1 / 1.9f) * K)); } uint8_t n[K]; };

struct Tracer {
  World& w; Haze haze; int W, H, spp = 8, bounces = 4; vector<V3> hdr, alb, nor, before, here; vector<float> z, front; vector<Slices> deep; float clampAt = 10;        // of the nearest thing in each picture point: where it is, where it was one picture earlier, how far away
  Tracer(World& world, int width, int height) : w(world), W(width), H(height), hdr((size_t)W * H), alb(hdr.size()), nor(hdr.size()), before(hdr.size()), here(hdr.size()), z(hdr.size()), front(hdr.size()), deep(hdr.size()) {}
  struct Dice { float r[96]; int i; float operator()(int k) const { static const float A[8] = {.7548776662f, .5698402910f, .8191725134f, .6710436067f, .5497004779f, .8566748838f, .7338918566f, .6287067210f}; return fract(r[k % 96] + i * A[k & 7]); } };

  /** Straight light from one panel, chosen by how much it matters here. */
  V3 direct(const Hit& h, const Lobe& l, const Dice& R, int k, float time) const {
    const int N = w.panels.size(); if (!N) return {}; thread_local vector<float> imp; imp.resize(N); float sum = 0; for (int i = 0; i < N; i++) { const Panel& q = w.panels[i]; V3 d = q.c - h.p, n = cross(q.u, q.v); float r2 = dot(d, d), a = len(n) * 4, big = max(dot(q.u, q.u), dot(q.v, q.v)), face = max(0.f, -dot(d, n) / (len(n) * sqrtf(r2 + 1e-6f)) + sqrtf(big / (r2 + big)) * .6f), here = max(.03f, dot(d, l.n) / sqrtf(r2 + 1e-6f) + sqrtf(big / (r2 + big))); sum += imp[i] = maxc(q.col) * a * World::aimed(q, sat(face)) * face * here / (r2 + big); }
    if (sum <= 0) return {}; float x = R(k) * sum; int i = 0; while (i < N - 1 && x >= imp[i]) x -= imp[i++]; const float pick = imp[i] / sum; if (pick <= 0) return {}; const Panel& q = w.panels[i]; const float ea = R(k + 1) * 2 - 1, eb = R(k + 2) * 2 - 1; V3 to = q.c + q.u * ea + q.v * eb - h.p, n = cross(q.u, q.v); float r2 = dot(to, to), r = sqrtf(r2), area = 4 * len(n); V3 wi = to / r; float cl = -dot(wi, n) / len(n); if (cl <= 1e-4f) return {}; float pl = pick * r2 / (cl * area), pb; V3 f = l.carry(wi, pb); if (maxc(f) <= 0) return {}; if (dot(wi, h.ng) <= 0) return {}; if (w.blocked(h.p + h.ng * lift(h), wi, r - lift(h) * 2, time)) return {}; float mis = pl * pl / (pl * pl + pb * pb); return f * q.col * (World::aimed(q, cl) * World::edge(ea, eb) * mis / pl); }
  /** Straight light of the sun or the moon. */
  V3 parallel(const Hit& h, const Lobe& l, const Dice& R, int k, float time) const { V3 L{}; for (auto& s : w.suns) { const float r = sqrtf(R(k)) * s.size, a = R(k + 1) * TAU; k += 2; V3 x = norm(cross(s.dir, fabsf(s.dir.y) > .9f ? V3{1, 0, 0} : V3{0, 1, 0})), wi = norm(s.dir + x * (r * cosf(a)) + cross(s.dir, x) * (r * sinf(a))); float pb; V3 f = l.carry(wi, pb); if (maxc(f) <= 0 || dot(wi, h.ng) <= 0 || w.blocked(h.p + h.ng * lift(h), wi, 1e6f, time)) continue; const float pl = 1 / (PI * s.size * s.size); L += f * s.col * (pl * pl / (pl * pl + pb * pb)); } return L; }
  /** Straight light of one flame, chosen by how much it matters here. */
  V3 flame(const Hit& h, const Lobe& l, const Dice& R, int k, float time) const { const int N = w.lamps.size(); if (!N) return {}; thread_local vector<float> imp; imp.resize(N); float sum = 0; for (int i = 0; i < N; i++) { const Lamp& q = w.lamps[i]; V3 d = q.p - h.p; float r2 = dot(d, d); sum += imp[i] = maxc(q.col) / (r2 + q.r * q.r) * (dot(d, l.n) > -q.r ? 1.f : .02f); } if (sum <= 0) return {}; float x = R(k) * sum; int i = 0; while (i < N - 1 && x >= imp[i]) x -= imp[i++]; const Lamp& q = w.lamps[i]; const float z = R(k + 1) * 2 - 1, a = R(k + 2) * TAU, e = sqrtf(1 - z * z); V3 to = q.p + V3{e * cosf(a), z, e * sinf(a)} * q.r - h.p; const float r2 = dot(to, to), r = sqrtf(r2); if (r < 1e-3f) return {}; V3 wi = to / r; float pb; V3 f = l.carry(wi, pb); if (maxc(f) <= 0 || dot(wi, h.ng) <= 0 || w.blocked(h.p + h.ng * lift(h), wi, r - lift(h) * 2 - q.r * .5f, time)) return {}; return f * q.col * (sum / (imp[i] * (r2 + q.r * q.r * .5f))); }
  static float lift(const Hit& h) { return 2.5e-4f + h.t * 1.6e-4f; }

  V3 path(V3 o, V3 d, float time, const Dice& R, V3& a0, V3& n0, float& z0, V3& w0, V3& v0, float px) const {
    // through: clear surfaces passed; they do not count as bounces
    V3 L{}, T{1, 1, 1}, murk{}; float pb = 0; bool first = true; int through = 0; float size = 0; a0 = {}; n0 = {}; z0 = 1e6f; w0 = v0 = o + d * 4000;
    for (int b = 0; b <= bounces; b++) { Hit h; float near = b || through ? 0 : .05f; bool got = w.cast(o, d, time, h, b == 0, near); float tl; int q = w.panelAt(o, d, got ? h.t : 1e6f, b == 0, tl);
      if (q >= 0) { const Panel& P = w.panels[q]; float cl = -dot(d, norm(cross(P.u, P.v))), m = 1; V3 on = o + d * tl - P.c; V3 e = P.col * (World::aimed(P, cl) * World::edge(dot(on, P.u) / dot(P.u, P.u), dot(on, P.v) / dot(P.v, P.v))); if (b) { float pl = tl * tl / (cl * 4 * len(cross(P.u, P.v))) * .4f; m = pb * pb / (pb * pb + pl * pl); } V3 c = T * e * m; if (b) c = cap(c); else if (maxc(c) > 5.5f) c *= 5.5f / maxc(c);        // white is white: a brighter lamp would only make hard edges
        L += c; if (first) { a0 = v3(1); z0 = tl; w0 = v0 = o + d * tl; } break; }
      if (!got) { V3 c = T * w.sky(d, b == 0); if (b > 1) c = cap(c); L += c; if (b) for (auto& s : w.suns) { V3 e = cross(d, s.dir); if (dot(d, s.dir) > 0 && dot(e, e) < s.size * s.size) { const float pl = 1 / (PI * s.size * s.size); L += cap(T * s.col * (pl * pb * pb / (pb * pb + pl * pl))); } } if (first) { a0 = vmin(w.sky(d, true), v3(1)); } break; }
      if (maxc(murk) > 0) T *= V3{expf(-murk.x * h.t), expf(-murk.y * h.t), expf(-murk.z * h.t)};
      size += h.t; Skin s; s.n = h.n; w.paint(w, h, size * px / max(.15f, -dot(d, h.ng)), s); if (dot(s.n, d) > -.02f) { s.n = norm(s.n - d * (dot(s.n, d) + .03f)); } V3 g = T * s.glow; if (b) g = cap(g); L += g;
      if (first) { a0 = vmin(mix(s.col, v3(1), .0f) + v3(s.coat * .05f) + s.glow, v3(1)); n0 = s.n; z0 = h.t; w0 = v0 = h.p; if (h.th->moves) { V3 a = h.th->a.pt(h.po), b = h.th->b.pt(h.po); v0 = (a + b) * .5f; w0 = v0 - (b - a) * 2; } first = false; } if (b == bounces) break;
      if (s.clear > 0 && R(85 + 2 * through) < s.clear) { const float eta = h.in ? s.ior : 1 / s.ior, ci = clampf(-dot(d, s.n), 0, 1), k2 = 1 - eta * eta * (1 - ci * ci); float fr = 1; if (k2 > 0) { const float ct = sqrtf(k2), a = (eta * ci - ct) / (eta * ci + ct), c = (ci - eta * ct) / (ci + eta * ct); fr = .5f * (a * a + c * c); }
        if (R(84 + 2 * through) < fr) { o = h.p + h.ng * lift(h); d = norm(d + s.n * (2 * ci)); } else { d = norm(d * eta + s.n * (eta * ci - sqrtf(k2))); o = h.p - h.ng * lift(h); murk = h.in ? V3{} : s.murk; T *= s.col; } pb = 1e9f; if (through < 5) { through++; b--; } continue; }
      Lobe l(s, -d); const int k = 6 + b * 13; V3 c = T * (direct(h, l, R, k, time) + parallel(h, l, R, k + 7, time) + flame(h, l, R, k + 1, time)); if (b) c = cap(c); L += c; V3 wi; if (!l.pick(R(k + 3), R(k + 4), R(k + 5), wi) || dot(wi, h.ng) <= 0) break; V3 f = l.carry(wi, pb); if (pb <= 1e-6f) break; T *= f / pb; float m = maxc(T); if (m <= 1e-4f) break; if (b >= 1) { float live = min(.95f, m); if (R(k + 6) > live) break; T *= 1 / live; }
      o = h.p + h.ng * lift(h); d = wi; }
    return L; }
  V3 cap(V3 c) const { float m = maxc(c); return m > clampAt ? c * (clampAt / m) : c; }

  void trace(const Cam& was, const Cam& is, uint32_t frame) {
    const int T = 16, tx = (W + T - 1) / T, ty = (H + T - 1) / T; const float px = 2 * is.th / H; parfor(tx * ty, [&](int t) { int x0 = (t % tx) * T, y0 = (t / tx) * T; for (int y = y0; y < min(H, y0 + T); y++) for (int x = x0; x < min(W, x0 + T); x++) { size_t k = (size_t)y * W + x; Dice R; uint32_t s = hu(x + y * W, frame); for (int i = 0; i < 96; i++) R.r[i] = hf(s + i * 101); V3 c{}, a{}, n{}; float zs = 0, zn = 1e9f; Slices& cut = deep[k]; memset(cut.n, 0, sizeof cut.n);
        for (int i = 0; i < spp; i++) { R.i = i; float jx = R(0), jy = fract((i + R.r[1]) / spp), time = fract((i * .618034f) + R.r[2]); Cam v = Cam::between(was, is, time); V3 d = v.dir((x + jx) / W * 2 - 1, 1 - (y + jy) / H * 2), o = v.p; if (v.lens > 0) { float q = sqrtf(R(3)) * v.lens, f = R(4) * TAU; V3 at = o + d * (v.focus / max(.2f, dot(d, v.f))); o += v.r * (q * cosf(f)) + v.u * (q * sinf(f)); d = norm(at - o); } V3 a1, n1, w1, v1; float z1; V3 e = path(o, d, time, R, a1, n1, z1, w1, v1, px); if (z1 < zn) { zn = z1; before[k] = w1; here[k] = v1; front[k] = min(z1, 4e3f); } { float T = expf(-haze.depth(o, d, z1)); e = e * T + haze.col * (1 - T); } if (!(e.x >= 0 && e.y >= 0 && e.z >= 0) || !(maxc(e) < 1e9f)) e = {}; c += e; a += a1; n += n1; zs += min(z1, 5e3f); cut.n[Slices::of(z1)]++; }
        hdr[k] = c / spp; alb[k] = a / spp; nor[k] = n / spp; z[k] = zs / spp; } }); }
};
