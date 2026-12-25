import { Video } from "@remotion/media";
import React from "react";
import { Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FOOTAGE, FPS, phrases, smoothLevel } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const MOVE = 1.6 * FPS;

/** Wide and closer framings alternate, moving only at his natural pauses. */
const zoomAt = (frame: number) => {
  const i = phrases.findLastIndex((p) => frame >= p - MOVE / 2);
  const shot = (n: number) => (n <= 0 || n % 2 === 0 ? 1.06 : 1.26);
  if (i < 0) return 1.06;
  const start = phrases[i] - MOVE / 2;
  const move = interpolate(
    frame,
    [start, start + MOVE],
    [shot(i - 1), shot(i)],
    { ...clamp, easing: Easing.inOut(Easing.cubic) },
  );
  return move + 0.01 * Math.sin(frame / 140);
};

export const Footage: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = smoothLevel(frame, 6);
  const phrase = phrases.findLast((p) => frame >= p) ?? 0;
  const sweep = interpolate(frame - phrase, [0, 36], [-30, 130], clamp);

  return (
    <div
      style={{
        position: "absolute",
        left: 334,
        top: 40,
        width: 1252,
        height: 736,
        padding: 8,
        boxSizing: "border-box",
        borderRadius: 30,
        background:
          "linear-gradient(135deg, #f7d27a, #94631c 35%, #f3c560 62%, #7d5014)",
        boxShadow: `0 0 ${40 + 60 * glow}px rgba(255, 196, 88, ${0.22 + 0.4 * glow})`,
        opacity: interpolate(frame, [0, 20], [0, 1], clamp),
        scale: interpolate(frame, [0, 34], [0.9, 1], {
          ...clamp,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          overflow: "hidden",
          borderRadius: 23,
          background: "#000",
        }}
      >
        <Video
          src={staticFile("media/footage.mp4")}
          muted
          objectFit="cover"
          durationInFrames={FOOTAGE}
          style={{
            width: "100%",
            height: "100%",

            transformOrigin: "42% 30%",
            scale: zoomAt(frame),
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            boxShadow: "inset 0 0 130px rgba(20, 8, 30, 0.55)",
          }}
        />
        {sweep < 130 ? (
          <div
            style={{
              position: "absolute",
              top: "-20%",
              bottom: "-20%",
              left: `${sweep}%`,
              width: "16%",
              rotate: "14deg",
              background:
                "linear-gradient(90deg, transparent, rgba(255, 232, 170, 0.34), transparent)",
            }}
          />
        ) : null}
      </div>
    </div>
  );
};
