// Scene 5 - the burst planet rains into a white world and becomes the logo.
#pragma once
#include "core.hpp"

struct Lockup {
  const Logo& G;
  float t, s, form, wob, landT, starRot, starTilt;
  V star;
  Camera cam;
  static constexpr float FLOOR = -2.75f, DEPTH = .3f, CELL = .24f;
  struct Blob { V p; float r; };
  std::vector<Blob> blobs;
  V key = norm(V(-.45f, .75f, .6f));
  V home{6.014f, 1.222f, 0};

  Lockup(const Logo& g, float time) : G(g), t(time) {
    s = t - cue::burst; landT = t - cue::land;
    form = ease(.55f, 2.3f, s);
    wob = .07f * (1 - ease(1.6f, 3.4f, s));
    if (s < 2.35f)
      for (int i = 0; i < 30; i++) {
        float tx = -2.7f + 10.6f * (i + .5f) / 30, ty = -1.3f + 1.7f * h1(i, 1), lag = .5f * h1(i, 2);
        V dir = norm(V(h1(i, 3) - .5f, h1(i, 4) - .42f, h1(i, 5) - .35f));
        float o = outE(0, .9f, s), in = ease(.45f + lag, 1.6f + lag, s);
        V away = V(tx * .4f, 0, 0) + dir * V(1 + 8.5f * o) + V(std::sin(t * 2 + i) * .3f, std::cos(t * 1.7f + i) * .3f, 0);
        blobs.push_back({mix(away, V(tx, ty, 0), in), (.32f + .5f * h1(i, 6)) * (1 - ease(1.7f, 2.35f, s))});
      }
    float fall = clamp((s - 1.2f) / (cue::land - cue::burst - 1.2f));
    float arc = 1 - fall;
    star = home + V(-7.5f * arc * std::cos(arc * 2.2f), 6.5f * std::sin(arc * PI * .72f) + 1.5f * arc, 6.0f * std::sin(arc * PI) * arc);
    if (landT > 0) star.y -= .16f * std::exp(-landT * 7) * std::sin(landT * 26);
    starTilt = arc * 13;
    starRot = arc * 4;
    float in = ease(0, 3.2f, s), dr = s * .1f;
    float k = landT > 0 ? .07f * std::exp(-landT * 8) : 0;
    V from(mix(-9.5f, 0, in), mix(3.6f, .55f, in) + k * std::sin(t * 80), mix(12.5f, 19.6f, in) - dr);
    cam = Camera::look(from, V(0, mix(.6f, -.12f, in) + k * std::sin(t * 80), 0), mix(-.22f, 0, in), 3.0f);
  }

  static float extrude(float d2, float z, float half, float rd) {
    float x = d2 + rd, y = std::fabs(z) - half + rd;
    return std::min(std::max(x, y), 0.f) + std::hypot(std::max(x, 0.f), std::max(y, 0.f)) - rd;
  }
  /// Sideways speed of the ray being traced: how fast it can leave a block's cell.
  static inline thread_local float lateral = 1;
  /// Droplets close enough to the current ray to matter.
  static inline thread_local Blob near[32];
  static inline thread_local int nearN = 0;
  float infy(V p) const {  // letter-shaped blocks flying in cell by cell
    float d2 = G.infy.at(p.x, p.y);
    if (s > 2.75f) return extrude(d2, p.z, DEPTH, .04f);
    if (d2 > .3f) return d2 - .2f;
    float cx = std::floor(p.x / CELL), cy = std::floor(p.y / CELL), r = h1(int(cx), int(cy), 4);
    float fx = p.x - (cx + .5f) * CELL, fy = p.y - (cy + .5f) * CELL;
    float a = ease(.25f + .9f * r, 1.75f + .9f * r, s), gap = .035f * (1 - a);
    float z = p.z - (1 - a) * (r > .5f ? 7.f : -11.f) * (.4f + h1(int(cx), int(cy), 8));
    float cell = std::max(std::fabs(fx), std::fabs(fy)) - CELL * .5f + gap;
    float d = extrude(std::max(d2, cell), z, DEPTH, .02f);
    float border = CELL * .5f - std::max(std::fabs(fx), std::fabs(fy));
    return a > .999f ? std::min(d, border + .05f) : std::min(d, std::max(border, 0.f) / lateral + .02f);
  }
  float sea(V p) const {
    if (form < .01f && nearN == 0) return 1e9f;
    float g = (1 - form) * .4f;
    float d = extrude(G.sea.at(p.x, p.y) + g, p.z, DEPTH, .07f);
    if (wob > .001f) d += wob * std::sin(p.x * 3.1f + t * 5) * std::sin(p.y * 4.3f - t * 6) * std::sin(p.z * 3 + t * 4 + p.x);
    if (!blobs.empty()) {
      float b = 1e9f;
      for (int i = 0; i < nearN; i++) b = smin(b, len(p - near[i].p) - near[i].r, .55f);
      if (nearN) d = form < .02f ? b : smin(d, b, .5f * (1 - ease(1.8f, 2.35f, s)));
    }
    return d * (wob > .001f ? .8f : 1.f);
  }
  float starD(V p) const {
    V q = p - star; float l = len(q); if (l > 1.7f) return l - 1.4f;
    float c = std::cos(starTilt), n = std::sin(starTilt); q = V(q.x * c - q.z * n, q.y, q.x * n + q.z * c);
    c = std::cos(starRot); n = std::sin(starRot); q = V(q.x * c - q.y * n, q.x * n + q.y * c, q.z);
    float d2 = G.star.at(q.x + home.x, q.y + home.y);
    float th = .1f + .75f * std::min(std::max(-d2, 0.f), .42f);  // bevelled to a ridge
    return std::max(d2, std::fabs(q.z) - th) * .72f;
  }
  float map(V p, int* id = nullptr) const {
    float a = infy(p), b = sea(p), c = s > 1.2f ? starD(p) : 1e9f;
    float m = std::min(a, std::min(b, c));
    if (id) *id = m == a ? 0 : m == b ? 1 : 2;
    return m;
  }

  V sky(V d) const {
    float y = d.y;
    V c = mix(V(.90f, .95f, .985f), V(.60f, .79f, .92f), sstep(-.02f, .75f, std::fabs(y)));
    float g = std::max(0.f, dot(d, norm(V(.32f, .13f, -1))));
    c += V(.10f, .055f, -.02f) * V(std::pow(g, 14.f));
    return c;
  }
  V studio(V d) const {  // reflection environment: softboxes over the sky
    V c = sky(d) * V(.75f);
    c = mix(c, V(.05f, .12f, .22f), sstep(.0f, -.5f, d.y) * .8f);
    c += V(1.5f) * V(sstep(.10f, .0f, std::fabs(d.y - .55f - .18f * d.x)) * sstep(-.2f, .2f, d.z));
    c += V(.6f, .8f, 1.f) * V(sstep(.07f, .0f, std::fabs(d.x + .65f)));
    return c;
  }
  V surface(V p, V d, int id) const {
    constexpr float e = .006f; lateral = 1;
    auto m = [&](V q) { return id == 0 ? infy(q) : id == 1 ? sea(q) : starD(q); };
    V n = norm(V(m(p + V(e, 0, 0)) - m(p - V(e, 0, 0)), m(p + V(0, e, 0)) - m(p - V(0, e, 0)), m(p + V(0, 0, e)) - m(p - V(0, 0, e))));
    float nl = clamp(dot(n, key)), f = std::pow(1 - clamp(-dot(d, n)), 5.f);
    V r = studio(reflect(d, n));
    if (id == 0) return srgb(0x0278BD) * V(.62f + .5f * nl) + r * V(.012f + .4f * f);
    if (id == 1) {
      float wet = 1 - ease(2.0f, 3.8f, s);
      V base = mix(srgb(0x0B2444), srgb(0x0878D0), wet * (.6f + .3f * std::sin(p.x * 2 + p.y * 3 + t * 4)));
      return base * V(.75f + .55f * nl) + r * mix(V(1), V(.35f, .75f, 1.1f), wet) * V(.006f + .19f * wet + .45f * f);
    }
    V gold = srgb(0xFBA800);
    return gold * V(.62f + .62f * nl) + gold * r * V(.28f) + V(1, .9f, .6f) * V(.8f * std::pow(clamp(dot(reflect(d, n), key)), 40.f)) + r * V(.4f * f);
  }
  bool trace(V o, V d, float& tm, V& c) const {
    float zf = s < 2.75f ? 15.f : 1.1f, yT = s < 3.1f ? 9.f : 2.6f, a = 0, b = 60;  // clip to the box the logo lives in
    auto slab = [&](float ro, float rd, float lo, float hi) { float i = 1 / (std::fabs(rd) < 1e-6f ? 1e-6f : rd), x = (lo - ro) * i, y = (hi - ro) * i; a = std::max(a, std::min(x, y)); b = std::min(b, std::max(x, y)); };
    slab(o.z, d.z, -zf, s < 3.1f ? std::max(zf, 7.5f) : zf); slab(o.y, d.y, FLOOR, yT); slab(o.x, d.x, -11, 11);
    if (a >= b) return false;
    tm = a; lateral = std::max(.05f, std::hypot(d.x, d.y));
    nearN = 0;
    for (auto& q : blobs) {
      V m = q.p - o; float k = dot(m, d), reach = q.r + .7f;
      if (q.r > .01f && dot(m, m) - k * k < reach * reach) near[nearN++] = q;
    }
    for (int i = 0; i < (s < 2.75f ? 300 : 150) && tm < b; i++) {
      V p = o + d * V(tm); int id; float m = map(p, &id);
      if (m < .0011f * (1 + tm * .15f)) { c = surface(p, d, id); return true; }
      tm += m;
    }
    return false;
  }
  Hit shade(V o, V d) const {
    V c; float tm;
    if (trace(o, d, tm, c)) return {c, tm};
    if (d.y < -.001f) {  // mirror sea
      float k = (FLOOR - o.y) / d.y; V p = o + d * V(k);
      if (k < 90) {
        float r = std::hypot(p.x - home.x, p.z), rp = landT > 0 ? .05f * std::exp(-landT * 1.3f) * std::sin(r * 5 - landT * 16) * sstep(landT * 3.6f, landT * 3.6f - 1.2f, r) : 0;
        float calm = .012f + .05f * (1 - ease(1, 4, s));
        V n = norm(V(rp + calm * (noise(V(p.x * 1.3f, t * .8f, p.z * 2.2f)) - .5f) * 2, 1, rp + calm * 2 * (noise(V(p.x * 1.1f + 9, t * .7f, p.z * 2.6f)) - .5f) * 2));
        V rd = reflect(d, n); rd.y = std::fabs(rd.y);
        V rc = sky(rd); float t2; V hc;
        if (trace(p + V(0, .01f, 0), rd, t2, hc)) rc = mix(rc, hc, .62f * std::exp(-t2 * .05f));
        V w = mix(rc * V(.90f, .955f, .985f), sky(V(d.x, 0, d.z)), sstep(14, 60, k));
        return {w, k};
      }
    }
    return {sky(d)};
  }
  void dots(std::vector<Dot>& out, float dt) const {
    if (s < 1.9f)
      for (int i = 0; i < 900; i++) {  // the planet's spray crossing the lens
        V n = norm(V(h1(i, 1) - .5f, h1(i, 2) - .45f, h1(i, 3) - .5f)); float v = 3 + 13 * h1(i, 4);
        auto at = [&](float q) { return n * V(1 + v * (1 - std::exp(-q * 1.8f))) - V(0, 2.4f * q * q, 0); };
        V p = at(s); if (p.y < FLOOR) continue;
        out.push_back({p, at(std::max(0.f, s - dt)), .02f + .07f * h1(i, 5) * h1(i, 6), i % 9 ? srgb(0x0A6AB0) : srgb(0xFBA800) * V(1.2f), true});
      }
    if (landT > 0 && landT < 1.6f)
      for (int i = 0; i < 160; i++) {
        float a = h1(i, 7) * 2 * PI, v = 1 + 4 * h1(i, 8);
        auto at = [&](float q) { return star + V(std::cos(a) * v * (1 - std::exp(-q * 3)), std::sin(a) * v * (1 - std::exp(-q * 3)) - 1.6f * q * q, .7f * h1(i, 9)); };
        out.push_back({at(landT), at(std::max(0.f, landT - dt)), .035f * h1(i, 10) * clamp(1 - landT / 1.6f), i % 4 ? srgb(0xFBA800) : srgb(0x0278BD), true});
      }
  }
};
