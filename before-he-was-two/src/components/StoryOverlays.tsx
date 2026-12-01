import React from "react";
import { useCurrentFrame } from "remotion";
import { dimAt } from "../story";

// Map overlays for this story (map-scene frames): Herod's order dims the whole map, nothing shown.
export const StoryOverlays: React.FC = () => {
  const frame = useCurrentFrame();
  const dim = dimAt(frame);
  if (dim <= 0.005) return null;
  return <div style={{ position: "absolute", inset: 0, background: "#05060d", opacity: 0.62 * dim }} />;
};
