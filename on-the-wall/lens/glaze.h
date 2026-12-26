// Babylon's glazed bricks: lions that live in the wall, daisies, bands, and the glass on the bricks. Everything is a height over a flat wall (metres) and a colour.
#pragma once
#include "matter.h"

namespace glaze {
  inline const V3 BLUE = hex(0x1C4379), DEEP = hex(0x102B55), TURK = hex(0x2F8E97), GOLD = hex(0xD9A23A), CREAM = hex(0xEFE4C8), BLACK = hex(0x15171C), GREEN = hex(0x5E8A5C);
  constexpr float BW = .33f, BH = .085f, JOINT = .0035f;        // a brick, and the dark line round it
  /** What is painted at a spot: how far it stands out, its colour, what it belongs to. */
  struct Spot { float h = 0; V3 c; int part = 0; };
  /** Smoothly the higher of two. */
  inline float over(float a, float b, float k) { return smax(a, b, k); }

  /** A shape drawn from the side: every limb is a round body half sunk into the wall. */
  struct Relief { float h = -1; int part = 0; float x, y; Relief(float px, float py) : x(px), y(py) {}
    void body(float z, int p, float k) { if (z < -.5f) return; if (z > h) part = p; h = h < -.5f ? z : over(h, z, k); }
    static float dome(float q) { return q < 1 ? sqrtf(1 - q) : -1; }
    /** An egg: centre, half sizes, turned by `a`, how far it bulges and where its middle plane lies. */
    void egg(float cx, float cy, float rx, float ry, float a, float bulge, float at, int p, float k = .012f) { const float c = cosf(a), s = sinf(a), u = ((x - cx) * c + (y - cy) * s) / rx, v = ((y - cy) * c - (x - cx) * s) / ry, d = dome(u * u + v * v); if (d >= 0) body(at + bulge * d, p, k); }
    void limb(float ax, float ay, float bx, float by, float ra, float rb, float bulge, float at, int p, float k = .012f) { const float dx = bx - ax, dy = by - ay, t = sat(((x - ax) * dx + (y - ay) * dy) / max(dx * dx + dy * dy, 1e-9f)), r = mix(ra, rb, t), ex = x - ax - dx * t, ey = y - ay - dy * t, d = dome((ex * ex + ey * ey) / (r * r)); if (d >= 0) body(at + bulge * r * d, p, k); }
    /** A groove along a line. */
    void cut(float ax, float ay, float bx, float by, float w, float deep) { const float dx = bx - ax, dy = by - ay, t = sat(((x - ax) * dx + (y - ay) * dy) / max(dx * dx + dy * dy, 1e-9f)), ex = x - ax - dx * t, ey = y - ay - dy * t; if (h > 0) h -= deep * expf(-(ex * ex + ey * ey) / (w * w)); } };

  enum { HIDE = 1, MANE, PAW, MOUTH, EYE, TOOTH, NOSE, TUFT };
  /** A striding lion, one metre at the shoulder, walking toward +x, paws on y = 0. beat: 0..1 over a whole stride; roar: how far the jaws are open. */
  inline Spot lion(float px, float py, float beat, float roar = 1, float tail = 0) { Spot s; if (px < -1.45f || px > 1.30f || py < -.06f || py > 1.24f) return s; Relief R(px, py); const float bob = .012f * sinf(beat * 2 * TAU);
    // legs: near and far, each with shoulder, elbow, wrist and paw; the far ones lie deeper in the wall
    auto foot = [&](float ph, float x0, float reach, float& fx, float& fy, float& roll) { const float q = fract(beat + ph); if (q < .62f) { const float k = q / .62f; fx = x0 + reach * (.5f - k); fy = 0; roll = .25f * smooth(.75f, 1, k); } else { const float k = (q - .62f) / .38f; fx = x0 + reach * (-.5f + ease(k)); fy = .10f * sinf(PI * k); roll = .55f * sinf(PI * k); } };
    auto leg = [&](float hx, float hy, float ph, float reach, bool hind, bool far) { float fx, fy, roll; foot(ph, hx + (hind ? -.02f : .04f), reach, fx, fy, roll); const float at = far ? -.006f : .012f, g = far ? .93f : 1; const V3 H{hx, hy + bob, 0}, F{fx, fy + .062f, 0}, A = hind ? V3{fx - .070f - .07f * roll, fy + .235f, 0} : V3{fx - .010f - .06f * roll, fy + .175f + .03f * roll, 0}; const V3 K = joint(H, A, hind ? .255f : .27f, hind ? .235f : .25f, hind ? V3{1, .05f, 0} : V3{-1, -.1f, 0});
      if (hind) { R.limb(H.x + .02f, H.y - .02f, K.x - .01f, K.y + .02f, .175f * g, .098f * g, .36f, at, HIDE, .035f); R.limb(K.x, K.y, A.x + .008f, A.y, .088f * g, .056f * g, .48f, at, HIDE, .022f); } else { R.limb(H.x, H.y, K.x, K.y, .135f * g, .090f * g, .40f, at, HIDE, .03f); R.limb(K.x, K.y, A.x, A.y, .084f * g, .064f * g, .48f, at, HIDE, .02f); }
      R.limb(A.x, A.y, F.x - .012f, F.y, .058f * g, .060f * g, .55f, at, HIDE, .015f); if (hind) R.egg(A.x - .022f, A.y + .012f, .042f, .050f, .3f, .034f, at, HIDE, .02f);        // the heel stands out
      if (!far) { if (hind) { R.cut(H.x + .13f, H.y + .02f, K.x + .075f, K.y + .06f, .010f, .008f); R.cut(K.x - .03f, K.y - .02f, A.x + .035f, A.y + .03f, .007f, .006f); R.cut(H.x - .06f, H.y - .06f, K.x - .06f, K.y + .01f, .010f, .006f); } else { R.cut(H.x - .08f, H.y - .05f, K.x - .05f, K.y + .02f, .009f, .007f); R.cut(K.x + .035f, K.y + .04f, A.x + .022f, A.y + .03f, .007f, .007f); R.cut(K.x - .012f, K.y - .01f, A.x - .016f, A.y + .04f, .006f, .005f); } }
      for (int i = 0; i < 4; i++) { const float d = i * .040f, up = .014f * (3 - i) * roll; R.egg(F.x + .012f + d, F.y - .020f + up - .10f * roll * d, .042f, .042f, -.12f - roll, .044f, at, PAW, .005f); } R.egg(F.x - .010f, F.y - .008f, .064f, .054f, 0, .050f, at, PAW, .014f);
      for (int i = 0; i < 3; i++) { const float d = .036f + i * .040f; R.cut(F.x + d - .006f, F.y + .004f, F.x + d, F.y - .055f, .0035f, .010f); R.limb(F.x + d + .018f, F.y - .050f, F.x + d + .032f, F.y - .061f, .006f, .002f, 1, at + .034f, TOOTH, .001f); } };
    leg(.43f, .60f, .50f, .46f, false, true); leg(-.72f, .62f, .25f, .48f, true, true);
    // tail: hangs, then curls up into a tuft
    { const float sw = .05f * sinf(beat * TAU + 1) + .10f * tail; float ax = -.93f, ay = .74f; for (int i = 0; i < 11; i++) { const float k = (i + 1) / 11.f, bx = -.93f - .33f * sinf(k * 2.3f) - sw * k, by = .74f - .66f * k + .40f * k * k * k + .02f * sinf(beat * TAU * 2 + k * 3); R.limb(ax, ay, bx, by, .040f - .010f * k, .039f - .010f * k, .6f, .004f, HIDE, .008f); ax = bx; ay = by; } R.egg(ax - .035f, ay + .012f, .085f, .042f, .5f, .036f, .004f, TUFT, .006f); }
    // body
    R.egg(-.62f, .715f + bob, .345f, .240f, .06f, .072f, .016f, HIDE, .045f); R.egg(-.12f, .705f + bob, .62f, .222f, .0f, .070f, .014f, HIDE, .045f); R.egg(.36f, .70f + bob, .30f, .255f, -.12f, .080f, .016f, HIDE, .03f);
    for (int i = 0; i < 5; i++) { const float x0 = -.26f + i * .085f; R.cut(x0 + .03f, .80f + bob, x0 - .03f, .60f + bob, .010f, .0045f); }
    R.cut(-.36f, .84f + bob, -.44f, .54f + bob, .014f, .009f); R.cut(-.44f, .54f + bob, -.60f, .47f + bob, .012f, .007f);        // where the thigh begins
    leg(.33f, .60f, 0, .46f, false, false); leg(-.62f, .62f, .75f, .48f, true, false);
    // mane: rows of pointed locks from the brow over neck, shoulder and belly
    { float m = -1; auto lock = [&](float cx, float cy, float a, float l, float w, float z) { const float c = cosf(a), q = sinf(a), u = (px - cx) * c + (py - cy) * q, v = (py - cy) * c - (px - cx) * q; if (u < -l * .35f || u > l) return; const float k = (u + l * .35f) / (l * 1.35f), half = w * sqrtf(sat(1 - k)) * (.55f + .75f * sat(k * 3)), d = fabsf(v) / max(half, 1e-4f); if (d < 1) m = max(m, z + .016f * sqrtf(1 - d * d) * (1 - .35f * k) - .004f * expf(-powf(v / .004f, 2))); };
      R.egg(.63f, .845f + bob, .285f, .300f, .35f, .060f, .030f, MANE, .02f); R.limb(.30f, .53f + bob, -.26f, .505f + bob, .085f, .05f, .5f, .014f, MANE, .02f);
      for (int r = 0; r < 7; r++) for (int i = 0; i < 11; i++) { const float a0 = mix(2.55f, 5.35f, (i + .5f * (r & 1)) / 10.f), rad = .335f - r * .046f, cx = .66f + rad * cosf(a0) * .93f, cy = .86f + bob + rad * sinf(a0) * 1.02f; lock(cx, cy, a0 + .10f * sinf(i * 1.7f) + .02f * sinf(beat * TAU * 2 + i), .100f, .034f, .058f + .0055f * r); }
      for (int i = 0; i < 9; i++) lock(.34f - i * .068f, .50f + bob, -1.75f, .085f, .030f, .040f); for (int i = 0; i < 6; i++) lock(.52f + .05f * i, 1.07f + bob - .012f * i * i * .2f, 2.2f - .16f * i, .10f, .032f, .072f); if (m > -.5f && m > R.h) { R.h = m; R.part = MANE; } }
    // head: a broad skull, a deep square muzzle, open jaws; the ruff of the mane frames it
    { const float hx = .855f, hy = .915f + bob, jaw = .34f * roar; R.egg(hx, hy, .160f, .150f, -.08f, .078f, .044f, HIDE, .02f); R.egg(hx + .165f, hy + .004f, .130f, .088f, .0f, .066f, .046f, HIDE, .025f); R.egg(hx + .262f, hy - .004f, .046f, .066f, 0, .058f, .046f, HIDE, .018f); { const float a = -.40f - jaw, jx = hx + .030f, jy = hy - .078f, lx = jx + .205f * cosf(a), ly = jy + .205f * sinf(a); R.limb(jx, jy, lx, ly, .066f, .050f, .95f, .036f, HIDE, .015f); R.egg(lx + .006f, ly - .012f, .046f, .046f, 0, .046f, .034f, HIDE, .015f); }
      { const float ax = hx + .070f, ay = hy - .076f, u = px - ax, v = py - ay, up = -.010f * smooth(0, .15f, u), lo = -u * (.16f + jaw * 1.05f) - .008f; if (u > 0 && u < .222f && v < up && v > lo) { R.h = min(R.h, .026f); R.part = MOUTH; } }
      for (int i = 0; i < 2; i++) { const float tx = hx + .165f + .075f * i; R.limb(tx, hy - .070f, tx + .006f, hy - .132f, .0165f, .003f, .9f, .046f, TOOTH, .001f); } for (int i = 0; i < 4; i++) { const float tx = hx + .190f + .014f * i; R.limb(tx, hy - .072f, tx, hy - .088f, .007f, .005f, .9f, .046f, TOOTH, .001f); } { const float a = -.40f - jaw, tx = hx + .030f + .185f * cosf(a), ty = hy - .078f + .185f * sinf(a); R.limb(tx, ty + .030f, tx + .004f, ty + .088f, .0150f, .003f, .9f, .046f, TOOTH, .001f); }
      { const float a = -.40f - jaw * .72f; R.limb(hx + .085f, hy - .105f, hx + .085f + .125f * cosf(a), hy - .100f + .125f * sinf(a), .022f, .015f, .9f, .032f, NOSE, .004f); }        // the tongue
      R.egg(hx + .292f, hy + .042f, .025f, .023f, .5f, .032f, .080f, NOSE, .004f); R.egg(hx + .088f, hy + .056f, .028f, .0180f, -.15f, .018f, .104f, EYE, .001f); R.cut(hx + .046f, hy + .076f, hx + .125f, hy + .070f, .0055f, .009f); R.cut(hx + .056f, hy + .034f, hx + .122f, hy + .038f, .005f, .007f); for (int i = 0; i < 4; i++) R.cut(hx + .150f + .014f * i, hy + .052f - .022f * i, hx + .250f, hy + .034f - .020f * i, .0036f, .0060f); R.cut(hx + .02f, hy - .02f, hx + .06f, hy - .09f, .010f, .008f); R.egg(hx - .040f, hy + .142f, .048f, .056f, .3f, .038f, .062f, HIDE, .006f); R.egg(hx - .034f, hy + .138f, .024f, .032f, .3f, -.012f, .094f, MANE, .001f); }
    if (R.h <= .0f) return s; s.h = R.h; s.part = R.part; switch (R.part) { case MANE: case TUFT: s.c = GOLD; break; case PAW: case HIDE: s.c = CREAM; break; case MOUTH: s.c = BLACK; break; case EYE: s.c = hypotf(px - .947f, py - .972f - bob) < .0105f ? BLACK : hex(0xF6EFD9); break; case TOOTH: s.c = hex(0xF8F3E2); break; default: s.c = hex(0xB8862F); } return s; }

  /** A daisy with sixteen petals, radius r. */
  inline Spot daisy(float x, float y, float r) { Spot s; const float d = hypotf(x, y) / r; if (d > 1) return s; const float a = atan2f(y, x) / TAU * 16, f = fabsf(fract(a) - .5f) * 2, end = .82f + .18f * sqrtf(max(0.f, 1 - f * f)); if (d > end) return s; if (d < .24f) { s.h = r * .16f * sqrtf(1 - powf(d / .24f, 2)) + r * .06f; s.c = GOLD; s.part = 2; return s; } const float ridge = sqrtf(max(0.f, 1 - f * f)); s.h = r * .13f * ridge * smooth(1.02f, .80f, d / end * .98f); s.c = mix(CREAM, DEEP, smooth(.80f, .97f, f) * smooth(.24f, .5f, d)); s.part = 1; return s; }

  /** The brick a spot lies in: its number, and how far the next joint is. */
  struct Brick { int i, j; float u, v, edge; uint32_t id; };
  inline Brick brick(float x, float y, float w = BW, float h = BH) { Brick b; b.j = (int)floorf(y / h); const float sx = x / w + .5f * (b.j & 1); b.i = (int)floorf(sx); b.u = (sx - b.i) * w; b.v = y - b.j * h; b.edge = min(min(b.u, w - b.u), min(b.v, h - b.v)); b.id = cell3(b.i, b.j, 7); return b; }
  /** Glass over colour: every brick a little different, pooled darker at its rim, fine cracks, old chips. x, y: along the wall. */
  inline void skin(const Brick& b, float x, float y, V3 col, float size, Skin& s, float age = .5f) { const float k = hf(b.id, 1), near = 1 - smooth(.0015f, .012f, size), pool = smooth(0, .012f, b.edge); V3 c = col * (.66f + .58f * k) * (1 + .12f * gnoise({x * 7, y * 21, 3})); if (col.z > col.x * 2) c = mix(c, c * V3{.75f, 1.45f, 1.02f}, .8f * hf(b.id, 9) * hf(b.id, 9)); else c = mix(c, c * V3{.96f, .90f, .72f}, hf(b.id, 9) * .7f); c = mix(c * V3{.55f, .60f, .75f}, c, .35f + .65f * pool); if (near > 0) { const float q = min(fabsf(gnoise({x * 46, y * 46, 5})), fabsf(gnoise({x * 61, y * 61, 9}))); c = c * (1 - .28f * near * smooth(.035f, .0f, q)); } const float chip = smooth(.44f - .12f * age, .54f - .12f * age, gnoise({x * 13, y * 13, 21}) * .6f + gnoise({x * 41, y * 41, 2}) * .3f + .25f * smooth(.010f, .0f, b.edge)) * age; s.coat = 1 - chip; s.shine = .055f + .10f * hf(b.id, 3); s.rough = .7f; s.col = mix(c, hex(0x9A7C4E), chip); if (b.edge < JOINT) { s.col = mix(hex(0x2A231A), col * .30f, .5f); s.coat = 0; s.rough = .9f; }
    // every brick is laid a little askew, and its glass is wavy: reflections break from brick to brick
    s.n = norm(s.n + V3{(hf(b.id, 5) - .5f) * .030f, (hf(b.id, 6) - .5f) * .030f, 0} + V3{gnoise({x * 9, y * 9, 1}), gnoise({x * 9, y * 9, 8}), 0} * (.020f * near + .008f)); }
  /** Rounds the rim of every brick. */
  inline float rim(float edge) { return -.0035f * (1 - smooth(0, .006f, edge)); }
}
