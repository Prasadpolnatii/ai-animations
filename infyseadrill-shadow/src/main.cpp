// InfySeadrill, "The shadow knows": solid letters, one lamp, and shadows that tell the truth.
// Usage: render <glyphs.txt> <start> <end> <step> <width> <height> [spp]  -> raw rgb24 on stdout
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include <thread>
#include "art.hpp"

constexpr int FPS = 60;
struct V { float x = 0, y = 0, z = 0; };
static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static V operator*(V a, float k) { return {a.x * k, a.y * k, a.z * k}; }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V norm(V a) { return a * (1 / std::sqrt(dot(a, a) + 1e-12f)); }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static V mixv(V a, V b, float t) { return a * (1 - t) + b * t; }

constexpr float WALL = -900, FILLET = 300;

/// Signed distance to one glyph outline, on a unit grid.
struct Field {
  static constexpr int M = 40; int x0, y0, w, h; vector<float> d;
  void build(const Shape& s) {
    float ax = 1e9f, ay = 1e9f, bx = -1e9f, by = -1e9f; for (auto& q : s) for (auto& v : q) { ax = std::min(ax, v.x); ay = std::min(ay, v.y); bx = std::max(bx, v.x); by = std::max(by, v.y); }
    x0 = int(ax) - M; y0 = int(ay) - M; w = int(bx) + M - x0 + 2; h = int(by) + M - y0 + 2; d.resize(size_t(w) * h);
    for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) {
      float X = float(x0 + i), Y = float(y0 + j), best = 1e9f; int wn = 0;
      for (auto& q : s) for (size_t k = 0; k < q.size(); k++) { P a = q[k], b = q[(k + 1) % q.size()]; float dx = b.x - a.x, dy = b.y - a.y, ex = X - a.x, ey = Y - a.y, u = clamp((ex * dx + ey * dy) / (dx * dx + dy * dy + 1e-9f)); float px = ex - dx * u, py = ey - dy * u; best = std::min(best, px * px + py * py); if ((a.y <= Y) != (b.y <= Y) && X < a.x + (Y - a.y) / dy * dx) wn += dy > 0 ? 1 : -1; }
      d[size_t(j) * w + i] = std::sqrt(best) * (wn ? -1 : 1);
    }
  }
  float operator()(float x, float y) const { x = clamp(x - x0, 0, w - 1.01f); y = clamp(y - y0, 0, h - 1.01f); int i = int(x), j = int(y); float u = x - i, v = y - j; const float* p = &d[size_t(j) * w + i]; return mix(mix(p[0], p[1], u), mix(p[w], p[w + 1], u), v); }
};

struct Body { const Field* f; V o, ax, ay, az; float s, depth; RGB c; bool star; };  // local frame, uniform scale
struct Hit { float t = 1e9f; V n; const Body* b = nullptr; };

struct Frame {
  float t; vector<Body> bodies; Art* art; V star, cam, look; float zoom, key, flat, lampGlow, amb;
};
static std::map<std::string, Field> F;
constexpr P STAR0{1624.4f, GROUND - 900.8f};

static V starPath(float t) {
  V a{880, 92, 800}, a2{790, 104, 800}, b{1000, 118, 800}, b2{1130, 126, 820}, c{1440, 92, 900}, c2{1570, 88, 930};
  V p = mixv(a, a2, ease(.4f, at::toSea, t)); p = mixv(p, mixv(b, b2, ease(at::sea, at::toRig, t)), ease(at::toSea - .15f, at::toSea + .95f, t)); p = mixv(p, mixv(c, c2, ease(at::rig, at::launch, t)), ease(at::toRig - .15f, at::toRig + .95f, t));
  p.y += 5 * std::sin(t * 2.3f);
  if (t > at::launch) { float u = clamp((t - at::launch) / (at::dock - at::launch)), e = u * u * (3 - 2 * u), v = 1 - u; V d{STAR0.x, STAR0.y, 0}, h1{1880, 420, 900}, h2{1640, 980, 260}; (void)e; float q = ease(0, 1, u) * .5f + u * .5f; v = 1 - q; V s = starPath(at::launch); p = s * (v * v * v) + h1 * (3 * v * v * q) + h2 * (3 * v * q * q) + d * (q * q * q); }
  return p;
}

static Frame setup(float t, Art* art) {
  Frame f; f.t = t; f.art = art; f.star = starPath(t);
  f.flat = ease(at::dock - .62f, at::dock + .05f, t); f.key = outE(at::ignite, at::ignite + .9f, t) * (1 - .55f * std::exp(-std::pow((t - at::ignite - .14f) / .05f, 2.f)));
  f.key *= 1 + .5f * std::exp(-std::pow((t - at::strike - .12f) / .16f, 2.f)); f.key *= 1 + .02f * std::sin(t * 13) * (1 - f.flat); f.amb = .05f;
  for (const char* g : {"I", "n", "fy", "S", "e", "a", "d", "r", "i", "l1", "l2"}) {
    float up = standing(g, t); if (up < .02f) continue; float th = up * PI / 2, s = std::sin(th), c = std::cos(th); bool inf = g[0] == 'I' || g[0] == 'n' || g[0] == 'f';
    f.bodies.push_back({&F[g], {0, -25 * std::max(0.f, c), 0}, {1, 0, 0}, {0, s, -c}, {0, c, s}, 1, mix(24, 1.5f, f.flat), inf ? INFY : NAVY, false});
  }
  float u = ease(at::launch, at::dock, t), ig = spring(t - at::ignite, 12, 6), sc = mix(.30f, 1, u) * ig, yaw = (1 - ease(at::launch, at::dock, t)) * (t * 1.7f + 1.2f), bump = t > at::dock ? .16f * std::exp(-7 * (t - at::dock)) * std::cos(19 * (t - at::dock)) : 0; sc *= 1 + bump;
  if (t > at::launch) { float q = clamp((t - at::launch) / (at::dock - at::launch)); yaw = (at::launch * 1.7f + 1.2f) * std::pow(1 - q, 2.f); }
  float cy = std::cos(yaw), sy = std::sin(yaw); if (sc > .02f) f.bodies.push_back({&F["star"], f.star, {cy, 0, sy}, {0, 1, 0}, {-sy, 0, cy}, sc, mix(24, 1.5f, f.flat), GOLD, true});
  // one continuous move: follow the lamp, then pull back square to the logo
  auto k = [&](float a, float b) { return ease(a, b, t); };
  V c{640, 640, 2150}, l{640, 205, -250}; float z = 1.03f; z = mix(z, .97f, k(.4f, at::toSea)); c.x += 50 * k(0, at::toSea);
  float m = k(at::toSea - .2f, at::toSea + 1.3f); c = mixv(c, {930, 520, 2150}, m); l = mixv(l, {1000, 330, -250}, m); z = mix(z, 1.02f, m); c.x += 110 * k(at::sea, at::toRig + 1) * (1 - k(at::toRig - .2f, at::toRig + 1.2f));
  m = k(at::toRig - .2f, at::toRig + 1.3f); c = mixv(c, {1470, 330, 2250}, m); l = mixv(l, {1500, 440, -250}, m); z = mix(z, .93f, m); z *= 1 + .05f * k(at::spin, at::strike);
  m = k(at::launch - .1f, at::dock); c = mixv(c, {1023, 196, 2300}, m); l = mixv(l, {1023, 196, 0}, m); z = mix(z, 1.0f, m); z *= 1 + .02f * ease(at::dock, at::end, t);
  float sh = 7 * std::exp(-9 * std::max(0.f, t - at::strike)) * (t > at::strike); c.x += sh * std::sin(t * 97); c.y += sh * std::sin(t * 83);
  f.cam = c; f.look = l; f.zoom = z; return f;
}

static Hit trace(const Frame& f, V ro, V rd, float tmax) {
  Hit best; best.t = tmax; constexpr float BEV = 3;
  for (auto& b : f.bodies) {
    V o = ro - b.o; V lo{dot(o, b.ax) / b.s, dot(o, b.ay) / b.s, dot(o, b.az) / b.s}, ld{dot(rd, b.ax), dot(rd, b.ay), dot(rd, b.az)}; const Field& F = *b.f; float ox = b.star ? STAR0.x : 0, oy = b.star ? STAR0.y : 0; lo.x += ox; lo.y += oy;
    float a = 0, z = best.t / b.s; auto slab = [&](float o, float d, float mn, float mx) { if (std::fabs(d) < 1e-7f) { if (o < mn || o > mx) z = -1; return; } float p = (mn - o) / d, q = (mx - o) / d; if (p > q) std::swap(p, q); a = std::max(a, p); z = std::min(z, q); };
    slab(lo.z, ld.z, -b.depth, b.depth); slab(lo.x, ld.x, F.x0 + Field::M - 2.f, F.x0 + F.w - Field::M + 2.f); slab(lo.y, ld.y, F.y0 + Field::M - 2.f, F.y0 + F.h - Field::M + 2.f); if (a >= z) continue;
    auto sd = [&](V p) { float e = std::min(BEV, b.depth * .9f), q = F(p.x, p.y) + e, w = std::fabs(p.z) - b.depth + e; return std::min(std::max(q, w), 0.f) + std::hypot(std::max(q, 0.f), std::max(w, 0.f)) - e; };
    float T = a; for (int i = 0; i < 70 && T < z; i++) { V p = lo + ld * T; float d = sd(p); if (d < .12f) { constexpr float e = .6f; V n = norm({sd({p.x + e, p.y, p.z}) - sd({p.x - e, p.y, p.z}), sd({p.x, p.y + e, p.z}) - sd({p.x, p.y - e, p.z}), sd({p.x, p.y, p.z + e}) - sd({p.x, p.y, p.z - e})}); best.t = T * b.s; best.b = &b; best.n = b.ax * n.x + b.ay * n.y + b.az * n.z; break; } T += std::max(d * .96f, .1f); }
  }
  return best;
}

/// Floor, a curved sweep, then the wall.
static float room(V o, V d, V& n) {
  float best = 1e9f; const float yc = FILLET, zc = WALL + FILLET;
  if (d.y < 0) { float t = -o.y / d.y; if (o.z + d.z * t >= zc) { best = t; n = {0, 1, 0}; } }
  if (d.z < 0) { float t = (WALL - o.z) / d.z; if (o.y + d.y * t >= yc && t < best) { best = t; n = {0, 0, 1}; } }
  float A = d.y * d.y + d.z * d.z, oy = o.y - yc, oz = o.z - zc, B = oy * d.y + oz * d.z, C = oy * oy + oz * oz - FILLET * FILLET, D = B * B - A * C;
  if (D > 0) { float t = (-B + std::sqrt(D)) / A; V p = o + d * t; if (t > 0 && p.y < yc && p.z < zc && t < best) { best = t; n = {0, (yc - p.y) / FILLET, (zc - p.z) / FILLET}; } }
  return best;
}

static RGB lampAt(const Frame& f, V p) {  // light arriving at p through the letter plane
  if (p.z >= 0 || f.star.z < 30) return {1, 1, 1}; float k = f.star.z / (f.star.z - p.z), x = mix(f.star.x, p.x, k), y = mix(f.star.y, p.y, k); return f.art->at_(x, y, 15 * (1 - k));
}

static RGB shade(const Frame& f, V ro, V rd, float jit, float rough1, float rough2, int depth) {
  V n; float tr = room(ro, rd, n); Hit h = trace(f, ro, rd, 1e8f); bool letter = h.b && (h.t < tr || (h.b->ay.y > .97f && (ro + rd * h.t).y < 6)); const RGB WHITE{1, 1, 1}; RGB col, flat; float T = letter ? h.t : tr;
  const RGB AMB = RGB{.55f, .75f, 1.25f} * f.amb;
  if (T > 1e8f) { col = AMB; flat = WHITE; T = 4000; }
  else if (letter) {
    V p = ro + rd * T; flat = h.b->c;
    if (h.b->star) { float e = .75f + .35f * std::fabs(h.n.z); col = (GOLD + RGB{.06f, .035f, .03f}) * (e * std::min(1.f, f.key + .15f)); if (depth) flat = GOLD; }
    else {
      V L = f.star - p; float d2 = dot(L, L); L = norm(L); float nl = std::max(0.f, dot(h.n, L)), I = f.key * std::min(1.02f, .9e6f / d2 + .22f); V H = norm(L - rd); float sp = std::pow(std::max(0.f, dot(h.n, H)), 160.f) * .5f, fr = .04f + .5f * std::pow(1 - std::max(0.f, -dot(h.n, rd)), 4.f);
      col = h.b->c * AMB * 2 + h.b->c * (I * (.10f + 1.0f * nl)) + WHITE * (sp * I * .08f) + RGB{.45f, .62f, .85f} * (fr * .16f * f.key);
    }
  } else {
    V p = ro + rd * T, L = f.star - p; float d2 = dot(L, L); L = norm(L); float nl = std::max(0.f, dot(n, L)), I = f.key * std::min(1.6f, std::pow(3.75e6f / d2, 1.3f));
    RGB s = lampAt(f, p); float graze = .30f + .70f * nl;  // keeps the floor readable under a low lamp
    float ao = 1; if (p.y < 60) for (auto& b : f.bodies) if (!b.star) { float d = (*b.f)(p.x, 8), r = std::hypot(std::max(0.f, d), p.z - 0); ao *= 1 - .42f * std::exp(-r / 30) * clamp(b.ay.y); }
    float li = I * graze; col = AMB * ao + s * mix(RGB{.42f, .70f, 1.12f}, RGB{1, 1, 1}, clamp(li * 1.15f)) * (li * (.55f + .45f * ao)); flat = WHITE;
    if (depth == 0 && n.y > .9f && f.flat > 0) {  // in the lit room the floor keeps a soft reflection
      V r = norm(rd - n * (2 * dot(rd, n)) + V{rough1 * .006f, rough2 * .006f, 0}); Hit m = trace(f, p + n * .5f, r, 1e8f); if (m.b) flat = mix(WHITE, m.b->c, .30f * std::exp(-(p + r * m.t).y / 48));
    }
    if (depth == 0 && n.y > .3f && f.flat < 1) {  // polished floor
      V r = rd - n * (2 * dot(rd, n)); r = norm(r + V{rough1 * .010f, rough2 * .014f, 0}); float fr = .10f + .55f * std::pow(1 - std::max(0.f, -dot(rd, n)), 5.f); fr *= clamp((n.y - .3f) / .6f); RGB q = shade(f, p + n * .5f, r, jit, 0, 0, 1); col = col * (1 - fr) + q * fr;
    }
  }
  if (depth == 0 && f.flat < .995f) {  // light in the air: beams behind the letters, halo at the lamp
    float a = ro.z > 0 && rd.z < 0 ? -ro.z / rd.z : 0, b = T; RGB air; if (b > a) { constexpr int N = 7; for (int i = 0; i < N; i++) { V p = ro + rd * mix(a, b, (i + jit) / N); V L = f.star - p; air = air + lampAt(f, p) * (1 / (dot(L, L) + 9e4f)); } air = air * ((b - a) / N * 62 * f.key); } col = col * .94f + air * RGB{.75f, .9f, 1.1f};
    V w = f.star - ro; float along = dot(w, rd), d = std::sqrt(std::max(0.f, dot(w, w) - along * along)); if (T > along - 60 && !(letter && h.b->star)) { float hl = f.key * (.75f * std::exp(-d / 26) + .20f * std::exp(-d / 110) + .05f * std::exp(-d / 330)); col = col + RGB{1.0f, .66f, .20f} * hl; }
  }
  return mix(col, flat, f.flat);
}

int main(int argc, char** argv) {
  if (argc < 7) { std::fprintf(stderr, "usage: render glyphs start end step width height [spp]\n"); return 1; }
  std::ifstream in(argv[1]); std::string id; int ns; while (in >> id >> ns) { Shape s(ns); for (auto& q : s) { int n; in >> n; q.resize(n); for (auto& p : q) { in >> p.x >> p.y; p.y = GROUND - p.y; } } G[id] = s; }
  if (G.size() != 12) { std::fprintf(stderr, "bad glyph file\n"); return 1; }
  { vector<std::thread> th; for (auto& g : G) F[g.first]; for (auto& g : G) th.emplace_back([&g] { F[g.first].build(g.second); }); for (auto& x : th) x.join(); }
  int f0 = atoi(argv[2]), f1 = atoi(argv[3]), step = atoi(argv[4]), W = atoi(argv[5]), H = atoi(argv[6]), spp = argc > 7 ? atoi(argv[7]) : 4; int T = std::max(1u, std::thread::hardware_concurrency()); vector<Art> arts(T);
  auto frame = [&](int fr, vector<uint8_t>& px, Art& art) {
    Frame f = setup(float(fr) / FPS, &art); art.draw(f.t); V fw = norm(f.look - f.cam), rt = norm(cross(fw, {0, 1, 0})), up = cross(rt, fw); float foc = f.zoom * 1.115f;
    static const float jx[] = {.125f, .625f, .375f, .875f, .25f, .75f, .0f, .5f}, jy[] = {.375f, .125f, .875f, .625f, .0f, .5f, .75f, .25f};
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      RGB c; uint32_t n = uint32_t(x) * 374761393u + uint32_t(y) * 668265263u + uint32_t(fr) * 2246822519u; auto rnd = [&] { n = (n ^ n >> 13) * 1274126177u; n ^= n >> 16; return (n & 65535) / 65536.f; };
      int used = 0; RGB lo{9, 9, 9}, hi{-9, -9, -9};  // extra samples only where neighbours disagree
      for (int s = 0; s < spp; s++) {
        if (s == 2 && std::max({hi.r - lo.r, hi.g - lo.g, hi.b - lo.b}) < .022f) break;
        float u = (x + jx[s & 7] - W * .5f) / (W * .5f), v = (H * .5f - y - jy[s & 7]) / (W * .5f); V d = norm(fw * (foc * 2) + rt * u + up * v); RGB q = shade(f, f.cam, d, s < 2 ? (s + rnd()) * .5f : rnd(), rnd() - .5f, rnd() - .5f, 0); q = {std::min(q.r, 1.6f), std::min(q.g, 1.6f), std::min(q.b, 1.6f)};
        c = c + q; used++; lo = {std::min(lo.r, q.r), std::min(lo.g, q.g), std::min(lo.b, q.b)}; hi = {std::max(hi.r, q.r), std::max(hi.g, q.g), std::max(hi.b, q.b)};
      }
      c = c * (1.f / used); float pk = std::max({c.r, c.g, c.b}); if (pk > .75f && f.flat < 1) {  // soft shoulder that keeps the hue, so gold stays gold
        float soft = .75f + .25f * (1 - std::exp(-(pk - .75f) / .25f)); RGB g = c * (soft / pk); g = mix(g, {soft, soft, soft}, clamp((pk - 1) * .3f, 0, .35f)); c = mix(g, c, f.flat);
      }
      float dz = (rnd() - .5f) / 255 * 1.6f * (1 - f.flat);
      uint8_t* o = &px[(size_t(y) * W + x) * 3]; o[0] = uint8_t(clamp(c.r + dz) * 255 + .5f); o[1] = uint8_t(clamp(c.g + dz) * 255 + .5f); o[2] = uint8_t(clamp(c.b + dz) * 255 + .5f);
    }
  };
  for (int f = f0; f < f1; f += step * T) {
    vector<vector<uint8_t>> px(T, vector<uint8_t>(size_t(W) * H * 3)); vector<std::thread> pool; int n = 0; for (; n < T && f + n * step < f1; n++) pool.emplace_back(frame, f + n * step, std::ref(px[n]), std::ref(arts[n])); for (auto& th : pool) th.join();
    for (int i = 0; i < n; i++) std::fwrite(px[i].data(), 1, px[i].size(), stdout);
  }
}
