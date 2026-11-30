import { geoOrthographic } from "d3-geo";
import React from "react";
import { AbsoluteFill, Easing, Img, Interactive, interpolate, staticFile, useCurrentFrame } from "remotion";
import { GLOBE_CX, GLOBE_CY, Globe } from "../components/Globe";
import { P } from "../data";
import { display } from "../fonts";
import { INTRO_FRAMES, TIMELINE_OFFSET, WIDE, lineStart, markOffset, viewAt } from "../timeline";

// The cold open: from frame 0 the satellite Earth turns in and the camera dives through soft clouds
// towards the eastern Mediterranean, while the hook card builds line by line with the narration
// ("Five times whipped. Three times shipwrecked. Once stoned, and left for dead."). The dive lands
// exactly on the overview of the whole route, where the map scene takes over.

const HOOK_GOLD = "#F5C736";
const HOME = P.jerusalem as [number, number];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const easeIn = Easing.bezier(0.5, 0, 0.75, 0.6);

// Far to near. Each layer grows past the camera from Jerusalem's point on screen while it parts
// around the Earth: the opening hugs the globe's edge, then widens, and the layer fades.
// `hole` = how far the opening reaches beyond the globe's edge, start to end (screen px).
type CloudLayer = {
  src: string;
  end: number; // fraction of the dive when the layer has passed
  scale: [number, number];
  hole: [number, number];
  opacity: number;
  blur: number;
  flip?: boolean;
  drift: number; // px the layer slides up as we dive down through it
};
const LAYERS: CloudLayer[] = [
  { src: "clouds/cloud-3.png", end: 1.0, scale: [1.0, 2.3], hole: [40, 1300], opacity: 0.75, blur: 0, drift: 60 },
  { src: "clouds/cloud-2.png", end: 0.82, scale: [1.08, 3.1], hole: [20, 1500], opacity: 0.92, blur: 1.5, flip: true, drift: 110 },
  { src: "clouds/cloud-1.png", end: 0.6, scale: [1.2, 4.4], hole: [10, 1800], opacity: 1, blur: 3, drift: 180 },
];
const HOLE_SOFT = 170; // px of soft cloud edge around the opening

type Opening = { x: number; y: number; r: number }; // Jerusalem on screen; globe radius on screen

// Behind the cloud layers: the bright haze inside the cloud deck, so the gaps between clouds read
// as more cloud, not as space. It parts first (around the Earth) and thins as the camera breaks through.
const Haze: React.FC<{ frame: number; at: Opening }> = ({ frame, at }) => {
  const t = Math.min(1, frame / (INTRO_FRAMES * 0.78));
  if (t >= 1) return null;
  const hole = at.r * 1.02 + interpolate(easeIn(t), [0, 1], [0, 1700]);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: interpolate(t, [0, 0.5, 1], [1, 0.85, 0], clamp),
        background: "linear-gradient(180deg, #c9d6e9 0%, #a9bcd6 55%, #93a8c6 100%)",
        maskImage: `radial-gradient(circle at ${GLOBE_CX}px ${GLOBE_CY}px, transparent ${hole}px, black ${hole + 120}px)`,
      }}
    />
  );
};

const Clouds: React.FC<{ frame: number; at: Opening }> = ({ frame, at }) => (
  <>
    <Haze frame={frame} at={at} />
    {LAYERS.map((l) => {
      const t = Math.min(1, frame / (INTRO_FRAMES * l.end));
      if (t >= 1) return null;
      const k = easeIn(t); // accelerates as the camera falls through it
      const scale = interpolate(k, [0, 1], l.scale);
      // The layer is scaled about Jerusalem; its mask is in the layer's own (unscaled) px, so the
      // opening is placed where it lands on the globe's centre on screen.
      const hole = (at.r * 1.02 + interpolate(k, [0, 1], l.hole)) / scale;
      const hx = at.x + (GLOBE_CX - at.x) / scale;
      const hy = at.y + (GLOBE_CY + l.drift * k - at.y) / scale; // undo the drift and the scale
      const opacity = l.opacity * interpolate(t, [0, 0.62, 1], [1, 1, 0], clamp);
      return (
        <div
          key={l.src}
          style={{
            position: "absolute",
            inset: 0,
            opacity,
            transformOrigin: `${at.x}px ${at.y}px`,
            transform: `translateY(${-l.drift * k}px) scale(${scale})`,
            filter: l.blur ? `blur(${l.blur}px)` : undefined,
            maskImage: `radial-gradient(circle at ${hx}px ${hy}px, transparent ${hole}px, black ${hole + HOLE_SOFT / scale}px)`,
          }}
        >
          <Img
            src={staticFile(l.src)}
            style={{ width: "100%", height: "100%", objectFit: "cover", transform: l.flip ? "scaleX(-1)" : undefined }}
          />
        </div>
      );
    })}
  </>
);

const HOOK_LINES = [
  { word: "five", text: "5× whipped", size: 96, gold: false },
  { word: "three", text: "3× shipwrecked", size: 96, gold: false },
  { word: "stoned", text: "Stoned. Left for dead.", size: 72, gold: true },
];

const HookCard: React.FC<{ frame: number }> = ({ frame }) => {
  const enter = interpolate(frame, [0, 12], [0, 1], { ...clamp, easing: easeOut });
  // Fully gone before the map's header and first card start fading in (no text on text).
  const exit = interpolate(frame, [INTRO_FRAMES - 13, INTRO_FRAMES - 2], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", top: WIDE ? 200 : 250, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <Interactive.Div
        name="Hook card"
        style={{
          padding: "26px 50px 26px",
          borderRadius: 28,
          background: "rgba(10, 13, 30, 0.86)",
          border: `4px solid ${HOOK_GOLD}`,
          boxShadow: `0 20px 60px rgba(0,0,0,0.55), 0 0 36px rgba(245,199,54,0.28)`,
          fontFamily: display,
          fontWeight: 700,
          textTransform: "uppercase",
          textAlign: "center",
          lineHeight: 1.04,
          color: "#ffffff",
          opacity: (0.35 + 0.65 * enter) * (1 - exit),
          scale: String(0.9 + 0.1 * enter - 0.04 * exit),
          translate: `0px ${(1 - enter) * 26}px`,
        }}
      >
        {HOOK_LINES.map((l) => {
          const at = lineStart("intro") + markOffset("intro", l.word) - 3;
          const t = interpolate(frame, [at, at + 9], [0, 1], { ...clamp, easing: easeOut });
          return (
            <div
              key={l.word}
              style={{
                fontSize: l.size,
                letterSpacing: 1,
                color: l.gold ? HOOK_GOLD : "#ffffff",
                textShadow: l.gold ? "0 0 28px rgba(245,199,54,0.45)" : undefined,
                opacity: t,
                translate: `0px ${(1 - t) * 14}px`,
                marginTop: l.gold ? 10 : 0,
              }}
            >
              {l.text}
            </div>
          );
        })}
        <div style={{ fontSize: 26, fontWeight: 500, letterSpacing: 3, marginTop: 14, color: "rgba(255,255,255,0.62)" }}>2 Corinthians 11:24–25</div>
      </Interactive.Div>
    </div>
  );
};

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const mapFrame = frame - TIMELINE_OFFSET; // negative through the dive; 0 = the map scene's first frame
  const view = viewAt(mapFrame);
  const projection = geoOrthographic()
    .translate([GLOBE_CX, GLOBE_CY])
    .scale(view.radius)
    .rotate([-view.lon, -view.lat])
    .clipAngle(90);
  const [jx, jy] = projection(HOME) ?? [GLOBE_CX, GLOBE_CY];

  return (
    <AbsoluteFill name="Intro" style={{ background: "radial-gradient(circle at 50% 62%, #1b1f3a 0%, #0b0d17 70%)" }}>
      <Globe frame={mapFrame} />
      <Clouds frame={frame} at={{ x: jx, y: jy, r: view.radius }} />
      <HookCard frame={frame} />
    </AbsoluteFill>
  );
};
