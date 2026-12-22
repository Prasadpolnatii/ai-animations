// The shadow theatre: everything the letters "cast", drawn in the plane they stand in.
// Coordinates: x as in the logo, y up from the floor. Output is transmitted light (1 = unshadowed).
#pragma once
#include <algorithm>
#include <cmath>
#include <fstream>
#include <map>
#include <string>
#include <vector>

using std::vector;
constexpr float PI = 3.14159265f, GROUND = 1196;

/// Beats in seconds. render.sh repeats them for the sound.
namespace at {
constexpr float ignite = .45f, squeeze = 2.75f, join = 3.25f, circuit = 3.35f, toSea = 5.35f, sea = 5.55f, whale = 6.35f, toRig = 8.75f, rig = 9.0f,
                spin = 10.0f, strike = 11.55f, launch = 11.9f, dock = 13.35f, end = 16.0f;
}

struct P { float x, y; };
struct RGB { float r = 0, g = 0, b = 0; };
inline RGB operator+(RGB a, RGB b) { return {a.r + b.r, a.g + b.g, a.b + b.b}; }
inline RGB operator*(RGB a, RGB b) { return {a.r * b.r, a.g * b.g, a.b * b.b}; }
inline RGB operator*(RGB a, float k) { return {a.r * k, a.g * k, a.b * k}; }
constexpr RGB hex(int h) { return {(h >> 16 & 255) / 255.f, (h >> 8 & 255) / 255.f, (h & 255) / 255.f}; }
constexpr RGB INFY = hex(0x0177BD), NAVY = hex(0x0B2443), GOLD = hex(0xF0A300);

inline float clamp(float x, float a = 0, float b = 1) { return std::min(b, std::max(a, x)); }
inline float mix(float a, float b, float t) { return a + (b - a) * t; }
inline RGB mix(RGB a, RGB b, float t) { return a * (1 - t) + b * t; }
inline float ease(float a, float b, float t) { float x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }
inline float outE(float a, float b, float t) { float x = 1 - clamp((t - a) / (b - a)); return 1 - x * x * x; }
inline float spring(float t, float w = 13, float d = 6) { return t <= 0 ? 0 : 1 - std::exp(-d * t) * std::cos(w * t); }
inline float hash(int n) { float x = std::sin(n * 127.1f + 11.7f) * 43758.547f; return x - std::floor(x); }

using Poly = vector<P>;
using Shape = vector<Poly>;
inline std::map<std::string, Shape> G;  // glyph outlines, y up

inline Poly wound(Poly p) { float a = 0; for (size_t i = 0; i < p.size(); i++) { P q = p[i], r = p[(i + 1) % p.size()]; a += q.x * r.y - r.x * q.y; } if (a < 0) std::reverse(p.begin(), p.end()); return p; }
inline Poly oval(P c, float rx, float ry, int n = 40) { Poly o; for (int i = 0; i < n; i++) o.push_back({c.x + rx * std::cos(i * 2 * PI / n), c.y + ry * std::sin(i * 2 * PI / n)}); return o; }
inline Poly rect(float x0, float y0, float x1, float y1) { return wound({{x0, y0}, {x1, y0}, {x1, y1}, {x0, y1}}); }
inline void hole(Shape& s, Poly p) { p = wound(p); std::reverse(p.begin(), p.end()); s.push_back(p); }
inline void ring(Shape& s, P c, float r, float w) { s.push_back(oval(c, r, r)); hole(s, oval(c, r - w, r - w)); }
inline void stroke(Shape& s, const Poly& p, float w) {
  for (size_t i = 1; i < p.size(); i++) {
    float dx = p[i].x - p[i - 1].x, dy = p[i].y - p[i - 1].y, l = std::hypot(dx, dy); if (l < .01f) continue; float nx = -dy / l * w / 2, ny = dx / l * w / 2;
    s.push_back(wound({{p[i - 1].x + nx, p[i - 1].y + ny}, {p[i].x + nx, p[i].y + ny}, {p[i].x - nx, p[i].y - ny}, {p[i - 1].x - nx, p[i - 1].y - ny}}));
    auto gap = [&](P e) { return std::hypot(p[i - 1].x - e.x, p[i - 1].y - e.y); };
    if (i > 1 && std::min(gap(p[0]), gap(p.back())) > w * .5f) s.push_back(oval(p[i - 1], w / 2, w / 2, 20));
  }
}
inline Poly prefix(const Poly& p, float k) {
  float L = 0; for (size_t i = 1; i < p.size(); i++) L += std::hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
  float left = L * k; Poly o{p[0]};
  for (size_t i = 1; i < p.size() && left > 0; i++) { float d = std::hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y), q = d > 0 ? std::min(1.f, left / d) : 1; o.push_back({mix(p[i - 1].x, p[i].x, q), mix(p[i - 1].y, p[i].y, q)}); left -= d; }
  return o;
}
inline Poly bez(std::initializer_list<P> c) {
  vector<P> v(c); Poly o{v[0]};
  for (size_t i = 0; i + 3 < v.size(); i += 3) for (int j = 1; j <= 14; j++) { float t = j / 14.f, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t; o.push_back({a * v[i].x + b * v[i + 1].x + d * v[i + 2].x + e * v[i + 3].x, a * v[i].y + b * v[i + 1].y + d * v[i + 2].y + e * v[i + 3].y}); }
  return o;
}

/// Exact-area polygon coverage.
struct Raster {
  int w, h; vector<float> a; int y0, y1;
  Raster(int W, int H) : w(W), h(H), a(size_t(W + 2) * H), y0(H), y1(0) {}
  void clear() { if (y1 > y0) std::fill(a.begin() + size_t(y0) * (w + 2), a.begin() + size_t(y1) * (w + 2), 0.f); y0 = h; y1 = 0; }
  void edge(P p, P q) {
    if (p.y == q.y) return; float dir = 1; if (p.y > q.y) { std::swap(p, q); dir = -1; }
    if (q.y <= 0 || p.y >= h) return; float k = (q.x - p.x) / (q.y - p.y), x = p.x; if (p.y < 0) { x -= p.y * k; p.y = 0; }
    int e = std::min(h, int(std::ceil(q.y))); y0 = std::min(y0, int(p.y)); y1 = std::max(y1, e);
    for (int y = int(p.y); y < e; y++) {
      float* row = &a[size_t(y) * (w + 2)]; float dy = std::min(float(y + 1), q.y) - std::max(float(y), p.y), xn = x + k * dy, d = dy * dir;
      float l = clamp(std::min(x, xn), 0, w), r = clamp(std::max(x, xn), 0, w), lf = std::floor(l); int li = int(lf), ri = int(std::ceil(r));
      if (ri <= li + 1) { float m = .5f * (l + r) - lf; row[li] += d - d * m; row[li + 1] += d * m; }
      else {
        float s = 1 / (r - l), f0 = l - lf, a0 = .5f * s * (1 - f0) * (1 - f0), f1 = r - ri + 1, am = .5f * s * f1 * f1; row[li] += d * a0;
        if (ri == li + 2) row[li + 1] += d * (1 - a0 - am);
        else { float a1 = s * (1.5f - f0); row[li + 1] += d * (a1 - a0); for (int i = li + 2; i < ri - 1; i++) row[i] += d * s; row[ri - 1] += d * (1 - (a1 + (ri - li - 3) * s) - am); }
        row[ri] += d * am;
      }
      x = xn;
    }
  }
};

/// How upright each letter stands (0 = lying on the floor, 1 = upright). They flip up as the light reaches them.
inline float standing(const std::string& g, float t) {
  static const std::map<std::string, float> up{{"I", -9}, {"n", -9}, {"fy", -9}, {"S", at::toSea + .02f}, {"e", at::toSea + .16f}, {"a", at::toSea + .30f}, {"d", at::toRig - .10f}, {"r", at::toRig + .02f}, {"i", at::toRig + .14f}, {"l1", at::toRig + .26f}, {"l2", at::toRig + .38f}};
  auto it = up.find(g); return it == up.end() ? 1 : spring(t - it->second, 11, 5);
}

struct Art {
  static constexpr int X0 = -700, W = 3500, H = 900;
  static constexpr float SIG[4] = {0, 2, 5, 11};
  vector<RGB> level[4]; Raster R{W, H}; float tnow = 0;
  Art() { for (auto& l : level) l.resize(size_t(W) * H); }

  template <class F> void paint(const Shape& s, F col, float alpha = 1) {
    if (alpha < .004f) return; R.clear(); for (auto& q : s) for (size_t i = 0; i < q.size(); i++) { P a = q[i], b = q[(i + 1) % q.size()]; R.edge({a.x - X0, a.y}, {b.x - X0, b.y}); }
    for (int y = R.y0; y < R.y1; y++) { float sum = 0, *row = &R.a[size_t(y) * (W + 2)]; RGB* o = &level[0][size_t(y) * W]; for (int x = 0; x < W; x++) { sum += row[x]; float k = std::min(1.f, std::fabs(sum)) * alpha; if (k > .003f) o[x] = mix(o[x], col(x + X0 + .5f, y + .5f, o[x]), k); } }
  }
  void fill(const Shape& s, RGB c, float a = 1) { paint(s, [c](float, float, RGB) { return c; }, a); }
  void light(const Shape& s, RGB c, float a = 1) { fill(s, c, a); }

  static Shape place(const Shape& g, float sy, float dx = 0, float px = 0, float sx = 1, float lean = 0) { Shape o = g; for (auto& q : o) for (auto& v : q) { v.y *= sy; v.x = px + (v.x - px) * sx + dx + lean * v.y; } return o; }

  static float waterline(float x, float t) {
    float up = outE(at::sea, at::sea + 1.1f, t - std::fabs(x - 900) * .0004f), side = ease(380, 760, x), calm = 1 - .25f * ease(at::toRig, at::rig + .5f, t);
    return -30 + up * side * (198 * calm + 30) + up * side * (13 * std::sin(x / 88 - t * 2.6f) + 8 * std::sin(x / 41 + t * 3.3f) + 5 * std::sin(x / 19 - t * 4.1f)) + 46 * std::exp(-std::pow((x - 620 - (t - at::sea) * 900) / 150, 2.f)) * up;
  }

  /// Whale: a spine that follows its own leap, so the body bends along the arc.
  static P leap(float s) { float q = s; return {mix(420, 1700, q), 90 + 400 * std::sin(PI * clamp(q * 1.12f - .06f, -.2f, 1.2f))}; }
  void whale(float t) {
    if (t < at::whale || t > at::whale + 2.9f) return;
    float head = mix(-.08f, 1.55f, (t - at::whale) / 2.9f); constexpr float LEN = .46f; constexpr int N = 60; Poly top, bot, sp, nr;
    for (int i = 0; i <= N; i++) {
      float u = float(i) / N, s = head - u * LEN; P a = leap(s), b = leap(s + .01f); float dx = b.x - a.x, dy = b.y - a.y, l = std::hypot(dx, dy); P n{-dy / l, dx / l}; float sw = 13 * u * u * std::sin(t * 5.5f - u * 4);
      a.x += n.x * sw; a.y += n.y * sw; sp.push_back(a); nr.push_back(n);
      float body = std::pow(std::sin(PI * std::pow(clamp(u * .985f + .012f), .55f)), .8f), up = 50 * body * (1 - .35f * u) + 5, dn = 66 * body * (1 - .55f * u) + 5; if (u > .62f && u < .72f) up += 13 * std::sin((u - .62f) / .10f * PI);
      top.push_back({a.x + n.x * up, a.y + n.y * up}); bot.push_back({a.x - n.x * dn, a.y - n.y * dn});
    }
    Poly body = top; body.insert(body.end(), bot.rbegin(), bot.rend()); Shape s{wound(body)};
    auto loc = [&](int i, float f, float up) { P a = sp[i], n = nr[i]; return P{a.x + n.y * f + n.x * up, a.y - n.x * f + n.y * up}; };  // f: towards the head
    float fl = 26 * std::sin(t * 5.5f - 4.4f);
    s.push_back(wound({loc(N, 22, 5), loc(N, -34, 30 + fl), loc(N, -92, 74 + fl), loc(N, -70, 22 + fl * .5f), loc(N, -58, 0), loc(N, -74, -26 + fl * .5f), loc(N, -88, -62 + fl), loc(N, -30, -26 + fl), loc(N, 22, -5)}));
    float fp = 18 * std::sin(t * 4); int k = N * 3 / 10; s.push_back(wound({loc(k, 34, -38), loc(k, 8, -92), loc(k, -48, -150 + fp), loc(k, -92, -176 + fp), loc(k, -76, -128 + fp), loc(k, -40, -78), loc(k, -26, -40)}));
    fill(s, NAVY * .55f);
    Shape gr; for (int j = 0; j < 5; j++) { Poly g; for (int i = 3; i < 25 - j * 2; i++) { float q = .42f + j * .12f; P c = sp[i]; g.push_back({mix(c.x, bot[i].x, q), mix(c.y, bot[i].y, q)}); } stroke(gr, g, 2.6f); }
    fill(gr, INFY, .8f); fill({oval(loc(9, 0, -8), 5, 5)}, {1.2f, 1.2f, 1.2f});
    // spray where it breaks the surface, in and out
    for (float t0 : {at::whale + .52f, at::whale + 1.95f}) {
      float q = t - t0, x = t0 < at::whale + 1 ? 640 : 1560; if (q < 0 || q > 1.2f) continue; Shape b;
      for (int i = 0; i < 46; i++) { float a = PI * (.16f + .68f * hash(i)), v = 260 + 520 * hash(i + 60), r = (3 + 9 * hash(i + 120)) * (1 - ease(.6f, 1.2f, q)); b.push_back(oval({x + 120 * (hash(i + 200) - .5f) + std::cos(a) * v * q, 170 + std::sin(a) * v * q - 640 * q * q}, r, r, 14)); }
      fill(b, INFY, .9f);
    }
  }

  void infosys(float t) {
    const Shape &I = G["I"], &n = G["n"], &fy = G["fy"]; fill(I, NAVY); fill(n, NAVY);
    if (t >= at::join) { fill(fy, NAVY); return; }
    static const Shape O = [] { Shape s{oval({688, GROUND - 1084}, 108, 117, 96)}; hole(s, oval({688, GROUND - 1084}, 74, 91, 96)); return s; }();
    static const Shape E = [] { Poly e = bez({{116, 193}, {100, 207}, {82, 213}, {64, 213}, {36, 213}, {16, 196}, {16, 170}, {16, 134}, {50, 124}, {68, 116}, {92, 106}, {114, 96}, {114, 60}, {114, 30}, {90, 14}, {60, 14}, {38, 14}, {20, 20}, {6, 34}}); Shape s; stroke(s, e, 31); return s; }();
    float u = clamp((t - at::squeeze) / (at::join - at::squeeze)), room = 1 - u * u * (2.35f * u - 1.35f), off = 461 * room, vis = ease(0, .22f, room), b = 1 + .3f * clamp(1 - room), lean = .28f * std::sin(PI * clamp(u * 1.15f - .15f)) - .1f * std::sin(PI * clamp(u * 2.2f));
    auto piece = [&](bool f, float dx, float ln) {  // the logo joins f and y; paint each side of the seam separately
      Shape s = place(fy, 1, dx, 0, 1, ln);
      paint(s, [&](float x, float y, RGB o) { float X = x - dx - ln * y, Y = GROUND - y; bool isF = Y < 955 ? X < 620 : Y < 993.5f ? X < (f ? 552 : mix(521, 533, (Y - 960) / 33)) : X < 521; return isF == f ? NAVY : o; });
    };
    piece(true, 0, 0);
    if (vis > .01f) { fill(place(O, b * vis, 0, 565, std::max(room, .02f)), NAVY); fill(place(E, b * vis, 565 + 261 * room, 0, std::max(room, .02f)), NAVY); fill(place(E, b * vis, 716 + off + 13 * room, 0, std::max(room, .02f), lean), NAVY); }
    piece(false, off, lean);
  }

  void circuit(float t) {
    float off = 1 - ease(at::sea + .3f, at::sea + 1.2f, t); if (t < at::circuit || off <= 0) return; Shape lines, pulse, chips, lit;
    constexpr int N = 24; for (int i = 0; i < N; i++) {
      float u = (i - (N - 1) / 2.f) / ((N - 1) / 2.f), x = 460 + u * 250, a = std::fabs(u), dir = u < 0 ? -1.f : 1.f, base = x < 245 ? 285 : x < 448 ? 215 : x < 605 ? 285 : 215;
      float turn = 330 + (1 - a) * 92, run = a * 330 + 10, topY = turn + run * .62f + 26 + 80 * hash(i + 5) * (1 - a * .4f); Poly p{{x, base}, {x, turn}, {x + dir * run * .62f, turn + run * .62f * .55f}, {x + dir * run, turn + run * .62f * .55f}};
      if (i % 3) p = {{x, base}, {x, turn}, {x + dir * run * .5f, turn + run * .5f}, {x + dir * run * .5f, topY}};
      float t0 = at::circuit + a * .28f + .1f * hash(i), k = outE(t0, t0 + .75f, t); if (k < .02f) continue; Poly m = prefix(p, k); stroke(lines, m, 5.5f); ring(lines, m.back(), 11 * std::min(1.f, k * 1.3f), 5);
      float q = std::fmod((t - t0) * 1.1f + hash(i + 70), 1.f); if (k > .9f) pulse.push_back(oval(prefix(p, std::max(q, .01f)).back(), 9, 9, 18));
    }
    // side buses with chips
    for (int s = -1; s <= 1; s += 2) for (int j = 0; j < 4; j++) {
      float y = 60 + j * 52, x0 = s < 0 ? 205 : 655 + j * 14, t0 = at::circuit + .12f + j * .06f, k = outE(t0, t0 + .7f, t), x1 = x0 + s * (190 + 24 * j); if (k < .02f) continue;
      Poly p{{x0, y}, {x0 + s * 70.f, y}, {x0 + s * 100.f, y + 30}, {x1, y + 30}}; stroke(lines, prefix(p, k), 5.5f); float q = std::fmod((t - t0) * 1.3f + j * .27f, 1.f); if (k > .9f) pulse.push_back(oval(prefix(p, std::max(q, .01f)).back(), 9, 9, 18));
    }
    for (int s = -1; s <= 1; s += 2) {
      float z = spring(t - at::circuit - .55f, 14, 7); if (z < .02f) continue; float cx = s < 0 ? -95 : 1010, cy = 165, r = 84 * z; Poly c = rect(cx - r, cy - r, cx + r, cy + r); chips.push_back(c); hole(chips, rect(cx - r + 13, cy - r + 13, cx + r - 13, cy + r - 13));
      for (int i = -3; i <= 3; i++) { float o = i * 22 * z; chips.push_back(rect(cx + o - 4, cy + r, cx + o + 4, cy + r + 20 * z)); chips.push_back(rect(cx + o - 4, cy - r - 20 * z, cx + o + 4, cy - r)); chips.push_back(rect(cx - r - 20 * z, cy + o - 4, cx - r, cy + o + 4)); chips.push_back(rect(cx + r, cy + o - 4, cx + r + 20 * z, cy + o + 4)); }
      for (int a = 0; a < 5; a++) for (int b = 0; b < 5; b++) if (hash(a * 7 + b * 13 + int(t * 8) * 31 + s) > .5f) (hash(a + b * 9 + int(t * 8)) > .8f ? lit : chips).push_back(rect(cx + (a - 2) * 24 * z - 8 * z, cy + (b - 2) * 24 * z - 8 * z, cx + (a - 2) * 24 * z + 8 * z, cy + (b - 2) * 24 * z + 8 * z));
    }
    fill(lines, INFY, off); fill(chips, INFY, off); fill(pulse, GOLD * 1.06f, off); fill(lit, GOLD * 1.06f, off);
  }

  void ocean(float t) {
    if (t < at::sea) return; Poly w; for (float x = X0; x <= X0 + W; x += 6) w.push_back({x, waterline(x, t)}); w.push_back({float(X0 + W), -40}); w.push_back({float(X0), -40});
    paint({w}, [&](float x, float y, RGB) {
      float d = waterline(x, t) - y, k = ease(0, 210, d), c = 0, X = x * .021f, Y = y * .034f;  // caustic web, tighter near the surface
      for (int i = 1; i < 4; i++) { float a = X + std::sin(Y * 1.1f * i + t * 1.1f + c) , b = Y + std::cos(X * .9f * i - t * .9f + c); X = a * 1.02f + .3f; Y = b; c += .33f * std::fabs(std::sin(a + b)); }
      float web = std::pow(clamp(1.04f - c * .9f), 5.f) * 2.6f; RGB base = mix({.42f, .74f, .93f}, mix(INFY, NAVY, .55f), k); base = base + RGB{.35f, .55f, .62f} * (web * (1 - .6f * k)); float foam = clamp(1 - d / 5); return mix(base, {1, 1, 1}, foam * .85f);
    });
    Shape fish; for (int i = 0; i < 16; i++) { float a = t * (.9f + .1f * hash(i)) + hash(i) * .8f, x = 1240 - 210 * (t - at::sea - .5f) + 130 * (hash(i + 3) - .5f) * 2, y = 92 + 52 * (hash(i + 9) - .5f) * 2 + 9 * std::sin(a * 6), f = 4 * std::sin(t * 18 + i), z = .8f + .6f * hash(i + 31); fish.push_back(wound({{x - 15 * z, y}, {x - 5 * z, y + 6 * z}, {x + 10 * z, y}, {x + 20 * z, y + 7 * z + f}, {x + 17 * z, y}, {x + 20 * z, y - 7 * z + f}, {x + 10 * z, y}, {x - 5 * z, y - 6 * z}})); }
    fill(fish, NAVY, ease(at::sea + .5f, at::sea + .9f, t));
  }

  void rig(float t) {
    if (t < at::rig) return; Shape s, win, rope; auto g = [&](float d, float len = .4f) { return outE(at::rig + d, at::rig + d + len, t); };
    constexpr float D = 318; float k = g(0, .5f);
    s.push_back(rect(1570 - 345 * k, D, 1570 + 345 * k, D + 20)); s.push_back(rect(1570 - 345 * k, D - 30, 1570 + 345 * k, D - 24));
    for (int i = -8; i < 8; i++) if (k > .95f) { float x = 1570 + i * 43; stroke(s, {{x, D - 26}, {x + 21.5f, D + 4}, {x + 43, D - 26}}, 5); }
    for (float x : {1246.f, 1894.f}) s.push_back(rect(x - 13, D * (1 - g(.1f)), x + 13, D));  // outer columns; the letters hold up the middle
    // quarters, windows, helideck, crane, flare boom
    float q = g(.3f); s.push_back(rect(1262, D + 18, 1382, D + 18 + 104 * q)); s.push_back(rect(1392, D + 18, 1466, D + 18 + 62 * q)); if (q > .9f) { s.push_back(rect(1236, D + 134, 1356, D + 143)); stroke(s, {{1262, D + 118}, {1248, D + 136}}, 6); stroke(s, {{1330, D + 118}, {1344, D + 136}}, 6); }
    for (int a = 0; a < 5; a++) for (int b = 0; b < 3; b++) if (q > .95f && hash(a + b * 5 + 3) > .25f) win.push_back(rect(1272 + a * 22, D + 36 + b * 28, 1284 + a * 22, D + 50 + b * 28));
    float c = g(.55f, .5f), sw = .10f * std::sin(t * 1.7f); if (c > .05f) { s.push_back(rect(1497, D + 18, 1511, D + 18 + 92 * c)); P b{1504, D + 100}, e{1504 - 150 * c * std::cos(.62f + sw), D + 100 + 150 * c * std::sin(.62f + sw)}; stroke(s, {b, e}, 9); stroke(rope, {e, {e.x + 9 * std::sin(t * 2.2f), e.y - 80 * c}}, 3); s.push_back(oval({e.x + 9 * std::sin(t * 2.2f), e.y - 84 * c}, 9, 9)); stroke(s, {{1504, D + 125 * c}, e}, 3); }
    // derrick
    constexpr float yt = 655; auto L = [&](float y) { return mix(1622, 1704, (y - D) / (yt - D)); }; auto Rr = [&](float y) { return mix(1836, 1754, (y - D) / (yt - D)); };
    auto grow = [&](Poly p, float d, float w) { float z = g(d, .35f); if (z > .1f) stroke(s, prefix(p, z), w); };
    grow({{L(D), D}, {L(yt), yt}}, .35f, 11); grow({{Rr(D), D}, {Rr(yt), yt}}, .35f, 11); const float lv[] = {D + 18, 408, 478, 536, 584, 624, yt};
    for (int i = 0; i < 6; i++) { float a = lv[i], b = lv[i + 1], d = .42f + i * .05f; grow({{L(b), b}, {Rr(b), b}}, d, 6); grow({{L(a), a}, {Rr(b), b}}, d, 4.5f); grow({{Rr(a), a}, {L(b), b}}, d, 4.5f); }
    grow({{1696, yt + 4}, {1762, yt + 4}}, .75f, 14);
    fill(s, NAVY); fill(rope, NAVY); fill(win, GOLD * 1.06f, .75f + .25f * std::sin(t * 9));
    // drill string: from the crown, through the middle l, into the sea bed
    float dn = ease(at::spin, at::strike, t), y = mix(D, 4, dn), sh = 1.8f * std::sin(t * 90) * ease(at::spin, at::spin + .3f, t) * (1 - ease(at::strike, at::strike + .2f, t)); Shape p{rect(1717 + sh, y + 34, 1741 + sh, mix(D, yt - 10, g(.7f))), wound({{1702 + sh, y + 40}, {1756 + sh, y + 40}, {1749 + sh, y + 18}, {1729 + sh, y}, {1709 + sh, y + 18}})};
    float ph = std::fmod(t * 320, 34.f); paint(p, [&](float x, float Y, RGB) { float z = std::fmod(Y + (x - 1729) * .55f - ph + 3400, 34.f); return z < 11 ? RGB{1.05f, 1.05f, 1.05f} : NAVY * .7f; }, ease(at::spin - .5f, at::spin, t));
    Shape b; if (dn > .15f && t < at::strike + .3f) for (int i = 0; i < 14; i++) { float z = std::fmod(t * 1.8f + hash(i), 1.f), a = PI * (.1f + .8f * hash(i + 20)); b.push_back(oval({1729 + std::cos(a) * 95 * z, y + std::sin(a) * 85 * z}, 7 * (1 - z), 7 * (1 - z), 14)); } fill(b, {1.1f, 1.15f, 1.2f}, .9f);
    float up = (t - at::strike) / (at::launch - at::strike); if (up > 0) { float yy = mix(0, 900, up * up); light({rect(1722, 0, 1736, yy), oval({1729, yy}, 17, 26)}, GOLD * 1.08f); light({oval({1729, 0}, 260 * outE(0, 1, up), 34 * outE(0, 1, up))}, GOLD * 1.08f, .9f); }
  }

  void blur(const vector<RGB>& in, vector<RGB>& out, int r) {  // two box passes per axis
    static thread_local vector<RGB> tmp; tmp.resize(in.size()); out = in; float n = 1.f / (2 * r + 1);
    for (int pass = 0; pass < 2; pass++) {
      for (int y = 0; y < H; y++) { RGB s = out[size_t(y) * W] * float(r); RGB *i = &out[size_t(y) * W], *o = &tmp[size_t(y) * W]; for (int x = 0; x < r; x++) s = s + i[x]; for (int x = 0; x < W; x++) { s = s + i[std::min(W - 1, x + r)]; o[x] = s * n; s = s + i[std::max(0, x - r)] * -1.f; } }
      vector<RGB> s(W); for (int x = 0; x < W; x++) { s[x] = tmp[x] * float(r); for (int y = 0; y < r; y++) s[x] = s[x] + tmp[size_t(y) * W + x]; }
      for (int y = 0; y < H; y++) { RGB *a = &tmp[size_t(std::min(H - 1, y + r)) * W], *b = &tmp[size_t(std::max(0, y - r)) * W], *o = &out[size_t(y) * W]; for (int x = 0; x < W; x++) { s[x] = s[x] + a[x]; o[x] = s[x] * n; s[x] = s[x] + b[x] * -1.f; } }
    }
  }

  void draw(float t) {
    std::fill(level[0].begin(), level[0].end(), RGB{1, 1, 1});
    ocean(t); circuit(t); infosys(t); whale(t);
    for (const char* g : {"S", "e", "a", "d", "r", "i", "l1", "l2"}) {
      float k = standing(g, t); if (k < .02f) continue; Shape s = place(G[g], k); bool sea = g[0] == 'S' || g[0] == 'e' || g[0] == 'a';
      if (sea) for (auto& q : s) for (auto& v : q) v.x += 5 * std::sin(v.y * .045f + t * 4) * clamp((waterline(v.x, t) - v.y) / 60);  // refracted below the surface
      fill(s, NAVY, sea ? .62f : .52f);  // lighter than the scenery, so the solid letters stay in front
    }
    rig(t); blur(level[0], level[1], 2); blur(level[0], level[2], 5); blur(level[0], level[3], 12);
  }

  RGB tap(int l, float x, float y) const {
    x -= X0 + .5f; y -= .5f; if (x < 0 || x >= W - 1 || y >= H - 1) return {1, 1, 1}; y = std::max(0.f, y); int i = int(x), j = int(y); float u = x - i, v = y - j; const RGB* p = &level[l][size_t(j) * W + i]; return mix(mix(p[0], p[1], u), mix(p[W], p[W + 1], u), v);
  }
  RGB at_(float x, float y, float sigma) const { int l = 0; while (l < 2 && sigma > SIG[l + 1]) l++; return mix(tap(l, x, y), tap(l + 1, x, y), clamp((sigma - SIG[l]) / (SIG[l + 1] - SIG[l]))); }
};
