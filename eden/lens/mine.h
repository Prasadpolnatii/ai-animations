// The mine: a passage cut by hand through dark rock shot with white quartz and gold, and a chamber where the gold lies in a hollow like a cradle.
// The mine is real (Mahd adh-Dhahab); this passage is our picture of an ancient one.
#pragma once
#include "flora.h"

namespace mine {
constexpr float END = -34; const V3 HEAP{.1f, -.62f, -33.4f};
inline V3 way(float z) { return {1.15f * sinf(z * .19f), .16f * sinf(z * .23f + 1), z}; }
/** Room around a point: positive in the air. */
inline float room(V3 p) { V3 q = p - way(clampf(p.z, -30, 9)); float wob = .16f * gnoise({p.z * .7f, 1, 2}) + .10f * gnoise(p * .9f); float t = 1.34f + wob - hypotf(q.x, q.y * .86f - .06f); t = min(t, q.y + 1.06f); if (p.z < -30) t = min(t, p.z + 30 + 1.4f); V3 c{0, 1.15f, END}; float ch = -sdEgg(p + V3{0, .35f * gnoise(p * .45f), 0}, c, {6.6f, 4.9f, 6.8f}); ch = min(ch, p.y + 1.10f); float shaft = p.y > 3 ? .95f + .18f * gnoise(p * .8f) - hypotf(p.x - .35f, p.z - END - .5f) : -1e9f; float r = -smin(-t, -ch, .9f); return max(r, shaft); }
inline float rock(V3 p) { float d = room(p); float pick = 0; { V3 k = p * 1.9f; float n = gnoise(k + V3{.6f * gnoise(p * 3.f), 0, 0}); pick = .10f * fabsf(n) + .045f * fabsf(gnoise(p * 4.6f + v3(3))) + .018f * gnoise(p * 11.f) + .007f * gnoise(p * 27.f); } bool floor = p.y < way(clampf(p.z, -30, 9)).y - .86f || p.y < -.95f; return (d - (floor ? pick * .45f : pick)) * .82f; }
inline Mesh rockMesh(float h) { Sculpt s; s.add({{-9, -2.2f, END - 9}, {9, 11, 7}}, [](V3 p) { return rock(p); }); s.look = [](V3 p, V3) { return std::pair<uint8_t, uint8_t>{M_VEIN, (uint8_t)clampf(128 + 100 * gnoise(p * .8f), 0, 255)}; }; Mesh m = s.mesh({{-8, -1.9f, END - 8}, {8, 9.5f, 6}}, h); return m; }
/** The hollow in the rock where the gold lies. */
inline Mesh cradleMesh(float h) { Mesh m, k = shape([](V3 p) { float r = hypotf(p.x, p.z * 1.15f); float d = sdEgg(p, {0, -.32f, 0}, {1.75f, .92f, 1.50f}); d = smax(d, -sdEgg(p, {0, .62f, 0}, {1.42f, .92f, 1.22f}), .10f); (void)r; return (d + .10f * fabsf(gnoise(p * 1.7f)) + .035f * gnoise(p * 5.f) + .012f * gnoise(p * 14.f)) * .8f; }, {{-1.95f, -1.3f, -1.75f}, {1.95f, .75f, 1.75f}}, h, [](V3) { return M_VEIN; }); m.join(k, Tr(HEAP)); Mesh g = shape([](V3 p) { return (sdEgg(p, {}, {1.30f, .60f, 1.08f}) + .030f * gnoise(p * 8.f) + .016f * gnoise(p * 21.f) + .007f * gnoise(p * 47.f)) * .85f; }, {{-1.4f, -.1f, -1.2f}, {1.4f, .70f, 1.2f}}, h * .75f, [](V3) { return M_GOLD; }); m.join(g, Tr(HEAP + V3{0, -.35f, 0})); return m; }      // gold dust fills the gaps between the lumps
}
