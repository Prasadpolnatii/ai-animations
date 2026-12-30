import React from "react";
import { AbsoluteFill } from "remotion";
import { Flight } from "./Words";

/** The words of the cover; the picture under them is a still of the film. Everything stays inside the middle, which Instagram shows in its grid. */
export const Cover: React.FC = () => (
  <AbsoluteFill>
    <div style={{ position: "absolute", top: 296, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <Flight row={{ text: "A DRONE SHOT", size: 134 }} at={-9} to={1e9} t={0} still />
      <Flight row={{ text: "IN THE BIBLE", size: 148, gold: true }} at={-9} to={1e9} t={0} still />
    </div>
  </AbsoluteFill>
);
