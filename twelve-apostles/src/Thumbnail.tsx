import React from "react";
import { AbsoluteFill, Img, Sequence, staticFile } from "remotion";
import { Globe } from "./components/Globe";
import { display } from "./fonts";
import { SCHEDULE } from "./timeline";

// Thumbnails: the real globe frozen in the finale (all flags lit, the twelve routes fanned out
// from Jerusalem), under the video's opening question, with three of the apostle stickers. Render at 4K with --scale=2:
//   npx remotion still Thumbnail     out/thumbnail-4k-vertical.png --scale=2
//   npx remotion still ThumbnailWide out/thumbnail-4k-wide.png     --scale=2
// Map-scene frame: the finale, all twelve routes drawn from Jerusalem (follows the timing).
const FREEZE = SCHEDULE[SCHEDULE.length - 1].birth + 60;

const FrozenGlobe: React.FC = () => (
  <Sequence from={-FREEZE} layout="absolute-fill">
    <Globe />
  </Sequence>
);

const HOOK_GOLD = "#F5C736";

// The video's opening question, as the same dark gold-bordered card.
const Hook: React.FC<{ size: number; align?: "center" | "left" }> = ({ size, align = "center" }) => (
  <div
    style={{
      display: "inline-block",
      padding: `${size * 0.2}px ${size * 0.42}px ${size * 0.24}px`,
      borderRadius: size * 0.24,
      background: "rgba(10, 13, 30, 0.9)",
      border: `${Math.round(size * 0.04)}px solid ${HOOK_GOLD}`,
      boxShadow: "0 24px 70px rgba(0,0,0,0.6), 0 0 50px rgba(245,199,54,0.3)",
      fontFamily: display,
      fontWeight: 700,
      fontSize: size,
      lineHeight: 1.0,
      textTransform: "uppercase",
      textAlign: align,
      color: "#ffffff",
      whiteSpace: "nowrap",
    }}
  >
    <div>Where did they</div>
    <div>
      <span style={{ color: HOOK_GOLD, textShadow: "0 0 36px rgba(245,199,54,0.5)" }}>actually</span> go?
    </div>
  </div>
);

// Apostle stickers, shown at (or under) their native 340 px at 4K, so never upscaled.
const Sticker: React.FC<{ name: string; x: number; y: number; h: number; tilt: number }> = ({ name, x, y, h, tilt }) => (
  <Img
    src={staticFile(`stickers/${name}.png`)}
    style={{
      position: "absolute",
      left: x,
      top: y,
      height: h,
      rotate: `${tilt}deg`,
      filter: "drop-shadow(0 12px 18px rgba(0,0,0,0.6))",
    }}
  />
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
    {/* Globe enlarged about Jerusalem (463, 1178 in the frozen frame), so the twelve routes fill
        the frame under the hook */}
    <AbsoluteFill style={{ transformOrigin: "463px 1178px", translate: "-33px -178px", scale: "1.7" }}>
      <FrozenGlobe />
    </AbsoluteFill>
    <AbsoluteFill style={{ paddingTop: 150, alignItems: "center" }}>
      <Hook size={128} />
    </AbsoluteFill>
    {/* Each beside its destination: Peter by Rome, Thomas by India, Matthew by Ethiopia */}
    <Sticker name="peter" x={36} y={820} h={170} tilt={-6} />
    <Sticker name="thomas" x={820} y={1250} h={170} tilt={5} />
    <Sticker name="matthew" x={540} y={1330} h={170} tilt={-3} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 1690, display: "flex", justifyContent: "center" }}>
      <Pointer text="12 apostles · 3 continents" size={56} />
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
        <div>
          <Hook size={120} align="left" />
        </div>
        <div style={{ marginTop: 44, display: "flex" }}>
          <Pointer text="12 apostles · 3 continents" size={50} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
