import React from "react";
import {
  AbsoluteFill,
  random,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/** Slanted streaks in three depths, repeatable from frame to frame. */
export const Rain: React.FC<{ strength?: number }> = ({ strength = 1 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const depths = [
    { n: 90, speed: 1500, length: 46, w: 1.6, o: 0.16 },
    { n: 60, speed: 2300, length: 88, w: 2.4, o: 0.18 },
    { n: 16, speed: 3300, length: 190, w: 5, o: 0.1 },
  ];
  return (
    <AbsoluteFill style={{ opacity: strength }}>
      <svg width={width} height={height}>
        {depths.map((d, k) =>
          new Array(d.n).fill(0).map((_, i) => {
            const h = height + d.length * 2;
            const y =
              ((random(`y${k}-${i}`) * h +
                t * d.speed * (0.9 + 0.2 * random(`s${k}-${i}`))) %
                h) -
              d.length;
            const x = random(`x${k}-${i}`) * (width + 300) - y * 0.12;
            return (
              <line
                key={`${k}-${i}`}
                x1={x}
                y1={y}
                x2={x - d.length * 0.12}
                y2={y + d.length}
                stroke="#dfe8ff"
                strokeWidth={d.w}
                strokeLinecap="round"
                opacity={d.o * (0.5 + random(`o${k}-${i}`))}
              />
            );
          }),
        )}
      </svg>
    </AbsoluteFill>
  );
};
