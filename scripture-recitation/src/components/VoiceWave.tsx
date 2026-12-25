import React from "react";
import { bands } from "../timeline";

/** Mirrored bars driven by the spectrum of his cleaned voice. */
export const VoiceWave: React.FC<{
  footageFrame: number;
  width: number;
  height: number;
}> = ({ footageFrame, width, height }) => {
  const now = bands[footageFrame] ?? [];
  const prev = bands[footageFrame - 1] ?? now;
  const next = bands[footageFrame + 1] ?? now;
  const half = now.map(
    (v, i) => (v * 2 + (prev[i] ?? v) + (next[i] ?? v)) / 400,
  );
  const bars = [...half.slice().reverse(), ...half];
  const step = width / 32;
  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      {new Array(32).fill(0).map((_, i) => {
        const h = Math.max(5, (bars[i] ?? 0) * height);
        return (
          <rect
            key={i}
            x={i * step + step * 0.24}
            y={(height - h) / 2}
            width={step * 0.52}
            height={h}
            rx={step * 0.26}
            fill="#f4c25b"
            opacity={0.45 + 0.55 * (bars[i] ?? 0)}
          />
        );
      })}
    </svg>
  );
};
