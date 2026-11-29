import React from "react";
import { AbsoluteFill } from "remotion";
import { Globe } from "./components/Globe";
import type { View } from "./data";

// A look test: the globe as it is at one moment of the video, seen from a fixed, closer camera
// (to judge the walked dashes, the sea wake and the lantern). Props: frame (map scene) and view.
export const LookTest: React.FC<{ frame: number; view: View }> = ({ frame, view }) => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 62%, #1b1f3a 0%, #0b0d17 70%)" }}>
    <Globe frame={frame} view={view} />
  </AbsoluteFill>
);
