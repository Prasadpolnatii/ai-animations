// Small maths, random numbers, noise, elevation and a triangle builder.
#pragma once
#include <embree4/rtcore.h>
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <thread>
#include <vector>
using std::max; using std::min; using std::vector;
constexpr float PI = 3.14159265f;
struct V { float x = 0, y = 0, z = 0; };
inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
inline V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
inline V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline float len(V a) { return std::sqrt(dot(a, a)); }
inline V norm(V a) { return a * (1.f / max(1e-9f, len(a))); }
inline V mix(V a, V b, float t) { return a * (1 - t) + b * t; }
inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
inline float sat(float x) { return min(1.f, max(0.f, x)); }
inline float sstep(float a, float b, float x) { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); }
struct Rng { uint64_t s; explicit Rng(uint64_t q) : s(q * 0x9E3779B97F4A7C15ull + 0x1234567ull) { u(); u(); } uint32_t u() { s ^= s >> 12; s ^= s << 25; s ^= s >> 27; return uint32_t((s * 2685821657736338717ull) >> 32); } float f() { return (u() >> 8) * (1.f / 16777216.f); } float r(float a, float b) { return a + (b - a) * f(); } };
inline uint32_t hashi(int x, int y, int z) { uint32_t h = uint32_t(x) * 374761393u + uint32_t(y) * 668265263u + uint32_t(z) * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; return h ^ (h >> 16); }
inline float h3(int x, int y, int z) { return (hashi(x, y, z) & 0xffffff) / 16777216.f; }
inline float noise(V p) { int x = (int)std::floor(p.x), y = (int)std::floor(p.y), z = (int)std::floor(p.z); float a = p.x - x, b = p.y - y, c = p.z - z; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
	auto L = [&](int k) { return mixf(mixf(h3(x, y, z + k), h3(x + 1, y, z + k), a), mixf(h3(x, y + 1, z + k), h3(x + 1, y + 1, z + k), a), b); }; return mixf(L(0), L(1), c); }
inline V gnoise(V p) { // analytic gradient of noise()
	int x = (int)std::floor(p.x), y = (int)std::floor(p.y), z = (int)std::floor(p.z); float a = p.x - x, b = p.y - y, c = p.z - z, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), w = c * c * (3 - 2 * c), du = 6 * a * (1 - a), dv = 6 * b * (1 - b), dw = 6 * c * (1 - c); float h[8]; for (int i = 0; i < 8; i++) h[i] = h3(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2)); float x00 = mixf(h[0], h[1], u), x10 = mixf(h[2], h[3], u), x01 = mixf(h[4], h[5], u), x11 = mixf(h[6], h[7], u), y0 = mixf(x00, x10, v), y1 = mixf(x01, x11, v);
	return {du * mixf(mixf(h[1] - h[0], h[3] - h[2], v), mixf(h[5] - h[4], h[7] - h[6], v), w), dv * mixf(x10 - x00, x11 - x01, w), dw * (y1 - y0)}; }
inline float fbm(V p, int o = 4) { static const float nr[9] = {1, 2.f, 1.3333334f, 1.1428572f, 1.0666667f, 1.0322581f, 1.0158731f, 1.0078741f, 1.0039216f}; float s = 0, a = .5f; for (int i = 0; i < o; i++) { s += a * noise(p); p = p * 2.03f + V{17.1f, 9.2f, 3.7f}; a *= .5f; } return s * nr[o]; }

struct Dem { float x0 = 0, y0 = 0, d = 1; int w = 0, h = 0; vector<float> a;
	void load(const std::string &f) { FILE *p = fopen(f.c_str(), "rb"); if (!p) { perror(f.c_str()); exit(1); } float q[5]; if (fread(q, 4, 5, p) != 5) exit(1); x0 = q[0]; y0 = q[1]; w = (int)q[2]; h = (int)q[3]; d = q[4]; a.resize(size_t(w) * h); if (fread(a.data(), 4, a.size(), p) != a.size()) exit(1); fclose(p); }
	float px(int x, int y) const { return a[size_t(min(h - 1, max(0, y))) * w + min(w - 1, max(0, x))]; }
	float at(float x, float y) const { float u = (x - x0) / d + w * .5f - .5f, v = (y - y0) / d + h * .5f - .5f; int i = (int)std::floor(u), j = (int)std::floor(v); u -= i; v -= j;
		auto c = [](float p0, float p1, float p2, float p3, float t) { return p1 + .5f * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); }; float r[4]; for (int k = -1; k < 3; k++) r[k + 1] = c(px(i - 1, j + k), px(i, j + k), px(i + 1, j + k), px(i + 2, j + k), u); return c(r[0], r[1], r[2], r[3], v); } };

enum Mat : uint16_t { ASHLAR, PLASTER, ROOF, EARTH, PAVING, GOLD, MARBLE, WOOD, LEAF, CLOTH, SKIN, DARK, TILE, WATER, BARK, BRONZE, SMOKE, BLOCK, FLESH, EYE, HAIR, LEATHER, LIMESTONE };
struct V4 { float x, y, z, r; };
struct Tri { uint32_t a, b, c; };
struct Mesh { vector<V> p, n; vector<Tri> t; vector<uint16_t> m; vector<V> c;   // c: base colour per triangle
	vector<V> vc, hc; vector<V4> hp; vector<uint32_t> hi; // people: colour per vertex; hair strands as points (with radius), segment starts and colours
	uint32_t add(V q, V k) { p.push_back(q); n.push_back(k); return uint32_t(p.size() - 1); }
	void tri(uint32_t a, uint32_t b, uint32_t d, Mat k, V col) { t.push_back({a, b, d}); m.push_back(k); c.push_back(col); }
	void quad(V a, V b, V d, V e, Mat k, V col) { V q = norm(cross(b - a, d - a)); uint32_t i = add(a, q); add(b, q); add(d, q); add(e, q); tri(i, i + 1, i + 2, k, col); tri(i, i + 2, i + 3, k, col); }
	void face3(V a, V b, V d, Mat k, V col) { V q = norm(cross(b - a, d - a)); uint32_t i = add(a, q); add(b, q); add(d, q); tri(i, i + 1, i + 2, k, col); } };
struct Fr { V o{0, 0, 0}; float c = 1, s = 0; Fr() {} Fr(V q, float ang) : o(q), c(std::cos(ang)), s(std::sin(ang)) {} V operator()(float u, float v, float z) const { return {o.x + u * c - v * s, o.y + u * s + v * c, o.z + z}; }
	Fr at(float u, float v, float z, float ang = 0) const { V q = (*this)(u, v, z); Fr f; f.o = q; float ca = std::cos(ang), sa = std::sin(ang); f.c = c * ca - s * sa; f.s = s * ca + c * sa; return f; } };
// box in a frame: u0..u1, v0..v1, z0..z1
inline void box(Mesh &M, const Fr &f, float u0, float u1, float v0, float v1, float z0, float z1, Mat side, V col, int top = -1, V tc = {-1, 0, 0}, bool bottom = false) {
	V a = f(u0, v0, z0), b = f(u1, v0, z0), c = f(u1, v1, z0), d = f(u0, v1, z0), up{0, 0, z1 - z0}; Mat T = top < 0 ? side : Mat(top); V k = tc.x < 0 ? col : tc;
	M.quad(a, b, b + up, a + up, side, col); M.quad(b, c, c + up, b + up, side, col); M.quad(c, d, d + up, c + up, side, col); M.quad(d, a, a + up, d + up, side, col); M.quad(a + up, b + up, c + up, d + up, T, k); if (bottom) M.quad(d, c, b, a, side, col); }
// solid of revolution (r, z) with smooth normals
inline void lathe(Mesh &M, const Fr &f, float u, float v, const vector<std::pair<float, float>> &pr, int N, Mat k, V col, float ey = 1, float fold = 0, float ph = 0) {
	int K = (int)pr.size(); uint32_t b = (uint32_t)M.p.size();
	for (int i = 0; i < K; i++) for (int j = 0; j <= N; j++) { float t = 2 * PI * j / N, r = pr[i].first * (1 + fold * std::sin(7 * t + ph) * (1 - float(i) / K)); int i0 = max(0, i - 1), i1 = min(K - 1, i + 1); float dr = pr[i1].first - pr[i0].first, dz = pr[i1].second - pr[i0].second; V q = f(u + r * std::cos(t), v + r * ey * std::sin(t), pr[i].second), e = f(u + std::cos(t) * dz, v + std::sin(t) * dz, -dr) - f(u, v, 0); M.add(q, norm(e)); }
	for (int i = 0; i + 1 < K; i++) for (int j = 0; j < N; j++) { uint32_t a = b + i * (N + 1) + j, c = a + N + 1; M.tri(a, a + 1, c + 1, k, col); M.tri(a, c + 1, c, k, col); } }
// a person built by cast/figure.py: float16 normals and colours to keep the files small
#include <immintrin.h>
inline Mesh loadPerson(const std::string &fn) { Mesh M; FILE *f = fopen(fn.c_str(), "rb"); if (!f) { perror(fn.c_str()); exit(1); } uint32_t h[6]; auto rd = [&](void *p, size_t n) { if (fread(p, 1, n, f) != n) { fprintf(stderr, "short file %s\n", fn.c_str()); exit(1); } }; rd(h, 24); auto half = [&](vector<V> &o, size_t n) { vector<uint16_t> q(n * 3); rd(q.data(), n * 6); o.resize(n); for (size_t i = 0; i < n; i++) o[i] = {_cvtsh_ss(q[i * 3]), _cvtsh_ss(q[i * 3 + 1]), _cvtsh_ss(q[i * 3 + 2])}; };
	M.p.resize(h[1]); rd(M.p.data(), h[1] * sizeof(V)); half(M.n, h[1]); half(M.vc, h[1]); M.t.resize(h[2]); rd(M.t.data(), h[2] * sizeof(Tri)); M.m.resize(h[2]); rd(M.m.data(), h[2] * 2); half(M.c, h[2]); const uint32_t S = h[3], K = h[4]; M.hp.resize(size_t(S) * K); rd(M.hp.data(), M.hp.size() * 16); vector<V> sc; half(sc, S); fclose(f);
	for (uint32_t s = 0; s < S; s++) for (uint32_t k = 0; k + 1 < K; k++) { M.hi.push_back(s * K + k); M.hc.push_back(sc[s]); } return M; }
