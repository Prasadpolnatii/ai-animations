import React from "react";
import { FONT } from "../theme";
import { TRACKING, WEIGHT } from "./text";

export const Word: React.FC<{
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  style?: React.CSSProperties;
}> = ({ text, x, y, fontSize, color, style }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      fontFamily: FONT,
      fontWeight: WEIGHT,
      fontSize,
      lineHeight: 1,
      letterSpacing: `${TRACKING}em`,
      whiteSpace: "pre",
      color,
      ...style,
    }}
  >
    {text}
  </div>
);
