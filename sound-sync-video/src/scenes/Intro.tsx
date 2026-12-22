import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Ball, ballAt, type Landing } from "../components/Ball";
import { DotGrid } from "../components/DotGrid";
import { BASELINE, knock, layoutLine } from "../components/text";
import { Word } from "../components/Word";
import { COLORS } from "../theme";
import { MOMENTS, wordsIn } from "../timing";

const SIZE = 168;
const Y = 540 - SIZE / 2;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The ball lands on each word as it is spoken, then swallows the sentence. */
export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const words = layoutLine(wordsIn("intro", "intro"), {
    fontSize: SIZE,
    cx: 948,
    y: Y,
  });
  const lastWord = words[words.length - 1];
  const period: Landing = {
    at: MOMENTS.introPeriod,
    x: lastWord.x + lastWord.width + 22,
    y: Y + SIZE * BASELINE,
    size: 32,
  };
  const landings: Landing[] = [
    { at: MOMENTS.introDrop, x: words[0].x - 70, y: Y + SIZE * BASELINE },
    ...words.map((w) => ({ at: w.at, x: w.cx, y: w.top })),
    period,
  ];
  const ball = ballAt(frame, landings);

  // The whole sentence shrinks into the ball, then the ball glides to center.
  const gone = interpolate(frame, [MOMENTS.collapse, 77], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  const glide = interpolate(frame, [70, MOMENTS.silence], [0, 1], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  const ballX = ball.x + (960 - ball.x) * glide;
  const ballY = ball.y + (556 - ball.y) * glide;

  // In the silence: "Meet", and the ball holds its breath.
  const [meet] = wordsIn("meet", "intro");
  const spoken = frame >= meet.at;
  const [meetBox] = layoutLine([meet], { fontSize: SIZE, cx: 0, y: Y });
  const breath = spoken
    ? interpolate(frame, [meet.at, 89], [1, 0.55], clamp)
    : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.light }}>
      <DotGrid
        color={COLORS.ink}
        accent={COLORS.ball}
        ripples={landings.map((l) => ({ ...l, strength: 0.7 }))}
      />
      {words.map((w) => {
        const since = frame - w.at;
        if (since < 0 || gone >= 1) return null;
        const fast = w.text === "fast";
        return (
          <Word
            key={w.text}
            text={w.text}
            x={
              w.x +
              (ballX - w.cx) * gone +
              (fast ? 260 * Math.exp(-since * 0.75) : 0)
            }
            y={Y + knock(since) + (ballY - 540) * gone}
            fontSize={SIZE}
            color={COLORS.ink}
            style={{
              scale: `${1 - gone}`,
              filter:
                fast && since < 4 ? `blur(${10 - since * 2.5}px)` : undefined,
            }}
          />
        );
      })}
      {spoken ? (
        <Word
          text={meet.text}
          x={960 - 70 - meetBox.width}
          y={Y + knock(frame - meet.at, 14)}
          fontSize={SIZE}
          color={COLORS.ink}
        />
      ) : null}
      <Ball
        x={ballX}
        y={ballY}
        size={ball.size + (46 - ball.size) * glide}
        squash={ball.squash * (1 - glide) + (1 - breath) * 0.4}
      />
    </AbsoluteFill>
  );
};
