// Day, evening and night over Lydia.
#pragma once
#include "matter.h"

/** A sky with real clouds. sun: toward it; warm: 0 noon, 1 the sun stands low. */
struct DaySky { V3 sun = norm(V3{-.55f, .50f, .55f}); float warm = .45f, cloud = .55f, drift = 0, ground = 1; V3 earth{.30f, .25f, .17f};
  V3 operator()(V3 d, bool eye) const { const V3 low = mix(V3{.62f, .74f, .84f}, V3{.98f, .74f, .48f}, warm * .72f), high = mix(V3{.060f, .20f, .48f}, V3{.075f, .15f, .36f}, warm); if (d.y < 0) return mix(low * .55f, earth * ground, smooth(0, -.10f, d.y)) * (eye ? 1.f : .8f); V3 c = dome(d, low, high, .42f); const float a = sat(dot(d, sun)); c += V3{1, .84f, .60f} * (.60f * powf(a, 60) + .30f * powf(a, 7) * (.5f + warm)); if (warm > .8f) c += V3{1.0f, .66f, .30f} * ((warm - .8f) * 5 * (1.9f * powf(a, 220) + .75f * powf(a, 26) + .28f * powf(a, 5)));
    if (cloud > 0 && d.y > .015f) { const V3 q = d * (1.f / (d.y + .11f)); const V3 p{q.x * .8f + drift, 3.5f, q.z * 1.3f}; const float f = fbm(p, eye ? 6 : 3), g = fbm(p + sun * .22f, eye ? 4 : 2), k = smooth(.42f - cloud * .55f, .78f - cloud * .45f, f + .25f); const float lit = sat(.55f + 1.5f * (f - g)); c = mix(c, mix(V3{.46f, .47f, .54f}, mix(V3{1.12f, 1.08f, 1.0f}, V3{1.25f, .98f, .70f}, warm), lit), .88f * k * smooth(.015f, .16f, d.y)); }
    return eye ? c : c * .46f; } };
