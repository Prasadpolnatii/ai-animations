// The real Earth: heights, sea floor and colours (map/build_map.py), the longest straight line one can sail, and where every spot lies when the map is flat, half rolled up, or a globe.
#pragma once
#include "kit.h"

constexpr float METRE = 1 / 6371000.f;        // one metre of height, for a globe of radius 1
struct Geo {
  int w = 0, h = 0; vector<int16_t> H; vector<uint8_t> C; V3 A, W, N; float line = 288.5985f;                     // A: where it starts, W: the way it leaves, N: to its right
  struct Near { int ns = 0, nt = 0; float s0 = 0, t0 = 0, step = 1; vector<int16_t> H; vector<uint8_t> C; }; std::unordered_map<string, Near> parts;
  /** Latitude and longitude in radians -> a direction (x to 0 N 0 E, y to 0 N 90 E, z to the north pole). */
  static V3 ev(float la, float lo) { return {cosf(la) * cosf(lo), cosf(la) * sinf(lo), sinf(la)}; }
  static float lat(V3 e) { return asinf(clampf(e.z, -1, 1)); } static float lon(V3 e) { return atan2f(e.y, e.x); }
  void load(const string& maps) { if (w) return; auto b = bytes(maps + "/earth.bin"); uint32_t q[2]; memcpy(q, b.data(), 8); w = q[0]; h = q[1]; const size_t n = (size_t)w * h; H.resize(n); C.resize(n * 3); memcpy(H.data(), b.data() + 8, n * 2); memcpy(C.data(), b.data() + 8 + n * 2, n * 3); const double d = PI / 180., a1 = (25 + 17 / 60.) * d, o1 = (66 + 40 / 60.) * d, a2 = (58 + 37 / 60.) * d, o2 = (162 + 14 / 60.) * d; A = ev(a1, o1); const V3 B = ev(a2, o2); N = norm(cross(A, B)); W = cross(-N, A); }
  const Near& part(const string& maps, const string& name) { Near& p = parts[name]; if (p.ns) return p; auto b = bytes(maps + "/near-" + name + ".bin"); uint32_t q[2]; float f[3]; memcpy(q, b.data(), 8); memcpy(f, b.data() + 8, 12); p.ns = q[0]; p.nt = q[1]; p.s0 = f[0]; p.t0 = f[1]; p.step = f[2]; const size_t n = (size_t)p.ns * p.nt; p.H.resize(n); p.C.resize(n * 3); memcpy(p.H.data(), b.data() + 20, n * 2); memcpy(p.C.data(), b.data() + 20 + n * 2, n * 3); return p; }
  /** s degrees sailed, t degrees to the right of the line. */
  V3 along(float s, float t) const { const float a = rad(s), b = rad(t); return (A * cosf(a) + W * sinf(a)) * cosf(b) + N * sinf(b); }
  void where(V3 e, float& s, float& t) const { s = atan2f(dot(e, W), dot(e, A)) * 180 / PI; if (s < -30) s += 360; t = asinf(clampf(dot(e, N), -1, 1)) * 180 / PI; }
  /** The fine pieces of the map that are in use; what they know goes before the map of the whole Earth. */
  vector<const Near*> sharp; void sharpen(const string& maps, const string& name) { const Near* p = &part(maps, name); for (auto q : sharp) if (q == p) return; sharp.push_back(p); }
  const Near* here(float la, float lo, float& x, float& y, float& k) const { if (sharp.empty()) return nullptr; float s, t; where(ev(la, lo), s, t); for (auto p : sharp) { for (float turn_ : {0.f, -360.f}) { x = (s + turn_ - p->s0) / p->step; y = (t - p->t0) / p->step; const float in = min(min(x, p->ns - 1 - x), min(y, p->nt - 1 - y)); if (in > 1) { k = smooth(1, 60, in); return p; } } } return nullptr; }
  float metres(float la, float lo) const { float x, y, k; const Near* p = here(la, lo, x, y, k); if (!p) return rough(la, lo); const int i = (int)x, j = (int)y; const float u = x - i, v = y - j; auto g = [&](int a, int c) { return (float)p->H[(size_t)c * p->ns + a]; }; const float h_ = mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v); return k >= 1 ? h_ : mix(rough(la, lo), h_, k); }
  V3 colour(float la, float lo) const { float x, y, k; const Near* p = here(la, lo, x, y, k); if (!p) return pale(la, lo); const int i = (int)x, j = (int)y; const float u = x - i, v = y - j; auto g = [&](int a, int c) { const uint8_t* q = &p->C[((size_t)c * p->ns + a) * 3]; return V3{Tex::table()[q[0]], Tex::table()[q[1]], Tex::table()[q[2]]}; }; const V3 c = mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v); return k >= 1 ? c : mix(pale(la, lo), c, k); }
  /** Metres above the sea, from the map of the whole Earth. */
  float rough(float la, float lo) const { float x = fract(lo / TAU + .5f) * w - .5f, y = clampf((.5f - la / PI) * h - .5f, 0, h - 1.001f); const int i = (int)floorf(x), j = (int)y; const float u = x - i, v = y - j; auto g = [&](int a, int c) { return (float)H[(size_t)c * w + ((a % w) + w) % w]; }; return mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v); }
  V3 pale(float la, float lo) const { float x = fract(lo / TAU + .5f) * w - .5f, y = clampf((.5f - la / PI) * h - .5f, 0, h - 1.001f); const int i = (int)floorf(x), j = (int)y; const float u = x - i, v = y - j; auto g = [&](int a, int c) { const uint8_t* p = &C[((size_t)c * w + ((a % w) + w) % w) * 3]; return V3{Tex::table()[p[0]], Tex::table()[p[1]], Tex::table()[p[2]]}; }; return mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v); }
};
inline Geo& geo() { static Geo g; return g; }

/** One metre of height on the map: land stands high above the sea so that mountains can be seen, the sea floor lies as deep in proportion. */
struct Relief { float land = 30, sea = 17, R = 10; float operator()(float m) const { return R * METRE * (m > 0 ? 2600 * smooth(0, 4, m) + 640 * smooth(0, 60, m) + m * land : m * sea); } };

/** Where a spot of the map is. k: 0 flat, 1 a globe. East is +x, up is +y, north is -z; the middle of the map (0 N, MID) stays at the origin. l: radians east of MID, f: latitude, h: above the sea. */
constexpr float MID = -65.5f * PI / 180;
struct Roll { float k = 0, R = 10;             // R: radius of the globe in the units of the set
  static float wrap(float l) { l = fmodf(l + PI, TAU); return (l < 0 ? l + TAU : l) - PI; }
  V3 up(float l, float f) const { const float a = k * l, b = k * f; return {cosf(b) * sinf(a), cosf(b) * cosf(a), -sinf(b)}; }
  V3 east(float l, float) const { const float a = k * l; return {cosf(a), -sinf(a), 0}; }
  V3 north(float l, float f) const { const float a = k * l, b = k * f; return {-sinf(b) * sinf(a), -sinf(b) * cosf(a), -cosf(b)}; }
  V3 at(float l, float f, float h) const { if (k < 1e-4f) return {R * l, h, -R * f}; const float a = k * l, b = k * f, Q = R / k, sa = sinf(a * .5f), sb = sinf(b * .5f), cb = cosf(b), less = 2 * sb * sb + cb * 2 * sa * sa; return {(Q + h) * cb * sinf(a), h * (1 - less) - Q * less, -(Q + h) * sinf(b)}; }
  /** How many units one radian to the east measures here. */
  float wide(float f) const { return max(.02f, cosf(k * f)) * R; }
  float height(V3 p) const { if (k < 1e-4f) return p.y; const float Q = R / k; const V3 q{p.x, p.y + Q, p.z}; return (p.x * p.x + p.z * p.z + 2 * p.y * Q + p.y * p.y) / (len(q) + Q); }
  V3 upAt(V3 p) const { if (k < 1e-4f) return {0, 1, 0}; return norm(V3{p.x, p.y + R / k, p.z}); }
  /** A place on the line: x forward, y up, z to the right. */
  Xf sail(float s, float t = 0, float h = 0) const { const Geo& g = geo(); auto spot = [&](float s_, float h_) { const V3 e = g.along(s_, t); return at(wrap(Geo::lon(e) - MID), Geo::lat(e), h_); }; const V3 e = g.along(s, t), u = up(wrap(Geo::lon(e) - MID), Geo::lat(e)); V3 f = spot(s + .3f, h) - spot(s - .3f, h); if (len(f) > .3f * R) f = spot(s, h) - spot(s - .3f, h); f = norm(f - u * dot(f, u)); Xf x; x.X = f; x.Y = u; x.Z = cross(f, u); x.T = spot(s, h); return x; }
};

/** Air round a ball or over a flat map: what lies far away turns blue, and the edge of the globe glows. */
struct Air { Roll r; float thick = .10f, high = .16f; V3 sun{0, 1, 0}, blue{.30f, .55f, 1.f}, light = v3(1.6f); float strength = 1; bool space = true;
  void operator()(Film& F, const Cam& c) const { if (strength <= 0) return; const float top = high * 6; parfor(F.H, [&](int y) { for (int x = 0; x < F.W; x++) { const size_t i = (size_t)y * F.W + x; const V3 d = c.dir((x + .5f) / F.W * 2 - 1, 1 - (y + .5f) / F.H * 2); float a = 0, b = min(F.z[i], 400.f);
      if (r.k > 1e-3f) { const float R = r.R / r.k + top; const V3 q{c.p.x, c.p.y + r.R / r.k, c.p.z}; const float m = dot(q, d), e = dot(q, q) - R * R, D = m * m - e; if (D <= 0) continue; const float s = sqrtf(D); a = max(0.f, -m - s); b = min(b, -m + s); } else { if (fabsf(d.y) > 1e-5f) { const float t = (top - c.p.y) / d.y; if (c.p.y > top) { if (t <= 0) continue; a = t; } else if (t > 0) b = min(b, t); } else if (c.p.y > top) continue; } if (r.k < .02f && d.y < -1e-5f) b = min(b, (c.p.y + .3f) / -d.y);
      if (b <= a) continue; constexpr int K = 12; const float dt = (b - a) / K; float T = 1; V3 L{}; for (int j = 0; j < K; j++) { const V3 p = c.p + d * (a + dt * (j + .5f)); const float h = r.height(p); if (h < -.3f) continue; const float n = thick * strength * expf(-max(0.f, h) / high) * dt; const float day = smooth(-.25f, .35f, dot(r.upAt(p), sun)); L += blue * light * (T * (1 - expf(-n)) * (.06f + .94f * day)); T *= expf(-n); }
      const float mu = dot(d, sun); F.hdr[i] = F.hdr[i] * V3{T, powf(T, 1.25f), powf(T, 1.6f)} + L * (.75f + .75f * mu * mu); } }, 8); }
};

/** Colours of the land: the satellite's, brighter; fresh snow on what stands high. */
inline V3 groundCol(V3 c, float m, float la) { const float dark = max(smooth(.022f, .010f, lum(c)) * smooth(1.02f, 1.35f, c.z / max(c.y, 1e-4f)), smooth(.0060f, .0025f, lum(c))); c = c * 2.15f; const float l = lum(c); c = mix(v3(l), c, 1.18f); c = vmax(c, v3(.004f)); c = mix(c, V3{.030f, .21f, .30f}, dark); const float snow = smooth(3600, 5200, m + 2200 * smooth(.6f, 1.05f, fabsf(la))); return mix(c, v3(.86f), .8f * snow); }
/** The floor of the sea: bright sand near the coast, grey-brown mud and rock below. */
inline V3 floorCol(float m, V3 e) { const float d = -m; V3 c = mix(hex(0xF3E7BC), hex(0x8FD6CC), smooth(6, 45, d)); c = mix(c, hex(0x74BDB8), smooth(60, 260, d)); c = mix(c, hex(0xA79E8C), smooth(300, 3000, d)); return c * (.86f + .20f * fbm(e * 40.f, 4)); }
