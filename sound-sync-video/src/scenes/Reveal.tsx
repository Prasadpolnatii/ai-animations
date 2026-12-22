import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Ball } from "../components/Ball";
import { Gradient } from "../components/Gradient";
import { BASELINE, knock, layoutLine } from "../components/text";
import { Word } from "../components/Word";
import { COLORS, GRADIENTS } from "../theme";
import { BEAT, MOMENTS, SCENES, wordsIn } from "../timing";

const SIZE = 400;
const Y = 540 - SIZE * 0.5;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The ball bursts open on the hit, and rings pulse outward on every beat. */
export const Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tempo = wordsIn("meet", "reveal")[1];
  const [word] = layoutLine([tempo], { fontSize: SIZE, cx: 930, y: Y });
  const punch = spring({
    frame: frame + 1,
    fps,
    config: { damping: 13, stiffness: 190, mass: 0.7 },
  });
  const periodAt = MOMENTS.revealPeriod - SCENES.reveal.from;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.light }}>
      <AbsoluteFill
        style={{
          clipPath: `circle(${interpolate(frame, [-4, 3], [30, 1150], {
            ...clamp,
            easing: Easing.out(Easing.quad),
          })}px at 960px 540px)`,
        }}
      >
        <Gradient colors={GRADIENTS.coral} />
        <AbsoluteFill
          style={{
            scale: interpolate(frame, [0, 50, 60], [1, 1.04, 1.16], {
              ...clamp,
              easing: [Easing.linear, Easing.in(Easing.cubic)],
            }),
          }}
        >
          <svg width={1920} height={1080} style={{ position: "absolute" }}>
            {[0, 1, 2, 3].map((beat) => {
              const age = frame - beat * BEAT;
              if (age < 0) return null;
              return (
                <circle
                  key={beat}
                  cx={960}
                  cy={540}
                  r={120 + 1100 * (1 - Math.exp(-age / 14))}
                  fill="none"
                  stroke={COLORS.white}
                  strokeWidth={interpolate(age, [0, 24], [14, 1.5], clamp)}
                  opacity={interpolate(age, [0, 30], [0.6, 0], clamp)}
                />
              );
            })}
          </svg>
          <Word
            text={word.text}
            x={word.x}
            y={Y}
            fontSize={SIZE}
            color={COLORS.white}
            style={{ scale: `${1.45 - 0.45 * punch}` }}
          />
          {frame >= periodAt ? (
            <Ball
              x={word.x + word.width + 48}
              y={Y + SIZE * BASELINE - knock(frame - periodAt, 26)}
              size={
                66 *
                spring({
                  frame: frame - periodAt + 1,
                  fps,
                  config: { damping: 10, stiffness: 220, mass: 0.5 },
                })
              }
              color={COLORS.white}
            />
          ) : null}
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
