// The throw: two dice fall on the board, bounce and come to rest. Worked out once with real mechanics and stored, so that every
// computer that draws a part of the film shows the same throw.
//   g++ -O2 -std=c++20 -o /tmp/dice assets/dice.cpp -lpthread && /tmp/dice assets/dice.f32
// -> 2 dice x 481 moments (120 a second, 4 s) x (x, y, z, turning as w x y z)
// The first die has to stop with its single pip facing the camera (+z): that pip is the door to the next scene.
#include <atomic>
#include <cmath>
#include <cstdio>
#include <functional>
#include <mutex>
#include <random>
#include <thread>
#include <vector>
struct V { double x = 0, y = 0, z = 0; }; V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; } V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; } V operator*(V a, double s) { return {a.x * s, a.y * s, a.z * s}; }
double dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; } V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; } double len(V a) { return std::sqrt(dot(a, a)); }
struct Q { double w = 1, x = 0, y = 0, z = 0; }; Q mul(Q a, Q b) { return {a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w}; }
Q unit(Q q) { double n = std::sqrt(q.w * q.w + q.x * q.x + q.y * q.y + q.z * q.z); return {q.w / n, q.x / n, q.y / n, q.z / n}; } V rot(Q q, V v) { V u{q.x, q.y, q.z}; V t = cross(u, v) * 2; return v + t * q.w + cross(u, t); }
const double H = 3.6, R = .16 * 3.6, G = 44, DT = 1. / 1920; const int N = 16, M = 481;
struct Hit { double t, v; V p; }; struct Throw { std::vector<V> p; std::vector<Q> q; std::vector<Hit> hits; double left = 0, rest = 0; };
Throw toss(unsigned seed, double y, double side, double spin) {
  std::mt19937_64 g(seed * 7919u + 13); auto u = [&](double a, double b) { return a + (b - a) * (g() >> 11) * (1. / 9007199254740992.); }; auto n = [&] { return std::sqrt(-2 * std::log(u(1e-9, 1))) * std::cos(u(0, 6.283185307)); };
  Throw o; V p{0, y, 0}, v{side * u(.7, 1.4), -17, 0}, w{n() * spin, n() * spin, n() * spin}; Q q = unit({n(), n(), n(), n()}); const double I = 2. / 3 * H * H, c = H - R;
  for (int m = 0; m < M; m++) { o.p.push_back(p); o.q.push_back(q);
    for (int s = 0; s < N; s++) { v.y -= G * DT; p = p + v * DT; Q d = mul({0, w.x, w.y, w.z}, q); q = unit({q.w + .5 * DT * d.w, q.x + .5 * DT * d.x, q.y + .5 * DT * d.y, q.z + .5 * DT * d.z}); if (p.y > H * 1.8) continue; V r[8]; double deep = 0; for (int k = 0; k < 8; k++) { r[k] = rot(q, {k & 1 ? c : -c, k & 2 ? c : -c, k & 4 ? c : -c}); deep = std::min(deep, p.y + r[k].y - R); } if (deep >= 0) continue; bool said = false;
      for (int k = 0; k < 8; k++) { if (p.y + r[k].y - R >= 0) continue; V a = r[k] - V{0, R, 0}, e = v + cross(w, a); if (e.y >= 0) continue; double b = e.y < -4 ? .40 : 0; V an = cross(a, {0, 1, 0}); double jn = -(1 + b) * e.y / (1 + dot(an, an) / I); V t{e.x, 0, e.z}, j{0, jn, 0}; double sl = len(t); if (sl > 1e-6) { t = t * (-1 / sl); V at = cross(a, t); j = j + t * std::min(.42 * jn, sl / (1 + dot(at, at) / I)); } v = v + j; w = w + cross(a, j) * (1 / I); if (e.y < -9 && !said && (o.hits.empty() || m / 120. - o.hits.back().t > .06)) { o.hits.push_back({m / 120. + s * DT, -e.y, p}); said = true; } }
      p.y -= deep * .35; v = v * .9994; w = w * .9990; } }
  o.left = len(v) + len(w); for (int m = 1; m < M; m++) if (len(o.p[m] - o.p[m - 1]) > .012) o.rest = m / 120.; return o; }
void turn(Throw& o, double a) { Q t{std::cos(a / 2), 0, std::sin(a / 2), 0}; for (int m = 0; m < M; m++) { o.p[m] = rot(t, o.p[m]); o.q[m] = mul(t, o.q[m]); } for (auto& h : o.hits) h.p = rot(t, h.p); }
int main(int c, char** v) {
  std::mutex lock; auto search = [&](std::function<double(Throw&, unsigned)> judge, double y, double side, double spin, int tries) { Throw best; double top = -1e9; unsigned which = 0; std::atomic<unsigned> k{0}, settled{0}; auto work = [&] { for (;;) { unsigned s = k++; if (s >= (unsigned)tries) return; Throw o = toss(s, y, side, spin); if (o.left > .08 || o.hits.empty()) continue; settled++; double q = judge(o, s); if (q < -1e8) continue; std::lock_guard<std::mutex> g(lock); if (q > top || (q == top && s < which)) { top = q; best = o; which = s; } } }; std::vector<std::thread> th; for (unsigned i = 0; i < std::thread::hardware_concurrency(); i++) th.emplace_back(work); for (auto& t : th) t.join(); printf("%u of %d came to rest; best throw %u, score %.2f\n", settled.load(), tries, which, top); fflush(stdout); if (best.p.empty()) exit(1); return best; };
  Throw a = search([](Throw& o, unsigned) { V f = rot(o.q[M - 1], {0, 0, 1}); if (std::fabs(f.y) > .05) return -1e9; turn(o, -std::atan2(f.x, f.z)); int k = o.hits[0].t * 120; V way = o.p[M - 1] - o.p[k]; double high = 0; for (int m = k + 12; m < M; m++) high = std::max(high, o.p[m].y); if (way.z < 4 || std::fabs(way.x) > 12 || o.rest > 3.25 || o.rest < 2.0 || high < 7) return -1e9; return way.z * .15 + std::min(high, 14.) * .2 - std::fabs(way.x) * .1 - std::fabs(o.rest - 2.75) * 3 + o.hits.size() * .3; }, 64, 8, 6.5, 30000);
  auto to = [](Throw& o, V d) { d.y = 0; for (auto& p : o.p) p = p + d; for (auto& h : o.hits) h.p = h.p + d; }; to(a, V{36, 0, -56} - a.p[M - 1]);
  // the second die starts beside the first, flies with it, and never touches it
  auto apart = [&](const Throw& o, V d) { double near = 1e9; for (int m = 0; m < M; m += 3) near = std::min(near, len(a.p[m] - (o.p[m] + d))); return near; };
  Throw b = search([&](Throw& o, unsigned) { double top = -1e9, bestA = 0; V bestD; int k = o.hits[0].t * 120; double high = 0; for (int m = k + 12; m < M; m++) high = std::max(high, o.p[m].y); if (o.rest > 3.4 || high < 8) return -1e9;
    for (int r = 0; r < 48; r++) { Throw t = o; double ang = r * 6.283185307 / 48; turn(t, ang); for (int q = 0; q < 12; q++) { double e = q * 6.283185307 / 12; V d = a.p[0] + V{std::cos(e), 0, std::sin(e)} * 13.5 - t.p[0]; d.y = 0; V end = t.p[M - 1] + d; double gap = len(V{end.x - 36, 0, end.z + 56}); if (gap < 12 || gap > 24 || end.x < 6 || end.x > 66 || end.z > -40 || std::fabs(end.x - 36) < 7) continue; double n = apart(t, d); if (n < 8.6) continue; double sc = 6 - std::fabs(gap - 15) * .1 + std::min(high, 13.) * .15 - std::fabs(o.rest - 2.9); if (sc > top) { top = sc; bestA = ang; bestD = d; } } }
    if (top < -1e8) return -1e9; turn(o, bestA); to(o, bestD); return top; }, 68.5, 6, 6.0, 9000);
  double near = apart(b, {});
  FILE* f = fopen(v[1], "wb"); (void)c; for (Throw* o : {&a, &b}) for (int m = 0; m < M; m++) { float r[7] = {(float)o->p[m].x, (float)o->p[m].y, (float)o->p[m].z, (float)o->q[m].w, (float)o->q[m].x, (float)o->q[m].y, (float)o->q[m].z}; fwrite(r, 4, 7, f); } fclose(f);
  for (Throw* o : {&a, &b}) { printf("starts %.1f %.1f %.1f, rests at %.2f s in %.1f %.1f; hits:", o->p[0].x, o->p[0].y, o->p[0].z, o->rest, o->p[M - 1].x, o->p[M - 1].z); for (auto& h : o->hits) printf(" {%.3f, %.1f, %.1f, %.0f}", h.t, h.p.x, h.p.z, h.v); printf("\n"); } printf("closest to each other %.1f (a die is 7.2 wide)\n", near); }
