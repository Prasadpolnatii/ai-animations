// One page of a printed Bible, John 12, with the flower pressed on it. Millimetre work, so one unit is one centimetre: x right, z down the page, the word "nard" at the origin.
#pragma once
#include "flower.h"

struct Page : Set {
  Tex ink; float nx = 0, ny = 0; static constexpr float W0 = 17.0f, H0 = 25.0f; float gilt = 0; V3 sun = norm(V3{-.55f, .62f, -.45f}), light = V3{1.0f, .90f, .74f} * 3.4f;
  static float lie(float x) { return .16f * sinf(x * .23f + .5f) - .0045f * x * x * (x > 0 ? 1.f : .35f); }        // an open page is never flat
  void build() override { ink = Tex::load("assets/letters/page.png", false, 3, false); auto j = bytes("assets/letters/page.json"); nx = num(j, "x") / 10; ny = num(j, "y") / 10; w.sky = [](V3 d, bool eye) { const V3 c = mix(V3{.46f, .40f, .32f}, V3{.60f, .66f, .76f}, sat(d.y)); return eye ? hex(0x1A130E) : c * .75f; };
    w.paint = [this](const World& W, const Hit& h, float size, Skin& s) { if (h.mat == M_PETAL || h.mat == M_STEM) { petalSkin(W, h, sun, light * .3f, s); const float g = lum(s.col); s.col = mix(s.col, v3(g) * V3{1.05f, .95f, .80f}, .16f) * .94f; s.coat *= .3f; return; } if (h.thread) { s.n = h.n; s.col = h.tint; return; }
      if (h.mat == M_PAPER) { const float u = (h.p.x + nx) / W0, v = (h.p.z + ny) / H0; float t[3] = {0, 0, 0}; const bool on = u > 0 && v > 0 && u < 1 && v < 1; if (on) ink.read(u, v, ink.lod(size / W0 * ink.m[0].w), .5f, t); const float pulp = fbm(V3{h.p.x * 5, 1, h.p.z * 5}, 4), fine = gnoise({h.p.x * 38, 2, h.p.z * 38}); V3 paper = mix(hex(0xEFE3C8), hex(0xE3D2AE), .5f + .55f * pulp + .10f * fine); paper = mix(paper, hex(0xC9AE7E), .45f * smooth(.90f, 1.0f, max(fabsf(u * 2 - 1), fabsf(v * 2 - 1)))); s.col = mix(paper, hex(0x1C140F), t[0] * .93f); s.col = mix(s.col, hex(0x8E2F22), t[2] * .9f); s.rough = .86f; s.n = stuff::rough(h.p * 22, h.n, .1f, .10f, [](V3 q) { return fbm(q, 3); });
        if (t[1] > .02f) { const float g = smooth(.15f, .6f, t[1]); s.col = mix(paper, hex(0x1C140F), g * (1 - gilt)); if (gilt > 0) { s.col = mix(s.col, hex(0xF7C548), g * gilt); s.metal = g * gilt; s.rough = mix(s.rough, .26f, g * gilt); s.glow = hex(0xF9B93A) * (g * gilt * .55f); } }
        return; } if (h.mat == M_VELVET) { s.col = hex(0x3A2417); s.rough = .5f; return; } s.col = v3(.5f); }; }
  void show(float t, float shutter, Shot& s) override;
  void place() { put(model("page-sheet", [this] { return sheet(150, 150, [this](float u, float v) { const float x = u * W0 - nx, z = v * H0 - ny; return V3{x, lie(x), z}; }, [](V3, V3) { return M_PAPER; }); }), Xf{}); put(model("page-under", [this] { return sheet(60, 60, [this](float u, float v) { const float x = u * (W0 + .5f) - nx - .1f, z = v * (H0 + .4f) - ny - .2f; return V3{x, lie(x) - .16f, z}; }, [](V3, V3) { return M_PAPER; }); }), Xf{}); put(model("desk", [] { return sheet(2, 2, [](float u, float v) { return V3{(u - .5f) * 200, -3.f, (v - .5f) * 200}; }, [](V3, V3) { return M_VELVET; }); }), Xf{});
    // the pressed flower: the living one, laid down and made thin
    Nard n; n.tall = .150f; const float a = rad(-24); Xf lay; lay.X = V3{cosf(a), 0, sinf(a)}; lay.Y = V3{sinf(a), 0, -cosf(a)}; lay.Z = V3{0, 1, 0}; const float k = 62; lay.X = lay.X * k; lay.Y = lay.Y * k; lay.Z = lay.Z * (k * .10f); lay.T = V3{-.2f, 0, 10.7f}; lay.T.y = lie(-2.6f) + .27f; n.put(*this, lay, {}, {}, 9, .1f);
    w.suns.push_back({sun, light, .05f, 0}); }
};
