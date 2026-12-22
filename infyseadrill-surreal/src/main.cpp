// Usage: render <assetDir> <startFrame> <endFrame> <step> <width> <height> <spp>   -> raw rgb24 frames on stdout
#include <atomic>
#include <memory>
#include <thread>
#include <variant>
#include "city.hpp"
#include "lockup.hpp"
#include "planet.hpp"
#include "tunnel.hpp"

constexpr int FPS = 30;
using Scene = std::variant<City, Planet, Tunnel, Lockup>;

static Scene build(const Logo& L, float t) {
  if (t < cue::planet) return Scene(std::in_place_type<City>, L, t);
  if (t < cue::tunnel) return Scene(std::in_place_type<Planet>, t);
  if (t < cue::crack) return Scene(std::in_place_type<Tunnel>, L, t);
  if (t < cue::burst) return Scene(std::in_place_type<Planet>, t);
  return Scene(std::in_place_type<Lockup>, L, t);
}

template <class F> static void parallel(int n, F fn) {
  std::atomic<int> next{0};
  std::vector<std::thread> pool;
  for (unsigned i = 0; i < std::max(1u, std::thread::hardware_concurrency()); i++)
    pool.emplace_back([&] { for (int y; (y = next++) < n;) fn(y); });
  for (auto& th : pool) th.join();
}

static void blur(std::vector<V>& b, int w, int h, float sigma) {
  int r = int(sigma * 2.6f) + 1; std::vector<float> k(r + 1); float sum = 0;
  for (int i = 0; i <= r; i++) { k[i] = std::exp(-i * i / (2 * sigma * sigma)); sum += i ? 2 * k[i] : k[i]; }
  for (auto& x : k) x /= sum;
  std::vector<V> o(b.size());
  parallel(h, [&](int y) { for (int x = 0; x < w; x++) { V s; for (int i = -r; i <= r; i++) s += b[y * w + std::clamp(x + i, 0, w - 1)] * V(k[std::abs(i)]); o[y * w + x] = s; } });
  parallel(h, [&](int y) { for (int x = 0; x < w; x++) { V s; for (int i = -r; i <= r; i++) s += o[std::clamp(y + i, 0, h - 1) * w + x] * V(k[std::abs(i)]); b[y * w + x] = s; } });
}

int main(int argc, char** argv) {
  if (argc < 8) { std::fprintf(stderr, "usage: render assets start end step width height spp\n"); return 1; }
  std::string dir = argv[1];
  int f0 = atoi(argv[2]), f1 = atoi(argv[3]), step = atoi(argv[4]), W = atoi(argv[5]), H = atoi(argv[6]), spp = atoi(argv[7]);
  Logo L; L.infy.load(dir + "/infy.pgm"); L.sea.load(dir + "/seadrill.pgm"); L.star.load(dir + "/star.pgm");
  std::vector<V> img(W * H); std::vector<float> dep(W * H); std::vector<uint8_t> out(W * H * 3);
  constexpr float shutter = .5f / FPS;

  for (int fr = f0; fr < f1; fr += step) {
    float t = float(fr) / FPS;
    std::vector<Scene> sc;  // one world per sub-frame: antialiasing and motion blur in a single pass
    float cut = t < cue::planet ? cue::planet : t < cue::tunnel ? cue::tunnel : t < cue::crack ? cue::crack : t < cue::burst ? cue::burst : 1e9f;
    for (int i = 0; i < spp; i++) sc.push_back(build(L, std::min(t + shutter * (i + .5f) / spp, cut - 1e-3f)));
    parallel(H, [&](int y) {
      for (int x = 0; x < W; x++) {
        V c; float z = 1e9f;
        for (int i = 0; i < spp; i++) {
          float jx = fract((i + .5f) / spp + h1(x, y, 1) * .15f), jy = fract((i + .5f) * .618034f + h1(x, y, 2) * .15f);
          float u = (2 * (x + jx) - W) / H, v = -(2 * (y + jy) - H) / H;
          Hit h = std::visit([&](auto& s) { return s.shade(s.cam.o, s.cam.dir(u, v)); }, sc[i]);
          c += V(std::min(h.col.x, 12.f), std::min(h.col.y, 12.f), std::min(h.col.z, 12.f)); z = std::min(z, h.depth);
        }
        img[y * W + x] = c * V(1.f / spp); dep[y * W + x] = z;
      }
    });

    std::vector<Dot> dots;
    const Camera& cam = std::visit([](auto& s) -> const Camera& { return s.cam; }, sc[0]);
    std::visit([&](auto& s) { using T = std::decay_t<decltype(s)>; if constexpr (std::is_same_v<T, City>) s.dots(dots); else s.dots(dots, shutter); }, sc[0]);
    for (auto& p : dots) {
      float ax, ay, az, bx, by, bz;
      if (!cam.project(p.a, ax, ay, az) || !cam.project(p.b, bx, by, bz)) continue;
      ax = (ax * H + W) / 2; ay = (H - ay * H) / 2; bx = (bx * H + W) / 2; by = (H - by * H) / 2;
      float r = p.r / az * cam.fl * H / 2, fade = 1; if (r < .7f) { fade = r / .7f; r = .7f; }
      if (r > H * .12f) { fade = clamp(1 - (r / (H * .12f) - 1)); if (fade <= 0) continue; }
      int x0 = std::max(0, int(std::min(ax, bx) - r - 1)), x1 = std::min(W - 1, int(std::max(ax, bx) + r + 2));
      int y0 = std::max(0, int(std::min(ay, by) - r - 1)), y1 = std::min(H - 1, int(std::max(ay, by) + r + 2));
      if (x1 - x0 > W * .7f) continue;
      float dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy + 1e-6f;
      fade *= mix(1.f, .35f, clamp(std::sqrt(l2) / (r * 14)));
      for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
        if (dep[y * W + x] < az) continue;
        float px = x + .5f - ax, py = y + .5f - ay, k = clamp((px * dx + py * dy) / l2);
        float ex = px - dx * k, ey = py - dy * k, q = std::hypot(ex, ey), a = clamp(r - q + .5f) * fade;
        if (a <= 0) continue;
        V& c = img[y * W + x];
        if (p.solid) {  // droplet: dark body, bright rim, specular dot
          float e = q / r, hi = std::exp(-((ex + r * .35f) * (ex + r * .35f) + (ey + r * .4f) * (ey + r * .4f)) / (r * r * .06f));
          c = mix(c, p.col * V(.55f + .8f * e * e) + V(1.1f * hi * (r > 2 ? 1 : 0)), a);
        } else c += p.col * V(a);
      }
    }

    // bloom
    int bw = W / 4, bh = H / 4; std::vector<V> b(bw * bh);
    float thr = t >= cue::burst ? 1.05f : .55f;
    parallel(bh, [&](int y) { for (int x = 0; x < bw; x++) { V s; for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { V c = img[(y * 4 + j) * W + x * 4 + i]; float m = std::max(c.x, std::max(c.y, c.z)); s += c * V(std::max(0.f, m - thr) / (m + 1e-4f)); } b[y * bw + x] = s * V(1 / 16.f); } });
    auto b2 = b; blur(b, bw, bh, H / 360.f); blur(b2, bw, bh, H / 75.f);

    // cuts are bridged by light
    float white = t >= cue::burst ? 1 - ease(cue::burst, cue::burst + .75f, t) : ease(cue::burst - .16f, cue::burst, t);
    float blue = t < cue::planet ? ease(cue::planet - .22f, cue::planet, t) : 1 - ease(cue::planet, cue::planet + .4f, t);
    float dark = clamp(t * 4) * (t < cue::tunnel ? 1 - .9f * ease(cue::tunnel - .22f, cue::tunnel, t) : 1);
    float hot = t < cue::crack ? ease(cue::crack - .13f, cue::crack, t) : 1 - ease(cue::crack, cue::crack + .18f, t);
    float ca = t < cue::burst ? .0022f + .006f * std::exp(-std::fabs(t - cue::impact - .1f) * 5) + (t > cue::tunnel && t < cue::crack ? .004f : 0) : .012f * std::exp(-(t - cue::burst) * 4);
    auto tone = [](float x) { x = std::max(x, 0.f); x = x < .7f ? x : .7f + .3f * (1 - std::exp(-(x - .7f) / .3f)); return std::pow(x, 1 / 2.2f); };
    parallel(H, [&](int y) {
      for (int x = 0; x < W; x++) {
        float u = (2.f * x - W) / H, v = (2.f * y - H) / H, rr = u * u + v * v;
        auto get = [&](float k) { int X = std::clamp(int(x + u * H / 2 * k * rr + .5f), 0, W - 1), Y = std::clamp(int(y + v * H / 2 * k * rr + .5f), 0, H - 1); return img[Y * W + X]; };
        V c = img[y * W + x]; if (ca > .0004f) { c.x = get(ca).x; c.z = get(-ca).z; }
        float gx = clamp((x + .5f) / 4 - .5f, 0, bw - 1.01f), gy = clamp((y + .5f) / 4 - .5f, 0, bh - 1.01f); int i = int(gx), j = int(gy); gx -= i; gy -= j;
        auto bil = [&](std::vector<V>& q) { return mix(mix(q[j * bw + i], q[j * bw + i + 1], gx), mix(q[(j + 1) * bw + i], q[(j + 1) * bw + i + 1], gx), gy); };
        c += bil(b) * V(.5f) + bil(b2) * V(.75f);
        c = c * V((t < cue::burst ? 1 - .16f * rr : 1 - .025f * rr) * dark);
        c = mix(c, V(.35f, .85f, 1.3f), blue); c = mix(c, V(1.6f, 1.05f, .4f), hot); c = mix(c, V(1.4f), white);
        float g = (h1(x, y, fr) + h1(x, y, fr + 7777) - 1) * (t < cue::burst ? .018f : .006f);
        uint8_t* o = &out[(y * W + x) * 3];
        o[0] = uint8_t(clamp(tone(c.x) + g) * 255 + .5f); o[1] = uint8_t(clamp(tone(c.y) + g) * 255 + .5f); o[2] = uint8_t(clamp(tone(c.z) + g) * 255 + .5f);
      }
    });
    std::fwrite(out.data(), 1, out.size(), stdout); std::fflush(stdout);
  }
}
