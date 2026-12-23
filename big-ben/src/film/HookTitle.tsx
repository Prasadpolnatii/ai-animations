import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { clamp, out } from "../ease";
import { heavy } from "../fonts";
import { frameAt, GOLD, HOOK_WORDS, SCORE } from "../timeline";
import { Tile } from "./Tile";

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
  const f = useCurrentFrame() - frameAt(at);
  return (
    <span
      style={{
        display: "inline-block",
        color: GOLD,
        opacity: interpolate(f, [-1, 2], [0, 1], clamp),
        scale: interpolate(f, [-1, 6], [1.22, 1], out),
      }}
    >
      {text}
    </span>
  );
};

export const HookTitle: React.FC = () => (
  <AbsoluteFill>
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
        <GoldWord {...HOOK_WORDS[0]} /> <GoldWord {...HOOK_WORDS[1]} />
      </div>
      <div style={LINE}>
        <GoldWord {...HOOK_WORDS[2]} />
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
      {SCORE.phrases[0].words.map((text, i) => (
        <Tile
          key={text}
          text={text}
          at={SCORE.hookNotes[i]}
          reveal={false}
          size={54}
        />
      ))}
    </AbsoluteFill>
  </AbsoluteFill>
);
