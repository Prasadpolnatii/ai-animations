import { loadFont } from "@remotion/fonts";
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { z } from "zod";

loadFont({ family: "Montserrat", url: staticFile("montserrat-latin-900-normal.woff2"), weight: "900" });

export const howSpreadSchema = z.object({
  line1: z.string(),
  line2: z.string(),
  badge: z.string(),
});

// Title over the user's painted map artwork: the dark sky top-left is the free space.
// White sets the topic, the big gold verb echoes the gold arrows on the map.
export const HowSpread: React.FC<z.infer<typeof howSpreadSchema>> = ({ line1, line2, badge }) => {
  const keyline = "rgba(6,10,28,0.95)";
  return (
    <AbsoluteFill style={{ backgroundColor: "#06101f" }}>
      <Img src={staticFile("jesus-map-painting.jpg")} style={{ width: 1280, height: 720, objectFit: "cover" }} />
      {/* deepen the sky behind the type, without touching the map or the face */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 58% 48% at 26% 18%, rgba(3,8,24,0.62) 0%, rgba(3,8,24,0.35) 55%, rgba(3,8,24,0) 100%)" }} />
      <div style={{ position: "absolute", left: 44, top: 34, fontFamily: "Montserrat", fontWeight: 900, lineHeight: 0.92 }}>
        <div style={{
          fontSize: 66, letterSpacing: 1.5, color: "#ffffff",
          WebkitTextStroke: `10px ${keyline}`, paintOrder: "stroke fill",
          textShadow: "0 6px 18px rgba(0,0,0,0.85)",
        }}>
          {line1}
        </div>
        <div style={{ position: "relative", marginTop: 6, fontSize: 170, letterSpacing: 0 }}>
          {/* layer 1: dark keyline and shadow; layer 2: the gold gradient fill on top */}
          <span style={{ color: keyline, WebkitTextStroke: `16px ${keyline}`, textShadow: "0 10px 26px rgba(0,0,0,0.9), 0 0 60px rgba(255,170,40,0.35)" }}>
            {line2}
          </span>
          <span style={{
            position: "absolute", left: 0, top: 0,
            background: "linear-gradient(180deg, #fff3b0 0%, #ffd24a 38%, #ffad1f 70%, #f08a12 100%)",
            WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
          }}>
            {line2}
          </span>
        </div>
      </div>
      {/* quality badge, lower right: sits just above YouTube's duration timestamp, never under it */}
      {badge ? (
        <div style={{
          position: "absolute", bottom: 150, right: 28, padding: "8px 18px 6px", borderRadius: 12,
          background: "linear-gradient(180deg, #0d1a3a 0%, #050b1c 100%)", border: "4px solid #ffc844",
          boxShadow: "0 8px 24px rgba(0,0,0,0.75), 0 0 28px rgba(255,190,60,0.45)",
          fontFamily: "Montserrat", fontWeight: 900, fontSize: 58, lineHeight: 1, letterSpacing: 1, color: "#ffffff",
        }}>
          {badge}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
