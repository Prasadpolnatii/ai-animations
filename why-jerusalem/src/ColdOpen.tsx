import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { FilmLook } from "./components/FilmLook";
import { EmpireScene } from "./scenes/EmpireScene";
import { GalileeScene } from "./scenes/GalileeScene";
import { PaintingScene } from "./scenes/PaintingScene";
import { TacitusScene } from "./scenes/TacitusScene";
import { TerrainScene } from "./scenes/TerrainScene";
import { TitleScene } from "./scenes/TitleScene";
import { f, lines, scene, SceneName } from "./timeline";

export const SCENES: { name: SceneName; component: React.FC }[] = [
  { name: "painting", component: PaintingScene },
  { name: "empire", component: EmpireScene },
  { name: "tacitus", component: TacitusScene },
  { name: "galilee", component: GalileeScene },
  { name: "terrain", component: TerrainScene },
  { name: "title", component: TitleScene },
];

/** "Why Jerusalem?" — cold open style test. All timing comes from timeline.json. */
export const ColdOpen: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <FilmLook>
        {SCENES.map(({ name, component: C }) => {
          const s = scene(name);
          return (
            <Sequence key={name} name={name} from={s.from} durationInFrames={s.duration} premountFor={30}>
              <C />
            </Sequence>
          );
        })}
      </FilmLook>

      {/* Narration (test TTS — replace files in public/vo with the final take) */}
      {lines.map((l) => (
        <Sequence key={l.id} name={`vo:${l.id}`} from={f(l.start)} layout="none">
          <Audio src={staticFile(l.file)} volume={1} />
        </Sequence>
      ))}
      <Audio src={staticFile("music/coldopen_score.wav")} volume={0.55} />
    </AbsoluteFill>
  );
};
