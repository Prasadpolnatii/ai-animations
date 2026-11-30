import { useMemo } from 'react';

// Deterministic little night-city skyline for the race lanes.
function rng(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export default function Skyline({ seed = 1 }) {
  const buildings = useMemo(() => {
    const r = rng(seed + 3);
    const out = [];
    let x = 0;
    while (x < 900) {
      const w = 34 + r() * 46;
      const h = 40 + r() * 80;
      const windows = [];
      for (let wy = 150 - h + 10; wy < 140; wy += 14) {
        for (let wx = x + 7; wx < x + w - 10; wx += 12) {
          if (r() < 0.45) windows.push([wx, wy]);
        }
      }
      out.push({ x, w, h, shade: r() < 0.5 ? '#2d2770' : '#3a2f88', windows });
      x += w + 4 + r() * 10;
    }
    return out;
  }, [seed]);

  return (
    <svg className="skyline" viewBox="0 0 900 150" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
      {buildings.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={150 - b.h} width={b.w} height={b.h} fill={b.shade} />
          {b.windows.map(([wx, wy], j) => (
            <rect key={j} x={wx} y={wy} width="6" height="7" rx="1" fill="#ffe680" opacity="0.8" />
          ))}
        </g>
      ))}
    </svg>
  );
}
