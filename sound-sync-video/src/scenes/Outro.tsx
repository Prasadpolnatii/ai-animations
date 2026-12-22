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
import { DotGrid } from "../components/DotGrid";
import { BASELINE, knock, layoutLine } from "../components/text";
import { Word } from "../components/Word";
import { COLORS } from "../theme";
import { MOMENTS, SCENES, wordsIn } from "../timing";

const LOGO = 360;
const LOGO_Y = 270;
const TAG = 120;
const TAG_Y = 690;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The ball slams down as the full stop, then pulses on "Feel every beat." */
export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [logo] = layoutLine(wordsIn("tempo", "outro"), {
    fontSize: LOGO,
    cx: 930,
    y: LOGO_Y,
  });
  const tag = layoutLine(wordsIn("feel", "outro"), {
    fontSize: TAG,
    cx: 960,
    y: TAG_Y,
  });
  const ballX = logo.x + logo.width + 44;
  const ballY = LOGO_Y + LOGO * BASELINE;
  const punch = spring({
    frame: frame + 1,
    fps,
    config: { damping: 14, stiffness: 190, mass: 0.7 },
  });
  // The ball beats on each spoken word, then twice more as the music fades.
  const pulses = [
    ...tag.map((w) => ({ at: w.at, strength: 1 })),
    ...MOMENTS.heartbeats.map((at, i) => ({
      at: at - SCENES.outro.from,
      strength: i ? 0.45 : 0.65,
    })),
  ];
  const pulse = pulses.reduce(
    (sum, p) =>
      frame >= p.at
        ? sum + 0.5 * p.strength * Math.exp(-(frame - p.at) * 0.22)
        : sum,
    0,
  );

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.dark }}>
      <AbsoluteFill
        style={{
          backgroundColor: COLORS.light,
          clipPath: `circle(${interpolate(frame, [-4, 4], [40, 1900], {
            ...clamp,
            easing: Easing.out(Easing.quad),
          })}px at ${ballX}px ${ballY}px)`,
        }}
      >
        <DotGrid
          color={COLORS.ink}
          accent={COLORS.ball}
          ripples={[
            { at: 0, x: ballX, y: ballY, strength: 1.3 },
            ...pulses.map((p) => ({ ...p, x: ballX, y: ballY })),
          ]}
        />
        <Word
          text={logo.text}
          x={logo.x}
          y={LOGO_Y + knock(frame, 30)}
          fontSize={LOGO}
          color={COLORS.ink}
          style={{
            scale: `${1.22 - 0.22 * punch}`,
            transformOrigin: "100% 85%",
          }}
        />
        {tag.map((w) => {
          const since = frame - w.at;
          if (since < 0) return null;
          return (
            <Word
              key={w.text}
              text={w.text}
              x={w.x}
              y={TAG_Y + knock(since, 18)}
              fontSize={TAG}
              color={COLORS.ink}
            />
          );
        })}
      </AbsoluteFill>
      <Ball
        x={ballX}
        y={ballY}
        size={62 * (1 + pulse)}
        squash={0.5 * Math.exp(-frame * 0.35) * Math.cos(frame * 0.9)}
      />
    </AbsoluteFill>
  );
};
