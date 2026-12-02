import React from "react";
import { AbsoluteFill } from "remotion";
import "./fonts";
import "./scenes";
import { EvidenceLayer } from "./components/Evidence";
import { MapLayer } from "./components/MapLayer";
import { Punches } from "./components/Punch";
import { Shots } from "./components/Shots";
import { Captions, ChapterCards, Hud, ScriptureCards } from "./components/Overlays";
import { Effects, Narration, Score } from "./components/Soundtrack";
import { Watermark } from "./components/Watermark";

// "To the Ends of the Earth: How Christianity Spread Across the World" (16:9). One continuous map;
// over it the evidence moments (real objects, full screen), captions, the HUD, the scripture and chapter cards, and the watermark.
export const Film: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 62% 56%, #141a33 0%, #070912 70%)" }}>
    <MapLayer />
    <Shots />
    <Captions />
    <EvidenceLayer />
    <Punches />
    <Hud />
    <ScriptureCards />
    <ChapterCards />
    <Watermark />
    <Score />
    <Narration />
    <Effects />
  </AbsoluteFill>
);
