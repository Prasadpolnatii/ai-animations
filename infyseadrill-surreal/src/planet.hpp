// Scenes 2 and 4 - Sea + drill: a planet made only of ocean, bored open by a colossal drill.
#pragma once
#include "core.hpp"

inline V space(V d, float t) {
  float n = fbm(d * V(2.2f) + V(0, t * .02f, 3), 4), m = fbm(d * V(3.4f) + V(9, 2, t * .03f), 4);
  V c = V(.003f, .005f, .02f) + V(.02f, .12f, .26f) * V(sstep(.42f, .85f, n)) + V(.34f, .03f, .30f) * V(sstep(.48f, .9f, m));
  V g = d * V(90);
  int i = int(std::floor(g.x)), j = int(std::floor(g.y)), k = int(std::floor(g.z));
  float s = h1(i, j, k);
  if (s > .992f) {
    V q = g - V(i + .5f, j + .5f, k + .5f);
    c += mix(V(.6f, .8f, 1), V(1, .8f, .6f), h1(i, j, k + 99)) * V(2.2f * std::exp(-dot(q, q) * 16) * (s - .992f) * 125);
  }
  return c;
}

struct Planet {
  static constexpr float R = 2;
  float t, tip, spin, hitT, crack, swell;
  Camera cam;
  V L = norm(V(-.6f, .5f, .7f));

  explicit Planet(float time) : t(time) {
    hitT = t - cue::impact;
    spin = t * 7 + std::max(0.f, hitT) * 6;
    tip = hitT < 0 ? mix(1.95f, 9.5f, std::pow(clamp(-hitT / 2.0f), 1.5f)) : 1.95f - 1.9f * outE(0, 1.9f, hitT);
    crack = ease(cue::crack - .1f, cue::burst, t);
    swell = .28f * crack * crack;
    if (t < 10) {
      float a = ease(cue::planet, cue::impact + .1f, t), b = ease(cue::impact + .6f, cue::tunnel, t), yaw = -1.0f + .28f * (t - cue::planet);
      float dist = mix(4.0f, 7.4f, a) - 4.0f * b * b;
      V from = V(std::sin(yaw), mix(.12f, .42f, a) + .75f * b, std::cos(yaw)) * V(dist);
      float k = hitT > 0 ? .10f * std::exp(-hitT * 3.5f) : 0;
      V sh(k * std::sin(t * 71), k * std::sin(t * 83 + 1), 0);
      cam = Camera::look(from + sh, mix(V(.9f, .9f, 0), V(0, 1.15f, 0), a) + sh, mix(-.75f, -.32f, a), 1.7f);
    } else {
      float k = .06f * crack;
      cam = Camera::look(V(k * std::sin(t * 91), 1.2f, 8.2f - .8f * crack), V(0, k * std::sin(t * 77), 0), .2f, 1.7f);
    }
  }

  /// Fluted cone, then a braid of three square bars: the "ill" of drill, twisted into a shaft.
  float drill(V p, float* groove = nullptr) const {
    float h = p.y - tip, r = std::hypot(p.x, p.z);
    if (r > 1.6f) return r - 1.1f;
    if (h < -1) return std::max(-h - .2f, .1f);
    float a = std::atan2(p.z, p.x) + h * 2.9f - spin;
    float f = std::fabs(fract(a * 3 / (2 * PI)) - .5f) * 2;
    float rad = .72f * std::pow(clamp(h / 1.9f), .8f), flute = sstep(.18f, .5f, f);
    float d = std::max((r - rad * (.66f + .34f * flute)) * .5f, std::max(-h, h - 2.1f) * .8f);
    if (groove) *groove = h < 2.1f ? 1 - sstep(.0f, .28f, f) : 0;
    d = std::min(d, std::max(std::max(r - .8f, std::fabs(h - 2.15f) - .1f), r > .8f ? 0.f : -1.f) * .9f);
    if (h > 2) {
      for (int i = 0; i < 3; i++) {
        float b = i * 2 * PI / 3 - h * .9f + spin * .5f, cx = .36f * std::cos(b), cz = .36f * std::sin(b);
        float x = p.x - cx, z = p.z - cz, c = std::cos(b), s = std::sin(b);
        d = std::min(d, (std::max(std::fabs(x * c + z * s), std::fabs(z * c - x * s)) - .2f) * .7f);
      }
    }
    return d;
  }

  float sea(V p, int oct) const {
    float l = len(p);
    if (l > R + 1.3f) return l - R - 1.0f;
    V n = p * V(1 / (l + 1e-6f));
    float w = .17f * (fbm(n * V(3.1f) + V(t * .25f, -t * .16f, t * .1f), oct) - .5f);
    float v = 1 - std::fabs(2 * noise(n * V(6.5f) + V(0, t * .5f, 0)) - 1);
    w += .045f * v * v;
    float th = std::acos(clamp(n.y, -1, 1));
    if (hitT > 0 && t < 10) {
      float q = th - hitT * 1.25f;
      w += .17f * std::exp(-hitT * .7f) * std::exp(-q * q * 9) * std::cos(q * 17);             // planet-wide tsunami
      float cr = th - .47f - .1f * hitT;
      w += .75f * hitT * 2.3f * std::exp(-hitT * 2.3f) * std::exp(-cr * cr * 130) * (.6f + .8f * noise(V(std::atan2(n.z, n.x) * 5, 2, hitT)));  // splash crown
      w -= .55f * clamp(hitT * 3) * std::exp(-th * th * 9);                                          // whirlpool mouth
    }
    if (swell > 0) w += swell * (1 + .8f * (noise(n * V(5) + V(0, 0, t * 6)) - .5f));
    return (l - R - w) * .62f;
  }

  V env(V d) const {
    V c = space(d, t);
    float s = std::max(0.f, dot(d, L));
    c += V(.8f, .95f, 1.1f) * V(std::pow(s, 24.f) * 1.6f + std::pow(s, 400.f) * 8);
    c += V(.8f, .10f, .5f) * V(std::pow(std::max(0.f, dot(d, norm(V(.9f, -.1f, -.5f)))), 7.f) * .22f);
    c += V(.05f, .4f, .8f) * V(std::pow(std::max(0.f, dot(d, norm(V(.3f, 1, .2f)))), 5.f) * .6f);
    return c;
  }

  V water(V p, V d) const {
    constexpr float e = .012f;
    V n = norm(V(sea(p + V(e, 0, 0), 5) - sea(p - V(e, 0, 0), 5), sea(p + V(0, e, 0), 5) - sea(p - V(0, e, 0), 5), sea(p + V(0, 0, e), 5) - sea(p - V(0, 0, e), 5)));
    float f = .03f + .97f * std::pow(1 - clamp(-dot(d, n)), 5.f), l = len(p);
    V r = norm(d + n * V(-.35f));  // bent view ray: how close it passes the burning core
    float b = dot(p, r), miss = std::max(0.f, l * l - b * b);
    float nl = clamp(dot(n, L) * .5f + .5f);
    V c = mix(srgb(0x020B18), srgb(0x07508F), nl * nl) + V(.0f, .35f, .5f) * V(.55f * std::pow(1 - clamp(-dot(d, n)), 2.f) * nl);
    c += V(1.5f, .55f, .02f) * V(std::exp(-miss * 3.4f) * (.75f + 2.4f * crack));
    c += V(.5f, .9f, 1) * V(.55f * sstep(.045f, .16f, l - R - swell));  // foam on crests
    c = mix(c, env(reflect(d, n)), f);
    float gl = std::max(0.f, dot(reflect(d, n), L));
    c += V(1, 1, 1) * V(std::pow(gl, 180.f) * 3);
    if (crack > 0) {
      V q = p * V(1.7f);
      float v = std::min(std::fabs(noise(q) - .5f), std::fabs(noise(q * V(2.1f) + V(5)) - .5f) * 1.3f);
      c += V(4.5f, 1.9f, .3f) * V(crack * (1 - sstep(.0f, .02f + .07f * crack, v)));
    }
    return c;
  }

  Hit shade(V o, V d) const {
    V c = env(d) ;
    float depth = 1e9f, tm = 0;
    // bound: slab of the drill column and the planet
    bool drilling = t < 10;
    float b = dot(o, d), q = dot(o, o) - b * b, reach = R + 1.0f;
    float tS = q < reach * reach ? std::max(0.f, -b - std::sqrt(reach * reach - q)) : 1e9f;
    float tD = 1e9f;
    if (drilling) {
      float A = d.x * d.x + d.z * d.z, B = o.x * d.x + o.z * d.z, C = o.x * o.x + o.z * o.z - .95f, D = B * B - A * C;
      if (C < 0) tD = 0; else if (D > 0 && -B > 0) tD = (-B - std::sqrt(D)) / A;
    }
    tm = std::min(tS, tD);
    bool hit = false;
    if (tm < 1e8f)
      for (int i = 0; i < 120 && tm < 26; i++) {
        V p = o + d * V(tm);
        float s = tS < 1e8f ? sea(p, 3) : 1e9f, g = drilling ? drill(p) : 1e9f;
        if (drilling && hitT > 0) s = std::max(s, .12f - g * 1.4f);  // the drill parts the water
        float m = std::min(s, g);
        if (m < .0015f * tm) {
          hit = true; depth = tm;
          if (g < s) {
            constexpr float e = .004f;
            V n = norm(V(drill(p + V(e, 0, 0)) - drill(p - V(e, 0, 0)), drill(p + V(0, e, 0)) - drill(p - V(0, e, 0)), drill(p + V(0, 0, e)) - drill(p - V(0, 0, e))));
            float gr = 0; drill(p, &gr);
            float f = .55f + .45f * std::pow(1 - clamp(-dot(d, n)), 4.f);
            c = env(reflect(d, n)) * V(.95f, 1.02f, 1.15f) * V(f * 1.5f) + srgb(0x0B2444) * V(1.6f * clamp(dot(n, L) * .6f + .4f)) + V(.5f, .6f, .7f) * V(.5f * clamp(dot(n, L)));
            c += V(.05f, .7f, 1.3f) * V(gr * (.7f + 1.6f * std::pow(.5f + .5f * std::sin(p.y * 7 - t * 22), 6.f)));  // Infy energy in the flutes
            if (p.y < 3 && hitT > 0) c += V(1.2f, .5f, .05f) * V(.35f * sstep(3, 0, p.y));
          } else c = water(p, d);
          break;
        }
        tm += m;
        if (!drilling && tm > tS + 8) break;
      }
    if (!hit) {  // atmosphere
      float close = b < 0 ? std::sqrt(q) : 9;
      c += V(.05f, .42f, .85f) * V(.55f * std::exp(-std::max(0.f, close - R - swell) * 5));
      c += V(1.6f, .6f, .05f) * V(crack * 1.2f * std::exp(-std::max(0.f, close - R) * 2));
    }
    // data rings: Infy's signal orbiting the planet
    V rn = norm(V(.34f, 1, .18f));
    float tr = -dot(o, rn) / dot(d, rn);
    if (tr > 0 && tr < depth) {
      V p = o + d * V(tr); float r = len(p);
      if (r > 2.75f && r < 4.3f) {
        int lane = int(std::floor((r - 2.75f) / .055f));
        float lf = fract((r - 2.75f) / .055f), a = std::atan2(dot(p, V(0, 0, 1)), p.x) / (2 * PI) + t * (.05f + .06f * h1(lane, 7)) * (lane % 3 ? 1 : -1.4f);
        float seg = a * (60 + 40 * h1(lane, 3)); int id = int(std::floor(seg));
        float on = h1(lane, id, 11) > .52f ? 1.f : 0.f, sf = fract(seg);
        float k = on * sstep(.12f, .22f, lf) * sstep(.88f, .78f, lf) * sstep(0, .06f, sf) * sstep(1, .94f, sf);
        float hot = h1(lane, id, 12); hot = hot > .93f ? 3.f : .55f;
        k *= sstep(2.75f, 2.9f, r) * sstep(4.3f, 3.7f, r) * (1 - crack);
        c = c * V(1 - .35f * k) + mix(srgb(0x0278BD), V(.1f, .8f, 1.1f), hot * .3f) * V(k * hot);
      }
    }
    return {c, depth};
  }

  void dots(std::vector<Dot>& out, float dt) const {
    if (t < 10 && hitT > 0)
      for (int i = 0; i < 1100; i++) {  // splash, pulled back by the planet's own gravity
        float a = h1(i, 1) * 2 * PI, up = 1.2f + 3.6f * h1(i, 2), sd = .5f + 1.5f * h1(i, 3), lag = h1(i, 4) * .35f;
        auto at = [&](float s) { s = std::max(0.f, s - lag); float rr = .75f + sd * s; return V(std::cos(a) * rr, 1.85f + up * s - 2.1f * s * s, std::sin(a) * rr); };
        V p = at(hitT); if (len(p) < R || hitT < lag) continue;
        out.push_back({p, at(hitT - dt), .008f + .028f * h1(i, 5) * h1(i, 6), V(.35f, .75f, 1.1f), true});
      }
    if (crack > 0)
      for (int i = 0; i < 500; i++) {
        V n = norm(V(h1(i, 1) - .5f, h1(i, 2) - .5f, h1(i, 3) - .5f)); float s = crack * (2.f + 4 * h1(i, 4));
        out.push_back({n * V(R + s * s * .25f), n * V(R + s * s * .22f), .02f * h1(i, 5) + .006f, V(3, 1.3f, .2f), false});
      }
  }
};
