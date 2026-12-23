import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, out } from "../ease";
import { heavy } from "../fonts";
import { GOLD, SCORE } from "../timeline";

const START = SCORE.shots.page[0];
const LABEL: React.CSSProperties = {
  fontWeight: 800,
  fontSize: 40,
  letterSpacing: 2,
};

/** Shot 5: the line from the bells stays up while the verse behind it is read. */
export const Verse: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames: n } = useVideoConfig();
  const t = frame / fps;
  const head = interpolate(t, [0.1, 0.35], [0, 1], clamp);
  const pill = interpolate(t + START, [31.95, 32.2], [0, 1], out);
  return (
    <AbsoluteFill
      style={{
        fontFamily: heavy,
        opacity: interpolate(frame, [n - 5, n - 1], [1, 0], clamp),
      }}
    >
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(3,4,8,0.9) 0%, rgba(3,4,8,0.75) 17%, rgba(3,4,8,0) 30%, rgba(3,4,8,0) 62%, rgba(3,4,8,0.82) 76%, rgba(3,4,8,0.9) 100%)",
        }}
      />
      <AbsoluteFill style={{ top: 190, alignItems: "center", gap: 14 }}>
        <div style={{ ...LABEL, color: GOLD, opacity: head }}>
          THE BELLS SAY
        </div>
        <div
          style={{
            fontWeight: 900,
            fontSize: 78,
            letterSpacing: -1,
            color: "white",
            whiteSpace: "nowrap",
            opacity: head,
            textShadow: "0 5px 22px rgba(0,0,0,0.9)",
          }}
        >
          “No foot shall slide”
        </div>
      </AbsoluteFill>
      {/* sits on top of the verse's own caption, never next to the bells' line */}
      <AbsoluteFill style={{ top: 1346, alignItems: "center" }}>
        <div
          style={{
            ...LABEL,
            color: "#14100a",
            backgroundColor: GOLD,
            padding: "10px 30px 12px",
            borderRadius: 40,
            opacity: pill,
            scale: 0.8 + 0.2 * pill,
          }}
        >
          PSALM 37:31 · KJV
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
