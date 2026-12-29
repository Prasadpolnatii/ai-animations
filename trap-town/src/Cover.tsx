import React from "react";
import { AbsoluteFill } from "remotion";
import { Cards } from "./Words";

/** The words of the cover; the picture under them is a still of the film. Everything stays inside the middle, which Instagram shows in its grid. */
export const Cover: React.FC = () => (
  <AbsoluteFill>
    <div style={{ position: "absolute", top: 300, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <Cards row={{ text: "FAKE", size: 300 }} at={-9} to={1e9} t={0} first />
      <Cards row={{ text: "TOWN", size: 292, gold: true }} at={-9} to={1e9} t={0} first />
    </div>
  </AbsoluteFill>
);
