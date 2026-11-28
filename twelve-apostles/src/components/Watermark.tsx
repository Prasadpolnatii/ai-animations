import React from "react";
import { display } from "../fonts";

// Channel watermark, bottom right, for the whole video. Kept inside the Shorts/Reels safe zone:
// left of the action-button column on the right edge (~150 px) and above the title and caption
// area at the bottom (~420 px), so the UI never covers it.
export const WATERMARK = "@CalledtoServe";
const RIGHT = 170;
const BOTTOM = 432;

export const Watermark: React.FC = () => (
  <div
    style={{
      position: "absolute",
      right: RIGHT,
      bottom: BOTTOM,
      fontFamily: display,
      fontWeight: 500,
      fontSize: 34,
      letterSpacing: 1.5,
      color: "#fff6e4",
      opacity: 0.6,
      textShadow: "0 2px 6px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.6)",
      pointerEvents: "none",
    }}
  >
    {WATERMARK}
  </div>
);
