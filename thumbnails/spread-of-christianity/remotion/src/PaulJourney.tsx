import { loadFont } from "@remotion/fonts";
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { z } from "zod";

loadFont({ family: "Montserrat", url: staticFile("montserrat-latin-900-normal.woff2"), weight: "900" });

export const paulJourneySchema = z.object({
  line1: z.string(),
  line2: z.string(),
  badge: z.string(),
});

// Paul artwork: the title goes in the dark sky at the top-left, clear of the face (right),
// the route and ship (centre-left) and the timestamp corner (bottom-right).
export const PaulJourney: React.FC<z.infer<typeof paulJourneySchema>> = ({ line1, line2, badge }) => {
  const keyline = "rgba(6,10,28,0.96)";
  return (
    <AbsoluteFill style={{ backgroundColor: "#06101f" }}>
      <Img src={staticFile("paul-journey.jpg")} style={{ width: 1280, height: 720, objectFit: "cover" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 56% 36% at 24% 14%, rgba(3,8,24,0.6) 0%, rgba(3,8,24,0.32) 58%, rgba(3,8,24,0) 100%)" }} />
      <div style={{ position: "absolute", left: 42, top: 16, fontFamily: "Montserrat", fontWeight: 900, lineHeight: 0.92 }}>
        <div style={{
          fontSize: 86, letterSpacing: 2, color: "#ffffff",
          WebkitTextStroke: `11px ${keyline}`, paintOrder: "stroke fill",
          textShadow: "0 6px 18px rgba(0,0,0,0.85)",
        }}>
          {line1}
        </div>
        <div style={{ position: "relative", marginTop: 2, fontSize: 128, letterSpacing: 0 }}>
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
