import React from "react";
import { AbsoluteFill } from "remotion";
import { montserrat } from "./fonts";

const SAIL = "linear-gradient(177deg, #ffffff 10%, #fbf8f0 46%, #ddd6c6 60%, #f6f1e6 74%, #cdc4b1 96%)";
const BRASS = "linear-gradient(177deg, #fff2bd 6%, #fbd558 42%, #d89f1e 58%, #f7cf50 73%, #b0750f 97%)";
const Row: React.FC<{ text: string; size: number; gold?: boolean }> = ({ text, size, gold }) => (
  <div style={{ fontFamily: montserrat, fontWeight: 900, fontSize: size, lineHeight: 1.02, letterSpacing: size * -0.012, whiteSpace: "pre", background: gold ? BRASS : SAIL, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", filter: `drop-shadow(0 3px 0 ${gold ? "#4d2f04" : "#4a4438"}) drop-shadow(0 10px 16px rgba(0,0,0,.7)) drop-shadow(0 0 40px rgba(0,0,0,.55))` }}>{text}</div>
);

/** The words of the cover picture; the picture itself is a still of the film. Everything stays inside the middle, which Instagram shows in its grid. */
export const Cover: React.FC = () => (
  <AbsoluteFill style={{ alignItems: "center", top: 300 }}>
    <Row text={"PAUL\u2019S STORM"} size={132} />
    <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
      <Row text="CHECKED" size={158} gold />
      <svg width={136} height={104} viewBox="0 0 150 112" style={{ overflow: "visible", filter: "drop-shadow(0 5px 8px rgba(0,0,0,.75))" }}>
        <path d="M14 58 L56 98 L138 10" fill="none" stroke="#ffffff" strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  </AbsoluteFill>
);
