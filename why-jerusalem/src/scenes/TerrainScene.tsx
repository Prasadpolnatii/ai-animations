import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { CityPin, HandCircle, HandNote, MapLabel, MarkerRoute } from "../components/Annotations";
import { Stamp } from "../components/Collage";
import { PaperOverlay } from "../components/FilmLook";
import { Sfx } from "../components/Sfx";
import { Cam3D, makeCamera, projectTo2D, Terrain3D, toScene } from "../components/Terrain3D";
import { LonLat, PLACES } from "../lib/geo";
import { colors } from "../theme";
import { lineStart, rel, scene, wordAt } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const S = "terrain" as const;

/** City walls of Jerusalem c. AD 30 — a coarse approximation for illustration. */
const WALLS: LonLat[] = [
  [35.2276, 31.7764], [35.2300, 31.7766], [35.2325, 31.7768], [35.2345, 31.7772], [35.2347, 31.7798],
  [35.2369, 31.7801], [35.2372, 31.7762], [35.2365, 31.7728], [35.2353, 31.7701], [35.2326, 31.7704],
  [35.2292, 31.7718], [35.2268, 31.7738], [35.2276, 31.7764],
];

const CENTER: LonLat = [35.2335, 31.7768];

type Key = { t: number; off: [number, number, number] };
const camAt = (frame: number, keys: Key[], target: THREE.Vector3): Cam3D => {
  const ts = keys.map((k) => k.t);
  const ease = Easing.bezier(0.45, 0, 0.25, 1);
  const c = (i: 0 | 1 | 2) => interpolate(frame, ts, keys.map((k) => k.off[i]), { ...clamp, easing: ease });
  return { pos: new THREE.Vector3(target.x + c(0), target.y + c(1), target.z + c(2)), target, fov: 38 };
};

/** Hook #5: open loops — three questions the episode promises to answer. */
export const TerrainScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const dur = scene(S).duration;

  const tS7 = rel(S, lineStart("s7"));
  const tPass = rel(S, wordAt("s7", "Passover"));
  const tPil = rel(S, wordAt("s7", "Pilate"));
  const tHill = rel(S, wordAt("s7", "this hill"));
  const tS8 = rel(S, lineStart("s8"));

  const target = toScene(CENTER, 0);
  const cam = camAt(
    frame,
    [
      { t: 0, off: [0, 9.0, 0.9] },
      { t: tS7 + 52, off: [-1.6, 2.7, 4.3] },
      { t: tHill + 10, off: [0.2, 2.1, 3.7] },
      { t: tS8 + 6, off: [1.0, 2.3, 3.5] },
      { t: dur, off: [0.4, 8.5, 1.6] },
    ],
    target,
  );
  const cam3 = makeCamera(cam, width / height);
  const P = (p: LonLat, lift = 0.03) => projectTo2D(p, cam3, width, height, lift);

  const walls = WALLS.map((p) => P(p)).filter(Boolean) as [number, number][];
  const wallP = interpolate(frame, [tS7 + 8, tS7 + 52], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const temple = P(PLACES.templeMount);
  const palace = P(PLACES.herodsPalace);
  const golgotha = P(PLACES.golgotha);
  const olives = P(PLACES.mountOfOlives, 0.12);
  const qOut = interpolate(frame, [tS8 - 2, tS8 + 12], [1, 0], clamp);
  const flashIn = interpolate(frame, [0, 12], [1, 0], clamp);
  const fadeOut = interpolate(frame, [dur - 18, dur], [0, 1], clamp);
  const labelsIn = interpolate(frame, [tS7 + 30, tS7 + 50], [0, 1], clamp) * qOut;

  return (
    <AbsoluteFill style={{ background: "linear-gradient(#cbbd9f 0%, #e7dcc4 45%, #d9ccb2 100%)" }}>
      <Terrain3D cam={cam} />
      <PaperOverlay opacity={0.35} />

      <AbsoluteFill>
        <MarkerRoute points={walls} progress={wallP} dashed width={5} arrow={false} />
        <div style={{ opacity: labelsIn }}>
          {olives ? <MapLabel x={olives[0]} y={olives[1] - 40} text="Mount of Olives" size={34} color="rgba(29,26,22,0.85)" /> : null}
        </div>
        {walls[9] ? <HandNote x={walls[9][0] + 20} y={walls[9][1] + 30} text="city walls, c. AD 30 (approx.)" size={42} at={tS7 + 40} color={colors.red} rotate={-4} /> : null}

        <div style={{ opacity: qOut }}>
          {temple ? <CityPin x={temple[0]} y={temple[1]} label="THE TEMPLE" at={tPass + 2} side="right" size={0.85} /> : null}
          {palace ? <CityPin x={palace[0]} y={palace[1]} label="PILATE'S HQ?" at={tPil + 2} side="bottom" size={0.85} /> : null}
          {golgotha ? (
            <>
              <HandCircle x={golgotha[0]} y={golgotha[1]} rx={70} ry={42} progress={interpolate(frame, [tHill, tHill + 14], [0, 1], clamp)} width={6} />
              <CityPin x={golgotha[0]} y={golgotha[1]} label="GOLGOTHA" sub="traditional site" at={tHill + 4} side="top" size={0.85} pulse />
            </>
          ) : null}
          <Stamp text="Why Passover?" at={tPass} x={330} y={190} rotate={-7} size={62} />
          <Stamp text="Why Pilate?" at={tPil} x={300} y={330} rotate={4} size={62} />
          <Stamp text="Why this hill?" at={tHill} x={340} y={470} rotate={-4} size={62} />
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ backgroundColor: colors.paper, opacity: flashIn }} />
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeOut }} />

      <Sfx name="rm_shutter-old" at={0} volume={0.5} />
      <Sfx name="marker_long" at={tS7 + 8} volume={0.35} durationInFrames={44} />
      <Sfx name="stamp" at={tPass} volume={1} />
      <Sfx name="pop" at={tPass + 2} volume={0.5} />
      <Sfx name="stamp" at={tPil} volume={1} />
      <Sfx name="pop" at={tPil + 2} volume={0.5} />
      <Sfx name="stamp" at={tHill} volume={1} />
      <Sfx name="marker" at={tHill} volume={0.45} durationInFrames={16} />
      <Sfx name="whoosh_long" at={tS8 + 2} volume={0.45} />
    </AbsoluteFill>
  );
};
