import React from "react";
import { AbsoluteFill } from "remotion";
import { Turning } from "./Words";

/** The words of the cover; the picture under them is a still of the film. Everything stays inside the middle, which Instagram shows in its grid. */
export const Cover: React.FC = () => (
  <AbsoluteFill>
    <div style={{ position: "absolute", top: 296, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <Turning row={{ text: "THIS IS NOT", size: 140 }} at={-9} to={1e9} t={0.4} still />
      <Turning row={{ text: "GOLD", size: 330, metal: "gold" }} at={-9} to={1e9} t={0.4} still />
    </div>
  </AbsoluteFill>
);
