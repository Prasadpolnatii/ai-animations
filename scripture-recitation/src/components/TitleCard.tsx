import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { display, serif } from "../fonts";
import { OpenBible } from "./OpenBible";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const TitleCard: React.FC<{
  title: string;
  subtitle?: string;
  fadeOut?: boolean;
}> = ({ title, subtitle, fadeOut }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const ease = Easing.bezier(0.16, 1, 0.3, 1);
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        opacity:
          interpolate(
            frame,
            [durationInFrames - 14, durationInFrames - 1],
            [1, fadeOut ? 0 : 1],
            clamp,
          ) * interpolate(frame, [0, 12], [0, 1], clamp),
      }}
    >
      <OpenBible
        width={620}
        open={interpolate(frame, [6, 46], [0, 1], { ...clamp, easing: ease })}
        glow={0.6 + 0.3 * Math.sin(frame / 16)}
      />
      <div
        style={{
          fontFamily: display,
          fontSize: 150,
          lineHeight: 1.45,
          color: "#ffe3a1",
          opacity: interpolate(frame, [26, 48], [0, 1], clamp),
          translate: interpolate(frame, [26, 56], ["0px 50px", "0px 0px"], {
            ...clamp,
            easing: ease,
          }),
        }}
      >
        {title}
      </div>
      {subtitle ? (
        <div
          style={{
            fontFamily: serif,
            fontWeight: 600,
            fontSize: 58,
            lineHeight: 1.5,
            color: "#e9dcc0",
            opacity: interpolate(frame, [48, 68], [0, 1], clamp),
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
