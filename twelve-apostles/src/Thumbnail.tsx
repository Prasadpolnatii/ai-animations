import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { Globe } from "./components/Globe";
import { body, display } from "./fonts";
import { GOLD, SCHEDULE } from "./timeline";

// Thumbnails: the real globe frozen at the centre-of-gravity beat (all flags lit, the
// twelve routes fanned out from Jerusalem), with the hook on top. Render at 4K with --scale=2:
//   npx remotion still Thumbnail     out/thumbnail-4k-vertical.png --scale=2
//   npx remotion still ThumbnailWide out/thumbnail-4k-wide.png     --scale=2
// Map-scene frame: the finale, all twelve routes drawn from Jerusalem (follows the timing).
const FREEZE = SCHEDULE[SCHEDULE.length - 1].birth + 60;

const FrozenGlobe: React.FC = () => (
  <Sequence from={-FREEZE} layout="absolute-fill">
    <Globe />
  </Sequence>
);

const HOOK = { small: "12 ordinary men", big: "3 continents" };

const Hook: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ fontFamily: display, fontWeight: 700, textTransform: "uppercase", lineHeight: 0.95 }}>
    <div style={{ fontSize: size * 0.5, color: "#ffffff", textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>{HOOK.small}</div>
    <div
      style={{
        fontSize: size,
        color: GOLD,
        textShadow: "0 0 50px rgba(255,201,60,0.55), 0 8px 30px rgba(0,0,0,0.9)",
        whiteSpace: "nowrap",
      }}
    >
      {HOOK.big}
    </div>
  </div>
);

const Pointer: React.FC<{ text: string; size: number }> = ({ text, size }) => (
  <div
    style={{
      fontFamily: display,
      fontWeight: 700,
      fontSize: size,
      textTransform: "uppercase",
      color: "#0b0d17",
      background: "#F5C736",
      padding: `${size * 0.22}px ${size * 0.5}px`,
      borderRadius: size * 0.4,
      boxShadow: "0 10px 40px rgba(0,0,0,0.6), 0 0 40px rgba(245,199,54,0.35)",
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </div>
);

// 9:16 for YouTube Shorts / Reels / TikTok (1080x1920; 2160x3840 at --scale=2)
export const Thumbnail: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 60%, #1b1f3a 0%, #0b0d17 70%)" }}>
    {/* Globe shifted up and enlarged a touch to fill the frame under the hook */}
    <AbsoluteFill style={{ translate: "70px -90px", scale: "1.3" }}>
      <FrozenGlobe />
    </AbsoluteFill>
    <AbsoluteFill style={{ padding: "120px 70px 0", alignItems: "center", textAlign: "center" }}>
      <Hook size={158} />
    </AbsoluteFill>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1580, display: "flex", justifyContent: "center" }}>
      <Pointer text="Where did they go?" size={58} />
    </div>
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 120,
        textAlign: "center",
        fontFamily: body,
        fontWeight: 600,
        fontSize: 40,
        letterSpacing: 2,
        color: "rgba(255,255,255,0.85)",
        textShadow: "0 4px 20px rgba(0,0,0,0.9)",
      }}
    >
      Where the 12 apostles went
    </div>
  </AbsoluteFill>
);

// 16:9 for a long-form upload or other platforms (1920x1080; 3840x2160 at --scale=2)
export const ThumbnailWide: React.FC = () => {
  const s = 1.05; // the globe's 1080x1120 viewport, scaled to fill the right of the frame
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 70% 55%, #1b1f3a 0%, #0b0d17 70%)", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: 1920 - 1080 * s,
          top: -660 * s + (1080 - 1120 * s) / 2,
          width: 1080,
          height: 1920,
          scale: String(s),
          transformOrigin: "0 0",
          // feather the globe's left edge into the background behind the text
          maskImage: "linear-gradient(to right, transparent 0px, black 260px)",
        }}
      >
        <FrozenGlobe />
      </div>
      <AbsoluteFill
        style={{
          padding: "0 0 0 90px",
          justifyContent: "center",
          background: "linear-gradient(90deg, rgba(11,13,23,0.95) 0%, rgba(11,13,23,0.75) 38%, rgba(11,13,23,0) 58%)",
        }}
      >
        <Hook size={160} />
        <div
          style={{
            marginTop: 34,
            fontFamily: body,
            fontWeight: 600,
            fontSize: 44,
            color: "rgba(255,255,255,0.9)",
            textShadow: "0 4px 20px rgba(0,0,0,0.9)",
          }}
        >
          Where the 12 apostles went
        </div>
        <div style={{ marginTop: 40, display: "flex" }}>
          <Pointer text="Where did they go?" size={52} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
