// InfySeadrill, elastic cut: a small 2D vector animator.
// Usage: render <glyphs.txt> <startFrame> <endFrame> <step> <width> <height>  -> raw rgb24 on stdout
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <functional>
#include <iostream>
#include <map>
#include <string>
#include <thread>
#include <vector>

using std::vector;
constexpr float PI = 3.14159265f;
constexpr int FPS = 60, SUB = 8;
constexpr float SHUTTER = .5f / FPS, GROUND = 1196;

/// Beats in seconds. render.sh repeats them.
namespace at {
constexpr float jump = .08f, land = .92f, n = 1.04f, f = 1.27f, o = 1.46f, s1 = 1.62f, y = 1.78f, s2 = 1.96f,  // Infosys springs up
                squeeze = 4.55f, join = 5.10f,                                       // the y slams home: Infosys -> Infy
                circuit = 5.31f, unplug = 6.15f, flick = 6.37f,
                S = 6.77f, e = 6.93f, a = 7.07f, fill = 7.17f, fish = 7.60f,          // Sea: ocean rises, letters fill with water
                deck = 8.27f, d = 8.41f, r = 8.55f, i = 8.79f, l1 = 8.93f, l2 = 9.07f, // drill: letters become an offshore rig
                derrick = 9.15f, spin = 9.60f, strike = 10.70f, pop = 10.98f, fold = 11.07f, star = 11.80f, rest = 12.95f, end = 13.85f;
}

struct P { float x, y; };
struct RGB { float r, g, b; };
static RGB hex(int h) { return {(h >> 16 & 255) / 255.f, (h >> 8 & 255) / 255.f, (h & 255) / 255.f}; }
static RGB mix(RGB a, RGB b, float t) { return {a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t}; }
static const RGB INFY = hex(0x0177BD), NAVY = hex(0x0B2443), GOLD = hex(0xF0A300);

static float clamp(float x, float a = 0, float b = 1) { return std::min(b, std::max(a, x)); }
static float mix(float a, float b, float t) { return a + (b - a) * t; }
static float ease(float a, float b, float t) { float x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }
static float outE(float a, float b, float t) { float x = 1 - clamp((t - a) / (b - a)); return 1 - x * x * x; }
/// 0 -> 1 with elastic overshoot.
static float spring(float t, float w = 15, float d = 7.5f) { return t <= 0 ? 0 : 1 - std::exp(-d * t) * std::cos(w * t); }
/// Decaying wobble that starts from rest, for landings and recoil.
static float wob(float t, float w = 19, float d = 6.5f) { return t <= 0 ? 0 : std::exp(-d * t) * std::sin(w * t); }

using Poly = vector<P>;
using Shape = vector<Poly>;
static std::map<std::string, Shape> G;

/// Elastic pose: scale from the baseline, then roll the letter's height onto an arc.
struct Pose {
  float px = 0;  // pivot on the baseline
  float dx = 0, dy = 0, sx = 1, sy = 1, bend = 0, lean = 0, h = 280;
  P operator()(P p) const {
    float u = (p.x - px) * sx, v = (GROUND - p.y) * sy;
    u += lean * v;
    if (v > 0 && std::fabs(bend) > 1e-4f) {
      float k = bend / h, a = k * v;
      return {px + dx + (1 - std::cos(a)) / k + u * std::cos(a), GROUND + dy - (std::sin(a) / k - u * std::sin(a))};
    }
    return {px + dx + u, GROUND + dy - v};
  }
};

struct Stroke { Poly pts; float t0, t1; };
struct Item { Shape s; RGB c; vector<Poly> mask; float maskR = 0; bool masked = false; float alpha = 1; Shape clip = {}; };

static Shape warp(const Shape& s, const std::function<P(P)>& f) { Shape o = s; for (auto& q : o) for (auto& p : q) p = f(p); return o; }

static Poly bez(std::initializer_list<P> c) {  // start + cubic triples
  vector<P> v(c); Poly o{v[0]};
  for (size_t i = 0; i + 3 < v.size(); i += 3) for (int j = 1; j <= 14; j++) {
    float t = j / 14.f, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
    o.push_back({a * v[i].x + b * v[i + 1].x + d * v[i + 2].x + e * v[i + 3].x, a * v[i].y + b * v[i + 1].y + d * v[i + 2].y + e * v[i + 3].y});
  }
  return o;
}
static Poly line(P a, P b) { Poly o; for (int i = 0; i <= 12; i++) o.push_back({mix(a.x, b.x, i / 12.f), mix(a.y, b.y, i / 12.f)}); return o; }
static Poly join(Poly a, const Poly& b) { a.insert(a.end(), b.begin(), b.end()); return a; }
static Poly prefix(const Poly& p, float k) {
  float L = 0; for (size_t i = 1; i < p.size(); i++) L += std::hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
  float left = L * k; Poly o{p[0]};
  for (size_t i = 1; i < p.size() && left > 0; i++) {
    float d = std::hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y), q = d > 0 ? std::min(1.f, left / d) : 1;
    o.push_back({mix(p[i - 1].x, p[i].x, q), mix(p[i - 1].y, p[i].y, q)}); left -= d;
  }
  return o;
}

static P along(const Poly& p, float k) { return prefix(p, clamp(k, .001f, 1)).back(); }
static float hash(int n) { float x = std::sin(n * 127.1f + 11.7f) * 43758.547f; return x - std::floor(x); }

/// All helper shapes share one winding, so overlapping parts merge into a clean union.
static Poly wound(Poly p) { float a = 0; for (size_t i = 0; i < p.size(); i++) { P q = p[i], r = p[(i + 1) % p.size()]; a += q.x * r.y - r.x * q.y; } if (a < 0) std::reverse(p.begin(), p.end()); return p; }
static Poly disc(P c, float rx, float ry) { Poly o; for (int i = 0; i < 28; i++) o.push_back({c.x + rx * std::cos(i * PI / 14), c.y + ry * std::sin(i * PI / 14)}); return wound(o); }
static Poly rect(float x0, float y0, float x1, float y1) { return wound({{x0, y0}, {x1, y0}, {x1, y1}, {x0, y1}}); }
static void ring(Shape& s, P c, float r, float w) { s.push_back(disc(c, r, r)); Poly in = disc(c, r - w, r - w); std::reverse(in.begin(), in.end()); s.push_back(in); }
static void stroke(Shape& s, const Poly& p, float w) {
  for (size_t i = 1; i < p.size(); i++) {
    float dx = p[i].x - p[i - 1].x, dy = p[i].y - p[i - 1].y, l = std::hypot(dx, dy); if (l < .01f) continue; float nx = -dy / l * w / 2, ny = dx / l * w / 2;
    s.push_back(wound({{p[i - 1].x + nx, p[i - 1].y + ny}, {p[i].x + nx, p[i].y + ny}, {p[i].x - nx, p[i].y - ny}, {p[i - 1].x - nx, p[i - 1].y - ny}}));
    auto gap = [&](P e) { return std::hypot(p[i - 1].x - e.x, p[i - 1].y - e.y); };
    if (i > 1 && std::min(gap(p[0]), gap(p.back())) > w * .5f) s.push_back(disc(p[i - 1], w / 2, w / 2));  // round joints, flat ends
  }
}
static float ocean(float t) { return outE(at::S, at::S + .7f, t) * (1 - ease(at::fold + .25f, at::star + .35f, t)); }
static float drilling(float t) { return ease(at::spin, at::spin + .25f, t) * (1 - ease(at::fold, at::fold + .3f, t)); }

/// Everything on screen at time t, in logo coordinates.
static vector<Item> scene(float t) {
  vector<Item> out;
  auto calm = 1 - ease(at::star + .55f, at::rest, t);  // the hold is the untouched logo
  struct Land { float t, x, a; };
  static const Land lands[] = {{at::land, 221, .0f}, {at::join, 640, .22f}, {at::S, 790, .10f}, {at::i, 1636, .13f}, {at::l1, 1729, .10f}, {at::l2, 1821, .10f}, {at::star, 1636, .20f}};
  auto recoil = [&](float x) {  // neighbours sway away from each landing
    float s = 0; for (auto& l : lands) { float d = x - l.x; if (std::fabs(d) > 30) s += l.a * (d > 0 ? 1 : -1) * std::exp(-std::fabs(d) / 260) * wob(t - l.t - std::fabs(d) * .00035f); }
    return s * calm;
  };
  auto wave = [&](float x) {  // a swell runs under the word when "Sea" appears
    float c = 700 + (t - at::S) * 1150, d = (x - c) / 120; return t > at::S ? -34 * std::exp(-d * d) * ease(at::S, at::S + .15f, t) * calm : 0;
  };
  auto emit = [&](const Shape& s, const Pose& p, RGB c, const vector<Stroke>& st = {}, float r = 0) {
    Item it{warp(s, p), c, {}, r, false};
    for (auto& k : st) { float q = outE(k.t0, k.t1, t); if (t < st.back().t1) it.masked = true; if (q > 0) { Poly m = prefix(k.pts, q); for (auto& v : m) v = p(v); it.mask.push_back(m); } }
    out.push_back(std::move(it));
  };

  const RGB WHITE{1, 1, 1}, GLASS = mix(WHITE, INFY, .20f);
  auto fx = [&](Shape s, RGB c, float a = 1, Shape clip = {}) { if (a > .003f && !s.empty()) out.push_back({std::move(s), c, {}, 0, false, a, std::move(clip)}); };
  auto stripes = [&](const Shape& clip, float x0, float x1, float y0, float y1, float a) {  // auger thread: scrolling helix
    Shape s; float w = x1 - x0, ph = std::fmod(t * 330, 46.f);
    for (float y = y0 - 92 + 46 - ph; y < y1 + 60; y += 46) s.push_back(wound({{x0, y + w * .55f}, {x1, y - w * .1f}, {x1, y + 13 - w * .1f}, {x0, y + 13 + w * .55f}}));
    fx(s, WHITE, a, clip);
  };

  // ocean: rises from where the drop lands, sits lower once the rig stands in it
  if (t > at::S && ocean(t) > .001f) {
    float low = 78 * ease(at::a + .5f, at::deck + .3f, t);
    auto body = [&](float off, float amp, float len, float sp, float rough) {
      Poly p; for (float x = -700; x <= 2800; x += 20) {
        float dl = (std::hypot(x - 768, 420.f) - 420) * .00024f, up = outE(at::S + dl, at::S + .62f + dl, t) * (1 - ease(at::fold + .25f, at::star + .35f, t));
        p.push_back({x, GROUND + 8 + off + (1 - up) * 780 + amp * std::sin(x / len + t * sp) + amp * rough * std::sin(x / (len * .37f) - t * sp * 1.3f)});
      }
      p.push_back({2800, 2600}); p.push_back({-700, 2600}); return Shape{p};
    };
    fx(body(low, 11, 92, 3.4f, .35f), INFY, .24f); fx(body(low + 42, 13, 120, -2.6f, .3f), INFY, .30f); fx(body(low + 108, 15, 150, 2.1f, .3f), mix(INFY, NAVY, .45f), .55f);
    fx(body(338, 9, 170, 0, .8f), NAVY);  // seabed
    float left = 1 - ease(at::strike, at::pop, t); fx({disc({1729, GROUND + 392}, 74 * left, 25 * left)}, GOLD);  // the find
    Shape b; for (int i = 0; i < 16; i++) { float q = std::fmod(t * (.35f + .3f * hash(i)) + hash(i + 40), 1.f), x = 250 + 1750 * hash(i + 80); b.push_back(disc({x + 9 * std::sin(t * 4 + i), GROUND + 320 - 215 * q}, 4 + 6 * hash(i + 9), 4 + 6 * hash(i + 9))); }
    fx(b, WHITE, .45f * ocean(t));
  }

  // rig: deck and legs below the word, derrick above it, drill string through the middle
  if (t > at::deck && t < at::fold + .6f) {
    float off = 1 - ease(at::fold, at::fold + .42f, t), k = spring(t - at::deck, 15, 8) * off, c = 1577;
    Shape s; if (k > .01f) s.push_back(rect(c - 320 * k, GROUND + 1, c + 320 * k, GROUND + 25));
    float legs = outE(at::deck + .12f, at::deck + .55f, t) * off;
    for (float x : {1300.f, 1560.f, 1858.f}) if (legs > .12f) s.push_back(rect(x - 11, GROUND + 20, x + 11, GROUND + 20 + 335 * legs));
    float br = outE(at::deck + .35f, at::deck + .8f, t) * off;
    if (br > .01f) { for (auto [a, b] : {std::pair{1300.f, 1560.f}}) { stroke(s, prefix({{a, GROUND + 60}, {b, GROUND + 270}}, br), 8); stroke(s, prefix({{b, GROUND + 60}, {a, GROUND + 270}}, br), 8); } }
    fx(s, NAVY);
    Shape d; auto grow = [&](Poly p, float t0, float w) { float q = outE(t0, t0 + .32f, t) * off; if (q > .15f) stroke(d, prefix(p, q), w); };
    constexpr float yb = 985, yt = 640; auto L = [&](float y) { return mix(1636, 1705, (yb - y) / (yb - yt)); }; auto Rr = [&](float y) { return mix(1821, 1753, (yb - y) / (yb - yt)); };
    grow({{L(yb), yb}, {L(yt), yt}}, at::derrick, 13); grow({{Rr(yb), yb}, {Rr(yt), yt}}, at::derrick, 13);
    const float lv[] = {900, 822, 752, 692, 645};
    for (int i = 0; i < 5; i++) { float y = lv[i], q = at::derrick + .10f + i * .05f; grow({{L(y), y}, {Rr(y), y}}, q, 7); if (i < 4) { float z = lv[i + 1]; grow({{L(y), y}, {Rr(z), z}}, q, 5); grow({{Rr(y), y}, {L(z), z}}, q, 5); } }
    grow({{1690, 634}, {1768, 634}}, at::derrick + .32f, 16);
    fx(d, NAVY);
    float bt = spring(t - at::derrick - .42f, 16, 8) * off * (.8f + .2f * std::sin(t * 22)); if (bt > .02f) fx({disc({1729, 612}, 13 * bt, 13 * bt)}, GOLD);
    float D = 362 * ease(at::spin, at::strike, t) * off, sh = 2.2f * std::sin(t * 88) * drilling(t);
    if (D > 2) {
      Shape p{rect(1713 + sh, GROUND + 10, 1745 + sh, GROUND + std::max(12.f, D - 40)), wound({{1701 + sh, GROUND + D - 48}, {1757 + sh, GROUND + D - 48}, {1750 + sh, GROUND + D - 22}, {1729 + sh, GROUND + D}, {1708 + sh, GROUND + D - 22}})};
      fx(p, NAVY); stripes(p, 1698 + sh, 1760 + sh, GROUND + 26, GROUND + D, .9f);
      Shape sp; for (int i = 0; i < 12; i++) { float q = std::fmod(t * 2.2f + hash(i), 1.f), a = -PI * (.12f + .76f * hash(i + 20)); if (D < 280) break; sp.push_back(disc({1729 + std::cos(a) * 120 * q, GROUND + D - 8 + std::sin(a) * 95 * q + 60 * q * q}, 8 * (1 - q), 8 * (1 - q))); }
      fx(sp, t > at::strike - .08f ? GOLD : WHITE, .9f * drilling(t));
    }
    float cp = outE(at::derrick + .25f, at::spin, t) * off; if (cp > .01f) { Shape p{rect(1718, mix(950, 650, cp), 1740, 960)}; fx(p, NAVY); stripes(p, 1716, 1742, 640, 960, .9f * drilling(t)); }
  }

  // I: a ribbon that leaps from below, rolls over the top and drops onto the floor
  if (t > at::jump && t < at::land) {
    constexpr float R = 44, top = 800;
    float u = (t - at::jump) / (at::land - at::jump) * 2 - 1, up = 1450, down = GROUND - top;
    float s = u < 0 ? -up * std::pow(-u, 1.9f) : (down + PI * R * .5f) * std::pow(u, 1.9f);  // head position, 0 = apex
    float Ln = mix(120, u < 0 ? 420 : 310, std::pow(std::fabs(u), 1.2f));
    if (u > 0) s = std::min(s, down + PI * R * .5f);
    auto path = [&](float q, P& p, P& nrm) {
      float h = PI * R / 2;
      if (q < -h) { p = {221 - 2 * R, top + (-h - q)}; nrm = {1, 0}; }
      else if (q > h) { p = {221, top + (q - h)}; nrm = {-1, 0}; }
      else { float a = q / R; p = {221 - R + R * std::sin(a), top - R * std::cos(a)}; nrm = {-std::sin(a), std::cos(a)}; }
    };
    float w = 18 * mix(1.0f, u < 0 ? 1.35f : .92f, std::fabs(u)); Poly a, b;
    for (int i = 0; i <= 40; i++) { P p, n; path(s - Ln * i / 40, p, n); a.push_back({p.x + n.x * w, p.y + n.y * w}); b.push_back({p.x - n.x * w, p.y - n.y * w}); }
    a.insert(a.end(), b.rbegin(), b.rend());
    out.push_back({{a}, INFY, {}, 0, false});
  }
  float live = ease(at::circuit - .12f, at::circuit + .1f, t) * (1 - ease(at::unplug, at::flick, t));
  auto inner = [&](const Shape& g, const Pose& p, const vector<Poly>& sk) {  // copper trace and data pulses inside the strokes
    if (live < .01f) return; Shape clip = warp(g, p), w, dots;
    for (auto& q : sk) { Poly m = prefix(q, outE(at::circuit - .1f, at::circuit + .3f, t)); for (auto& v : m) v = p(v); stroke(w, m, 6);
      for (int j = 0; j < 2; j++) { P c = p(along(q, std::fmod(t * 1.5f + j * .5f, 1.f))); dots.push_back(disc(c, 11, 11)); } }
    fx(w, WHITE, live, clip); fx(dots, WHITE, live, clip); for (auto& d : dots) { P c{0, 0}; for (auto& v : d) { c.x += v.x / d.size(); c.y += v.y / d.size(); } d = disc(c, 6.5f, 6.5f); } fx(dots, GOLD, live, clip);
  };
  if (t > at::circuit && t < at::flick + .1f) {  // board traces leave the letters at right angles; pulses run home before the flick
    static const vector<Poly> tr{{{210, 955}, {120, 955}, {60, 895}, {-90, 895}}, {{210, 1050}, {40, 1050}, {-10, 1100}, {-190, 1100}}, {{210, 1000}, {-20, 1000}, {-60, 1000}},
      {{221, 910}, {221, 830}, {150, 759}, {150, 690}}, {{345, 992}, {345, 850}, {290, 795}, {290, 660}}, {{395, 992}, {395, 830}, {430, 795}, {430, 720}},
      {{535, 916}, {535, 820}, {500, 785}, {500, 640}}, {{570, 912}, {570, 800}, {630, 740}, {630, 660}}, {{700, 970}, {790, 970}, {850, 910}, {1010, 910}}, {{662, 1075}, {860, 1075}, {905, 1030}, {1080, 1030}}, {{640, 1130}, {780, 1130}, {980, 1130}}};
    Shape lines, dots, bits; int id = 0;
    for (auto& q : tr) {
      float t0 = at::circuit + id * .022f, k = outE(t0, t0 + .34f, t) * (1 - ease(at::unplug + id * .008f, at::flick, t)); id++; if (k < .02f) continue;
      Poly m = prefix(q, k); stroke(lines, m, 7); P e = m.back(), b = m[m.size() - 2]; float l = std::hypot(e.x - b.x, e.y - b.y) + 1e-3f, r = 15 * std::min(1.f, k * 1.4f); P c{e.x + (e.x - b.x) / l * r, e.y + (e.y - b.y) / l * r}; ring(lines, c, r, 6);
      float u = std::fmod((t - t0) * 1.9f + hash(id), 1.f); if (k > .9f) dots.push_back(disc(along(q, 1 - u), 9, 9));
      if (k > .95f) for (int j = 0; j < 3; j++) {  // binary read-outs beyond each pad
        P o{c.x + (e.x - b.x) / l * (38 + j * 30), c.y + (e.y - b.y) / l * (42 + j * 36)}; float z = clamp((t - t0 - .3f - j * .06f) * 9) ; if (z <= 0) continue;
        if (hash(id * 31 + j * 7 + int(t * 9)) > .5f) bits.push_back(rect(o.x - 3 * z, o.y - 12 * z, o.x + 3 * z, o.y + 12 * z));
        else { bits.push_back(rect(o.x - 9 * z, o.y - 12 * z, o.x + 9 * z, o.y + 12 * z)); Poly in = rect(o.x - 4 * z, o.y - 7 * z, o.x + 4 * z, o.y + 7 * z); std::reverse(in.begin(), in.end()); bits.push_back(in); }
      }
    }
    fx(lines, INFY); fx(dots, GOLD); fx(bits, INFY, .55f * live);
  }
  if (t >= at::land) {
    float q = t - at::land; Pose p; p.px = 221;
    p.sy = 1 - .62f * wob(q, 17, 7) * calm + .055f * std::exp(-q * 9); p.sx = 1 + .30f * wob(q, 17, 7) * calm;
    p.bend = (1.15f * wob(q - .02f, 12.5f, 5.2f)) * calm + recoil(221); p.dy = wave(221) * 0;
    emit(G["I"], p, INFY); inner(G["I"], p, {line({221, 1190}, {221, 910})});
  }
  if (t >= at::n) {
    static const Poly sk = join(line({293, 1206}, {293, 962}), bez({{293, 1046}, {305, 1000}, {330, 985}, {358, 985}, {400, 985}, {427, 1012}, {427, 1070}, {427, 1115}, {427, 1160}, {427, 1208}}));
    float q = t - at::n; Pose p; p.px = 293; p.sy = mix(.25f, 1, spring(q, 17, 7.5f)); p.sx = 1 + .25f * wob(q, 17, 6) * calm; p.bend = .75f * wob(q - .06f, 14, 6) * calm + recoil(360);
    p.sy = mix(1, p.sy, calm); p.dx = -70 * std::exp(-q * 13);
    emit(G["n"], p, INFY, {{sk, at::n, at::n + .30f}}, 26); inner(G["n"], p, {sk});
  }
  if (t >= at::f) {
    static const Poly f1 = join(line({497, 1206}, {497, 965}), bez({{497, 965}, {497, 928}, {522, 912}, {552, 912}, {570, 912}, {585, 916}, {600, 922}}));
    static const Poly f2 = line({440, 982}, {566, 982}), y1 = join(line({548, 966}, {618, 1150}), line({618, 1150}, {572, 1268})), y2 = line({604, 1192}, {708, 960});
    float q = t - at::f; Pose p; p.px = 497; p.sy = mix(1, mix(.3f, 1, spring(q, 16, 7)), calm); p.bend = (-.6f * wob(q, 14, 5.5f) + .28f * wob(t - at::flick, 17, 7)) * calm + recoil(560); p.sx = 1 + .14f * wob(q, 16, 6) * calm;
    if (t >= at::join) { emit(G["fy"], p, INFY); inner(G["fy"], p, {f1, y1, y2}); }
    else {
      // The logo draws f and y as one shape; cut it so "os" fits between, with an "s" after.
      static const Shape cutF{{{430, 880}, {610, 880}, {610, 955}, {552, 955}, {552, 993.6f}, {523, 993.6f}, {523, 1215}, {430, 1215}}};
      static const Shape cutY{{{520, 960}, {533, 993.3f}, {521, 1000}, {521, 1290}, {740, 1290}, {740, 960}}};
      static const Poly ess = bez({{116, 1003}, {100, 989}, {82, 983}, {64, 983}, {36, 983}, {16, 1000}, {16, 1026}, {16, 1062}, {50, 1072}, {68, 1080}, {92, 1090}, {114, 1100}, {114, 1136}, {114, 1166}, {90, 1182}, {60, 1182}, {38, 1182}, {20, 1176}, {6, 1162}});
      auto oval = [](float rx, float ry, int n) { Poly o; for (int i = 0; i < n; i++) o.push_back({688 + rx * std::sin(i * 2 * PI / 96), 1084 - ry * std::cos(i * 2 * PI / 96)}); return o; };
      static const Shape O = [&] { Poly in = wound(oval(74, 91, 96)); std::reverse(in.begin(), in.end()); return Shape{wound(oval(108, 117, 96)), in}; }();
      static const Poly oPath = oval(91, 104, 98);
      auto shift = [](Poly q, float dx) { for (auto& v : q) v.x += dx; return q; };
      static const Poly e1 = shift(ess, 826), e2 = shift(ess, 1190);
      static const Shape E1 = [&] { Shape z; stroke(z, e1, 31); return z; }(), E2 = [&] { Shape z; stroke(z, e2, 31); return z; }();
      constexpr float GAP = 461;
      float u = clamp((t - at::squeeze) / (at::join - at::squeeze)), room = 1 - u * u * (2.35f * u - 1.35f), off = GAP * room;  // leans back, then slams left
      float lean = .28f * std::sin(PI * clamp(u * 1.15f - .15f)) - .10f * std::sin(PI * clamp(u * 2.2f));
      float vis = ease(0, .22f, room), bulge = 1 + .30f * clamp(1 - room);
      auto pop = [&](float t0, float px, float amp) { float q = t - t0; Pose z; z.px = px; z.sy = mix(.2f, 1, spring(q, 16, 7)); z.sx = 1 + .22f * wob(q, 16, 6); z.bend = amp * wob(q - .04f, 14, 5.5f); return z; };
      emit(G["fy"], p, INFY, {{f1, at::f, at::f + .26f}, {f2, at::f + .13f, at::f + .27f}}, 25); out.back().clip = warp(cutF, p);
      auto squash = [&](Pose z, float anchor, float to) { z.dx = to + (z.px - anchor) * room - z.px; z.sx *= std::max(room, .02f); z.sy *= bulge * vis; return z; };
      if (t >= at::o && vis > .01f) emit(O, squash(pop(at::o, 688, .5f), 565, 565), INFY, {{oPath, at::o, at::o + .34f}}, 27);
      if (t >= at::s1 && vis > .01f) emit(E1, squash(pop(at::s1, 891, -.5f), 565, 565), INFY, {{e1, at::s1, at::s1 + .34f}}, 24);
      if (t >= at::s2 && vis > .01f) { Pose z = squash(pop(at::s2, 1255, .5f), 1177, 716 + off); z.lean = lean; emit(E2, z, INFY, {{e2, at::s2, at::s2 + .34f}}, 24); }
      if (t >= at::y) {
        Pose z = pop(at::y, 600, .45f); z.dx = off; z.lean = lean;
        emit(G["fy"], z, INFY, {{y1, at::y - .06f, at::y + .16f}, {y2, at::y + .05f, at::y + .30f}}, 25); out.back().clip = warp(cutY, z);
      }
    }
  }
  auto ball = [&](P c, float r, float vx, float vy, float k) {  // stretched along its velocity
    float a = std::atan2(vy, vx), s = 1 + std::min(1.1f, std::hypot(vx, vy) * k); Poly o;
    for (int i = 0; i < 48; i++) { float b = i * PI / 24, x = r * s * std::cos(b), y = r / std::sqrt(s) * std::sin(b); o.push_back({c.x + x * std::cos(a) - y * std::sin(a), c.y + x * std::sin(a) + y * std::cos(a)}); }
    return o;
  };
  if (t > at::flick - .02f && t < at::S) {  // drop: Infy blue turning sea navy in the air
    float T = at::S - at::flick, q = clamp((t - at::flick) / T), g = 8 * 190 / (T * T), y0 = 960, y1 = GROUND - 14;
    float vy = (y1 - y0) / T - .5f * g * T, s = q * T, x = mix(704, 768, q);
    out.push_back({{ball({x, y0 + vy * s + .5f * g * s * s}, 18 * ease(at::flick - .02f, at::flick + .06f, t), (768 - 704) / T, vy + g * s, .00045f)}, mix(INFY, NAVY, ease(.25f, .8f, q)), {}, 0, false});
  }
  auto pour = [&](const Shape& g, const Pose& p, float t0) {  // two wave fronts, blue shallows then navy depth
    if (t < t0) return; Shape clip = warp(g, p); float x0 = 1e9f, x1 = -1e9f, y0 = 1e9f, y1 = -1e9f; for (auto& q : clip) for (auto& v : q) { x0 = std::min(x0, v.x); x1 = std::max(x1, v.x); y0 = std::min(y0, v.y); y1 = std::max(y1, v.y); }
    auto front = [&](float lag, float ph) {
      float q = ease(t0 + lag, t0 + lag + .95f, t), lev = mix(y1 + 26, y0 - 40, q), sl = .16f * std::sin(t * 7 + ph); Poly w;
      for (float x = x0 - 20; x <= x1 + 24; x += 8) w.push_back({x, lev + 13 * std::sin(x / 27 + t * 8 + ph) + sl * (x - (x0 + x1) / 2)});
      w.push_back({x1 + 24, y1 + 60}); w.push_back({x0 - 20, y1 + 60}); return Shape{w};
    };
    fx(front(0, 0), INFY, 1, clip); fx(front(.24f, 2), NAVY, 1, clip);
    Shape b; for (int i = 0; i < 7; i++) { float q = std::fmod((t - t0) * (.8f + .5f * hash(i + 3)) + hash(i), 1.f); b.push_back(disc({mix(x0, x1, hash(i * 5 + int(x0)) * .9f + .05f) + 5 * std::sin(t * 9 + i), mix(y1, y0, q)}, 6, 6)); }
    fx(b, WHITE, .75f * ease(t0 + .25f, t0 + .5f, t) * (1 - ease(t0 + 1.2f, t0 + 1.7f, t)), clip);
  };
  auto bob = [&](float x) { return 9 * std::sin(t * 4.2f + x * .011f) * ocean(t) * (1 - ease(at::deck, at::deck + .4f, t)); };
  if (t > at::S && t < at::S + 1.1f) {  // splash crown
    Shape b; float q = t - at::S; for (int i = 0; i < 18; i++) { float a = -PI * (.10f + .80f * hash(i)), v = 520 + 620 * hash(i + 50), r = (6 + 11 * hash(i + 90)) * (1 - ease(.5f, 1.1f, q)); P c{768 + std::cos(a) * v * q * .8f, GROUND - 8 + std::sin(a) * v * q + 1250 * q * q}; if (c.y < GROUND + 40) b.push_back(disc(c, r, r)); }
    fx(b, INFY);
  }
  if (t > at::fish && t < at::fish + .85f) {  // a fish leaps the word
    float T = .85f, q = (t - at::fish) / T, x = mix(700, 1240, q), y = GROUND + 60 - 4 * 500 * q * (1 - q), vx = 540, vy = -2000 * (1 - 2 * q), a = std::atan2(vy, vx), fl = .5f * std::sin(t * 42);
    Poly body; for (int i = 0; i < 30; i++) { float h = i * PI / 15; body.push_back({40 * std::cos(h), 17 * std::sin(h) * (1 - .25f * std::cos(h + PI))}); }
    Shape s{wound(body), wound({{-32, 0}, {-68, -22 + 20 * fl}, {-58, 14 * fl}, {-68, 22 + 20 * fl}}), wound({{-8, -12}, {-20, -30}, {12, -14}})}, eye{disc({22, -5}, 4, 4)};
    auto turn = [&](Shape& z) { for (auto& p : z) for (auto& v : p) v = {x + v.x * std::cos(a) - v.y * std::sin(a), y + v.x * std::sin(a) + v.y * std::cos(a)}; }; turn(s); turn(eye);
    Shape air{rect(-700, -900, 2800, GROUND + 10)}; fx(s, INFY, 1, air); fx(eye, WHITE, 1, air);
  }
  if (t >= at::S) {
    static const Poly sk = bez({{724, 1150}, {760, 1180}, {800, 1180}, {818, 1178}, {868, 1174}, {886, 1140}, {876, 1108}, {862, 1066}, {770, 1068}, {757, 1020}, {748, 972}, {790, 955}, {822, 957}, {852, 958}, {874, 966}, {902, 984}});
    float q = t - at::S; Pose p; p.px = 815; p.sy = mix(1, mix(.12f, 1, spring(q, 15, 6.5f)), calm); p.sx = 1 + (.34f * wob(q, 15, 6) + .3f * std::exp(-q * 14)) * calm; p.bend = -.5f * wob(q - .05f, 13, 5.5f) * calm + recoil(815); p.dy = wave(815) * .5f + bob(815);
    bool full = t > at::fill + 1.35f; emit(G["S"], p, full ? NAVY : GLASS, {{sk, at::S, at::S + .36f}}, 41); if (!full) pour(G["S"], p, at::fill);
  }
  auto swell = [&](const char* id, float t0, float cx, float amp, float fill) {
    if (t < t0) return; float q = t - t0; Pose p; p.px = cx;
    p.sy = mix(1, spring(q, 16, 6.8f), calm); p.sx = mix(1, mix(.35f, 1, outE(0, .12f, q)) + .30f * wob(q, 16, 6), calm);
    p.bend = amp * wob(q - .04f, 14, 5.5f) * calm + recoil(cx); p.dy = wave(cx) * ease(0, .1f, q) + (fill > 0 ? bob(cx) : 0); p.dx = -34 * std::exp(-q * 14) * calm;
    bool full = fill <= 0 || t > fill + 1.35f; emit(G[id], p, full ? NAVY : GLASS); if (!full) pour(G[id], p, fill);
  };
  swell("e", at::e, 1011, .5f, at::fill + .14f); swell("a", at::a, 1185, -.45f, at::fill + .28f); swell("d", at::d, 1369, .55f, 0); swell("r", at::r, 1530, .5f, 0);

  // i, l, l: three drills. They stab through the floor line, then spring back.
  static const Shape whole{{{1612.2f, 975}, {1660, 959}, {1660, 1194}, {1612.5f, 1193.5f}}};
  static const Shape wholeF = [] { Shape s = whole; Poly o; for (size_t i = 0; i < 4; i++) { P a = s[0][i], b = s[0][(i + 1) % 4]; for (int j = 0; j < 20; j++) o.push_back({mix(a.x, b.x, j / 20.f), mix(a.y, b.y, j / 20.f)}); } return Shape{o}; }();
  auto drill = [&](const Shape& s, float t1, float cx, float side) {
    constexpr float T = .24f; if (t < t1 - T) return; Pose p; p.px = cx; float q = t - t1;
    if (q < 0) { float u = (q + T) / T; p.dy = -950 * (1 - u * u * u); p.sy = 1.45f; p.sx = .8f; }
    else {
      float w = wob(q, 21, 7.5f); p.sy = 1 - .46f * w * calm + .45f * std::exp(-q * 42); p.sx = 1 + .3f * w * calm - .2f * std::exp(-q * 42);
      p.dy = 26 * std::exp(-q * 11) * std::cos(q * 24) * calm; p.bend = side * wob(q - .05f, 15, 5.5f) * calm + recoil(cx);
      if (cx < 1650) { p.sy -= .22f * wob(t - at::pop + .06f, 24, 9) * calm; p.sy -= .30f * wob(t - at::star, 22, 7.5f) * calm; }
    }
    p.dx = 2.2f * std::sin(t * 88 + cx) * drilling(t);
    emit(s, p, NAVY); if (drilling(t) > .01f) stripes(warp(s, p), cx - 26, cx + 26, 900, GROUND, .9f * drilling(t));
  };
  drill(t < at::star ? wholeF : G["i"], at::i, 1636, -.28f); drill(G["l1"], at::l1, 1729, .26f); drill(G["l2"], at::l2, 1821, .34f);

  if (t > at::strike && t < at::pop + .2f) {  // gold races up the string to the crown
    float q = (t - at::strike) / (at::pop - at::strike), a = mix(GROUND + 362, 612, clamp(q)), b = mix(GROUND + 362, 612, clamp((q - .55f) / .95f)); if (b - a > 1) fx({rect(1721, a, 1737, b), disc({1729, a}, 14, 14)}, GOLD);
  }

  // the strike pops out a gold ball that opens into the star
  if (t >= at::pop) {
    constexpr P home{1624.4f, 900.8f}; float T = at::star - at::pop, q = clamp((t - at::pop) / T), s = q * T;
    float y0 = 612, rise = 60, g = 2 * std::pow(std::sqrt(rise) + std::sqrt(rise + home.y - y0), 2.f) / (T * T), v0 = -std::sqrt(2 * g * rise);
    P c{mix(1729, home.x, q), y0 + v0 * s + .5f * g * s * s}; float vy = v0 + g * s;
    float m = spring(t - at::pop - .30f, 17, 8), rot = -2 * PI * 1.0f * (1 - ease(at::pop + .2f, at::star, t)), k = 1;
    float ts = t - at::star, sx = 1, sy = 1;
    if (ts >= 0) { c = home; float w = wob(ts, 18, 6) * calm; sy = 1 - .42f * w; sx = 1 + .36f * w; c.y += 30 * w; rot = .32f * wob(ts - .03f, 13, 5) * calm; }
    else { float st = std::min(.45f, std::fabs(vy) * .00022f); sy = 1 + st; sx = 1 - st * .5f; k = mix(.9f, 1, m); }
    Poly o; Poly base = G["star"][0];
    for (auto p : base) {
      float x = p.x - home.x, y = p.y - home.y, r = std::hypot(x, y); x = mix(x / r * 24, x, m) * k; y = mix(y / r * 24, y, m) * k;
      float X = x * std::cos(rot) - y * std::sin(rot), Y = x * std::sin(rot) + y * std::cos(rot); o.push_back({c.x + X * sx, c.y + Y * sy});
    }
    if (ts > 0 && ts < .5f) for (int i = 0; i < 7; i++) {  // spark lines
      float a = -PI / 2 + (i - 3) * .52f, r0 = 128 + 95 * outE(0, .38f, ts), L = 46 * (1 - outE(.05f, .45f, ts)), w = 5; P d{std::cos(a), std::sin(a)}, n{-d.y, d.x}; if (L < 1) continue;
      P A{home.x + d.x * r0, home.y + d.y * r0}, B{A.x + d.x * L, A.y + d.y * L};
      out.push_back({{{{A.x + n.x * w, A.y + n.y * w}, {B.x + n.x * w * .4f, B.y + n.y * w * .4f}, {B.x - n.x * w * .4f, B.y - n.y * w * .4f}, {A.x - n.x * w, A.y - n.y * w}}}, GOLD, {}, 0, false});
    }
    out.push_back({{o}, GOLD, {}, 0, false});
  }
  return out;
}

struct Cam { float x, y, z; };
static Cam camera(float t) {
  auto k = [&](float a, float b) { return ease(a, b, t); };
  float x = 221, y = 1040, z = 1.32f;
  x = mix(x, 360, k(at::n - .05f, at::n + .45f)); x = mix(x, 762, k(at::f - .1f, at::s2 + .25f)); z = mix(z, 1.18f, k(at::n, at::s2 + .2f)); z *= 1 + .03f * ease(at::s2, at::squeeze, t);
  x = mix(x, 455, k(at::squeeze + .1f, at::circuit + .2f)); z = mix(z, 1.12f, k(at::squeeze + .1f, at::circuit + .1f)); y = mix(y, 965, k(at::squeeze + .2f, at::circuit + .3f));
  x = mix(x, 800, k(at::flick, at::a + .3f)); z = mix(z, 1.04f, k(at::flick, at::a + .2f)); y = mix(y, 1070, k(at::flick, at::S + .3f));
  x = mix(x, 1190, k(at::deck - .35f, at::l1)); z = mix(z, .87f, k(at::deck - .3f, at::l1)); y = mix(y, 1020, k(at::deck - .3f, at::derrick));
  x = mix(x, 1023, k(at::strike + .15f, at::star + .1f)); z = mix(z, .83f, k(at::strike + .15f, at::star + .1f)); z *= 1 + .018f * ease(at::star, at::end, t);
  return {x, y, z};
}

/// Exact-area polygon coverage (signed accumulation), so edges stay clean at any speed.
struct Raster {
  int w, h; vector<float> a; int y0 = 0, y1 = 0;
  Raster(int W, int H) : w(W), h(H), a(size_t(W + 2) * H) {}
  void clear() { if (y1 > y0) std::fill(a.begin() + size_t(y0) * (w + 2), a.begin() + size_t(y1) * (w + 2), 0.f); y0 = h; y1 = 0; }
  void edge(P p, P q) {
    if (p.y == q.y) return; float dir = 1; if (p.y > q.y) { std::swap(p, q); dir = -1; }
    if (q.y <= 0 || p.y >= h) return; float dxdy = (q.x - p.x) / (q.y - p.y), x = p.x; if (p.y < 0) { x -= p.y * dxdy; p.y = 0; }
    int e = std::min(h, int(std::ceil(q.y))); y0 = std::min(y0, int(p.y)); y1 = std::max(y1, e);
    for (int y = int(p.y); y < e; y++) {
      float* row = &a[size_t(y) * (w + 2)]; float dy = std::min(float(y + 1), q.y) - std::max(float(y), p.y), xn = x + dxdy * dy, d = dy * dir;
      float l = clamp(std::min(x, xn), 0, w), r = clamp(std::max(x, xn), 0, w); float lf = std::floor(l); int li = int(lf), ri = int(std::ceil(r));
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

int main(int argc, char** argv) {
  if (argc < 7) { std::fprintf(stderr, "usage: render glyphs start end step width height\n"); return 1; }
  std::ifstream in(argv[1]); std::string id; int ns;
  while (in >> id >> ns) { Shape s(ns); for (auto& q : s) { int n; in >> n; q.resize(n); for (auto& p : q) in >> p.x >> p.y; } G[id] = s; }
  if (G.size() != 12) { std::fprintf(stderr, "bad glyph file\n"); return 1; }
  for (float t = 0; t < at::end; t += .1f) scene(t);  // initialise statics before threading
  int f0 = atoi(argv[2]), f1 = atoi(argv[3]), step = atoi(argv[4]), W = atoi(argv[5]), H = atoi(argv[6]); float U = std::min(W / 1920.f, H / 1080.f);
  const RGB bg = hex(0xFFFFFF);

  auto frame = [&](int fr, vector<uint8_t>& px) {
    struct A { float r = 0, g = 0, b = 0, a = 0; }; vector<A> acc(size_t(W) * H), one(size_t(W) * H); Raster R(W, H), K(W, H);
    float t0 = float(fr) / FPS; Cam c0 = camera(t0);
    for (int s = 0; s < SUB; s++) {
      float t = t0 + SHUTTER * s / SUB; Cam c = camera(t); std::fill(one.begin(), one.end(), A{});
      auto X = [&](P p) { return P{W * .5f + (p.x - c.x) * c.z * U, H * .5f + (p.y - c.y) * c.z * U}; };
      for (auto& it : scene(t)) {
        R.clear(); float bx0 = 1e9f, bx1 = -1e9f;
        for (auto& q : it.s) for (size_t i = 0; i < q.size(); i++) { P a = X(q[i]), b = X(q[(i + 1) % q.size()]); R.edge(a, b); bx0 = std::min(bx0, a.x); bx1 = std::max(bx1, a.x); }
        bool cl = !it.clip.empty();
        if (cl) {  // turn the clip shape's edge deltas into coverage
          K.clear(); for (auto& q : it.clip) for (size_t i = 0; i < q.size(); i++) K.edge(X(q[i]), X(q[(i + 1) % q.size()]));
          for (int y = K.y0; y < K.y1; y++) { float a = 0, *r = &K.a[size_t(y) * (W + 2)]; for (int x = 0; x < W + 2; x++) r[x] = a += r[x]; }
        }
        vector<Poly> mk; if (it.masked) for (auto& q : it.mask) { Poly o; for (auto p : q) o.push_back(X(p)); mk.push_back(o); }
        int x0 = int(clamp(bx0 - 1, 0, W)), x1 = int(clamp(bx1 + 2, 0, W)); float rad = it.maskR * c.z * U;
        for (int y = R.y0; y < R.y1; y++) {
          if (cl && (y < K.y0 || y >= K.y1)) continue;
          float sum = 0; float* row = &R.a[size_t(y) * (W + 2)];
          for (int x = 0; x < x0; x++) sum += row[x];
          for (int x = x0; x < x1; x++) {
            sum += row[x]; float a = std::min(1.f, std::fabs(sum)) * it.alpha; if (cl) a *= std::min(1.f, std::fabs(K.a[size_t(y) * (W + 2) + x])); if (a < .002f) continue;
            if (it.masked) {
              float best = 1e9f;
              for (auto& q : mk) for (size_t i = 1; i < q.size(); i++) { float dx = q[i].x - q[i - 1].x, dy = q[i].y - q[i - 1].y, ex = x + .5f - q[i - 1].x, ey = y + .5f - q[i - 1].y, k = clamp((ex * dx + ey * dy) / (dx * dx + dy * dy + 1e-6f)); ex -= dx * k; ey -= dy * k; best = std::min(best, ex * ex + ey * ey); }
              a *= clamp(rad - std::sqrt(best) + .5f); if (a <= 0) continue;
            }
            A& o = one[size_t(y) * W + x]; o.r = it.c.r * a + o.r * (1 - a); o.g = it.c.g * a + o.g * (1 - a); o.b = it.c.b * a + o.b * (1 - a); o.a = a + o.a * (1 - a);
          }
        }
      }
      for (size_t i = 0; i < acc.size(); i++) { acc[i].r += one[i].r / SUB; acc[i].g += one[i].g / SUB; acc[i].b += one[i].b / SUB; acc[i].a += one[i].a / SUB; }
    }
    float floorY = H * .5f + (GROUND + 2 - c0.y) * c0.z * U, reach = 118 * c0.z * U;
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      RGB c = bg;
      float d = y + .5f - floorY;
      if (d > 0 && d < reach) {  // floor reflection, softer with distance
        float bl = .6f + d / reach * 5 * U, my = floorY - d; A s; float wt = 0;
        for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { int sx = int(x + i * bl * .5f + .5f), sy = int(my + j * bl * .5f); if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue; float w = std::exp(-(i * i + j * j) * .35f); const A& q = acc[size_t(sy) * W + sx]; s.r += q.r * w; s.g += q.g * w; s.b += q.b * w; s.a += q.a * w; wt += w; }
        float k = .34f * (1 - ocean(t0)) * std::pow(1 - d / reach, 1.7f) / wt; c = {c.r * (1 - s.a * k) + s.r * k, c.g * (1 - s.a * k) + s.g * k, c.b * (1 - s.a * k) + s.b * k};
      }
      const A& q = acc[size_t(y) * W + x]; c = {c.r * (1 - q.a) + q.r, c.g * (1 - q.a) + q.g, c.b * (1 - q.a) + q.b};
      uint32_t n = uint32_t(x) * 374761393u + uint32_t(y) * 668265263u; n = (n ^ n >> 13) * 1274126177u; float dz = c.r + c.g + c.b > 2.999f ? 0 : ((n >> 16 & 255) / 255.f - .5f) / 255;  // static dither
      uint8_t* o = &px[(size_t(y) * W + x) * 3]; o[0] = uint8_t(clamp(c.r + dz) * 255 + .5f); o[1] = uint8_t(clamp(c.g + dz) * 255 + .5f); o[2] = uint8_t(clamp(c.b + dz) * 255 + .5f);
    }
  };
  int T = std::max(1u, std::thread::hardware_concurrency());
  for (int f = f0; f < f1; f += step * T) {  // one frame per core, written in order
    vector<vector<uint8_t>> px(T, vector<uint8_t>(size_t(W) * H * 3)); vector<std::thread> pool; int n = 0;
    for (; n < T && f + n * step < f1; n++) pool.emplace_back(frame, f + n * step, std::ref(px[n]));
    for (auto& th : pool) th.join();
    for (int i = 0; i < n; i++) std::fwrite(px[i].data(), 1, px[i].size(), stdout);
  }
}
