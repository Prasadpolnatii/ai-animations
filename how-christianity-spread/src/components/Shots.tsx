import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CLIPS, Clip } from "../scenes";
import { FPS } from "../timeline";

// The cinematic shots over the map (SHOTS.md): each in and out through a short dip to black, cropped
// 1.07x (Veo's corner mark sits in the bottom-right 4%), muted (their sound comes from SFX), with a
// soft vignette and a light top scrim so the HUD reads over bright skies.
const DIP = 6;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const ClipView: React.FC<{ c: Clip }> = ({ c }) => {
  const frame = useCurrentFrame(); // inside the Sequence
  const dur = c.to - c.from;
  const black = interpolate(frame, [0, DIP, dur - DIP, dur], [1, 0, 0, 1], clamp);
  // a slow push-in on top of the clip's own move
  const zoom = (c.zoom ?? 1.07) * (1 + 0.025 * (frame / dur));
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: c.origin ?? "50% 50%" }}>
        <OffthreadVideo src={staticFile(c.file)} startFrom={Math.round(c.srcStart * FPS)} playbackRate={c.rate ?? 1} muted style={{ width: "100%", height: "100%" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.5) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0) 22%)" }} />
      <AbsoluteFill style={{ background: "#000", opacity: black }} />
    </AbsoluteFill>
  );
};

export const Shots: React.FC = () => (
  <>
    {CLIPS.map((c) => (
      <Sequence key={c.id} name={`shot ${c.id}`} from={c.from} durationInFrames={c.to - c.from} layout="absolute-fill">
        <ClipView c={c} />
      </Sequence>
    ))}
  </>
);
