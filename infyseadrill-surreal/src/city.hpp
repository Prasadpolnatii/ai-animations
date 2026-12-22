// Scene 1 - Infy: a living city of data. From the street it is chaos; from above it spells the name.
#pragma once
#include "core.hpp"

struct City {
  static constexpr int N = 420;
  static constexpr float S = .07f;
  float t;
  Camera cam;
  std::vector<float> hgt, in;
  float ox = -5.6f - N * S / 2, oz = .5f - N * S / 2;

  City(const Logo& L, float time) : t(time), hgt(N * N), in(N * N) {
    float grow = outE(.1f, 2.6f, t);
    for (int k = 0; k < N; k++) for (int i = 0; i < N; i++) {
      float x = ox + (i + .5f) * S, z = oz + (k + .5f) * S;
      float d = L.infy.at(x, -z), r = h1(i, k), m = in[k * N + i] = d < .012f ? 1.f : 0.f;
      float block = noise(V(x * 1.3f, 3, z * 1.3f));
      float wave = .5f + .5f * std::sin(x * 2.1f + z * 1.4f - t * 5 + block * 5);
      float low = .04f + .34f * block * block * r + .09f * wave * r + (h1(i / 3, k / 3, 5) > .93f ? .45f * r : 0);
      low *= mix(1.f, .35f, ease(2.4f, 3.7f, t) * sstep(2.4f, .2f, d));  // clear the skyline around the word
      float hi = (.75f + .3f * r + .14f * std::sin(t * 6 + r * 6.28f)) * clamp(grow * 1.6f - .6f * h1(i / 2, k / 2, 9));
      float q = std::hypot(x + 5.6f, z - .5f) - (t - 3.9f) * 6.5f;  // shockwave that launches the camera
      float ring = t > 3.9f ? .9f * std::exp(-q * q * 5) : 0;
      hgt[k * N + i] = (m > 0 ? std::max(hi, low) : low) + ring * (.4f + .6f * r);
    }
    float a = ease(1.3f, 3.3f, t), up = ease(4.15f, 5.3f, t);
    V street(mix(-11.4f, -7.0f, clamp(t / 3.0f)), .62f + .25f * std::sin(t * 1.4f), 2.9f - .45f * t);
    V above(-5.6f, 5.1f + .25f * t, 1.4f);
    V from = mix(street, above, a) + V(0, up * up * 46, 0);
    V to = mix(street + V(2.2f, -.13f + .1f * std::sin(t * 2), -.95f), V(-5.6f, 0, .56f), a);
    cam = Camera::look(from, to, mix(.22f * std::sin(t * 1.7f), 0, a) + up * up * 1.1f, mix(1.05f, 1.75f, a), norm(mix(V(0, 1, 0), V(0, .25f, -1), a)));
  }

  static V sky(V d) {
    V c = mix(V(.05f, .012f, .11f), V(.002f, .003f, .014f), sstep(-.05f, .5f, d.y));
    if (d.y < -.05f) c = mix(c, V(.002f, .004f, .016f), sstep(-.05f, -.5f, d.y));
    return c + V(.55f, .08f, .6f) * V(.35f * std::exp(-std::fabs(d.y) * 11));
  }

  Hit shade(V o, V d) const {
    V bg = sky(d);
    constexpr float top = 2.4f;
    float t0 = 0;
    if (o.y > top) { if (d.y >= 0) return {bg}; t0 = (top - o.y) / d.y; }
    V p = o + d * V(t0);
    int i = int(std::floor((p.x - ox) / S)), k = int(std::floor((p.z - oz) / S));
    int si = d.x > 0 ? 1 : -1, sk = d.z > 0 ? 1 : -1;
    float ix = 1 / (std::fabs(d.x) < 1e-6f ? 1e-6f : d.x), iz = 1 / (std::fabs(d.z) < 1e-6f ? 1e-6f : d.z);
    float tx = (ox + (i + (si > 0)) * S - o.x) * ix, tz = (oz + (k + (sk > 0)) * S - o.z) * iz;
    float dx = S * std::fabs(ix), dz = S * std::fabs(iz), at = t0;
    int face = 0;
    for (int n = 0; n < 700; n++) {
      if (i < 0 || k < 0 || i >= N || k >= N) {
        if ((i < 0 && si < 0) || (k < 0 && sk < 0) || (i >= N && si > 0) || (k >= N && sk > 0)) break;
      } else {
        float h = hgt[k * N + i], y0 = o.y + d.y * at, ex = std::min(tx, tz), y1 = o.y + d.y * ex;
        if (y0 < h && at > .05f) return lit(o + d * V(at), i, k, face, h, at, bg);
        if (y1 < h) { float th = (h - o.y) / d.y; return lit(o + d * V(th), i, k, 2, h, th, bg); }
        if (y1 > top && d.y > 0) break;
      }
      if (tx < tz) { at = tx; tx += dx; i += si; face = 0; } else { at = tz; tz += dz; k += sk; face = 1; }
      if (at > 60) break;
    }
    return {bg};
  }

  Hit lit(V p, int i, int k, int face, float h, float dist, V bg) const {
    float u = (p.x - ox) / S - i, w = (p.z - oz) / S - k, r = h1(i, k, 3), m = in[k * N + i];
    V infy = srgb(0x0278BD), cyan(.10f, .75f, 1.f), c;
    if (face == 2) {
      float e = std::min(std::min(u, 1 - u), std::min(w, 1 - w));
      float rim = 1 - sstep(.05f, .16f, e);
      float beat = .75f + .25f * std::sin(t * 9 - (p.x + p.z) * 3 + r * 2);
      if (m > 0) c = infy * V(1.9f * beat + r * .7f) + cyan * V(rim * .7f);
      else {
        float flick = h1(i, k, int(t * 7 + r * 9)) > .975f ? 1.f : 0.f;
        c = V(.004f, .008f, .022f) + infy * V(rim * .09f) + mix(V(.9f, .1f, .8f), cyan, r) * V(flick * .7f);
      }
    } else {
      float s = face == 0 ? w : u, y = p.y / S;
      float win = (std::fabs(fract(s * 3) - .5f) < .3f && std::fabs(fract(y * 4) - .5f) < .27f) ? 1.f : 0.f;
      float on = h1(i * 7 + int(s * 3), k, int(std::floor(y * 4))) > (m > 0 ? .3f : .74f) ? 1.f : 0.f;
      float scan = std::exp(-8 * fract(y * .11f - t * 1.3f + r));  // packets climbing the towers
      V tint = m > 0 ? mix(infy, cyan, .4f) : (r > .8f ? V(.8f, .12f, .75f) : infy);
      c = V(.004f, .007f, .02f) + tint * V(win * on * (m > 0 ? 1.3f : .55f)) + cyan * V(scan * (m > 0 ? 1.1f : .12f));
      c += tint * V(.8f * std::exp(-(h - p.y) * 60));
      c = c * V(face == 0 ? 1.f : .72f) * V(.25f + .75f * clamp(p.y * 5));
    }
    float q = std::hypot(p.x + 5.6f, p.z - .5f) - (t - 3.9f) * 6.5f;
    if (t > 3.9f) c += cyan * V(1.3f * std::exp(-q * q * 5));
    float fog = dist > 12 && cam.o.y > 5 ? 1 - std::exp(-(dist - 12) * .02f) : 1 - std::exp(-dist * dist * .022f * sstep(5, 1, cam.o.y));
    float edge = sstep(N * S * .5f, N * S * .3f, std::hypot(p.x + 5.6f, p.z - .5f));
    return {mix(bg, c, (1 - fog) * edge), dist};
  }

  void dots(std::vector<Dot>& out) const {  // data motes streaming between the towers
    for (int i = 0; i < 500; i++) {
      float sp = 1.5f + 4 * h1(i, 1);
      V a(-13 + fract(h1(i, 2) + t * sp * .06f) * 15, .1f + 1.6f * h1(i, 3), -4 + 9 * h1(i, 4));
      out.push_back({a, a - V(sp * .035f, 0, 0), .006f, (i % 5 ? V(.1f, .7f, 1) : V(1, .2f, .9f)) * V(1.5f * (1 - ease(2.6f, 3.4f, t))), false});
    }
  }
};
