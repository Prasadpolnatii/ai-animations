import React from "react";
import { ui } from "../fonts";

// Channel watermark, bottom right, for the whole video: in the clear dark band below the globe
// (the globe fades out by y = 1780), so it never sits on the map.
export const WATERMARK = "@CalledtoServe";
const RIGHT = 64;
const BOTTOM = 46;

export const Watermark: React.FC = () => (
  <div
    style={{
      position: "absolute",
      right: RIGHT,
      bottom: BOTTOM,
      fontFamily: ui,
      fontWeight: 700,
      fontSize: 26,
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
