import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Ball, ballAt, type Landing } from "../components/Ball";
import { DotGrid } from "../components/DotGrid";
import { BASELINE, knock, layoutLine } from "../components/text";
import { Word } from "../components/Word";
import { COLORS } from "../theme";
import { MOMENTS, SCENES, wordsIn } from "../timing";

const SIZE = 190;
const LINE_1 = 540 - SIZE * 1.2;
const LINE_2 = 540 + SIZE * 0.14;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Words wait in the dark. The ball lights each one exactly as it is spoken. */
export const Words: React.FC = () => {
  const frame = useCurrentFrame();
  const all = wordsIn("words", "words");
  const breakAt = all.findIndex((w) => w.text.endsWith(",")) + 1;
  const words = [
    ...layoutLine(all.slice(0, breakAt), {
      fontSize: SIZE,
      cx: 960,
      y: LINE_1,
    }),
    ...layoutLine(all.slice(breakAt), { fontSize: SIZE, cx: 945, y: LINE_2 }),
  ];
  const lastWord = words[words.length - 1];
  const landings: Landing[] = [
    // Small hops between words on the second line, to stay clear of the first.
    ...words.map((w, i) => ({
      at: w.at,
      x: w.cx,
      y: w.top,
      hop: i > breakAt ? 56 : undefined,
    })),
    {
      at: MOMENTS.wordsPeriod - SCENES.words.from,
      x: lastWord.x + lastWord.width + 24,
      y: LINE_2 + SIZE * BASELINE,
      size: 36,
      hop: 56,
    },
  ];
  const ball = ballAt(frame, landings);
  const leapAt = MOMENTS.leap - SCENES.words.from;
  const leap = interpolate(frame, [leapAt, leapAt + 9], [0, 1], {
    ...clamp,
    easing: Easing.out(Easing.quad),
  });
  // Lights out in the silence before the final hit.
  const out = interpolate(
    frame,
    [
      MOMENTS.wordsSilence - SCENES.words.from - 6,
      MOMENTS.wordsSilence - SCENES.words.from,
    ],
    [1, 0],
    clamp,
  );

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.dark }}>
      <DotGrid
        color={COLORS.white}
        accent={COLORS.ball}
        opacity={0.12}
        ripples={landings}
      />
      <AbsoluteFill style={{ opacity: out }}>
        {words.map((w, i) => {
          const since = frame - w.at;
          return (
            <Word
              key={i}
              text={w.text}
              x={w.x}
              y={(i < breakAt ? LINE_1 : LINE_2) + knock(since, 24)}
              fontSize={SIZE}
              color={COLORS.white}
              style={{
                opacity:
                  since >= 0 ? 1 : interpolate(frame, [0, 8], [0, 0.2], clamp),
              }}
            />
          );
        })}
      </AbsoluteFill>
      <Ball
        x={ball.x + (960 - ball.x) * leap}
        y={ball.y - (ball.y + 120) * leap}
        size={ball.size + (46 - ball.size) * leap}
        squash={ball.squash * (1 - leap) - 0.3 * leap}
      />
    </AbsoluteFill>
  );
};
