import React from "react";
import { display } from "../fonts";

/** Channel watermark, bottom right, the same as in the map videos. */
export const Watermark: React.FC = () => (
  <div
    style={{
      position: "absolute",
      right: 56,
      bottom: 62,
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
    @CalledtoServe
  </div>
);
