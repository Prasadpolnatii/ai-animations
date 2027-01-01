import React from "react";
import { AbsoluteFill } from "remotion";
import { Stones } from "./Words";

/** The words of the cover; the picture under them is a still of the film. Everything stays inside the middle, which Instagram shows in its grid. */
export const Cover: React.FC = () => (
  <AbsoluteFill>
    <div style={{ position: "absolute", top: 292, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <Stones row={{ text: "THIS STONE", size: 164, metal: "gold" }} at={-9} to={1e9} t={0.4} still />
      <Stones row={{ text: "SHRANK GOLIATH", size: 120 }} at={-9} to={1e9} t={0.4} still />
    </div>
  </AbsoluteFill>
);
