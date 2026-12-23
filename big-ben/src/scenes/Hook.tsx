import { Audio, Video } from "@remotion/media";
import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Watermark } from "../components/Watermark";
import { heavy } from "../fonts";
import { GOLD, HOOK } from "../timeline";

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

const LINE: React.CSSProperties = {
  fontFamily: heavy,
  fontWeight: 900,
  fontSize: 122,
  lineHeight: 1.02,
  letterSpacing: -2,
  whiteSpace: "nowrap",
  textShadow: "0 6px 26px rgba(0,0,0,0.75), 0 2px 5px rgba(0,0,0,0.6)",
};

const GoldWord: React.FC<{ text: string; at: number }> = ({ text, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = Math.round(at * fps);
  return (
    <span
      style={{
        display: "inline-block",
        color: GOLD,
        opacity: interpolate(frame, [start - 1, start + 2], [0, 1], clamp),
        scale: interpolate(frame, [start - 1, start + 6], [1.22, 1], {
          ...clamp,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
      }}
    >
      {text}
    </span>
  );
};

/** A redacted tile per word of the prayer: it lands with its bell, too blurred to read. */
const HiddenWord: React.FC<{ text: string; at: number }> = ({ text, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = Math.round(at * fps);
  return (
    <div
      style={{
        padding: "16px 28px 18px",
        borderRadius: 18,
        backgroundColor: "rgba(5,9,20,0.86)",
        border: `3px solid ${GOLD}`,
        boxShadow: `0 10px 34px rgba(0,0,0,0.55), 0 0 ${interpolate(frame, [start, start + 16], [70, 12], clamp)}px rgba(245,199,54,0.65)`,
        opacity: interpolate(frame, [start - 1, start + 1], [0, 1], clamp),
        scale: interpolate(frame, [start - 1, start + 8], [1.35, 1], {
          ...clamp,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
      }}
    >
      <span
        style={{
          display: "inline-block",
          color: "#ffe9b0",
          filter: `blur(${interpolate(frame, [start, start + 10], [20, 12], clamp)}px)`,
        }}
      >
        {text}
      </span>
    </div>
  );
};

export const Hook: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <Video
        src={staticFile("shots/shot01.mp4")}
        muted
        objectFit="cover"
        style={{ width: "100%", height: "100%" }}
      />
      {/* a soft veil keeps the title readable over the gilding */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(3,6,14,0.78) 0%, rgba(3,6,14,0.62) 24%, rgba(3,6,14,0.34) 36%, rgba(3,6,14,0) 47%)",
        }}
      />
      <AbsoluteFill style={{ top: 214, alignItems: "center", color: "white" }}>
        <div style={LINE}>THIS SOUND</div>
        <div style={LINE}>
          <GoldWord {...HOOK.spoken[0]} /> <GoldWord {...HOOK.spoken[1]} />
        </div>
        <div style={LINE}>
          <GoldWord {...HOOK.spoken[2]} />
        </div>
      </AbsoluteFill>
      {/* above the app's own caption area */}
      <AbsoluteFill
        style={{
          top: 1484,
          flexDirection: "row",
          justifyContent: "center",
          alignItems: "flex-start",
          gap: 18,
          fontFamily: heavy,
          fontWeight: 800,
          fontSize: 54,
          lineHeight: 1.1,
        }}
      >
        {HOOK.hidden.map((text, i) => (
          <HiddenWord key={text} text={text} at={HOOK.notes[i]} />
        ))}
      </AbsoluteFill>
      <Watermark />
      <Audio
        src={staticFile("audio/shot01.wav")}
        volume={(f) => {
          // the first bell rings alone, then the bells sit under the voice and come back up
          const s = f / fps;
          return interpolate(
            s,
            [0.3, 0.45, 2.35, 2.7],
            [1, 0.5, 0.5, 0.95],
            clamp,
          );
        }}
      />
      <Audio src={staticFile("audio/hook-voice.wav")} volume={1.25} />
    </AbsoluteFill>
  );
};
