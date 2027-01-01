// Pictures in and out: photo textures with smaller copies for the distance, and finished frames.
#pragma once
#include "core.h"
#define STB_IMAGE_IMPLEMENTATION
#define STBI_ONLY_JPEG
#define STBI_ONLY_PNG
#include <stb/stb_image.h>
#include <jpeglib.h>

struct Tex {  // up to four 8-bit channels, read as 0..1 (colour is stored squared-root-ish and undone on reading)
  struct Lv { int w, h; vector<uint8_t> d; };
  vector<Lv> m; int ch = 4; bool srgb = false, wrap = true;
  static const float* table() { static float t[256]; static bool on = false; if (!on) { for (int i = 0; i < 256; i++) t[i] = toLinear(i / 255.f); on = true; } return t; }
  void shrink() { while (min(m.back().w, m.back().h) > 4) { const Lv& a = m.back(); Lv b{a.w / 2, a.h / 2, {}}; b.d.resize((size_t)b.w * b.h * ch); parfor(b.h, [&](int y) { for (int x = 0; x < b.w; x++) for (int c = 0; c < ch; c++) { size_t i = ((size_t)y * 2 * a.w + x * 2) * ch + c; b.d[((size_t)y * b.w + x) * ch + c] = (a.d[i] + a.d[i + ch] + a.d[i + (size_t)a.w * ch] + a.d[i + (size_t)a.w * ch + ch] + 2) / 4; } }, 64); m.push_back(std::move(b)); } }
  static Tex load(const string& f, bool srgb, int want = 3, bool wrap = true) { Tex t; int w, h, c; uint8_t* p = stbi_load(f.c_str(), &w, &h, &c, want); if (!p) die("cannot read " + f); t.ch = want; t.srgb = srgb; t.wrap = wrap; t.m.push_back({w, h, vector<uint8_t>(p, p + (size_t)w * h * want)}); stbi_image_free(p); t.shrink(); return t; }
  float lod(float texels) const { return clampf(log2f(max(texels, 1e-6f)), 0, m.size() - 1.f); }
  /** Bilinear read at (u, v) in 0..1 with v down; `lv` picks the copy, fractional parts are settled by `dither` 0..1. */
  void read(float u, float v, float lv, float dither, float* out) const {
    const Lv& L = m[min((int)m.size() - 1, max(0, (int)(lv + dither)))]; if (wrap) { u -= floorf(u); v -= floorf(v); }
    float x = u * L.w - .5f, y = v * L.h - .5f; int i = (int)floorf(x), j = (int)floorf(y); float a = x - i, b = y - j; int i1 = i + 1, j1 = j + 1;
    if (wrap) { if (i < 0) i += L.w; if (j < 0) j += L.h; if (i1 >= L.w) i1 -= L.w; if (j1 >= L.h) j1 -= L.h; } else { i = min(max(i, 0), L.w - 1); j = min(max(j, 0), L.h - 1); i1 = min(max(i1, 0), L.w - 1); j1 = min(max(j1, 0), L.h - 1); }
    const uint8_t *p = &L.d[((size_t)j * L.w + i) * ch], *q = &L.d[((size_t)j * L.w + i1) * ch], *r = &L.d[((size_t)j1 * L.w + i) * ch], *s = &L.d[((size_t)j1 * L.w + i1) * ch]; float wa = (1 - a) * (1 - b), wb = a * (1 - b), wc = (1 - a) * b, wd = a * b;
    if (srgb) { const float* T = table(); for (int c = 0; c < ch; c++) out[c] = T[p[c]] * wa + T[q[c]] * wb + T[r[c]] * wc + T[s[c]] * wd; } else for (int c = 0; c < ch; c++) out[c] = (p[c] * wa + q[c] * wb + r[c] * wc + s[c] * wd) * (1 / 255.f);
  }
};

inline void saveJpeg(const string& f, const vector<uint8_t>& rgb, int w, int h, int quality = 95) {
  string tmp = f + ".part"; FILE* o = fopen(tmp.c_str(), "wb"); if (!o) die("cannot write " + f);
  jpeg_compress_struct c; jpeg_error_mgr e; c.err = jpeg_std_error(&e); jpeg_create_compress(&c); jpeg_stdio_dest(&c, o); c.image_width = w; c.image_height = h; c.input_components = 3; c.in_color_space = JCS_RGB; jpeg_set_defaults(&c); jpeg_set_quality(&c, quality, TRUE);
  for (int i = 0; i < 3; i++) c.comp_info[i].h_samp_factor = c.comp_info[i].v_samp_factor = 1;
  jpeg_start_compress(&c, TRUE); while (c.next_scanline < c.image_height) { JSAMPROW r = (JSAMPROW)&rgb[(size_t)c.next_scanline * w * 3]; jpeg_write_scanlines(&c, &r, 1); } jpeg_finish_compress(&c); jpeg_destroy_compress(&c); fclose(o); rename(tmp.c_str(), f.c_str());
}
