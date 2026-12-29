// Under the ship: the cargo that falls into the sea, the lead that feels for the ground, and four anchors. Metres; the surface is about y = 0.
#pragma once
#include "gale.h"

struct Abyss : Gale {
  float ground_ = -37, bright = 1, murky = .030f, view = 60; V3 up_{.030f, .110f, .130f}, down_{.0016f, .0085f, .0125f}, beamCol{.55f, .85f, .95f};
  void build() override { Gale::build(); w.sky = [this](V3 d, bool eye) { return d.y > 0 ? sky(d, eye) * 1.4f + up_ * .6f : down_; }; }
  /** The water itself: light from above, darkness below. */
  V3 water_(V3 d) const { return mix(down_, up_, powf(smooth(-.35f, 1.0f, d.y), 1.7f)) * bright; }
  static float bed(float x, float z) { return .55f * gnoise({x * .045f, 3, z * .045f}) + .10f * gnoise({x * .35f, 1, z * .35f}) + .022f * sinf(x * 6.3f + 1.8f * gnoise({x * .5f, 2, z * .5f}) + z * 1.3f) + .8f * smooth(.42f, .62f, gnoise({x * .11f + 9, 5, z * .11f})) * (.6f + .5f * fabsf(gnoise({x * .7f, 2, z * .7f}))); }
  Mesh floor(float cx, float cz, float reach, int n) const { Mesh m = sheet(n, n, [&](float u, float v) { const float x = cx + (gather(u, .5f, 14.f) - .5f) * 2 * reach, z = cz + (gather(v, .5f, 14.f) - .5f) * 2 * reach; return V3{x, ground_ + bed(x, z), z}; }, [](V3, V3) { return M_SAND; }); for (V3& q : m.n) if (q.y < 0) q = -q; return m; }
  void paint(const Hit& h, float size, Skin& s) const override { const V3 o = h.po, p = h.p; switch (h.mat) {
      case M_WATER: { s.clear = 1; s.ior = 1.33f; s.col = v3(1); s.murk = {}; s.coat = 1; s.rough = 1; waterSkin(h, size, s); const float foam = 1 - s.coat; const V3 n = s.n; s = Skin{}; s.n = n; if (foam > .35f) { s.col = v3(.6f) * foam; s.glow = up_ * (1.6f * foam * bright); s.rough = 1; s.spec = 0; return; } s.clear = 1; s.ior = 1.33f; s.col = v3(1); s.murk = {}; return; }
      case M_SAND: { const float g = fbm(p * .4f, 4), rock = smooth(.42f, .60f, gnoise({p.x * .11f + 9, 5, p.z * .11f})), near = 1 - smooth(.01f, .15f, size); s.col = mix(mix(hex(0x9C8D6B), hex(0xCDBE98), .5f + .6f * g), mix(hex(0x3B3A30), hex(0x6C6A52), .5f + .7f * fbm(p * 1.3f, 4)), rock); s.col = mix(s.col, hex(0x3C4A24), .55f * smooth(.15f, .5f, fbm(p * .22f + v3(7), 4))); s.rough = 1; s.spec = 0; if (near > 0) s.n = stuff::rough(p * 6.f, h.n, .1f, .30f * near, [](V3 q) { return fbm(q, 4); }); return; }
      case M_CLAYB: { const float g = fbm(o * 6.f + v3(h.th->seed * .7f), 4); s.col = mix(hex(0xA8663E), hex(0xD09A6A), .5f + .7f * g) * (.9f + .1f * sinf(o.y * 160)); s.rough = .8f; s.coat = .3f; s.shine = .3f; return; }
      case M_STEEL: { const float g = fbm(o * (h.th->skin == 5 ? 26.f : 3.f), 4); s.col = mix(hex(0x5E6468), hex(0x9AA0A2), .5f + .7f * g); s.metal = .75f; s.rough = .42f + .15f * g; s.n = stuff::rough(o * (h.th->skin == 5 ? 60.f : 6.f), h.n, .1f, .10f, [](V3 q) { return fbm(q, 3); }); return; }
      case M_METAL: { const float g = fbm(o * 4.f, 4); s.col = mix(hex(0x3A2C22), hex(0x6E5038), .5f + .7f * g); s.metal = .4f; s.rough = .7f; return; }
      case M_GLASS: { s.clear = 1; s.ior = .76f; s.col = v3(1); s.murk = {}; s.coat = 1; s.shine = .03f; return; }
      default: Gale::paint(h, size, s); } }
  static Mesh bubble() { return ball(18, 12, [](V3 d) { return 1.f + .10f * d.y; }, M_GLASS); }
  /** Bubbles that a thing leaves behind: they rise and spread. at_: where it went in, on: where it is. */
  void trail(V3 at_, V3 on, float since, int n, uint32_t id, float wide, Shot& s, float big = 1) { const Model& b = model("bubble", bubble); for (int i = 0; i < n; i++) { const V3 r = hv(i, id), q = hv(i, id + 9); const float born = since * r.x, age = since - born; const V3 from = mix(at_, on, powf(r.x, .8f)); const float rise = .85f + .8f * q.x; V3 p = from + V3{(r.y - .5f), 0, (r.z - .5f)} * (wide * (.35f + .9f * age)) + V3{.12f * sinf(age * 7 + q.y * 9), rise * age, .12f * cosf(age * 6 + q.z * 9)}; if (p.y > -.15f) continue; const float R = (.006f + .034f * powf(q.y, 3)) * big; if (R > .012f && len(p - s.cam.p) < 26) { put(b, Tr(p) * Sc(R * (1 + .15f * sinf(age * 20)), R * .85f, R), 0, i); } else s.sparks.push_back({p, p - V3{0, rise / 60, 0}, up_ * (3.4f * bright), R}); } }
  /** Specks of the living sea that hang everywhere. */
  void plankton(Shot& s, float amount) { for (int i = 0; i < 900 * amount; i++) { const V3 r = hv(i, 71); const V3 c = s.cam.p; const float B = 14; V3 p{r.x * B, r.y * B + now * .10f, r.z * B}; auto near_ = [&](float a, float c_) { return a + B * floorf((c_ - a) / B + .5f); }; p = {near_(p.x, c.x), near_(p.y, c.y), near_(p.z, c.z)}; const float d = len(p - c); if (d < .5f) continue; s.sparks.push_back({p, p, up_ * (1.1f * bright * smooth(7.f, 1.f, d)), .0032f}); } }
  void show(float t, float shutter, Shot& s) override;
};
