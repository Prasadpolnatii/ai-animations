// Maths, noise and threads shared by the sculptor and the camera.
#pragma once
#include <mutex>
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <memory>
#include <string>
#include <thread>
#include <unordered_map>
#include <vector>
#ifdef __AVX2__
#include <immintrin.h>
#endif
using std::max; using std::min; using std::string; using std::vector;
constexpr float PI = 3.14159265358979f, TAU = 6.28318530717959f;

struct V3 { float x = 0, y = 0, z = 0; };
inline V3 v3(float a) { return {a, a, a}; }
inline V3 operator+(V3 a, V3 b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
inline V3 operator-(V3 a, V3 b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
inline V3 operator*(V3 a, V3 b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
inline V3 operator*(V3 a, float s) { return {a.x * s, a.y * s, a.z * s}; }
inline V3 operator*(float s, V3 a) { return a * s; }
inline V3 operator/(V3 a, float s) { return a * (1.f / s); }
inline V3 operator-(V3 a) { return {-a.x, -a.y, -a.z}; }
inline V3& operator+=(V3& a, V3 b) { return a = a + b; }
inline V3& operator-=(V3& a, V3 b) { return a = a - b; }
inline V3& operator*=(V3& a, float s) { return a = a * s; }
inline V3& operator*=(V3& a, V3 b) { return a = a * b; }
inline float dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V3 cross(V3 a, V3 b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline float len(V3 a) { return sqrtf(dot(a, a)); }
inline V3 norm(V3 a) { float l = len(a); return l > 1e-20f ? a / l : V3{0, 1, 0}; }
inline float lum(V3 c) { return c.x * .2126f + c.y * .7152f + c.z * .0722f; }
inline float mix(float a, float b, float t) { return a + (b - a) * t; }
inline V3 mix(V3 a, V3 b, float t) { return a + (b - a) * t; }
inline float sat(float x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
inline float smooth(float a, float b, float x) { float t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }
inline float fract(float x) { return x - floorf(x); }
inline V3 vabs(V3 a) { return {fabsf(a.x), fabsf(a.y), fabsf(a.z)}; }
inline V3 vmax(V3 a, V3 b) { return {max(a.x, b.x), max(a.y, b.y), max(a.z, b.z)}; }
inline V3 vmin(V3 a, V3 b) { return {min(a.x, b.x), min(a.y, b.y), min(a.z, b.z)}; }
inline float maxc(V3 a) { return max(a.x, max(a.y, a.z)); }
inline float toLinear(float c) { return c <= .04045f ? c / 12.92f : powf((c + .055f) / 1.055f, 2.4f); }
inline V3 hex(uint32_t h) { return {toLinear(((h >> 16) & 255) / 255.f), toLinear(((h >> 8) & 255) / 255.f), toLinear((h & 255) / 255.f)}; }
inline float rad(float d) { return d * PI / 180; }
/** Unit vector from compass-style angles: `az` degrees round from +z toward +x, `el` degrees up. */
inline V3 aim(float az, float el) { return {sinf(rad(az)) * cosf(rad(el)), sinf(rad(el)), cosf(rad(az)) * cosf(rad(el))}; }

/** Rotation, scale and move. Columns are the images of x, y and z. */
struct Xf {
  V3 X{1, 0, 0}, Y{0, 1, 0}, Z{0, 0, 1}, T{0, 0, 0};
  V3 pt(V3 p) const { return X * p.x + Y * p.y + Z * p.z + T; }
  V3 vec(V3 p) const { return X * p.x + Y * p.y + Z * p.z; }
  V3 nrm(V3 n) const { return norm(X * (n.x / max(dot(X, X), 1e-20f)) + Y * (n.y / max(dot(Y, Y), 1e-20f)) + Z * (n.z / max(dot(Z, Z), 1e-20f))); }
  /** Inverse of `pt`, for transforms whose columns are at right angles. */
  V3 inv(V3 p) const { V3 q = p - T; return {dot(q, X) / dot(X, X), dot(q, Y) / dot(Y, Y), dot(q, Z) / dot(Z, Z)}; }
  Xf operator*(const Xf& b) const { return {vec(b.X), vec(b.Y), vec(b.Z), pt(b.T)}; }
};
inline Xf Tr(V3 t) { Xf r; r.T = t; return r; }
inline Xf Tr(float x, float y, float z) { return Tr(V3{x, y, z}); }
inline Xf Sc(float x, float y, float z) { Xf r; r.X.x = x; r.Y.y = y; r.Z.z = z; return r; }
inline Xf Sc(float s) { return Sc(s, s, s); }
inline Xf Rx(float a) { float c = cosf(a), s = sinf(a); Xf r; r.Y = {0, c, s}; r.Z = {0, -s, c}; return r; }
inline Xf Ry(float a) { float c = cosf(a), s = sinf(a); Xf r; r.X = {c, 0, -s}; r.Z = {s, 0, c}; return r; }
inline Xf Rz(float a) { float c = cosf(a), s = sinf(a); Xf r; r.X = {c, s, 0}; r.Y = {-s, c, 0}; return r; }
inline Xf Turn(V3 axis, float a) {  // about any axis
  V3 k = norm(axis); float c = cosf(a), s = sinf(a);
  auto f = [&](V3 v) { return v * c + cross(k, v) * s + k * (dot(k, v) * (1 - c)); };
  Xf r; r.X = f({1, 0, 0}); r.Y = f({0, 1, 0}); r.Z = f({0, 0, 1}); return r;
}

// ---- repeatable randomness ----
inline uint32_t hu(uint32_t x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
inline uint32_t hu(uint32_t a, uint32_t b) { return hu(a * 0x9E3779B9u + hu(b)); }
inline uint32_t hu(uint32_t a, uint32_t b, uint32_t c) { return hu(hu(a, b), c); }
inline float hf(uint32_t x) { return (hu(x) >> 8) * (1.f / 16777216.f); }
inline float hf(uint32_t a, uint32_t b) { return (hu(a, b) >> 8) * (1.f / 16777216.f); }
inline float hf(uint32_t a, uint32_t b, uint32_t c) { return (hu(a, b, c) >> 8) * (1.f / 16777216.f); }
inline V3 hv(uint32_t a, uint32_t b = 0) { uint32_t h = hu(a, b); return {hf(h), hf(h + 1), hf(h + 2)}; }

inline uint32_t cell3(int x, int y, int z) {
  uint32_t n = (uint32_t)x * 73856093u ^ (uint32_t)y * 19349663u ^ (uint32_t)z * 83492791u;
  n ^= n >> 15; n *= 0x2c1b3c6du; n ^= n >> 12; n *= 0x297a2d39u; return n ^ (n >> 15);
}
/** Gradient noise, about -1..1, zero at whole numbers. */
inline float gnoise(V3 p) {
  float fx = floorf(p.x), fy = floorf(p.y), fz = floorf(p.z);
  int ix = (int)fx, iy = (int)fy, iz = (int)fz;
  float x = p.x - fx, y = p.y - fy, z = p.z - fz;
  float u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
#ifdef __AVX2__  // the same sums as below, but all eight corners in one go: corner k is (k & 1, k >> 1 & 1, k >> 2)
  auto all = [](uint32_t i) { return _mm256_set1_epi32((int)i); };
  const __m256i A = _mm256_setr_epi32(0, -1, 0, -1, 0, -1, 0, -1), B = _mm256_setr_epi32(0, 0, -1, -1, 0, 0, -1, -1), C = _mm256_setr_epi32(0, 0, 0, 0, -1, -1, -1, -1);
  __m256i n = _mm256_xor_si256(_mm256_xor_si256(_mm256_add_epi32(all((uint32_t)ix * 73856093u), _mm256_and_si256(A, all(73856093u))), _mm256_add_epi32(all((uint32_t)iy * 19349663u), _mm256_and_si256(B, all(19349663u)))), _mm256_add_epi32(all((uint32_t)iz * 83492791u), _mm256_and_si256(C, all(83492791u))));
  n = _mm256_mullo_epi32(_mm256_xor_si256(n, _mm256_srli_epi32(n, 15)), all(0x2c1b3c6du)); n = _mm256_mullo_epi32(_mm256_xor_si256(n, _mm256_srli_epi32(n, 12)), all(0x297a2d39u)); n = _mm256_xor_si256(n, _mm256_srli_epi32(n, 15));
  const __m256 one = _mm256_set1_ps(1), sign = _mm256_set1_ps(-0.f); auto off = [&](float c, __m256i corner) { return _mm256_sub_ps(_mm256_set1_ps(c), _mm256_and_ps(_mm256_castsi256_ps(corner), one)); };
  __m256 X = off(x, A), Y = off(y, B), Z = off(z, C), h16 = _mm256_castsi256_ps(n), h8 = _mm256_castsi256_ps(_mm256_slli_epi32(n, 1));
  __m256 p1 = _mm256_blendv_ps(X, Y, _mm256_andnot_ps(h8, h16)), p2 = _mm256_blendv_ps(_mm256_blendv_ps(Y, X, h16), Z, h8);
  p1 = _mm256_xor_ps(p1, _mm256_and_ps(_mm256_castsi256_ps(_mm256_slli_epi32(n, 4)), sign)); p2 = _mm256_xor_ps(p2, _mm256_and_ps(_mm256_castsi256_ps(_mm256_slli_epi32(n, 3)), sign));
  __m256 g = _mm256_add_ps(p1, p2), g0 = _mm256_shuffle_ps(g, g, _MM_SHUFFLE(2, 0, 2, 0)), g1 = _mm256_shuffle_ps(g, g, _MM_SHUFFLE(3, 1, 3, 1)), m = _mm256_add_ps(g0, _mm256_mul_ps(_mm256_sub_ps(g1, g0), _mm256_set1_ps(u)));
  __m128 q = _mm_unpacklo_ps(_mm256_castps256_ps128(m), _mm256_extractf128_ps(m, 1)), t = _mm_add_ps(q, _mm_mul_ps(_mm_sub_ps(_mm_movehl_ps(q, q), q), _mm_set1_ps(v)));
  return mix(_mm_cvtss_f32(t), _mm_cvtss_f32(_mm_movehdup_ps(t)), w);
#else
  auto g = [&](int a, int b, int c) {
    uint32_t h = cell3(ix + a, iy + b, iz + c) >> 27; float X = x - a, Y = y - b, Z = z - c;
    float p1 = h & 16 ? Y : X, p2 = h & 8 ? Z : (h & 16 ? X : Y);
    if ((h & 24) == 24) { p1 = X; }
    return ((h & 1) ? -p1 : p1) + ((h & 2) ? -p2 : p2);
  };
  return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w);
#endif
}
/** Value noise, 0..1. */
inline float vnoise(V3 p) {
  float fx = floorf(p.x), fy = floorf(p.y), fz = floorf(p.z);
  int ix = (int)fx, iy = (int)fy, iz = (int)fz;
  float x = p.x - fx, y = p.y - fy, z = p.z - fz;
  x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z);
  auto h = [&](int a, int b, int c) { return (cell3(ix + a, iy + b, iz + c) >> 8) * (1.f / 16777216.f); };
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), x), mix(h(0, 1, 0), h(1, 1, 0), x), y), mix(mix(h(0, 0, 1), h(1, 0, 1), x), mix(h(0, 1, 1), h(1, 1, 1), x), y), z);
}
inline float fbm(V3 p, int octaves) {  // about -1..1
  float a = .5f, s = 0;
  for (int i = 0; i < octaves; i++) { s += a * gnoise(p); a *= .5f; p = p * 2.03f + V3{17.1f, 9.2f, 5.7f}; }
  return s;
}

// ---- threads ----
inline int cores() { static int n = getenv("LENS_THREADS") ? atoi(getenv("LENS_THREADS")) : max(1u, std::thread::hardware_concurrency()); return n; }
template <class F> void parfor(int n, F f, int grain = 1) {
  int T = min(cores(), max(1, n)); std::atomic<int> k{0}; vector<std::thread> th;
  auto work = [&] { for (;;) { int i = k.fetch_add(grain); if (i >= n) break; for (int j = i; j < min(n, i + grain); j++) f(j); } };
  for (int t = 1; t < T; t++) th.emplace_back(work);
  work(); for (auto& t : th) t.join();
}
inline double now() { return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count(); }
struct Clock { double t = now(); void say(const char* what) { double n = now(); fprintf(stderr, "  %-28s %6.2f s\n", what, n - t); t = n; } };
[[noreturn]] inline void die(const string& why) { fprintf(stderr, "lens: %s\n", why.c_str()); exit(1); }

// ---- easing ----
inline float ease(float x) { x = sat(x); return x * x * (3 - 2 * x); }
inline float easeIn(float x, float p = 2) { return powf(sat(x), p); }
inline float easeOut(float x, float p = 2) { return 1 - powf(1 - sat(x), p); }
inline float ramp(float t, float a, float b) { return ease((t - a) / (b - a)); }
