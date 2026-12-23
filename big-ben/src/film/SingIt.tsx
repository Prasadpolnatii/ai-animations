import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, out } from "../ease";
import { heavy } from "../fonts";
import { SCORE } from "../timeline";

const HIT = SCORE.strike - SCORE.shots.strike[0];

/** The whole prayer, from the first stroke of the hour: something to save, and to sing. */
export const SingIt: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames: n } = useVideoConfig();
  const t = frame / fps - HIT;
  if (t < 0) {
    return null;
  }
  const gone = interpolate(frame, [n - 12, n - 6], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: gone }}>
      <AbsoluteFill
        style={{
          opacity: interpolate(t, [0, 0.3], [0, 1], clamp),
          background:
            "linear-gradient(0deg, rgba(3,6,14,0.88) 0%, rgba(3,6,14,0.8) 38%, rgba(3,6,14,0) 62%)",
        }}
      />
      <AbsoluteFill
        style={{
          top: 1120,
          alignItems: "center",
          fontFamily: heavy,
          fontWeight: 900,
          fontSize: 78,
          lineHeight: 1.24,
          letterSpacing: -1,
          color: "#fff3d6",
          textShadow: "0 5px 22px rgba(0,0,0,0.9)",
        }}
      >
        {SCORE.phrases.map((p, i) => (
          <div
            key={i}
            style={{
              whiteSpace: "nowrap",
              opacity: interpolate(
                t,
                [0.1 + i * 0.16, 0.3 + i * 0.16],
                [0, 1],
                clamp,
              ),
              translate: `0px ${interpolate(t, [0.1 + i * 0.16, 0.5 + i * 0.16], [26, 0], out)}px`,
            }}
          >
            {p.words.join(" ")}
          </div>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
