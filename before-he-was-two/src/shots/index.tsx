import React from "react";
import { AbsoluteFill } from "remotion";
import { display } from "../fonts";

// The 3D shots, by id. Each fills the frame and runs on its own clock (frame 0 = its first frame).
// Until a shot is built, a labelled placeholder holds its place so the film can be timed.
const Placeholder: React.FC<{ name: string; tint: string }> = ({ name, tint }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, ${tint} 0%, #05070d 75%)`, justifyContent: "center", alignItems: "center" }}>
    <div style={{ fontFamily: display, fontSize: 56, letterSpacing: 6, color: "rgba(255,255,255,0.35)", textTransform: "uppercase" }}>3D · {name}</div>
  </AbsoluteFill>
);

export const SHOT_COMPONENTS: Record<string, React.FC> = {
  star: () => <Placeholder name="star over Bethlehem" tint="#1b2a55" />,
  dusk: () => <Placeholder name="dusk path" tint="#7a3d22" />,
  house: () => <Placeholder name="house cutaway" tint="#5a3a1c" />,
  shepherds: () => <Placeholder name="shepherds' field" tint="#1c2c4a" />,
  caravan: () => <Placeholder name="Magi caravan" tint="#3d2a5a" />,
  herodium: () => <Placeholder name="Herodium" tint="#4a2a1a" />,
  gifts: () => <Placeholder name="the gifts" tint="#5a4416" />,
  flight: () => <Placeholder name="night flight" tint="#16223d" />,
  pyramids: () => <Placeholder name="pyramids at dawn" tint="#7a5530" />,
};
