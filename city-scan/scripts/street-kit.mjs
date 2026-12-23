// Everything you only notice from the pavement: signs, awnings, lamps, signals and people.
// Built only along the street the camera flies through.
const PALETTE = {
  neon: [[1, 0.36, 0.16], [1, 0.72, 0.36], [1, 0.16, 0.34], [0.95, 0.9, 0.82], [0.9, 0.14, 0.08], [1, 0.52, 0.12], [1, 0.84, 0.5]],
  awning: [[0.42, 0.05, 0.05], [0.05, 0.2, 0.13], [0.06, 0.1, 0.28], [0.5, 0.28, 0.06], [0.1, 0.1, 0.11]],
  coat: [[0.05, 0.05, 0.06], [0.09, 0.08, 0.09], [0.16, 0.12, 0.08], [0.32, 0.05, 0.05], [0.06, 0.1, 0.17], [0.22, 0.22, 0.23], [0.42, 0.34, 0.2]],
  umbrella: [[0.03, 0.03, 0.04], [0.04, 0.04, 0.05], [0.5, 0.05, 0.05], [0.05, 0.12, 0.3], [0.55, 0.38, 0.05], [0.05, 0.05, 0.06]],
};
export const SIGN_ROWS = 16;
const MODE = { MATTE: 0, SIGN: 1, STRIPE: 2, GLOW: 3 };

export const buildStreetKit = ({ mesh, walls, lamps, signals, line, hash, inBuilding }) => {
  const [a, b] = line; // flight line at street level
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  const near = (x, z) => {
    const s = (x - a[0]) * d[0] + (z - a[1]) * d[1];
    return { s, off: (x - a[0]) * -d[1] + (z - a[1]) * d[0] };
  };
  const within = (x, z, side, pad = 60) => {
    const n = near(x, z);
    return n.s > -pad && n.s < L + pad && Math.abs(n.off) < side;
  };
  const v = (p, n, t, c) => mesh.push(...p, ...n, ...t, ...c);
  const quad = (p, n, t, c) => {
    const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const i = p.map((q, k) => v(q, n, [...uv[k], ...t], c));
    mesh.i.push(i[0], i[1], i[2], i[0], i[2], i[3]);
  };
  // Box from a centre, a horizontal axis and sizes. Every face carries its own 0..1 coordinates.
  const box = (cx, cy, cz, ax, az, w, h, dep, t, c, faceT) => {
    const X = [ax * w / 2, az * w / 2], Z = [-az * dep / 2, ax * dep / 2];
    const P = (sx, sy, sz) => [cx + X[0] * sx + Z[0] * sz, cy + (h / 2) * sy, cz + X[1] * sx + Z[1] * sz];
    const face = faceT ?? t;
    quad([P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], [-az, 0, ax], face, c);
    quad([P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)], [az, 0, -ax], face, c);
    quad([P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)], [ax, 0, az], t, c);
    quad([P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)], [-ax, 0, -az], t, c);
    quad([P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)], [0, 1, 0], t, c);
  };
  const lathe = (cx, cz, prof, N, c, t = [MODE.MATTE, 0]) => {
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, y0] = prof[k], [r1, y1] = prof[k + 1];
      const slope = Math.atan2(r0 - r1, y1 - y0);
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * 6.28318, a1 = ((i + 1) / N) * 6.28318;
        const q = (r, y, an) => [cx + Math.cos(an) * r, y, cz + Math.sin(an) * r];
        const n = [Math.cos((a0 + a1) / 2) * Math.cos(slope), Math.sin(slope), Math.sin((a0 + a1) / 2) * Math.cos(slope)];
        quad([q(r0, y0, a0), q(r0, y0, a1), q(r1, y1, a1), q(r1, y1, a0)], n, t, c);
      }
    }
  };
  const pick = (list, r) => list[Math.floor(r * list.length) % list.length];
  const count = { signs: 0, awnings: 0, lamps: 0, signals: 0, people: 0 };

  walls.forEach((w, k) => {
    const mx = (w.p[0] + w.q[0]) / 2, mz = (w.p[1] + w.q[1]) / 2;
    if (w.len < 5 || w.y1 < 6 || w.y0 > 1 || !within(mx, mz, 120)) return;
    const main = within(mx, mz, 26);
    const tx = (w.q[0] - w.p[0]) / w.len, tz = (w.q[1] - w.p[1]) / w.len;
    const bays = Math.max(1, Math.floor(w.len / 6.5)), bw = w.len / bays;
    for (let i = 0; i < bays; i++) {
      const r = (s) => hash(k * 131 + i, s);
      if (r(1) > (main ? 0.92 : 0.5)) continue;
      const at = (u, out) => [w.p[0] + tx * u + w.nx * out, w.p[1] + tz * u + w.nz * out];
      const mid = bw * (i + 0.5);
      // skip bays that face into a neighbouring building
      const probe = at(mid, 1.6);
      if (inBuilding(probe[0], probe[1])) continue;
      const neon = pick(PALETTE.neon, r(2));
      const row = Math.floor(r(3) * SIGN_ROWS);
      if (r(4) < 0.62) {
        const [x, z] = at(mid, 0.16);
        box(x, 4.12, z, tx, tz, bw * (0.55 + 0.3 * r(5)), 0.78, 0.22, [MODE.MATTE, 0], neon, [MODE.SIGN, row]);
        count.signs++;
      }
      if (r(6) < 0.34) {
        const c = pick(PALETTE.awning, r(7)), u0 = bw * i + 0.5, u1 = bw * (i + 1) - 0.5;
        const A = at(u0, 0.05), B = at(u1, 0.05), C = at(u1, 1.35), D = at(u0, 1.35);
        quad([[D[0], 2.7, D[1]], [C[0], 2.7, C[1]], [B[0], 3.5, B[1]], [A[0], 3.5, A[1]]], [w.nx * 0.5, 0.86, w.nz * 0.5], [MODE.STRIPE, bw], c);
        quad([[D[0], 2.4, D[1]], [C[0], 2.4, C[1]], [C[0], 2.7, C[1]], [D[0], 2.7, D[1]]], [w.nx, 0, w.nz], [MODE.STRIPE, bw], c);
        count.awnings++;
      }
      if (r(8) < (main ? 0.4 : 0.24)) {
        const [x, z] = at(bw * i + 0.4, 0.85), h = 2 + 3 * r(9), y = 5.2 + 2.6 * r(10) + h / 2;
        box(x, y, z, w.nx, w.nz, 1.0, h, 0.24, [MODE.MATTE, 0], pick(PALETTE.neon, r(11)), [MODE.SIGN, 32 + Math.floor(r(12) * SIGN_ROWS)]);
        count.signs++;
      }
    }
  });

  for (const [x, z, ox, oz] of lamps) {
    if (!within(x, z, 130, 120)) continue;
    const steel = [0.05, 0.055, 0.06];
    box(x, 4.3, z, 1, 0, 0.17, 8.6, 0.17, [MODE.MATTE, 0], steel);
    box(x + ox * 1.1, 8.55, z + oz * 1.1, ox, oz, 2.3, 0.1, 0.1, [MODE.MATTE, 0], steel);
    box(x + ox * 2.1, 8.44, z + oz * 2.1, ox, oz, 0.85, 0.12, 0.3, [MODE.GLOW, 0], [5.2, 3.1, 1.45]);
    count.lamps++;
  }
  for (const [x, z, fx, fz, side] of signals) {
    if (!within(x, z, 40, 60)) continue;
    const steel = [0.06, 0.06, 0.05], ax = -fz, az = fx;
    // arm reaches back over the road from the kerb
    box(x, 3, z, 1, 0, 0.2, 6, 0.2, [MODE.MATTE, 0], steel);
    const s = near(x, z).off > 0 ? 1 : -1, reach = side ? 2.6 : 5;
    const ex = side ? ax * s : d[1] * s, ez = side ? az * s : -d[0] * s;
    box(x + (ex * reach) / 2, 5.9, z + (ez * reach) / 2, ex, ez, reach, 0.12, 0.12, [MODE.MATTE, 0], steel);
    box(x + ex * reach, 5.4, z + ez * reach, ax, az, 0.36, 1.05, 0.3, [MODE.MATTE, 0], [0.22, 0.15, 0.02]);
    const lit = side ? [6, 0.35, 0.15] : [0.35, 4.4, 1.5], y = side ? 5.72 : 5.08;
    for (const f of [1, -1]) box(x + ex * reach + fx * 0.17 * f, y, z + ez * reach + fz * 0.17 * f, ax, az, 0.22, 0.22, 0.06, [MODE.GLOW, 0], lit);
    count.signals++;
  }

  for (let s = -20, i = 0; s < L + 30; s += 1.9, i++) {
    for (const side of [-1, 1]) {
      const r = (q) => hash(i * 2 + (side > 0 ? 1 : 0), 700 + q);
      if (r(0) > 0.62) continue;
      const off = side * (9.1 + 3.2 * r(1));
      const x = a[0] + d[0] * (s + r(2)) - d[1] * off, z = a[1] + d[1] * (s + r(2)) + d[0] * off;
      if (inBuilding(x, z)) continue;
      const h = 1.55 + 0.27 * r(3), coat = pick(PALETTE.coat, r(4)), skin = [0.42 - 0.26 * r(5), 0.29 - 0.18 * r(5), 0.21 - 0.14 * r(5)];
      const stride = 0.13 + 0.1 * r(6);
      for (const f of [-1, 1]) box(x + d[0] * stride * f, 0.22 * h, z + d[1] * stride * f, d[0], d[1], 0.15, 0.46 * h, 0.15, [MODE.MATTE, 0], [0.035, 0.035, 0.045]);
      lathe(x, z, [[0.2, 0.4 * h], [0.23, 0.62 * h], [0.24, 0.79 * h], [0.1, 0.855 * h]], 7, coat);
      lathe(x, z, [[0.05, 0.845 * h], [0.105, 0.9 * h], [0.1, 0.96 * h], [0.0, 1.0 * h]], 7, r(7) < 0.4 ? coat : skin);
      if (r(8) < 0.62) {
        const c = pick(PALETTE.umbrella, r(9)), y = h + 0.28;
        lathe(x, z, [[0.6, y], [0.42, y + 0.17], [0, y + 0.27]], 9, c);
        box(x + 0.12, y - 0.25, z, 1, 0, 0.02, 0.9, 0.02, [MODE.MATTE, 0], [0.1, 0.1, 0.1]);
      }
      count.people++;
    }
  }
  return count;
};
