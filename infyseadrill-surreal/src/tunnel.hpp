// Scene 3 - the drill's point of view: a spinning throat of water that ends in gold.
#pragma once
#include "planet.hpp"

struct Tunnel {
  float t, s, z0;
  Camera cam;
  const Logo& G;
  static V path(float z) {  // straightens out so the star comes into view
    float k = clamp((17 - z) / 12);
    return {.6f * k * std::sin(z * .33f), .5f * k * std::cos(z * .27f + 1), z};
  }

  Tunnel(const Logo& g, float time) : t(time), G(g) {
    s = t - cue::tunnel; z0 = 5 * s + 1.4f * s * s;
    cam = Camera::look(path(z0), path(z0 + 3.2f), s * 1.5f + s * s * .5f, 1.0f - .16f * s);
  }
  float starZ() const { return 21.4f; }

  Hit shade(V o, V d) const {
    float tm = .2f; V p;
    for (int i = 0; i < 44; i++) {
      p = o + d * V(tm); V c = path(p.z);
      float a = std::atan2(p.y - c.y, p.x - c.x), r = std::hypot(p.x - c.x, p.y - c.y);
      float w = 1.25f + .16f * std::sin(a * 3 + p.z * 1.1f - t * 3) + .09f * std::sin(a * 7 - p.z * 2.3f + t * 5);
      float m = (w - r) * .62f; if (m < .002f * tm) break; tm += std::max(m, .004f); if (tm > 34) break;
    }
    V c = path(p.z);
    float a = std::atan2(p.y - c.y, p.x - c.x), sw = a + p.z * .55f - t * 1.2f;
    V q(std::cos(sw) * 1.7f, std::sin(sw) * 1.7f, p.z * .75f);
    float n = fbm(q * V(1.6f) + V(0, 0, t * .8f), 4), rg = 1 - std::fabs(2 * fbm(q * V(2.6f) + V(3, n * 2, t), 3) - .95f) * 2.2f;
    rg = clamp(rg); rg = rg * rg * rg * rg * rg;  // caustic filaments
    V col = mix(srgb(0x010A18), srgb(0x07508F), sstep(.25f, .7f, n)) + V(.12f, .75f, 1.1f) * V(rg * .5f) + V(.5f, .05f, .55f) * V(.4f * sstep(.52f, .75f, noise(q * V(.7f) + V(9))));
    // Infy circuitry burned into the walls
    float lane = fract(sw * 14 / (2 * PI)), zz = p.z * .5f + h1(int(std::floor(sw * 14 / (2 * PI)))) * 7;
    float wire = (1 - sstep(.03f, .09f, std::fabs(lane - .5f))) * (h1(int(std::floor(zz)), int(std::floor(sw * 14 / (2 * PI)))) > .55f ? 1 : 0);
    col += V(.05f, .6f, 1) * V(wire * (.35f + 3 * std::exp(-7 * fract(zz * .4f - t * 1.6f))));
    float gold = ease(.7f, 2.3f, s), fog = 1 - std::exp(-tm * mix(.12f, .05f, gold));
    col = mix(col, mix(V(.01f, .1f, .24f), V(1.0f, .42f, .04f), gold), fog);
    // the find
    float zs = starZ(), depth = tm;
    if (zs > o.z && d.z > 0) {
      float k = (zs - o.z) / d.z;
      V h = o + d * V(k), cs = path(zs); float x = h.x - cs.x, y = h.y - cs.y;
      float an = -t * 2.2f, X = (x * std::cos(an) - y * std::sin(an)) * .95f, Y = (x * std::sin(an) + y * std::cos(an)) * .95f;
      float sd = G.star.at(X + 6.014f, Y + 1.222f);
      float vis = ease(.5f, 1.6f, s);
      col += V(2.4f, 1.15f, .18f) * V(vis * .4f * std::exp(-std::max(sd, 0.f) * 2.2f));
      if (sd < 0 && k < tm + 6) { col = mix(col, V(2.6f, 1.25f, .12f) * V(.55f + clamp(-sd) * 3.2f), vis * sstep(0, -.02f, sd)); depth = k; }
    }
    return {col * V(clamp(s * 6)), depth};
  }
  void dots(std::vector<Dot>& out, float dt) const {
    float v = 5 + 2.8f * s;
    for (int i = 0; i < 700; i++) {
      float z = z0 + fract(h1(i, 1) - z0 * .09f) * 11 + .5f, a = h1(i, 2) * 2 * PI + z * .5f, r = .25f + .85f * h1(i, 3);
      V c = path(z), p = c + V(std::cos(a) * r, std::sin(a) * r, 0);
      out.push_back({p, p + V(0, 0, v * dt * 1.6f), .002f + .004f * h1(i, 4), (i % 6 ? V(.5f, .85f, 1.1f) : V(1.6f, .8f, .15f)) * V(.9f), false});
    }
  }
};
